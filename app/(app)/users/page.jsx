'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, KeyRound, Power, ShieldCheck, Users,
  UserCheck, UserX, Crown, Mail, Phone, Clock3, ArrowUpRight,
} from 'lucide-react';
import { usersApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Input } from '@/app/components/ui/input';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { UserDialog } from '@/app/components/users/UserDialog';
import { ResetPasswordDialog } from '@/app/components/users/ResetPasswordDialog';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';

const ROLE_LABELS = {
  owner: 'Owner',
  office: 'Office',
  store: 'Store',
  dispatch: 'Dispatch',
};

// distinct identity per role
const ROLE_META = {
  owner: {
    avatar: 'bg-gradient-to-br from-indigo-500 to-violet-600',
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
    icon: Crown,
  },
  office: {
    avatar: 'bg-gradient-to-br from-sky-500 to-blue-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-100',
    icon: ShieldCheck,
  },
  store: {
    avatar: 'bg-gradient-to-br from-amber-500 to-orange-600',
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
    icon: Users,
  },
  dispatch: {
    avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    icon: UserCheck,
  },
};

const roleMeta = (role) => ROLE_META[role] || ROLE_META.store;

const initialsOf = (name = '') =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

const fmtDate = (d) => {
  if (!d) return 'Never';
  const dt = new Date(d);
  const diffMs = Date.now() - dt.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days === 0) {
    const hrs = Math.floor(diffMs / (1000 * 60 * 60));
    if (hrs === 0) return 'Just now';
    return `${hrs}h ago`;
  }
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const ROLE_TABS = [
  { value: '', label: 'All' },
  { value: 'owner', label: 'Owner' },
  { value: 'office', label: 'Office' },
  { value: 'store', label: 'Store' },
  { value: 'dispatch', label: 'Dispatch' },
];

export default function UsersPage() {
  const router = useRouter();
  const { user: me } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  // Guard: owner only
  useEffect(() => {
    if (me && me.role !== 'owner') router.replace('/dashboard');
  }, [me, router]);

  const [filters, setFilters] = useState({ search: '', role: '', isActive: '', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');

  const listQuery = useQuery({
    queryKey: ['users', filters],
    queryFn: () => usersApi.list(filters),
    enabled: me?.role === 'owner',
  });

  const items = listQuery.data?.data?.items || [];
  const pagination = listQuery.data?.data?.pagination;

  // derived stats
  const stats = useMemo(() => {
    const active = items.filter((u) => u.isActive).length;
    const inactive = items.length - active;
    const owners = items.filter((u) => u.role === 'owner').length;
    return { total: items.length, active, inactive, owners };
  }, [items]);

  // Dialogs
  const [userDialog, setUserDialog] = useState({ open: false, mode: 'create', user: null });
  const [pwDialog, setPwDialog] = useState({ open: false, user: null });
  const [confirmToggle, setConfirmToggle] = useState({ open: false, user: null });

  const createMutation = useMutation({
    mutationFn: (data) => usersApi.create(data),
    onSuccess: () => {
      toast('User created', 'success');
      qc.invalidateQueries({ queryKey: ['users'] });
      setUserDialog({ open: false, mode: 'create', user: null });
    },
    onError: (e) => toast(e.message || 'Create failed', 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => usersApi.update(id, data),
    onSuccess: () => {
      toast('User updated', 'success');
      qc.invalidateQueries({ queryKey: ['users'] });
      setUserDialog({ open: false, mode: 'create', user: null });
      setConfirmToggle({ open: false, user: null });
    },
    onError: (e) => toast(e.message || 'Update failed', 'error'),
  });

  const resetPwMutation = useMutation({
    mutationFn: ({ id, newPassword }) => usersApi.resetPassword(id, newPassword),
    onSuccess: () => {
      toast('Password reset — user must sign in again', 'success');
      setPwDialog({ open: false, user: null });
    },
    onError: (e) => toast(e.message || 'Reset failed', 'error'),
  });

  const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

  const submitUserDialog = async (payload) => {
    if (userDialog.mode === 'create') {
      await createMutation.mutateAsync(payload);
    } else {
      await updateMutation.mutateAsync({ id: userDialog.user.id, data: payload });
    }
  };

  const saving =
    createMutation.isPending || updateMutation.isPending || resetPwMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Team
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Users & Roles
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage staff accounts, roles, and access.
          </p>
        </div>
        <Button
          onClick={() => setUserDialog({ open: true, mode: 'create', user: null })}
          className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" /> Create User
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Users className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<UserCheck className="h-3.5 w-3.5" />} label="Active" value={stats.active} tone="emerald" />
        <StatCard icon={<UserX className="h-3.5 w-3.5" />} label="Inactive" value={stats.inactive} tone="red" />
        <StatCard icon={<Crown className="h-3.5 w-3.5" />} label="Owners" value={stats.owners} tone="indigo" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search name, email, phone…"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setFilters((f) => ({ ...f, search: '', page: 1 }));
              }}
              className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 hover:text-zinc-600"
            >
              Clear
            </button>
          )}
        </div>

        <Select
          value={filters.isActive}
          onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value, page: 1 }))}
          className="w-36"
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>

        <Button variant="outline" onClick={onSearch} className="gap-1.5">
          <Search className="h-3.5 w-3.5" /> Search
        </Button>
      </div>

      {/* Role segmented filter */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {ROLE_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setFilters((f) => ({ ...f, role: t.value, page: 1 }))}
            className={
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
              (filters.role === t.value
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Contact</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Last Login</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-full bg-zinc-100" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-28 animate-pulse rounded bg-zinc-100" />
                          <div className="h-2.5 w-40 animate-pulse rounded bg-zinc-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-7 w-20 animate-pulse rounded bg-zinc-100" /></td>
                  </tr>
                ))}

              {!listQuery.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Users className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {filters.search || filters.role || filters.isActive
                            ? 'No matching users'
                            : 'No users yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {filters.search || filters.role || filters.isActive
                            ? 'Try clearing the filters or searching for something else.'
                            : 'Create your first staff account to get started.'}
                        </div>
                      </div>
                      {!filters.search && !filters.role && !filters.isActive && (
                        <Button
                          onClick={() => setUserDialog({ open: true, mode: 'create', user: null })}
                          size="sm"
                          className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> Create User
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!listQuery.isLoading &&
                items.map((u) => {
                  const isSelf = u.id === me?.id;
                  const meta = roleMeta(u.role);
                  const RoleIcon = meta.icon;

                  return (
                    <tr
                      key={u.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* User */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <div
                              className={
                                'flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm ' +
                                meta.avatar
                              }
                            >
                              {initialsOf(u.name)}
                            </div>
                            <span
                              className={
                                'absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-white ' +
                                (u.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-zinc-900">
                                {u.name}
                              </span>
                              {isSelf && (
                                <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-100">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                              <Mail className="h-3 w-3" />
                              <span className="truncate">{u.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="px-5 py-3.5">
                        {u.phone ? (
                          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                            <Phone className="h-3 w-3 text-zinc-400" />
                            <span className="font-mono tabular-nums">{u.phone}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* Role */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            meta.pill
                          }
                        >
                          <RoleIcon className="h-3 w-3" />
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            (u.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-zinc-100 text-zinc-500 ring-zinc-200')
                          }
                        >
                          <span
                            className={
                              'h-1.5 w-1.5 rounded-full ' +
                              (u.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                            }
                          />
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Last login */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Clock3 className="h-3 w-3 text-zinc-400" />
                          {fmtDate(u.lastLoginAt)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          <ActionBtn
                            title="Edit user"
                            onClick={() => setUserDialog({ open: true, mode: 'edit', user: u })}
                            tone="zinc"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </ActionBtn>
                          <ActionBtn
                            title="Reset password"
                            onClick={() => setPwDialog({ open: true, user: u })}
                            tone="indigo"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </ActionBtn>
                          <ActionBtn
                            title={u.isActive ? 'Deactivate' : 'Activate'}
                            disabled={isSelf}
                            onClick={() => setConfirmToggle({ open: true, user: u })}
                            tone={u.isActive ? 'red' : 'emerald'}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </ActionBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing page{' '}
              <span className="font-semibold text-zinc-900">{pagination.page}</span> of{' '}
              <span className="font-semibold text-zinc-900">{pagination.totalPages}</span> ·{' '}
              <span className="font-semibold text-zinc-900">{pagination.total}</span> total
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs (unchanged) */}
      <UserDialog
        open={userDialog.open}
        onOpenChange={(open) => !open && setUserDialog({ open: false, mode: 'create', user: null })}
        mode={userDialog.mode}
        user={userDialog.user}
        onSubmit={submitUserDialog}
        saving={saving}
      />

      <ResetPasswordDialog
        open={pwDialog.open}
        onOpenChange={(open) => !open && setPwDialog({ open: false, user: null })}
        user={pwDialog.user}
        onSubmit={(newPassword) =>
          resetPwMutation.mutateAsync({ id: pwDialog.user.id, newPassword })
        }
        saving={saving}
      />

      <ConfirmDialog
        open={confirmToggle.open}
        onOpenChange={(open) => !open && setConfirmToggle({ open: false, user: null })}
        title={confirmToggle.user?.isActive ? 'Deactivate User' : 'Activate User'}
        description={
          confirmToggle.user
            ? confirmToggle.user.isActive
              ? `${confirmToggle.user.name} will lose access immediately.`
              : `${confirmToggle.user.name} will regain access.`
            : ''
        }
        confirmText={confirmToggle.user?.isActive ? 'Deactivate' : 'Activate'}
        confirmVariant={confirmToggle.user?.isActive ? 'destructive' : 'default'}
        onConfirm={() =>
          updateMutation.mutate({
            id: confirmToggle.user.id,
            data: { isActive: !confirmToggle.user.isActive },
          })
        }
        loading={updateMutation.isPending}
      />
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc: { bg: 'bg-zinc-100 text-zinc-500', val: 'text-zinc-900' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red: { bg: 'bg-red-50 text-red-600', val: 'text-red-600' },
    indigo: { bg: 'bg-indigo-50 text-indigo-600', val: 'text-indigo-700' },
  };
  const t = tones[tone] || tones.zinc;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={'flex h-6 w-6 items-center justify-center rounded-md ' + t.bg}>
          {icon}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          {label}
        </span>
      </div>
      <div className={'mt-2 text-lg font-bold tabular-nums ' + t.val}>{value}</div>
    </div>
  );
}

function ActionBtn({ children, title, onClick, disabled, tone = 'zinc' }) {
  const tones = {
    zinc: 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900',
    indigo: 'text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600',
    red: 'text-zinc-500 hover:bg-red-50 hover:text-red-600',
    emerald: 'text-zinc-500 hover:bg-emerald-50 hover:text-emerald-600',
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={
        'flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ' +
        tones[tone]
      }
    >
      {children}
    </button>
  );
}