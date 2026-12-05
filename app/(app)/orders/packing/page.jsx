'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  PackageSearch, Search, Clock3, IndianRupee, PackageOpen, ArrowUpRight, Calendar,
} from 'lucide-react';
import { ordersApi } from '@/lib/api';
import { Button } from '@/app/components/ui/button';

const rupees = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const ageDays = (d) => Math.floor((Date.now() - new Date(d).getTime()) / (1000 * 60 * 60 * 24));

const ageTone = (days) => {
  if (days <= 0) return { text: 'text-emerald-600', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', label: 'Today' };
  if (days === 1) return { text: 'text-emerald-600', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', label: '1 day' };
  if (days <= 3) return { text: 'text-amber-600', pill: 'bg-amber-50 text-amber-700 ring-amber-100', label: `${days} days` };
  return { text: 'text-red-600', pill: 'bg-red-50 text-red-700 ring-red-100', label: `${days} days` };
};

export default function PackingQueuePage() {
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: ['orders', { status: 'confirmed' }],
    queryFn: () => ordersApi.list({ status: 'confirmed', limit: 100 }),
  });
  const orders = q.data?.data?.items || [];

  const visible = useMemo(() => {
    if (!search.trim()) return orders;
    const s = search.toLowerCase();
    return orders.filter(
      (o) =>
        o.orderNo?.toLowerCase().includes(s) ||
        o.partyName?.toLowerCase().includes(s)
    );
  }, [orders, search]);

  const totalValue = visible.reduce((s, o) => s + (o.grandTotalPaise || 0), 0);
  const oldest = visible.reduce((m, o) => Math.max(m, ageDays(o.createdAt)), 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Fulfillment
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Packing Queue
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Confirmed orders ready for barcode scan & dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order or party…"
            className="w-44 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none sm:w-56"
          />
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryCard
          icon={<PackageOpen className="h-3.5 w-3.5" />}
          label="Orders Waiting"
          value={visible.length}
          tone="indigo"
        />
        <SummaryCard
          icon={<IndianRupee className="h-3.5 w-3.5" />}
          label="Total Value"
          value={rupees(totalValue)}
          tone="zinc"
        />
        <SummaryCard
          icon={<Clock3 className="h-3.5 w-3.5" />}
          label="Oldest Waiting"
          value={oldest > 0 ? `${oldest} days` : 'Today'}
          tone={oldest > 3 ? 'red' : oldest > 1 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Party</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 font-semibold">Waiting</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {q.isLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!q.isLoading && visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                        <PackageSearch className="h-6 w-6 text-emerald-500" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {search ? 'No matches' : 'All caught up!'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {search
                            ? `Nothing matches “${search}”.`
                            : 'No orders are waiting to be packed.'}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {!q.isLoading &&
                visible.map((o) => {
                  const days = ageDays(o.createdAt);
                  const tone = ageTone(days);
                  return (
                    <tr
                      key={o.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/orders/packing/${o.id}`}
                          className="inline-flex items-center gap-2 font-medium text-zinc-900 transition-colors hover:text-indigo-600"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                          {o.orderNo}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-zinc-700">{o.partyName || '—'}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Calendar className="h-3 w-3" />
                          {dateFmt(o.createdAt)}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            tone.pill
                          }
                        >
                          <Clock3 className="h-2.5 w-2.5" />
                          {tone.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                        {rupees(o.grandTotalPaise)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href={`/orders/packing/${o.id}`}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 border-indigo-200 text-indigo-600 transition-all group-hover:border-indigo-300 group-hover:bg-indigo-50"
                          >
                            Start Packing <ArrowUpRight className="h-3 w-3" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, tone }) {
  const tones = {
    indigo: { bg: 'bg-indigo-50 text-indigo-600', val: 'text-indigo-700' },
    zinc: { bg: 'bg-zinc-100 text-zinc-500', val: 'text-zinc-900' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    amber: { bg: 'bg-amber-50 text-amber-600', val: 'text-amber-600' },
    red: { bg: 'bg-red-50 text-red-600', val: 'text-red-600' },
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