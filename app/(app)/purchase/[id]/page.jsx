'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft, CheckCircle2, Wallet, RotateCcw, FileEdit, FileText,
  Calendar, MapPin, User, Truck, ReceiptText, Package, AlertCircle,
  IndianRupee, Clock3, Hash, FileWarning, ArrowRight, ExternalLink,XCircle
} from 'lucide-react';
import { purchaseApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { RecordPaymentDialog } from '@/app/components/purchase/RecordPaymentDialog';
import { CreateReturnDialog } from '@/app/components/purchase/CreateReturnDialog';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—';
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
    label: 'Cancelled', icon: XCircle,
    pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500',
  },
};
const statusMeta = (s) =>
  STATUS_META[s] || { label: s, icon: FileText, pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200', dot: 'bg-zinc-400' };

export default function PurchaseDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  const canConfirm = ['owner', 'store', 'office'].includes(user?.role);
  const canPay = ['owner', 'office'].includes(user?.role);
  const canReturn = ['owner', 'office', 'store'].includes(user?.role);

  const q = useQuery({ queryKey: ['purchase', id], queryFn: () => purchaseApi.get(id) });
  const bill = q.data?.data?.bill;

  // unpaid bills for allocation dialog
  const supplierBillsQ = useQuery({
    queryKey: ['purchases', { supplierId: bill?.supplierId, status: 'confirmed' }],
    queryFn: () =>
      purchaseApi.list({ supplierId: bill.supplierId, status: 'confirmed', limit: 100 }),
    enabled: !!bill?.supplierId && paymentOpen,
  });
  const supplierUnpaidBills = (supplierBillsQ.data?.data?.items || []).filter(
    (b) => b.balancePaise > 0
  );

  const confirmMutation = useMutation({
    mutationFn: () => purchaseApi.confirm(id),
    onSuccess: () => {
      toast('Confirmed — stock updated', 'success');
      qc.invalidateQueries({ queryKey: ['purchase', id] });
      qc.invalidateQueries({ queryKey: ['purchases'] });
      qc.invalidateQueries({ queryKey: ['stock-balances'] });
      qc.invalidateQueries({ queryKey: ['stock-ledger'] });
      setConfirmOpen(false);
    },
    onError: (e) => toast(e.message || 'Confirm failed', 'error'),
  });

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
          <FileWarning className="h-6 w-6 text-zinc-400" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Purchase bill not found</h2>
        <p className="text-sm text-zinc-500">
          This bill may have been removed or the link is invalid.
        </p>
        <Link href="/purchase">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to purchases
          </Button>
        </Link>
      </div>
    );
  }

  const meta = statusMeta(bill.status);
  const StatusIcon = meta.icon;

  const total = bill.grandTotalPaise || 0;
  const paid = bill.paidPaise || 0;
  const due = Math.max(0, bill.balancePaise ?? total - paid);
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const isPaid = total > 0 && due === 0;
  const isDraft = bill.status === 'draft';

  // simple timeline steps
  const steps = [
    { key: 'created', label: 'Created', done: true, icon: FileEdit },
    { key: 'confirmed', label: 'Received', done: bill.status === 'confirmed', icon: CheckCircle2 },
    { key: 'paid', label: 'Paid', done: isPaid, icon: Wallet },
  ];

  const hasAction = (isDraft && canConfirm) || (!isDraft && (canPay || canReturn));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/purchase">
          <Button variant="ghost" size="sm" className="gap-1.5 text-zinc-600">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
        <div className="h-8 w-px bg-zinc-200" />
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
                {bill.purchaseNo}
              </h1>
              <span
                className={
                  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                  meta.pill
                }
              >
                <StatusIcon className="h-3 w-3" />
                {meta.label}
              </span>
            </div>
            <p className="truncate text-xs text-zinc-500">
              {bill.supplierName} · Bill {bill.billNo} · {rupees(total)}
            </p>
          </div>
        </div>
      </div>

      {/* ============ TIMELINE ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-1">
          {steps.map((step, idx) => {
            const StepIcon = step.icon;
            const isActive = !step.done && steps.findIndex((s) => !s.done) === idx;
            return (
              <div key={step.key} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={
                      'flex h-8 w-8 items-center justify-center rounded-full transition-all ' +
                      (step.done
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : isActive
                        ? 'bg-zinc-900 text-white shadow-md ring-4 ring-zinc-100'
                        : 'bg-zinc-100 text-zinc-400')
                    }
                  >
                    {step.done ? <CheckCircle2 className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
                  </div>
                  <span
                    className={
                      'text-[10px] font-medium uppercase tracking-wider ' +
                      (isActive
                        ? 'text-zinc-900'
                        : step.done
                        ? 'text-emerald-600'
                        : 'text-zinc-400')
                    }
                  >
                    {step.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className="mx-1 h-0.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={
                        'h-full rounded-full transition-all ' +
                        (step.done ? 'w-full bg-emerald-500' : 'w-0')
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ============ PAYMENT SUMMARY ============ */}
      {!isDraft && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-6">
            <PaymentDonut paid={paid} total={total} />

            <div className="flex flex-1 flex-wrap items-center justify-between gap-6">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {isPaid ? 'Paid In Full' : 'Amount Due'}
                </div>
                <div
                  className={
                    'mt-1 text-2xl font-bold tabular-nums ' +
                    (isPaid ? 'text-emerald-600' : 'text-zinc-900')
                  }
                >
                  {rupees(isPaid ? 0 : due)}
                </div>
                <div className="mt-1 text-xs text-zinc-500">
                  {rupees(paid)} paid of {rupees(total)}
                </div>
              </div>

              <div className="flex gap-6">
                <StatBlock
                  icon={<IndianRupee className="h-3.5 w-3.5" />}
                  label="Total"
                  value={rupees(total)}
                />
                <StatBlock
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  label="Paid"
                  value={rupees(paid)}
                  tone="emerald"
                />
                <StatBlock
                  icon={<Calendar className="h-3.5 w-3.5" />}
                  label="Due Date"
                  value={dateFmt(bill.dueDate)}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-100">
            <div
              className={
                'h-full rounded-full transition-all duration-500 ' +
                (isPaid
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500')
              }
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* ============ META CARDS ============ */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetaCard
          icon={<User className="h-3.5 w-3.5" />}
          label="Supplier"
          value={bill.supplierName || '—'}
          subtitle={bill.supplierGstin ? `GSTIN ${bill.supplierGstin}` : 'Supplier'}
          avatar={initialsOf(bill.supplierName)}
          avatarTone="bg-gradient-to-br from-sky-500 to-blue-600"
        />
        <MetaCard
          icon={<MapPin className="h-3.5 w-3.5" />}
          label="Godown"
          value={bill.godownName || '—'}
          subtitle="Stock received here"
        />
        <MetaCard
          icon={<Calendar className="h-3.5 w-3.5" />}
          label="Bill Date"
          value={dateFmt(bill.billDate)}
          subtitle={bill.dueDate ? `Due ${dateFmt(bill.dueDate)}` : 'No due date set'}
          subtitleIcon={<Clock3 className="h-3 w-3" />}
        />
      </div>

      {/* ============ ACTION BAR ============ */}
      {hasAction && (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
          {bill.status === 'confirmed' && bill.balancePaise > 0 && canPay && (
            <Button
              variant="outline"
              onClick={() => setPaymentOpen(true)}
              className="gap-1.5"
            >
              <Wallet className="h-4 w-4" /> Record Payment
            </Button>
          )}
          {bill.status === 'confirmed' && canReturn && (
            <Button
              variant="outline"
              onClick={() => setReturnOpen(true)}
              className="gap-1.5"
            >
              <RotateCcw className="h-4 w-4" /> Return Items
            </Button>
          )}
          {isDraft && canConfirm && (
            <Button
              onClick={() => setConfirmOpen(true)}
              className="gap-1.5 bg-emerald-600 shadow-md shadow-emerald-200 hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" /> Confirm & Receive
            </Button>
          )}
        </div>
      )}

      {/* ============ ITEMS TABLE ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-indigo-600" />
            <span className="text-sm font-semibold text-zinc-900">Bill Items</span>
          </div>
          <div className="text-xs text-zinc-500">
            {bill.items.length} {bill.items.length === 1 ? 'line' : 'lines'}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 text-right font-semibold">Qty</th>
                <th className="px-5 py-3 text-right font-semibold">Rate</th>
                <th className="px-5 py-3 text-right font-semibold">GST</th>
                <th className="px-5 py-3 text-right font-semibold">Subtotal</th>
                <th className="px-5 py-3 text-right font-semibold">Tax</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((i, idx) => (
                <tr
                  key={idx}
                  className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                        {initialsOf(i.productName)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-900">
                          {i.productName}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                          {i.productSku}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {i.qty}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.ratePaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-600">
                      {i.taxRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.lineSubtotalPaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-500">
                    {rupees(i.lineTaxPaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                    {rupees(i.lineTotalPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============ TOTALS + NOTES ============ */}
      <div className="grid gap-4 sm:grid-cols-2">
        {bill.notes ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <FileText className="h-3 w-3" />
              Notes
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
              {bill.notes}
            </p>
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span className="tabular-nums text-zinc-900">{rupees(bill.subTotalPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Tax</span>
              <span className="tabular-nums text-zinc-900">{rupees(bill.taxPaise)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 px-3 py-3 ring-1 ring-inset ring-indigo-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Grand Total
              </span>
              <span className="text-lg font-bold tabular-nums text-indigo-700">
                {rupees(bill.grandTotalPaise)}
              </span>
            </div>

            {!isDraft && (
              <>
                <div className="flex justify-between pt-1">
                  <span className="text-zinc-500">Paid</span>
                  <span className="font-medium tabular-nums text-emerald-600">
                    {rupees(bill.paidPaise)}
                  </span>
                </div>
                <div
                  className={
                    'flex items-center justify-between rounded-xl px-3 py-2.5 ring-1 ring-inset ' +
                    (isPaid
                      ? 'bg-emerald-50 ring-emerald-100'
                      : 'bg-red-50 ring-red-100')
                  }
                >
                  <span
                    className={
                      'text-xs font-semibold uppercase tracking-wider ' +
                      (isPaid ? 'text-emerald-700' : 'text-red-700')
                    }
                  >
                    {isPaid ? 'Paid in full' : 'Balance due'}
                  </span>
                  <span
                    className={
                      'text-lg font-bold tabular-nums ' +
                      (isPaid ? 'text-emerald-700' : 'text-red-700')
                    }
                  >
                    {rupees(isPaid ? 0 : due)}
                  </span>
                </div>
              </>
            )}

            {isDraft && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 ring-1 ring-inset ring-amber-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="text-xs text-amber-800">
                  <div className="font-semibold">Draft — not yet received</div>
                  <div className="mt-0.5 text-amber-700/80">
                    Stock will increase when you confirm this bill.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============ DIALOGS ============ */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm & Receive Stock?"
        description="This will add all items to the selected godown's stock and create ledger entries. Cannot be undone."
        confirmText="Confirm & Receive"
        onConfirm={() => confirmMutation.mutate()}
        loading={confirmMutation.isPending}
      />

      <RecordPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        bill={bill}
        supplierBills={supplierUnpaidBills}
      />

      <CreateReturnDialog
        open={returnOpen}
        onOpenChange={setReturnOpen}
        bill={bill}
      />
    </div>
  );
}

function PaymentDonut({ paid, total, size = 76 }) {
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const color = pct >= 100 ? '#10b981' : pct > 0 ? '#f59e0b' : '#6366f1';

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f4f4f5" strokeWidth="8" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-bold tabular-nums text-zinc-900">{pct}%</span>
        <span className="text-[9px] font-medium uppercase tracking-wider text-zinc-400">
          paid
        </span>
      </div>
    </div>
  );
}

function StatBlock({ icon, label, value, tone }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        <span className={tone === 'emerald' ? 'text-emerald-500' : 'text-zinc-400'}>
          {icon}
        </span>
        {label}
      </div>
      <div
        className={
          'mt-1 text-sm font-semibold tabular-nums ' +
          (tone === 'emerald' ? 'text-emerald-600' : 'text-zinc-900')
        }
      >
        {value}
      </div>
    </div>
  );
}

function MetaCard({ icon, label, value, subtitle, avatar, avatarTone, subtitleIcon }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-500">
          {icon}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          {label}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2.5">
        {avatar && (
          <div
            className={
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm ' +
              (avatarTone || 'bg-gradient-to-br from-indigo-500 to-violet-600')
            }
          >
            {avatar}
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-zinc-900">{value}</div>
          {subtitle && (
            <div className="mt-0.5 inline-flex items-center gap-1 truncate text-[10px] text-zinc-500">
              {subtitleIcon}
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}