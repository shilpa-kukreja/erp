'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Plus, Receipt, AlertCircle, ArrowUpRight, Banknote, Smartphone,
  Building2, FileText, Wallet, CreditCard, TrendingUp, Clock3,
} from 'lucide-react';
import { paymentsApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Button } from '@/app/components/ui/button';
import { RecordPaymentDialog } from '@/app/components/payments/RecordPaymentDialog';

const rupees = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const modeMeta = (mode) => {
  const m = (mode || '').toLowerCase();
  if (m.includes('cash')) return { icon: Banknote, label: 'Cash', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100' };
  if (m.includes('upi')) return { icon: Smartphone, label: 'UPI', pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100' };
  if (m.includes('bank') || m.includes('neft') || m.includes('rtgs') || m.includes('imps'))
    return { icon: Building2, label: 'Bank', pill: 'bg-violet-50 text-violet-700 ring-violet-100' };
  if (m.includes('cheque') || m.includes('check')) return { icon: FileText, label: 'Cheque', pill: 'bg-amber-50 text-amber-700 ring-amber-100' };
  if (m.includes('card')) return { icon: CreditCard, label: 'Card', pill: 'bg-sky-50 text-sky-700 ring-sky-100' };
  return { icon: Wallet, label: mode || 'Other', pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200' };
};

// Aging bucket colors — cool → hot
const BUCKETS = [
  { key: 'd30', label: '0–30 days', color: 'emerald' },
  { key: 'd60', label: '31–60 days', color: 'amber' },
  { key: 'd90', label: '61–90 days', color: 'orange' },
  { key: 'd90plus', label: '90+ days', color: 'red' },
];

const toneStyles = {
  emerald: { bar: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-100' },
  amber: { bar: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50', ring: 'ring-amber-100' },
  orange: { bar: 'bg-orange-500', text: 'text-orange-600', bg: 'bg-orange-50', ring: 'ring-orange-100' },
  red: { bar: 'bg-red-500', text: 'text-red-600', bg: 'bg-red-50', ring: 'ring-red-100' },
};

export default function PaymentsPage() {
  const { user } = useAuth();
  const canWrite = ['owner', 'office'].includes(user?.role);

  const [tab, setTab] = useState('payments');
  const [payDialogOpen, setPayDialogOpen] = useState(false);

  const paymentsQ = useQuery({
    queryKey: ['payments'],
    queryFn: () => paymentsApi.list(),
    enabled: tab === 'payments',
  });
  const agingQ = useQuery({
    queryKey: ['payments-aging'],
    queryFn: () => paymentsApi.aging(),
    enabled: tab === 'aging',
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const payments = paymentsQ.data?.data?.items || [];
  const aging = agingQ.data?.data || [];
  const totalReceivable = aging.reduce((sum, row) => sum + (row.total || 0), 0);

  // bucket totals for summary
  const bucketTotals = BUCKETS.reduce((acc, b) => {
    acc[b.key] = aging.reduce((s, r) => s + (r[b.key] || 0), 0);
    return acc;
  }, {});

  const TABS = [
    { value: 'payments', label: 'Payment History', count: payments.length },
    { value: 'aging', label: 'Receivables Aging', count: aging.length },
  ];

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
            Payments & Receivables
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Record customer payments and track outstanding dues.
          </p>
        </div>
        {canWrite && (
          <Button
            onClick={() => setPayDialogOpen(true)}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
              (tab === t.value
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
            }
          >
            {t.label}
            <span
              className={
                'rounded-full px-1.5 py-0.5 text-[9px] font-semibold ' +
                (tab === t.value ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500')
              }
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* ========== PAYMENTS TAB ========== */}
      {tab === 'payments' && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Payment No</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Party</th>
                  <th className="px-5 py-3 font-semibold">Mode</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {paymentsQ.isLoading &&
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-zinc-100 last:border-0">
                      <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="ml-auto h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    </tr>
                  ))}

                {!paymentsQ.isLoading && payments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-16">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                          <Receipt className="h-6 w-6 text-zinc-400" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-zinc-900">No payments yet</div>
                          <div className="mt-1 text-xs text-zinc-500">
                            Record a payment to get started.
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}

                {!paymentsQ.isLoading &&
                  payments.map((p) => {
                    const mm = modeMeta(p.mode);
                    const ModeIcon = mm.icon;
                    return (
                      <tr
                        key={p._id}
                        className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                      >
                        <td className="px-5 py-3.5 font-medium text-zinc-900">{p.paymentNo}</td>
                        <td className="px-5 py-3.5 text-xs text-zinc-500">{dateFmt(p.paidAt)}</td>
                        <td className="px-5 py-3.5 text-zinc-700">{p.partyId?.name || '—'}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={
                              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                              mm.pill
                            }
                          >
                            <ModeIcon className="h-3 w-3" />
                            {mm.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-emerald-600">
                          {rupees(p.amountPaise)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========== AGING TAB ========== */}
      {tab === 'aging' && (
        <div className="space-y-4">
          {/* Outstanding banner */}
          <div className="relative overflow-hidden rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-5 ring-1 ring-red-100">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow-md shadow-red-200">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-red-700">
                  Total Outstanding Receivables
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-red-900">
                  {rupees(totalReceivable)}
                </div>
                <div className="mt-0.5 text-xs text-red-700/80">
                  Across {aging.length} {aging.length === 1 ? 'party' : 'parties'} with pending dues
                </div>
              </div>
            </div>
          </div>

          {/* Aging buckets */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUCKETS.map((b) => {
              const t = toneStyles[b.color];
              const val = bucketTotals[b.key] || 0;
              const pct = totalReceivable > 0 ? Math.round((val / totalReceivable) * 100) : 0;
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

          {/* Aging table */}
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                Dues by Party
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
                    <th className="px-5 py-3 font-semibold">Party</th>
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
                  {agingQ.isLoading &&
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-zinc-100 last:border-0">
                        <td className="px-5 py-4"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /></td>
                        {BUCKETS.map((b) => (
                          <td key={b.key} className="px-5 py-4"><div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                        ))}
                        <td className="px-5 py-4"><div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                        <td className="px-5 py-4" />
                      </tr>
                    ))}

                  {!agingQ.isLoading && aging.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-16">
                        <div className="flex flex-col items-center gap-3 text-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                            <Clock3 className="h-6 w-6 text-emerald-500" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-zinc-900">All clear!</div>
                            <div className="mt-1 text-xs text-zinc-500">
                              No outstanding dues right now.
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!agingQ.isLoading &&
                    aging.map((row) => (
                      <tr
                        key={row.partyId}
                        className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                      >
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/payments/party/${row.partyId}`}
                            className="font-medium text-zinc-900 transition-colors hover:text-indigo-600"
                          >
                            {row.partyName}
                          </Link>
                        </td>
                        {BUCKETS.map((b) => {
                          const v = row[b.key] || 0;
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
                          {rupees(row.total)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/payments/party/${row.partyId}`}
                            className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 opacity-0 transition-opacity group-hover:opacity-100 hover:underline"
                          >
                            Ledger <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <RecordPaymentDialog open={payDialogOpen} onOpenChange={setPayDialogOpen} />
    </div>
  );
}