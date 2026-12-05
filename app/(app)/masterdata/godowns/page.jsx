// 'use client';
// import { useState } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { Plus, Search, Pencil } from 'lucide-react';
// import { masterdataApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { useToast } from '@/app/components/providers/ToastProvider';
// import { Input } from '@/app/components/ui/input';
// import { Select } from '@/app/components/ui/select';
// import { Button } from '@/app/components/ui/button';
// import { Badge } from '@/app/components/ui/badge';
// import { GodownDialog } from '@/app/components/masterdata/GodownDialog';

// export default function GodownsPage() {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const qc = useQueryClient();
//   const canWrite = ['owner', 'office'].includes(user?.role);

//   const [filters, setFilters] = useState({ search: '', isActive: '', page: 1, limit: 20 });
//   const [searchInput, setSearchInput] = useState('');
//   const [dialog, setDialog] = useState({ open: false, mode: 'create', godown: null });

//   const listQuery = useQuery({
//     queryKey: ['godowns', filters],
//     queryFn: () => masterdataApi.godowns.list(filters),
//   });

//   const items = listQuery.data?.data?.items || [];
//   const pagination = listQuery.data?.data?.pagination;

//   const saveMutation = useMutation({
//     mutationFn: ({ id, data }) => id ? masterdataApi.godowns.update(id, data) : masterdataApi.godowns.create(data),
//     onSuccess: () => {
//       toast(dialog.mode === 'edit' ? 'Godown updated' : 'Godown created', 'success');
//       qc.invalidateQueries({ queryKey: ['godowns'] });
//       setDialog({ open: false, mode: 'create', godown: null });
//     },
//     onError: (e) => toast(e.message || 'Save failed', 'error'),
//   });

//   const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

//   return (
//     <div className="space-y-6">
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h1 className="text-2xl font-semibold">Godowns</h1>
//           <p className="text-sm text-muted-foreground">Storage locations</p>
//         </div>
//         {canWrite && (
//           <Button onClick={() => setDialog({ open: true, mode: 'create', godown: null })}>
//             <Plus className="h-4 w-4" /> New Godown
//           </Button>
//         )}
//       </div>

//       <div className="flex flex-wrap items-center gap-2">
//         <div className="relative flex-1 min-w-[220px]">
//           <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//           <Input placeholder="Search name…" className="pl-9" value={searchInput}
//             onChange={(e) => setSearchInput(e.target.value)}
//             onKeyDown={(e) => e.key === 'Enter' && onSearch()} />
//         </div>
//         <Select value={filters.isActive} onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value, page: 1 }))} className="w-36">
//           <option value="">All Status</option>
//           <option value="true">Active</option>
//           <option value="false">Inactive</option>
//         </Select>
//         <Button variant="outline" onClick={onSearch}>Search</Button>
//       </div>

//       <div className="rounded-lg border bg-white">
//         <div className="overflow-x-auto">
//           <table className="w-full text-sm">
//             <thead className="border-b bg-muted/40 text-left">
//               <tr>
//                 <th className="px-4 py-3 font-medium">Name</th>
//                 <th className="px-4 py-3 font-medium">Address</th>
//                 <th className="px-4 py-3 font-medium">Default</th>
//                 <th className="px-4 py-3 font-medium">Status</th>
//                 <th className="px-4 py-3 font-medium text-right">Actions</th>
//               </tr>
//             </thead>
//             <tbody>
//               {listQuery.isLoading && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>}
//               {!listQuery.isLoading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No godowns yet</td></tr>}
//               {items.map((g) => (
//                 <tr key={g.id} className="border-b last:border-0">
//                   <td className="px-4 py-3 font-medium">{g.name}</td>
//                   <td className="px-4 py-3 text-muted-foreground">{g.address || '—'}</td>
//                   <td className="px-4 py-3">{g.isDefault ? <Badge variant="default">Default</Badge> : '—'}</td>
//                   <td className="px-4 py-3"><Badge variant={g.isActive ? 'success' : 'destructive'}>{g.isActive ? 'Active' : 'Inactive'}</Badge></td>
//                   <td className="px-4 py-3 text-right">
//                     {canWrite && (
//                       <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setDialog({ open: true, mode: 'edit', godown: g })}>
//                         <Pencil className="h-4 w-4" />
//                       </Button>
//                     )}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//         {pagination && pagination.totalPages > 1 && (
//           <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
//             <div className="text-muted-foreground">Page {pagination.page} of {pagination.totalPages} • {pagination.total} total</div>
//             <div className="flex gap-2">
//               <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</Button>
//               <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</Button>
//             </div>
//           </div>
//         )}
//       </div>

//       <GodownDialog
//         open={dialog.open}
//         onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', godown: null })}
//         mode={dialog.mode}
//         godown={dialog.godown}
//         onSubmit={(data) => saveMutation.mutate({ id: dialog.godown?.id, data })}
//         saving={saveMutation.isPending}
//       />
//     </div>
//   );
// }



'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Trash2, Warehouse, MapPin, Star,
  Building2, Home, X, CheckCircle2, Layers, Boxes,
} from 'lucide-react';
import { masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { GodownDialog } from '@/app/components/masterdata/GodownDialog';

export default function GodownsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const canWrite = ['owner', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', isActive: '', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'create', godown: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const listQuery = useQuery({
    queryKey: ['godowns', filters],
    queryFn: () => masterdataApi.godowns.list(filters),
  });

  const items = listQuery.data?.data?.items || [];
  const pagination = listQuery.data?.data?.pagination;

  // derived stats for the current page
  const stats = useMemo(() => {
    const active = items.filter((g) => g.isActive).length;
    const inactive = items.length - active;
    const defaults = items.filter((g) => g.isDefault).length;
    return { total: items.length, active, inactive, defaults };
  }, [items]);

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? masterdataApi.godowns.update(id, data) : masterdataApi.godowns.create(data),
    onSuccess: () => {
      toast(dialog.mode === 'edit' ? 'Godown updated' : 'Godown created', 'success');
      qc.invalidateQueries({ queryKey: ['godowns'] });
      setDialog({ open: false, mode: 'create', godown: null });
    },
    onError: (e) => toast(e.message || 'Save failed', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => masterdataApi.godowns.delete(id),
    onSuccess: () => {
      toast('Deleted', 'success');
      qc.invalidateQueries({ queryKey: ['godowns'] });
      setDeleteTarget(null);
    },
    onError: (e) => toast(e.message || 'Delete failed', 'error'),
  });

  const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

  const clearSearch = () => {
    setSearchInput('');
    setFilters((f) => ({ ...f, search: '', page: 1 }));
  };

  const hasFilters = filters.search || filters.isActive;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Master Data
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Godowns
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Storage locations where your inventory lives — warehouses, stores and yards.
          </p>
        </div>
        {canWrite && (
          <Button
            onClick={() => setDialog({ open: true, mode: 'create', godown: null })}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> New Godown
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Warehouse className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Active" value={stats.active} tone="emerald" />
        <StatCard icon={<X className="h-3.5 w-3.5" />} label="Inactive" value={stats.inactive} tone="red" />
        <StatCard icon={<Star className="h-3.5 w-3.5" />} label="Default" value={stats.defaults} tone="amber" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search name or address…"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          />
          {searchInput && (
            <button
              type="button"
              onClick={clearSearch}
              className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Clear"
            >
              <X className="h-3.5 w-3.5" />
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

      {/* Card grid — premium warehouse cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {listQuery.isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="h-11 w-11 animate-pulse rounded-xl bg-zinc-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-zinc-100" />
                  <div className="h-2.5 w-24 animate-pulse rounded bg-zinc-100" />
                </div>
              </div>
              <div className="mt-4 h-2.5 w-full animate-pulse rounded bg-zinc-100" />
              <div className="mt-3 flex gap-2">
                <div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" />
              </div>
            </div>
          ))}

        {!listQuery.isLoading && items.length === 0 && (
          <div className="col-span-full rounded-2xl border border-zinc-200 bg-white p-12 shadow-sm">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 ring-1 ring-indigo-100">
                <Warehouse className="h-7 w-7 text-indigo-500" />
              </div>
              <div>
                <div className="text-base font-semibold text-zinc-900">
                  {hasFilters ? 'No matching godowns' : 'No godowns yet'}
                </div>
                <div className="mt-1 text-sm text-zinc-500">
                  {hasFilters
                    ? 'Try clearing the filters or searching for something else.'
                    : 'Create your first storage location to start tracking stock.'}
                </div>
              </div>
              {!hasFilters && canWrite && (
                <Button
                  onClick={() => setDialog({ open: true, mode: 'create', godown: null })}
                  size="sm"
                  className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                >
                  <Plus className="h-3.5 w-3.5" /> New Godown
                </Button>
              )}
            </div>
          </div>
        )}

        {!listQuery.isLoading &&
          items.map((g) => (
            <div
              key={g.id}
              className={
                'group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ' +
                (g.isDefault
                  ? 'border-amber-200 ring-1 ring-amber-100'
                  : 'border-zinc-200')
              }
            >
              {/* Default ribbon */}
              {g.isDefault && (
                <div className="absolute right-0 top-0">
                  <div className="flex items-center gap-1 rounded-bl-xl bg-gradient-to-br from-amber-400 to-orange-500 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    Default
                  </div>
                </div>
              )}

              {/* Top: icon + name */}
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <div
                    className={
                      'flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm ' +
                      (g.isDefault
                        ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                        : 'bg-gradient-to-br from-indigo-500 to-violet-600')
                    }
                  >
                    {g.isDefault ? <Home className="h-5 w-5" /> : <Warehouse className="h-5 w-5" />}
                  </div>
                  <span
                    className={
                      'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ' +
                      (g.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                    }
                  />
                </div>
                <div className="min-w-0 flex-1 pr-14">
                  <h3 className="truncate text-sm font-semibold text-zinc-900">
                    {g.name}
                  </h3>
                  <div className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                    Storage Location
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="mt-3 min-h-[2.5rem]">
                {g.address ? (
                  <div className="flex items-start gap-1.5 text-xs text-zinc-600">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" />
                    <span className="line-clamp-2 leading-relaxed">{g.address}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                    <MapPin className="h-3 w-3" />
                    <span>No address</span>
                  </div>
                )}
              </div>

              {/* Footer: pills + actions */}
              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                      (g.isActive
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                        : 'bg-zinc-100 text-zinc-500 ring-zinc-200')
                    }
                  >
                    <span
                      className={
                        'h-1.5 w-1.5 rounded-full ' +
                        (g.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                      }
                    />
                    {g.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  {canWrite && (
                    <ActionBtn
                      title="Edit godown"
                      onClick={() => setDialog({ open: true, mode: 'edit', godown: g })}
                      tone="zinc"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </ActionBtn>
                  )}
                  {user?.role === 'owner' && (
                    <ActionBtn
                      title="Delete permanently"
                      onClick={() => setDeleteTarget(g)}
                      tone="red"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </ActionBtn>
                  )}
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-5 py-3 text-xs text-zinc-500 shadow-sm">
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

      <GodownDialog
        open={dialog.open}
        onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', godown: null })}
        mode={dialog.mode}
        godown={dialog.godown}
        onSubmit={(data) => saveMutation.mutate({ id: dialog.godown?.id, data })}
        saving={saveMutation.isPending}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Permanently"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" forever? This only works if it has never been used. If it's been used, deactivate instead.`
            : ''
        }
        confirmText="Delete"
        confirmVariant="destructive"
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc: { bg: 'bg-zinc-100 text-zinc-500', val: 'text-zinc-900' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red: { bg: 'bg-red-50 text-red-600', val: 'text-red-600' },
    amber: { bg: 'bg-amber-50 text-amber-600', val: 'text-amber-600' },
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