'use client';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ArrowUpRight, ReceiptText, IndianRupee,
  CheckCircle2, Clock3, XCircle, AlertTriangle, User,
} from 'lucide-react';
import { paymentsApi } from '@/lib/api';
import { Button } from '@/app/components/ui/button';

const rupees = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const statusMeta = (status) => {
  switch (status) {
    case 'paid':
      return { label: 'Paid', icon: CheckCircle2, pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500' };
    case 'partially_paid':
      return { label: 'Partial', icon: Clock3, pill: 'bg-amber-50 text-amber-700 ring-amber-100', dot: 'bg-amber-500' };
    case 'cancelled':
      return { label: 'Cancelled', icon: XCircle, pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500' };
    default:
      return { label: 'Issued', icon: Clock3, pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100', dot: 'bg-indigo-500' };
  }
};

const ageTone = (days) => {
  if (!days || days <= 0) return 'text-zinc-400';
  if (days <= 30) return 'text-emerald-600';
  if (days <= 60) return 'text-amber-600';
  if (days <= 90) return 'text-orange-600';
  return 'text-red-600 font-semibold';
};

export default function PartyLedgerPage() {
  const { id } = useParams();

  const q = useQuery({
    queryKey: ['party-ledger', id],
    queryFn: () => paymentsApi.partyLedger(id),
  });
  const data = q.data?.data;
  const party = data?.party;
  const invoices = data?.invoices || [];

  // derived totals
  const totalInvoiced = invoices.reduce((s, i) => s + (i.grandTotalPaise || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + (i.paidPaise || 0), 0);
  const totalDue = invoices.reduce((s, i) => s + (i.balancePaise || 0), 0);
  const overdue = invoices.filter((i) => i.balancePaise > 0 && i.ageDays > 30);
  const overdueAmt = overdue.reduce((s, i) => s + (i.balancePaise || 0), 0);
  const oldest = invoices.reduce((m, i) => Math.max(m, i.ageDays || 0), 0);

  const initials =
    party?.name?.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/payments">
            <Button variant="ghost" size="sm" className="gap-1.5 text-zinc-600">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="h-8 w-px bg-zinc-200" />
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
                {party?.name || 'Party'}
              </h1>
              <p className="flex items-center gap-1.5 truncate text-xs text-zinc-500">
                <User className="h-3 w-3" />
                <span className="capitalize">{party?.type || 'customer'}</span>
                <span>·</span>
                <span>Ledger</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<ReceiptText className="h-3.5 w-3.5" />}
          label="Total Invoiced"
          value={rupees(totalInvoiced)}
          tone="zinc"
        />
        <StatCard
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          label="Paid"
          value={rupees(totalPaid)}
          tone="emerald"
        />
        <StatCard
          icon={<IndianRupee className="h-3.5 w-3.5" />}
          label="Outstanding"
          value={rupees(totalDue)}
          tone="indigo"
        />
        <StatCard
          icon={<AlertTriangle className="h-3.5 w-3.5" />}
          label="Overdue >30d"
          value={rupees(overdueAmt)}
          tone="red"
        />
      </div>

      {/* Invoice ledger table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
            Invoice Ledger
          </div>
          <div className="text-xs text-zinc-500">
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''}
            {oldest > 0 && (
              <>
                {' '}· oldest due <span className={ageTone(oldest)}>{oldest}d</span>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Invoice</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Paid</th>
                <th className="px-5 py-3 text-right font-semibold">Balance</th>
                <th className="px-5 py-3 font-semibold">Age</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <ReceiptText className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">No invoices yet</div>
                        <div className="mt-1 text-xs text-zinc-500">
                          Invoices for this party will show up here.
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {invoices.map((inv) => {
                const meta = statusMeta(inv.status);
                const StatusIcon = meta.icon;
                const isPaid = inv.balancePaise <= 0;
                const pct = inv.grandTotalPaise > 0
                  ? Math.min(100, Math.round(((inv.paidPaise || 0) / inv.grandTotalPaise) * 100))
                  : 0;

                return (
                  <tr
                    key={inv.id}
                    className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="inline-flex items-center gap-2 font-medium text-zinc-900 transition-colors hover:text-indigo-600"
                      >
                        <span className={'h-1.5 w-1.5 shrink-0 rounded-full ' + meta.dot} />
                        {inv.invoiceNo}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-zinc-500">{dateFmt(inv.issuedAt)}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                      {rupees(inv.grandTotalPaise)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-emerald-600">
                      {rupees(inv.paidPaise)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={
                            'font-semibold tabular-nums ' +
                            (isPaid ? 'text-emerald-600' : 'text-zinc-900')
                          }
                        >
                          {rupees(inv.balancePaise)}
                        </span>
                        {inv.grandTotalPaise > 0 && (
                          <div className="h-1 w-16 overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className={
                                'h-full rounded-full transition-all ' +
                                (isPaid
                                  ? 'bg-emerald-500'
                                  : 'bg-gradient-to-r from-indigo-500 to-violet-500')
                              }
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {inv.balancePaise > 0 ? (
                        <span className={'text-xs font-medium tabular-nums ' + ageTone(inv.ageDays)}>
                          {inv.ageDays}d
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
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
                        href={`/invoices/${inv.id}`}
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
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc: 'bg-zinc-100 text-zinc-500',
    emerald: 'bg-emerald-50 text-emerald-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    red: 'bg-red-50 text-red-600',
  };
  const valueTones = {
    zinc: 'text-zinc-900',
    emerald: 'text-emerald-600',
    indigo: 'text-indigo-700',
    red: 'text-red-600',
  };
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={'flex h-6 w-6 items-center justify-center rounded-md ' + tones[tone]}>
          {icon}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          {label}
        </span>
      </div>
      <div className={'mt-2 truncate text-lg font-bold tabular-nums ' + valueTones[tone]}>
        {value}
      </div>
    </div>
  );
}