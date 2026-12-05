'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  AlertCircle, Wallet, TrendingUp, Users, ArrowUpRight, Search,
  X, IndianRupee, Clock3, CheckCircle2, Building2, ChevronRight,
  Calendar,
} from 'lucide-react';
import { supplierPaymentsApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Button } from '@/app/components/ui/button';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'S';

const BUCKETS = [
  { key: 'd30',     label: '0–30 days', color: 'emerald' },
  { key: 'd60',     label: '31–60 days', color: 'amber'   },
  { key: 'd90',     label: '61–90 days', color: 'orange'  },
  { key: 'over90',  label: '90+ days',   color: 'red'     },
];

const toneStyles = {
  emerald: { bar: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-100' },
  amber:   { bar: 'bg-amber-500',   text: 'text-amber-600',   bg: 'bg-amber-50',   ring: 'ring-amber-100'   },
  orange:  { bar: 'bg-orange-500',  text: 'text-orange-600',  bg: 'bg-orange-50',  ring: 'ring-orange-100'  },
  red:     { bar: 'bg-red-500',     text: 'text-red-600',     bg: 'bg-red-50',     ring: 'ring-red-100'     },
};

export default function PayablesPage() {
  const { user } = useAuth();
  const isAllowed = ['owner', 'office', 'store', 'dispatch'].includes(user?.role);
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: ['payables-aging'],
    queryFn: () => supplierPaymentsApi.aging(),
    enabled: isAllowed,
  });

  const report = q.data?.data?.report || [];

  const filtered = useMemo(() => {
    if (!search.trim()) return report;
    const s = search.toLowerCase();
    return report.filter((r) => r.supplierName?.toLowerCase().includes(s));
  }, [report, search]);

  const totalPayable = useMemo(
    () => report.reduce((sum, r) => sum + (r.total || 0), 0),
    [report]
  );

  // bucket totals
  const bucketTotals = useMemo(
    () =>
      BUCKETS.reduce((acc, b) => {
        acc[b.key] = report.reduce((s, r) => s + (r[b.key] || 0), 0);
        return acc;
      }, {}),
    [report]
  );

  // count overdue suppliers (> 0 in 90+ bucket)
  const overdueCount = report.filter((r) => (r.over90 || 0) > 0).length;
  const suppliersWithDues = report.filter((r) => (r.total || 0) > 0).length;

  if (!isAllowed) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Access denied</h2>
        <p className="text-sm text-zinc-500">
          You don&apos;t have permission to view payables.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Finance
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Supplier Payables
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Outstanding balances and aging across your suppliers.
          </p>
        </div>
      </div>

      {/* Outstanding hero banner */}
      {!q.isLoading && suppliersWithDues > 0 && (
        <div className="relative overflow-hidden rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-5 ring-1 ring-red-100">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow-md shadow-red-200">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-red-700">
                Total Outstanding Payables
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-red-900">
                {rupees(totalPayable)}
              </div>
              <div className="mt-0.5 text-xs text-red-700/80">
                Across {suppliersWithDues} {suppliersWithDues === 1 ? 'supplier' : 'suppliers'}
                {overdueCount > 0 && (
                  <>
                    {' '}· {overdueCount} with 90+ day dues
                  </>
                )}
              </div>
            </div>
            {overdueCount > 0 && (
              <div className="rounded-xl bg-white/70 px-3 py-2 ring-1 ring-inset ring-red-200">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-red-700">
                  90+ Days
                </div>
                <div className="mt-0.5 text-base font-bold tabular-nums text-red-700">
                  {rupees(bucketTotals.over90)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<Users className="h-3.5 w-3.5" />}
          label="Suppliers"
          value={report.length}
          tone="indigo"
        />
        <StatCard
          icon={<Wallet className="h-3.5 w-3.5" />}
          label="Outstanding"
          value={rupees(totalPayable)}
          tone={totalPayable > 0 ? 'red' : 'emerald'}
        />
        <StatCard
          icon={<Clock3 className="h-3.5 w-3.5" />}
          label="Overdue 90+"
          value={rupees(bucketTotals.over90)}
          tone={bucketTotals.over90 > 0 ? 'red' : 'emerald'}
        />
        <StatCard
          icon={<Building2 className="h-3.5 w-3.5" />}
          label="With Dues"
          value={suppliersWithDues}
          tone="zinc"
        />
      </div>

      {/* Aging buckets */}
      {report.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BUCKETS.map((b) => {
            const t = toneStyles[b.color];
            const val = bucketTotals[b.key] || 0;
            const pct = totalPayable > 0 ? Math.round((val / totalPayable) * 100) : 0;
            return (
              <div key={b.key} className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className={'h-1.5 w-1.5 rounded-full ' + t.bar} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {b.label}
                  </span>
                </div>
                <div className={'mt-2 truncate text-base font-bold tabular-nums ' + t.text}>
                  {rupees(val)}
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
                  <div className={'h-full rounded-full ' + t.bar} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search suppliers…"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
            Dues by Supplier
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <TrendingUp className="h-3.5 w-3.5" />
            Older buckets are hotter
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Supplier</th>
                {BUCKETS.map((b) => (
                  <th key={b.key} className="px-5 py-3 text-right font-semibold">
                    {b.label}
                  </th>
                ))}
                <th className="px-5 py-3 text-right font-semibold">Total Due</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {q.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 animate-pulse rounded-full bg-zinc-100" />
                        <div className="h-3 w-32 animate-pulse rounded bg-zinc-100" />
                      </div>
                    </td>
                    {BUCKETS.map((b) => (
                      <td key={b.key} className="px-5 py-4">
                        <div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" />
                      </td>
                    ))}
                    <td className="px-5 py-4">
                      <div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" />
                    </td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!q.isLoading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div
                        className={
                          'flex h-14 w-14 items-center justify-center rounded-full ' +
                          (search
                            ? 'bg-zinc-100'
                            : 'bg-emerald-50')
                        }
                      >
                        {search ? (
                          <Search className="h-6 w-6 text-zinc-400" />
                        ) : (
                          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {search
                            ? 'No matching suppliers'
                            : report.length === 0
                            ? 'All clear!'
                            : 'Nothing to show'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {search
                            ? `Nothing matches “${search}”.`
                            : 'No outstanding payables right now.'}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {!q.isLoading &&
                filtered.map((r) => {
                  const hasOverdue = (r.over90 || 0) > 0;
                  return (
                    <tr
                      key={r.supplierId}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/purchase?supplierId=${r.supplierId}`}
                          className="inline-flex items-center gap-3"
                        >
                          <div className="relative shrink-0">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-[10px] font-bold text-white shadow-sm">
                              {initialsOf(r.supplierName)}
                            </div>
                            {hasOverdue && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500" />
                            )}
                          </div>
                          <span className="text-sm font-semibold text-zinc-900 transition-colors group-hover:text-indigo-600">
                            {r.supplierName}
                          </span>
                        </Link>
                      </td>
                      {BUCKETS.map((b) => {
                        const v = r[b.key] || 0;
                        const t = toneStyles[b.color];
                        return (
                          <td key={b.key} className="px-5 py-3.5 text-right tabular-nums">
                            {v > 0 ? (
                              <span className={'font-medium ' + t.text}>{rupees(v)}</span>
                            ) : (
                              <span className="text-zinc-300">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-5 py-3.5 text-right font-bold tabular-nums text-zinc-900">
                        {rupees(r.total)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/purchase?supplierId=${r.supplierId}`}
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 opacity-0 transition-opacity group-hover:opacity-100 hover:underline"
                        >
                          View bills <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
            </tbody>

            {!q.isLoading && filtered.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-zinc-200 bg-zinc-50/60">
                  <td className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Total
                  </td>
                  {BUCKETS.map((b) => {
                    const t = toneStyles[b.color];
                    const v = bucketTotals[b.key] || 0;
                    return (
                      <td
                        key={b.key}
                        className={'px-5 py-3 text-right text-xs font-bold tabular-nums ' + (v > 0 ? t.text : 'text-zinc-300')}
                      >
                        {v > 0 ? rupees(v) : '—'}
                      </td>
                    );
                  })}
                  <td className="px-5 py-3 text-right text-sm font-bold tabular-nums text-zinc-900">
                    {rupees(totalPayable)}
                  </td>
                  <td className="px-5 py-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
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