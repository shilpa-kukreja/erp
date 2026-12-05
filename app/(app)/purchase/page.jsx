'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Plus, Search, ShoppingCart, Calendar, IndianRupee, ChevronLeft,
  ChevronRight, X, ArrowUpRight, FileText, FileEdit, CheckCircle2,
  Wallet, AlertCircle, Receipt, Clock3, TrendingUp,
} from 'lucide-react';
import { purchaseApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Button } from '@/app/components/ui/button';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'S';

const STATUS_META = {
  draft: {
    label: 'Draft', icon: FileEdit,
    pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200', dot: 'bg-zinc-400',
  },
  confirmed: {
    label: 'Confirmed', icon: CheckCircle2,
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled', icon: X,
    pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500',
  },
};
const statusMeta = (s) =>
  STATUS_META[s] || { label: s, icon: FileText, pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200', dot: 'bg-zinc-400' };

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'confirmed', label: 'Confirmed' },
];

export default function PurchaseListPage() {
  const { user } = useAuth();
  const canWrite = ['owner', 'store', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', status: '', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');

  const q = useQuery({
    queryKey: ['purchases', filters],
    queryFn: () => purchaseApi.list(filters),
  });
  const items = q.data?.data?.items || [];
  const pagination = q.data?.data?.pagination;

  const stats = useMemo(() => {
    const total = items.length;
    const totalValue = items.reduce((s, b) => s + (b.grandTotalPaise || 0), 0);
    const totalPaid = items.reduce((s, b) => s + (b.paidPaise || 0), 0);
    const totalBalance = items.reduce((s, b) => s + (b.balancePaise || 0), 0);
    return { total, totalValue, totalPaid, totalBalance };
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

  const onSearch = () =>
    setFilters((f) => ({ ...f, search: searchInput, page: 1 }));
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
            Procurement
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Purchase Bills
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Goods received from suppliers and their payment status.
          </p>
        </div>

        {canWrite && (
          <Link href="/purchase/new">
            <Button className="gap-1.5 bg-zinc-900 hover:bg-zinc-800">
              <Plus className="h-4 w-4" /> New Purchase
            </Button>
          </Link>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<ShoppingCart className="h-3.5 w-3.5" />}
          label="Bills"
          value={stats.total}
          tone="zinc"
        />
        <StatCard
          icon={<IndianRupee className="h-3.5 w-3.5" />}
          label="Page Value"
          value={rupees(stats.totalValue)}
          tone="indigo"
        />
        <StatCard
          icon={<Wallet className="h-3.5 w-3.5" />}
          label="Paid"
          value={rupees(stats.totalPaid)}
          tone="emerald"
        />
        <StatCard
          icon={<AlertCircle className="h-3.5 w-3.5" />}
          label="Outstanding"
          value={rupees(stats.totalBalance)}
          tone={stats.totalBalance > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search purchase no or bill no…"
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
              setFilters({ search: '', status: '', page: 1, limit: 20 });
            }}
            className="gap-1.5 text-zinc-600"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Status tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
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
                <th className="px-5 py-3 font-semibold">Purchase</th>
                <th className="px-5 py-3 font-semibold">Supplier</th>
                <th className="px-5 py-3 font-semibold">Bill No</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Paid</th>
                <th className="px-5 py-3 text-right font-semibold">Balance</th>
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
                        <div className="h-8 w-8 animate-pulse rounded-full bg-zinc-100" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-28 animate-pulse rounded bg-zinc-100" />
                          <div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!q.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Receipt className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching bills' : 'No purchase bills yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing filters or searching for something else.'
                            : 'Record your first purchase to get started.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && (
                        <Link href="/purchase/new" className="mt-2">
                          <Button size="sm" className="gap-1.5 bg-zinc-900 hover:bg-zinc-800">
                            <Plus className="h-3.5 w-3.5" /> New Purchase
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
                  const isPaid = (b.balancePaise || 0) <= 0;
                  const hasBalance = (b.balancePaise || 0) > 0;

                  return (
                    <tr
                      key={b.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/purchase/${b.id}`}
                          className="inline-flex items-center gap-2 font-semibold text-zinc-900 transition-colors hover:text-indigo-600"
                        >
                          <span className={'h-1.5 w-1.5 shrink-0 rounded-full ' + meta.dot} />
                          {b.purchaseNo}
                        </Link>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-[10px] font-bold text-white shadow-sm">
                            {initialsOf(b.supplierName)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-zinc-900">
                              {b.supplierName || '—'}
                            </div>
                            <div className="mt-0.5 text-[10px] capitalize text-zinc-500">
                              Supplier
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {b.billNo ? (
                          <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700">
                            {b.billNo}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          {dateFmt(b.billDate)}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                        {rupees(b.grandTotalPaise)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <span className="text-sm font-medium tabular-nums text-emerald-600">
                          {rupees(b.paidPaise)}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        {hasBalance ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-red-700 ring-1 ring-inset ring-red-100">
                            <AlertCircle className="h-3 w-3" />
                            {rupees(b.balancePaise)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-100">
                            <CheckCircle2 className="h-3 w-3" />
                            Paid
                          </span>
                        )}
                      </td>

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

                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/purchase/${b.id}`}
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

        {/* Pagination — always shown when there's data */}
        {!q.isLoading && showPagination && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing{' '}
              <span className="font-semibold text-zinc-900">
                {(currentPage - 1) * filters.limit + 1}–
                {(currentPage - 1) * filters.limit + items.length}
              </span>{' '}
              of <span className="font-semibold text-zinc-900">{totalCount}</span>{' '}
              {totalCount === 1 ? 'bill' : 'bills'}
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
      <div className={'mt-2 truncate text-lg font-bold tabular-nums ' + t.val}>{value}</div>
    </div>
  );
}