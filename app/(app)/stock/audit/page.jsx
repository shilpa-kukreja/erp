'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Plus, Search, ClipboardList, Calendar, Warehouse, CheckCircle2,
  Clock3, XCircle, ArrowUpRight, X, ChevronLeft, ChevronRight,
  PackageCheck, ClipboardCheck, AlertCircle,
} from 'lucide-react';
import { auditApi, masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader,
  DialogTitle, DialogDescription,
} from '@/app/components/ui/dialog';
import { Select } from '@/app/components/ui/select';

const STATUS_META = {
  open: {
    label: 'In Progress',
    icon: Clock3,
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
    dot: 'bg-amber-500',
    accent: 'text-amber-600',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    dot: 'bg-emerald-500',
    accent: 'text-emerald-600',
  },
  cancelled: {
    label: 'Cancelled',
    icon: XCircle,
    pill: 'bg-red-50 text-red-700 ring-red-100',
    dot: 'bg-red-500',
    accent: 'text-red-600',
  },
};

const statusMeta = (s) => STATUS_META[s] || STATUS_META.open;

const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const ageDays = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);

const ageTone = (days, status) => {
  if (status === 'completed') return { text: 'text-zinc-400', label: '—' };
  if (days <= 0) return { text: 'text-emerald-600', label: 'Today' };
  if (days === 1) return { text: 'text-emerald-600', label: '1 day open' };
  if (days <= 3) return { text: 'text-amber-600', label: `${days} days open` };
  return { text: 'text-red-600 font-semibold', label: `${days} days open` };
};

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 10;

export default function AuditListPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [godownId, setGodownId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const canWrite = ['owner', 'store'].includes(user?.role);

  // list — pass filters so the API can paginate if it supports it
  const listQ = useQuery({
    queryKey: ['audits', { status, page, limit: PAGE_SIZE }],
    queryFn: () => auditApi.list({ status, page, limit: PAGE_SIZE }),
  });

  const godownsQ = useQuery({
    queryKey: ['godowns', { limit: 200 }],
    queryFn: () => masterdataApi.godowns.list({ limit: 200 }),
    enabled: dialogOpen,
  });

  // support BOTH API shapes:
  //  1) server returns { items, pagination }
  //  2) server returns [ ... ] (array only) → client-side paginate
  const raw = listQ.data?.data;
  const isArray = Array.isArray(raw);
  const serverItems = isArray ? raw : raw?.items || [];
  const serverPagination = isArray ? null : raw?.pagination;

  // client-side filtering (works regardless of server support)
  const filtered = useMemo(() => {
    let list = serverItems;
    if (status) list = list.filter((a) => a.status === status);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.auditNo?.toLowerCase().includes(s) ||
          a.godownName?.toLowerCase().includes(s)
      );
    }
    return list;
  }, [serverItems, status, search]);

  // client-side pagination only used if server didn't paginate
  const clientPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const audits = serverPagination
    ? filtered // server already sliced
    : filtered.slice((clientPage - 1) * PAGE_SIZE, clientPage * PAGE_SIZE);

  const total = serverPagination?.total ?? filtered.length;
  const totalPages =
    serverPagination?.totalPages ?? Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = serverPagination?.page ?? clientPage;

  const godowns = godownsQ.data?.data?.items || [];

  // stats derived from current page (or all items if server didn't paginate)
  const stats = useMemo(() => {
    const source = serverPagination ? serverItems : filtered;
    const open = source.filter((a) => a.status === 'open').length;
    const completed = source.filter((a) => a.status === 'completed').length;
    const cancelled = source.filter((a) => a.status === 'cancelled').length;
    return { total: source.length, open, completed, cancelled };
  }, [serverItems, filtered, serverPagination]);

  const startMut = useMutation({
    mutationFn: () => auditApi.start({ godownId }),
    onSuccess: () => {
      toast('Audit session started', 'success');
      qc.invalidateQueries({ queryKey: ['audits'] });
      setDialogOpen(false);
      setGodownId('');
    },
    onError: (e) => toast(e.message || 'Failed to start', 'error'),
  });

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const hasFilters = !!status || !!search;
  const goPage = (n) => setPage(Math.min(Math.max(1, n), totalPages));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Inventory
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Stock Audit
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Reconcile physical stock against the system and adjust differences.
          </p>
        </div>

        {canWrite && (
          <Button
            onClick={() => setDialogOpen(true)}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> Start New Audit
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<ClipboardList className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<Clock3 className="h-3.5 w-3.5" />} label="In Progress" value={stats.open} tone="amber" />
        <StatCard icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Completed" value={stats.completed} tone="emerald" />
        <StatCard icon={<XCircle className="h-3.5 w-3.5" />} label="Cancelled" value={stats.cancelled} tone="red" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search by audit no or godown…"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {hasFilters && (
          <Button variant="outline" onClick={resetFilters} className="gap-1.5">
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Segmented status filter */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {STATUS_TABS.map((t) => {
          const active = status === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                setStatus(t.value);
                setPage(1);
              }}
              className={
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
                (active
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Audit</th>
                <th className="px-5 py-3 font-semibold">Godown</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 font-semibold">Age</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {listQ.isLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 animate-pulse rounded-lg bg-zinc-100" />
                        <div className="h-3 w-32 animate-pulse rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-24 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-7 w-28 animate-pulse rounded bg-zinc-100" /></td>
                  </tr>
                ))}

              {!listQ.isLoading && audits.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <ClipboardList className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching audits' : 'No audits yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing filters or searching for something else.'
                            : 'Start your first stock audit to reconcile inventory.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && (
                        <Button
                          onClick={() => setDialogOpen(true)}
                          size="sm"
                          className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> Start New Audit
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!listQ.isLoading &&
                audits.map((a) => {
                  const meta = statusMeta(a.status);
                  const StatusIcon = meta.icon;
                  const days = ageDays(a.createdAt);
                  const age = ageTone(days, a.status);
                  const isOpen = a.status === 'open';

                  return (
                    <tr
                      key={a._id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Audit no */}
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/stock/audit/${a._id}`}
                          className="inline-flex items-center gap-2 font-semibold text-zinc-900 transition-colors hover:text-indigo-600"
                        >
                          <span
                            className={
                              'h-1.5 w-1.5 shrink-0 rounded-full ' + meta.dot
                            }
                          />
                          {a.auditNo}
                        </Link>
                      </td>

                      {/* Godown */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                            <Warehouse className="h-3.5 w-3.5" />
                          </div>
                          <span className="truncate text-sm font-medium text-zinc-800">
                            {a.godownName || '—'}
                          </span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          {dateFmt(a.createdAt)}
                        </div>
                      </td>

                      {/* Age */}
                      <td className="px-5 py-3.5">
                        <span className={'text-xs ' + age.text}>{age.label}</span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            meta.pill
                          }
                        >
                          <StatusIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-5 py-3.5 text-right">
                        <Link href={`/stock/audit/${a._id}`}>
                          <Button
                            size="sm"
                            variant={isOpen ? 'default' : 'outline'}
                            className={
                              isOpen
                                ? 'gap-1.5 bg-zinc-900 hover:bg-zinc-800'
                                : 'gap-1 border-zinc-200 text-zinc-600 transition-all group-hover:border-indigo-300 group-hover:bg-indigo-50 group-hover:text-indigo-600'
                            }
                          >
                            {isOpen ? (
                              <>
                                <ClipboardCheck className="h-3.5 w-3.5" /> Continue
                              </>
                            ) : (
                              <>
                                View <ArrowUpRight className="h-3 w-3" />
                              </>
                            )}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination — always shown when there is data */}
        {!listQ.isLoading && total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing{' '}
              <span className="font-semibold text-zinc-900">
                {audits.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
                {(currentPage - 1) * PAGE_SIZE + audits.length}
              </span>{' '}
              of <span className="font-semibold text-zinc-900">{total}</span> audits
              {totalPages > 1 && (
                <>
                  {' '}· page{' '}
                  <span className="font-semibold text-zinc-900">{currentPage}</span> of{' '}
                  <span className="font-semibold text-zinc-900">{totalPages}</span>
                </>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2"
                  disabled={currentPage <= 1}
                  onClick={() => goPage(currentPage - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>

                {/* compact page numbers */}
                {Array.from({ length: totalPages })
                  .map((_, i) => i + 1)
                  .filter((n) => {
                    if (totalPages <= 5) return true;
                    if (n === 1 || n === totalPages) return true;
                    return Math.abs(n - currentPage) <= 1;
                  })
                  .reduce((acc, n, i, arr) => {
                    if (i > 0 && n - arr[i - 1] > 1) acc.push('…');
                    acc.push(n);
                    return acc;
                  }, [])
                  .map((n, i) =>
                    n === '…' ? (
                      <span key={'e' + i} className="px-1 text-zinc-400">
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        onClick={() => goPage(n)}
                        className={
                          'flex h-7 min-w-[28px] items-center justify-center rounded-md px-2 text-xs font-medium transition-colors ' +
                          (n === currentPage
                            ? 'bg-zinc-900 text-white shadow-sm'
                            : 'text-zinc-600 hover:bg-zinc-100')
                        }
                      >
                        {n}
                      </button>
                    )
                  )}

                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2"
                  disabled={currentPage >= totalPages}
                  onClick={() => goPage(currentPage + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Start Audit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogHeader>
          <DialogTitle>Start Stock Audit</DialogTitle>
          <DialogDescription>
            Choose a godown. We&apos;ll snapshot its current system stock so you can
            walk the aisles and record physical counts.
          </DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-3">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Godown
            </label>
            <Select value={godownId} onChange={(e) => setGodownId(e.target.value)}>
              <option value="">Select Godown…</option>
              {godowns.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.isDefault ? ' · default' : ''}
                </option>
              ))}
            </Select>
            {godownsQ.isLoading && (
              <p className="text-xs text-zinc-500">Loading godowns…</p>
            )}
            {!godownsQ.isLoading && godowns.length === 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div>
                  No godowns available. Add a{' '}
                  <a href="/masterdata/godowns" className="font-medium underline">
                    godown
                  </a>{' '}
                  first.
                </div>
              </div>
            )}
          </div>
        </DialogContent>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDialogOpen(false)}
            disabled={startMut.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={() => startMut.mutate()}
            disabled={!godownId || startMut.isPending}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <PackageCheck className="h-4 w-4" />
            {startMut.isPending ? 'Starting…' : 'Start Audit'}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc:    { bg: 'bg-zinc-100 text-zinc-500',      val: 'text-zinc-900' },
    amber:   { bg: 'bg-amber-50 text-amber-600',     val: 'text-amber-600' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red:     { bg: 'bg-red-50 text-red-600',         val: 'text-red-600' },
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