'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle2, Package, Truck, Check, XCircle, ReceiptText,
  ScanBarcode, FileEdit, Clock3, Calendar, MapPin, User, ExternalLink,
  FileWarning, FileText, Navigation, Phone,
} from 'lucide-react';
import { ordersApi, invoicesApi, shiprocketApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

const STATUS_META = {
  draft: {
    label: 'Draft', icon: FileEdit,
    pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200', dot: 'bg-zinc-400',
  },
  confirmed: {
    label: 'Confirmed', icon: Clock3,
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100', dot: 'bg-indigo-500',
  },
  packed: {
    label: 'Packed', icon: Package,
    pill: 'bg-violet-50 text-violet-700 ring-violet-100', dot: 'bg-violet-500',
  },
  dispatched: {
    label: 'Dispatched', icon: Truck,
    pill: 'bg-sky-50 text-sky-700 ring-sky-100', dot: 'bg-sky-500',
  },
  delivered: {
    label: 'Delivered', icon: CheckCircle2,
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled', icon: XCircle,
    pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500',
  },
};
const statusMeta = (s) => STATUS_META[s] || STATUS_META.draft;

const STEPS = ['draft', 'confirmed', 'packed', 'dispatched', 'delivered'];
const STEP_INDEX = STEPS.reduce((acc, s, i) => ({ ...acc, [s]: i }), {});

const PARTY_AVATAR = {
  customer: 'bg-gradient-to-br from-indigo-500 to-violet-600',
  dealer: 'bg-gradient-to-br from-amber-500 to-orange-600',
  distributor: 'bg-gradient-to-br from-emerald-500 to-teal-600',
  supplier: 'bg-gradient-to-br from-sky-500 to-blue-600',
};
const partyAvatar = (t) =>
  PARTY_AVATAR[t] || 'bg-gradient-to-br from-zinc-500 to-zinc-600';

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const canWrite = ['owner', 'office'].includes(user?.role);
  const canDispatch = ['owner', 'office', 'dispatch'].includes(user?.role);

  const [actionModal, setActionModal] = useState({
    type: null, title: '', desc: '', variant: 'default',
  });

  const q = useQuery({ queryKey: ['order', id], queryFn: () => ordersApi.get(id) });
  const order = q.data?.data?.order;

  const actionMut = useMutation({
    mutationFn: (type) => ordersApi[type](id),
    onSuccess: (_, type) => {
      toast(`Order ${type}ed successfully`, 'success');
      qc.invalidateQueries({ queryKey: ['order', id] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['stock-balances'] });
      setActionModal({ type: null });
    },
    onError: (e) => toast(e.message || 'Action failed', 'error'),
  });

  const invoiceMut = useMutation({
    mutationFn: () => invoicesApi.create({ orderId: id }),
    onSuccess: (res) => {
      toast('Invoice generated!', 'success');
      router.push(`/invoices/${res.data.invoice._id}`);
    },
    onError: (e) => toast(e.message || 'Invoice failed', 'error'),
  });

  const shipMut = useMutation({
    mutationFn: () => shiprocketApi.createShipment(id),
    onSuccess: () => {
      toast('AWB Generated successfully!', 'success');
      qc.invalidateQueries({ queryKey: ['order', id] });
    },
    onError: (e) => toast(e.message || 'Shiprocket failed', 'error'),
  });

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
          <FileWarning className="h-6 w-6 text-zinc-400" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Order not found</h2>
        <p className="text-sm text-zinc-500">
          This order may have been removed or the link is invalid.
        </p>
        <Link href="/orders">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to orders
          </Button>
        </Link>
      </div>
    );
  }

  const meta = statusMeta(order.status);
  const StatusIcon = meta.icon;
  const currentStep = STEP_INDEX[order.status] ?? -1;
  const isCancelled = order.status === 'cancelled';
  const awb = order.dispatchMeta?.courier?.awb;
  const totalItems = order.items?.reduce((s, i) => s + i.qty, 0) || 0;

  const triggerAction = (type) => {
    let title = '', desc = '', variant = 'default';
    if (type === 'confirm') {
      title = 'Confirm Order?';
      desc = 'This will reserve stock in the selected godown. Cannot be undone.';
    }
    if (type === 'pack') {
      title = 'Quick Pack?';
      desc = 'This will mark the order as packed without scanning barcodes.';
    }
    if (type === 'dispatch') {
      title = 'Dispatch Order?';
      desc = 'This will permanently deduct physical stock from the godown.';
    }
    if (type === 'deliver') {
      title = 'Mark Delivered?';
      desc = 'Order reached the customer.';
    }
    if (type === 'cancel') {
      title = 'Cancel Order?';
      desc = 'If confirmed, reserved stock will be released.';
      variant = 'destructive';
    }
    setActionModal({ type, title, desc, variant });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/orders">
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
                {order.orderNo}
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
              {order.partyName} · {totalItems} {totalItems === 1 ? 'item' : 'items'} ·{' '}
              {rupees(order.grandTotalPaise)}
            </p>
          </div>
        </div>
      </div>

      {/* ============ STATUS TIMELINE ============ */}
      {!isCancelled && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Order Progress
            </div>
            <div className="text-[10px] tabular-nums text-zinc-400">
              Step {currentStep + 1} of {STEPS.length}
            </div>
          </div>
          <div className="flex items-center justify-between gap-1">
            {STEPS.map((step, idx) => {
              const stepMeta = statusMeta(step);
              const StepIcon = stepMeta.icon;
              const isDone = idx < currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={
                        'flex h-8 w-8 items-center justify-center rounded-full transition-all ' +
                        (isDone
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : isCurrent
                          ? 'bg-zinc-900 text-white shadow-md ring-4 ring-zinc-100'
                          : 'bg-zinc-100 text-zinc-400')
                      }
                    >
                      {isDone ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <StepIcon className="h-4 w-4" />
                      )}
                    </div>
                    <span
                      className={
                        'text-[10px] font-medium uppercase tracking-wider ' +
                        (isCurrent
                          ? 'text-zinc-900'
                          : isDone
                          ? 'text-emerald-600'
                          : 'text-zinc-400')
                      }
                    >
                      {stepMeta.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className="mx-1 h-0.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className={
                          'h-full rounded-full transition-all ' +
                          (isDone ? 'w-full bg-emerald-500' : 'w-0')
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isCancelled && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-4 ring-1 ring-red-100">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500 text-white shadow-sm shadow-red-200">
            <XCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-red-900">This order was cancelled</div>
            <div className="mt-0.5 text-xs text-red-700/80">
              Reserved stock (if any) has been released. No further actions are available.
            </div>
          </div>
        </div>
      )}

      {/* ============ META CARDS ============ */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetaCard
          icon={<User className="h-3.5 w-3.5" />}
          label="Party"
          value={order.partyName}
          subtitle={order.partyType}
          avatar={initialsOf(order.partyName)}
          avatarTone={partyAvatar(order.partyType)}
        />
        <MetaCard
          icon={<MapPin className="h-3.5 w-3.5" />}
          label="Godown"
          value={order.godownName || '—'}
          subtitle="Dispatch from"
        />
        <MetaCard
          icon={<Phone className="h-3.5 w-3.5" />}
          label="Contact"
          value={order.partyPhone || '—'}
          subtitle={dateFmt(order.createdAt)}
          subtitleIcon={<Calendar className="h-3 w-3" />}
        />
      </div>

      {/* ============ SHIPMENT BANNER ============ */}
      {awb && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-teal-50 p-5 shadow-sm ring-1 ring-emerald-100">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm shadow-emerald-200">
                <Navigation className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  Shipment Active
                </div>
                <div className="mt-0.5 text-sm font-semibold text-emerald-900">
                  {order.dispatchMeta?.courier?.provider || 'Courier'}
                </div>
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-1 font-mono text-xs font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                  AWB {awb}
                </div>
              </div>
            </div>
            {order.dispatchMeta?.courier?.trackingUrl && (
              <a
                href={order.dispatchMeta.courier.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-inset ring-emerald-200 transition-all hover:bg-emerald-50"
              >
                Track <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* ============ ACTION BAR ============ */}
      <div className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
        {order.status === 'draft' && canWrite && (
          <>
            <Button variant="outline" onClick={() => triggerAction('cancel')} className="gap-1.5">
              <XCircle className="h-4 w-4" /> Cancel
            </Button>
            <Button
              onClick={() => triggerAction('confirm')}
              className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
            >
              <CheckCircle2 className="h-4 w-4" /> Confirm Order
            </Button>
          </>
        )}

        {order.status === 'confirmed' && canDispatch && (
          <>
            <Button variant="outline" onClick={() => triggerAction('cancel')} className="gap-1.5">
              <XCircle className="h-4 w-4" /> Cancel
            </Button>
            <Button variant="outline" onClick={() => triggerAction('pack')} className="gap-1.5">
              <Package className="h-4 w-4" /> Quick Pack
            </Button>
            <Link href={`/orders/packing/${id}`}>
              <Button className="gap-1.5 bg-indigo-600 shadow-md shadow-indigo-200 hover:bg-indigo-700">
                <ScanBarcode className="h-4 w-4" /> Scan & Pack
              </Button>
            </Link>
          </>
        )}

        {order.status === 'packed' && canDispatch && (
          <>
            <Button variant="outline" onClick={() => triggerAction('cancel')} className="gap-1.5">
              <XCircle className="h-4 w-4" /> Cancel
            </Button>
            <Button
              variant="outline"
              onClick={() => shipMut.mutate()}
              disabled={shipMut.isPending || !!awb}
              className="gap-1.5"
            >
              {awb ? (
                <>
                  <Check className="h-4 w-4" /> AWB Generated
                </>
              ) : shipMut.isPending ? (
                'Generating…'
              ) : (
                <>
                  <Truck className="h-4 w-4" /> Generate AWB
                </>
              )}
            </Button>
            <Button
              onClick={() => triggerAction('dispatch')}
              className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
            >
              <Truck className="h-4 w-4" /> Dispatch
            </Button>
          </>
        )}

        {order.status === 'dispatched' && canWrite && (
          <Button
            onClick={() => triggerAction('deliver')}
            className="gap-1.5 bg-emerald-600 shadow-md shadow-emerald-200 hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" /> Mark Delivered
          </Button>
        )}

        {['confirmed', 'packed', 'dispatched', 'delivered'].includes(order.status) && canWrite && (
          <Button
            variant="outline"
            onClick={() => invoiceMut.mutate()}
            disabled={invoiceMut.isPending}
            className="gap-1.5"
          >
            <ReceiptText className="h-4 w-4" />
            {invoiceMut.isPending ? 'Generating…' : 'Generate Invoice'}
          </Button>
        )}

        {isCancelled && (
          <span className="text-xs text-zinc-400">No actions available</span>
        )}
      </div>

      {/* ============ ITEMS TABLE ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-zinc-500" />
            <span className="text-sm font-semibold text-zinc-900">Order Items</span>
          </div>
          <span className="text-xs text-zinc-500">
            {order.items.length} {order.items.length === 1 ? 'line' : 'lines'} ·{' '}
            {totalItems} units
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 text-right font-semibold">Qty</th>
                <th className="px-5 py-3 text-right font-semibold">Rate</th>
                <th className="px-5 py-3 text-right font-semibold">Tax</th>
                <th className="px-5 py-3 text-right font-semibold">Subtotal</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i, idx) => (
                <tr
                  key={idx}
                  className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                        {initialsOf(i.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-900">
                          {i.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                          {i.sku}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    <span className="font-medium">{i.qty}</span>
                    <span className="ml-1 text-[10px] text-zinc-400">{i.unitSymbol}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.unitPricePaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-600">
                      {i.taxRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.lineSubtotalPaise)}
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
        {order.notes ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <FileText className="h-3 w-3" />
              Notes
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
              {order.notes}
            </p>
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span className="tabular-nums text-zinc-900">
                {rupees(order.subTotalPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Tax</span>
              <span className="tabular-nums text-zinc-900">
                {rupees(order.taxPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 px-3 py-3 ring-1 ring-indigo-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Grand Total
              </span>
              <span className="text-lg font-bold tabular-nums text-indigo-700">
                {rupees(order.grandTotalPaise)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!actionModal.type}
        onOpenChange={(o) => !o && setActionModal({ type: null })}
        title={actionModal.title}
        description={actionModal.desc}
        confirmText={actionModal.type?.toUpperCase()}
        confirmVariant={actionModal.variant}
        onConfirm={() => actionMut.mutate(actionModal.type)}
        loading={actionMut.isPending}
      />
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
            <div className="mt-0.5 inline-flex items-center gap-1 truncate text-[10px] capitalize text-zinc-500">
              {subtitleIcon}
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}