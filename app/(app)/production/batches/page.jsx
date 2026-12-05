'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Plus, Search, Factory, Calendar, MapPin, CheckCircle2, XCircle,
  FileEdit, Clock3, Package, ChevronLeft, ChevronRight, X,
  ArrowUpRight, Layers, Beaker, TrendingUp, Hourglass, Zap,
  PlayCircle,
} from 'lucide-react';
import { productionApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Button } from '@/app/components/ui/button';

const dateFmt = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—';
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'B';
const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });

const STATUS_META = {
  draft: {
    label: 'Draft', icon: FileEdit,
    pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200', dot: 'bg-zinc-400',
    avatar: 'bg-gradient-to-br from-zinc-500 to-zinc-700',
    accent: 'text-zinc-600',
  },
  in_progress: {
    label: 'In Progress', icon: PlayCircle,
    pill: 'bg-amber-50 text-amber-700 ring-amber-100', dot: 'bg-amber-500',
    avatar: 'bg-gradient-to-br from-amber-500 to-orange-600',
    accent: 'text-amber-600',
  },
  completed: {
    label: 'Completed', icon: CheckCircle2,
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500',
    avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    accent: 'text-emerald-600',
  },
  cancelled: {
    label: 'Cancelled', icon: XCircle,
    pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500',
    avatar: 'bg-gradient-to-br from-red-500 to-rose-600',
    accent: 'text-red-600',
  },
};
const statusMeta = (s) =>
  STATUS_META[s] || { ...STATUS_META.draft, label: s };

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 20;

export default function BatchesPage() {
  const { user } = useAuth();
  const canWrite = ['owner', 'store', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZE });
  const [searchInput, setSearchInput] = useState('');

  const q = useQuery({
    queryKey: ['batches', filters],
    queryFn: () => productionApi.batches.list(filters),
  });
  const items = q.data?.data?.items || [];
  const pagination = q.data?.data?.pagination;

  // aggregate stats for the current page
  const stats = useMemo(() => {
    const total = items.length;
    const completed = items.filter((b) => b.status === 'completed').length;
    const draft = items.filter((b) => b.status === 'draft').length;
    const totalProduced = items.reduce((s, b) => s + (b.producedQty || 0), 0);
    const totalPlanned = items.reduce((s, b) => s + (b.plannedQty || 0), 0);
    return { total, completed, draft, totalProduced, totalPlanned };
  }, [items]);

  const statusCounts = useMemo(() => {
    const counts = { '': items.length };
    STATUS_TABS.forEach((t) => {
      if (t.value) counts[t.value] = 0;
    });
    items.forEach((b) => {
      if (counts[b.status] !== undefined) counts[b.status]++;
    });
    return counts;
  }, [items]);

  const currentPage = pagination?.page || filters.page;
  const totalPages = pagination?.totalPages || 1;
  const totalCount = pagination?.total || items.length;

  const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));
  const clearSearch = () => {
    setSearchInput('');
    setFilters((f) => ({ ...f, search: '', page: 1 }));
  };

  const hasFilters = !!filters.search || !!filters.status;
  const showPagination = totalCount > 0;
  const showPageNumbers = totalPages > 1;

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const set = new Set([
      1, totalPages,
      Math.max(1, currentPage - 1),
      currentPage,
      Math.min(totalPages, currentPage + 1),
    ]);
    const arr = [...set].sort((a, b) => a - b);
    const out = [];
    arr.forEach((n, i) => {
      if (i > 0 && n - arr[i - 1] > 1) out.push('…');
      out.push(n);
    });
    return out;
  }, [currentPage, totalPages]);

  const gotoPage = (n) =>
    setFilters((f) => ({ ...f, page: Math.min(Math.max(1, n), totalPages) }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Production
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Production Batches
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manufacturing batches with auto-generated batch numbers.
          </p>
        </div>
        {canWrite && (
          <Link href="/production/batches/new">
            <Button className="gap-1.5 bg-zinc-900 hover:bg-zinc-800">
              <Plus className="h-4 w-4" /> New Batch
            </Button>
          </Link>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<Layers className="h-3.5 w-3.5" />}
          label="Batches"
          value={stats.total}
          tone="zinc"
        />
        <StatCard
          icon={<FileEdit className="h-3.5 w-3.5" />}
          label="Draft"
          value={stats.draft}
          tone="indigo"
        />
        <StatCard
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          label="Completed"
          value={stats.completed}
          tone="emerald"
        />
        <StatCard
          icon={<Factory className="h-3.5 w-3.5" />}
          label="Produced"
          value={fmt(stats.totalProduced)}
          tone="violet"
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search batch no or product…"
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

        <Button variant="outline" onClick={onSearch} className="gap-1.5">
          <Search className="h-3.5 w-3.5" /> Search
        </Button>

        {hasFilters && (
          <Button
            variant="outline"
            onClick={() => {
              setSearchInput('');
              setFilters({ search: '', status: '', page: 1, limit: PAGE_SIZE });
            }}
            className="gap-1.5 text-zinc-600"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Status tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm w-fit">
        {STATUS_TABS.map((t) => {
          const active = filters.status === t.value;
          const count = statusCounts[t.value] ?? 0;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, status: t.value, page: 1 }))}
              className={
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
                (active
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
              }
            >
              {t.label}
              <span
                className={
                  'rounded-full px-1.5 py-0.5 text-[9px] font-semibold ' +
                  (active ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500')
                }
              >
                {count}
              </span>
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
                <th className="px-5 py-3 font-semibold">Batch</th>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Progress</th>
                <th className="px-5 py-3 font-semibold">Godown</th>
                <th className="px-5 py-3 font-semibold">Mfg Date</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {q.isLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" />
                        <div className="h-3 w-28 animate-pulse rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!q.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
                        <Factory className="h-6 w-6 text-indigo-500" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching batches' : 'No batches yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing filters or searching for something else.'
                            : 'Start your first production batch to get going.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && (
                        <Link href="/production/batches/new" className="mt-2">
                          <Button size="sm" className="gap-1.5 bg-zinc-900 hover:bg-zinc-800">
                            <Plus className="h-3.5 w-3.5" /> New Batch
                          </Button>
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!q.isLoading &&
                items.map((b) => {
                  const meta = statusMeta(b.status);
                  const StatusIcon = meta.icon;
                  const planned = Number(b.plannedQty || 0);
                  const produced = Number(b.producedQty || 0);
                  const pct =
                    planned > 0 ? Math.min(100, Math.round((produced / planned) * 100)) : 0;
                  const isCompleted = b.status === 'completed';
                  const isCancelled = b.status === 'cancelled';
                  const isDraft = b.status === 'draft';
                  const remaining = Math.max(0, planned - produced);

                  // bar color by state
                  const barClass = isCancelled
                    ? 'bg-red-500'
                    : isCompleted
                    ? 'bg-emerald-500'
                    : pct > 0
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                    : 'bg-zinc-300';

                  return (
                    <tr
                      key={b.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Batch no */}
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/production/batches/${b.id}`}
                          className="inline-flex items-center gap-2 font-semibold text-zinc-900 transition-colors hover:text-indigo-600"
                        >
                          <span className={'h-1.5 w-1.5 shrink-0 rounded-full ' + meta.dot} />
                          {b.batchNo}
                        </Link>
                      </td>

                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-sm ' +
                              meta.avatar
                            }
                          >
                            {initialsOf(b.productName)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-900">
                              {b.productName}
                            </div>
                            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                              {meta.label}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Progress bar — the wow */}
                      <td className="px-5 py-3.5">
                        <div className="min-w-[160px] space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="tabular-nums text-zinc-600">
                              <span className="font-semibold text-zinc-900">
                                {fmt(produced)}
                              </span>{' '}
                              / {fmt(planned)}
                            </span>
                            <span
                              className={
                                'font-semibold tabular-nums ' +
                                (isCompleted
                                  ? 'text-emerald-600'
                                  : isCancelled
                                  ? 'text-red-600'
                                  : pct > 0
                                  ? 'text-amber-600'
                                  : 'text-zinc-400')
                              }
                            >
                              {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className={'h-full rounded-full transition-all ' + barClass}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-zinc-400">
                            <span>{isDraft ? 'Not started' : isCompleted ? 'Complete' : `${fmt(remaining)} remaining`}</span>
                            {isCompleted && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
                          </div>
                        </div>
                      </td>

                      {/* Godown */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                          <MapPin className="h-3 w-3 shrink-0 text-zinc-400" />
                          <span className="truncate">{b.godownName || '—'}</span>
                        </div>
                      </td>

                      {/* Mfg date */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          {dateFmt(b.mfgDate)}
                        </div>
                      </td>

                      {/* Status pill */}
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

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/production/batches/${b.id}`}
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 opacity-0 transition-opacity group-hover:opacity-100 hover:underline"
                        >
                          View <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination — always visible when data exists */}
        {!q.isLoading && showPagination && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing{' '}
              <span className="font-semibold text-zinc-900">
                {(currentPage - 1) * filters.limit + 1}–
                {(currentPage - 1) * filters.limit + items.length}
              </span>{' '}
              of <span className="font-semibold text-zinc-900">{totalCount}</span>{' '}
              {totalCount === 1 ? 'batch' : 'batches'}
              {showPageNumbers && (
                <>
                  {' '}· page{' '}
                  <span className="font-semibold text-zinc-900">{currentPage}</span> of{' '}
                  <span className="font-semibold text-zinc-900">{totalPages}</span>
                </>
              )}
            </div>

            {showPageNumbers && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2"
                  disabled={currentPage <= 1}
                  onClick={() => gotoPage(currentPage - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>

                {pageNumbers.map((n, i) =>
                  n === '…' ? (
                    <span key={'e' + i} className="px-1 text-zinc-400">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => gotoPage(n)}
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
                  onClick={() => gotoPage(currentPage + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc:    { bg: 'bg-zinc-100 text-zinc-500',      val: 'text-zinc-900' },
    indigo:  { bg: 'bg-indigo-50 text-indigo-600',   val: 'text-indigo-700' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    violet:  { bg: 'bg-violet-50 text-violet-600',   val: 'text-violet-700' },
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
      <div className={'mt-2 truncate text-lg font-bold tabular-nums ' + t.val}>{value}</div>
    </div>
  );
}