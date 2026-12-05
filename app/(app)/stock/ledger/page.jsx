'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search, X, Filter, Calendar, ArrowUpRight, ArrowDownRight,
  ArrowRight, ShoppingCart, ShoppingBag, Factory, RotateCcw,
  SlidersHorizontal, ArrowDownLeft, Flag, FileText, ChevronLeft,
  ChevronRight, TrendingUp, TrendingDown, Clock3,
} from 'lucide-react';
import { stockApi } from '@/lib/api';
import { Button } from '@/app/components/ui/button';

const REASONS = [
  'opening', 'purchase', 'production-in', 'production-out',
  'sale', 'sale-return', 'adjustment', 'transfer-in', 'transfer-out',
];

const REASON_META = {
  opening:          { label: 'Opening',       icon: Flag,              pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200',       direction: 'in' },
  purchase:         { label: 'Purchase',      icon: ShoppingCart,      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', direction: 'in' },
  'production-in':  { label: 'Production In', icon: Factory,           pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', direction: 'in' },
  'production-out': { label: 'Production Out',icon: Factory,           pill: 'bg-orange-50 text-orange-700 ring-orange-100',   direction: 'out' },
  sale:             { label: 'Sale',          icon: ShoppingBag,       pill: 'bg-sky-50 text-sky-700 ring-sky-100',            direction: 'out' },
  'sale-return':    { label: 'Sale Return',   icon: RotateCcw,         pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', direction: 'in' },
  adjustment:       { label: 'Adjustment',    icon: SlidersHorizontal, pill: 'bg-violet-50 text-violet-700 ring-violet-100',   direction: 'both' },
  'transfer-in':    { label: 'Transfer In',   icon: ArrowDownLeft,     pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', direction: 'in' },
  'transfer-out':   { label: 'Transfer Out',  icon: ArrowUpRight,      pill: 'bg-orange-50 text-orange-700 ring-orange-100',   direction: 'out' },
};

const reasonMeta = (r) =>
  REASON_META[r] || {
    label: r,
    icon: FileText,
    pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
    direction: 'in',
  };

const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });

const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

const relTime = (d) => {
  if (!d) return '—';
  const ms = Date.now() - new Date(d).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const fullTime = (d) =>
  new Date(d).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

export default function LedgerPage() {
  const [filters, setFilters] = useState({ reason: '', from: '', to: '', page: 1, limit: 10 });
  const [searchInput, setSearchInput] = useState('');

  const q = useQuery({
    queryKey: ['stock-ledger', filters],
    queryFn: () => stockApi.listLedger(filters),
  });
  const items = q.data?.data?.items || [];
  const pagination = q.data?.data?.pagination;

  // client-side search on the current page
  const visible = useMemo(() => {
    if (!searchInput.trim()) return items;
    const s = searchInput.toLowerCase();
    return items.filter(
      (l) =>
        l.productName?.toLowerCase().includes(s) ||
        l.productSku?.toLowerCase().includes(s) ||
        l.godownName?.toLowerCase().includes(s)
    );
  }, [items, searchInput]);

  // aggregate stats for the current page
  const stats = useMemo(() => {
    const totalIn = items.filter((l) => l.qtyChange > 0).reduce((sum, l) => sum + l.qtyChange, 0);
    const totalOut = items.filter((l) => l.qtyChange < 0).reduce((sum, l) => sum + Math.abs(l.qtyChange), 0);
    const reasons = new Set(items.map((l) => l.reason)).size;
    return { totalIn, totalOut, reasons, count: items.length };
  }, [items]);

  const hasFilters = filters.reason || filters.from || filters.to || searchInput;

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ reason: '', from: '', to: '', page: 1, limit: 50 });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Inventory
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Stock Ledger
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Immutable log of every stock movement across your godowns.
          </p>
        </div>
        {hasFilters && (
          <Button variant="outline" onClick={clearFilters} className="gap-1.5">
            <X className="h-3.5 w-3.5" /> Clear filters
          </Button>
        )}
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<FileText className="h-3.5 w-3.5" />}
          label="Entries"
          value={stats.count}
          tone="zinc"
        />
        <StatCard
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          label="Total In"
          value={'+' + fmt(stats.totalIn)}
          tone="emerald"
        />
        <StatCard
          icon={<TrendingDown className="h-3.5 w-3.5" />}
          label="Total Out"
          value={'−' + fmt(stats.totalOut)}
          tone="orange"
        />
        <StatCard
          icon={<Filter className="h-3.5 w-3.5" />}
          label="Reasons"
          value={stats.reasons}
          tone="indigo"
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search this page — product, SKU or godown…"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Reason select */}
        <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm">
          <Filter className="h-3.5 w-3.5 text-zinc-400" />
          <select
            value={filters.reason}
            onChange={(e) => setFilters((f) => ({ ...f, reason: e.target.value, page: 1 }))}
            className="cursor-pointer bg-transparent text-sm text-zinc-900 focus:outline-none"
          >
            <option value="">All reasons</option>
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {reasonMeta(r).label}
              </option>
            ))}
          </select>
        </div>

        {/* Date range */}
        <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))}
            className="bg-transparent text-xs text-zinc-700 focus:outline-none"
          />
          <ArrowRight className="h-3 w-3 shrink-0 text-zinc-400" />
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))}
            className="bg-transparent text-xs text-zinc-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">When</th>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Godown</th>
                <th className="px-5 py-3 text-right font-semibold">Change</th>
                <th className="px-5 py-3 text-right font-semibold">Flow</th>
                <th className="px-5 py-3 font-semibold">Reason</th>
                <th className="px-5 py-3 font-semibold">Reference</th>
                <th className="px-5 py-3 font-semibold">By</th>
              </tr>
            </thead>
            <tbody>
              {q.isLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4">
                      <div className="space-y-1.5">
                        <div className="h-3 w-32 animate-pulse rounded bg-zinc-100" />
                        <div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-24 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-24 animate-pulse rounded bg-zinc-100" /></td>
                  </tr>
                ))}

              {!q.isLoading && visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <FileText className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching entries' : 'No movements yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try adjusting the filters or clearing them.'
                            : 'Stock changes will appear here as they happen.'}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {!q.isLoading &&
                visible.map((l) => {
                  const meta = reasonMeta(l.reason);
                  const ReasonIcon = meta.icon;
                  const positive = l.qtyChange > 0;
                  const ChangeIcon = positive ? ArrowUpRight : ArrowDownRight;

                  return (
                    <tr
                      key={l.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* When */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                          <Clock3 className="h-3 w-3 text-zinc-400" />
                          {relTime(l.createdAt)}
                        </div>
                        <div className="mt-0.5 text-[10px] tabular-nums text-zinc-400">
                          {fullTime(l.createdAt)}
                        </div>
                      </td>

                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-zinc-900">
                            {l.productName || '—'}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                            {l.productSku || '—'}
                          </div>
                        </div>
                      </td>

                      {/* Godown */}
                      <td className="px-5 py-3.5">
                        <span className="text-xs text-zinc-600">{l.godownName || '—'}</span>
                      </td>

                      {/* Change */}
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ' +
                            (positive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-orange-50 text-orange-700 ring-orange-100')
                          }
                        >
                          <ChangeIcon className="h-3 w-3" />
                          {positive ? '+' : ''}
                          {fmt(l.qtyChange)}
                        </span>
                      </td>

                      {/* Flow: before → after */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5 text-xs tabular-nums">
                          <span className="text-zinc-400">{fmt(l.qtyBefore)}</span>
                          <ArrowRight className="h-3 w-3 text-zinc-300" />
                          <span
                            className={
                              'font-semibold ' +
                              (positive ? 'text-emerald-700' : 'text-orange-700')
                            }
                          >
                            {fmt(l.qtyAfter)}
                          </span>
                        </div>
                      </td>

                      {/* Reason */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            meta.pill
                          }
                        >
                          <ReasonIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </td>

                      {/* Reference */}
                      <td className="px-5 py-3.5">
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                            {l.refType || '—'}
                          </div>
                          {l.refId && (
                            <div className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
                              #{l.refId.slice(-8)}
                            </div>
                          )}
                          {l.note && (
                            <div
                              className="max-w-[180px] truncate text-[10px] italic text-zinc-400"
                              title={l.note}
                            >
                              {l.note}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* By */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[9px] font-bold text-zinc-600 ring-1 ring-zinc-200">
                            {initialsOf(l.userName)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-zinc-900">
                              {l.userName || '—'}
                            </div>
                            <div className="text-[10px] capitalize text-zinc-500">
                              {l.userRole || ''}
                            </div>
                          </div>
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
              <span className="font-semibold text-zinc-900">{pagination.total}</span> entries
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 px-2"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 px-2"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc:    { bg: 'bg-zinc-100 text-zinc-500',    val: 'text-zinc-900' },
    indigo:  { bg: 'bg-indigo-50 text-indigo-600', val: 'text-indigo-700' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    orange:  { bg: 'bg-orange-50 text-orange-600', val: 'text-orange-600' },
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