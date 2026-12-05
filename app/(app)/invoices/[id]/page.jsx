// 'use client';
// import { useQuery } from '@tanstack/react-query';
// import { useParams, useRouter } from 'next/navigation';
// import Link from 'next/link';
// import { ArrowLeft, Download } from 'lucide-react';
// import { invoicesApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { Button } from '@/app/components/ui/button';
// import { Badge } from '@/app/components/ui/badge';

// const rupees = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// export default function InvoiceDetailPage() {
//   const { id } = useParams();
//   const router = useRouter();
//   const { user } = useAuth();

//   const q = useQuery({ queryKey: ['invoice', id], queryFn: () => invoicesApi.get(id) });
//   const inv = q.data?.data?.invoice;

//   if (q.isLoading) return <div className="text-muted-foreground">Loading…</div>;
//   if (!inv) return <div className="text-destructive">Invoice not found</div>;

//   return (
//     <div className="space-y-6 max-w-4xl mx-auto">
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <div className="flex items-center gap-3">
//           <Link href="/invoices"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /> Back</Button></Link>
//           <div>
//             <h1 className="text-2xl font-semibold">{inv.invoiceNo}</h1>
//             <p className="text-sm text-muted-foreground">{inv.partySnapshot.name}</p>
//           </div>
//           <Badge variant={inv.status === 'issued' ? 'success' : 'destructive'}>{inv.status}</Badge>
//         </div>
        
//         {/* PDF Download Button */}
//         <Button onClick={() => window.open(invoicesApi.downloadPdfUrl(id), '_blank')}>
//           <Download className="h-4 w-4" /> Download PDF
//         </Button>
//       </div>

//       <div className="rounded-lg border bg-white p-8">
//         <div className="flex justify-between items-start mb-8">
//           <div>
//             <h2 className="text-xl font-bold">{inv.businessSnapshot.name}</h2>
//             <p className="text-sm text-muted-foreground">GSTIN: {inv.businessSnapshot.gstin}</p>
//             <p className="text-sm text-muted-foreground">{inv.businessSnapshot.address}</p>
//           </div>
//           <div className="text-right">
//             <h2 className="text-xl font-bold">TAX INVOICE</h2>
//             <p className="text-sm">Date: {new Date(inv.issuedAt).toLocaleDateString('en-IN')}</p>
//           </div>
//         </div>

//         <div className="mb-8">
//           <p className="text-xs uppercase text-muted-foreground mb-1">Billed To</p>
//           <p className="font-semibold">{inv.partySnapshot.name}</p>
//           {inv.partySnapshot.gstin && <p className="text-sm">GSTIN: {inv.partySnapshot.gstin}</p>}
//           <p className="text-sm text-muted-foreground">{inv.partySnapshot.address}</p>
//         </div>

//         <table className="w-full text-sm mb-8">
//           <thead className="border-b-2 border-gray-300 text-left">
//             <tr>
//               <th className="py-2">Item</th>
//               <th className="py-2">HSN</th>
//               <th className="py-2 text-right">Qty</th>
//               <th className="py-2 text-right">Rate</th>
//               <th className="py-2 text-right">Tax</th>
//               <th className="py-2 text-right">Total</th>
//             </tr>
//           </thead>
//           <tbody>
//             {inv.items.map((i, idx) => (
//               <tr key={idx} className="border-b last:border-0">
//                 <td className="py-2">{i.name}</td>
//                 <td className="py-2">{i.hsnCode || '-'}</td>
//                 <td className="py-2 text-right">{i.qty} {i.unitSymbol}</td>
//                 <td className="py-2 text-right">{rupees(i.unitPricePaise)}</td>
//                 <td className="py-2 text-right">{i.taxRate}%</td>
//                 <td className="py-2 text-right font-medium">{rupees(i.lineTotalPaise)}</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>

//         <div className="flex justify-end">
//           <div className="w-64 space-y-1 text-sm">
//             <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{rupees(inv.subTotalPaise)}</span></div>
//             {inv.isInterState ? (
//               <div className="flex justify-between"><span className="text-muted-foreground">IGST</span><span>{rupees(inv.taxBreakdown.igstPaise)}</span></div>
//             ) : (
//               <>
//                 <div className="flex justify-between"><span className="text-muted-foreground">CGST</span><span>{rupees(inv.taxBreakdown.cgstPaise)}</span></div>
//                 <div className="flex justify-between"><span className="text-muted-foreground">SGST</span><span>{rupees(inv.taxBreakdown.sgstPaise)}</span></div>
//               </>
//             )}
//             <div className="flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>{rupees(inv.grandTotalPaise)}</span></div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Download, Printer, Calendar, IndianRupee,
  User, ReceiptText, FileText, CheckCircle2, Clock3, XCircle,
  Truck, ShieldCheck
} from 'lucide-react';
import { invoicesApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';

const rupees = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const statusMeta = (status) => {
  switch (status) {
    case 'paid':
      return {
        label: 'Paid',
        icon: CheckCircle2,
        pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
        dot: 'bg-emerald-500',
        accent: 'text-emerald-600',
      };
    case 'partially_paid':
      return {
        label: 'Partially Paid',
        icon: Clock3,
        pill: 'bg-amber-50 text-amber-700 ring-amber-100',
        dot: 'bg-amber-500',
        accent: 'text-amber-600',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        icon: XCircle,
        pill: 'bg-red-50 text-red-700 ring-red-100',
        dot: 'bg-red-500',
        accent: 'text-red-600',
      };
    default:
      return {
        label: 'Issued',
        icon: Clock3,
        pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
        dot: 'bg-indigo-500',
        accent: 'text-indigo-600',
      };
  }
};

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();

  const q = useQuery({ queryKey: ['invoice', id], queryFn: () => invoicesApi.get(id) });
  const inv = q.data?.data?.invoice;

  const [ewayForm, setEwayForm] = useState({ ewayBillNo: '', vehicleNo: '' });

  useEffect(() => {
    if (inv) {
      setEwayForm({
        ewayBillNo: inv.ewayBillNo || '',
        vehicleNo: inv.vehicleNo || '',
      });
    }
  }, [inv]);

  const updateEwayMut = useMutation({
    mutationFn: (data) => invoicesApi.updateEway(id, data),
    onSuccess: () => {
      toast('E-Way Bill details saved', 'success');
      qc.invalidateQueries({ queryKey: ['invoice', id] });
    },
    onError: (e) => toast(e.message || 'Failed to save', 'error'),
  });

  const copyToPortal = () => {
    const text = `Invoice No: ${inv.invoiceNo}\nDate: ${new Date(inv.issuedAt).toLocaleDateString('en-IN')}\nTotal: ₹${inv.grandTotalPaise / 100}\nGSTIN: ${inv.partySnapshot.gstin}`;
    navigator.clipboard.writeText(text);
    toast('Details copied to clipboard!', 'success');
    window.open('https://ewaybillgst.gov.in/', '_blank');
  };

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100" />
        <div className="h-[560px] animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (!inv) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
          <FileText className="h-6 w-6 text-zinc-400" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Invoice not found</h2>
        <p className="text-sm text-zinc-500">
          This invoice may have been removed or the link is invalid.
        </p>
        <Link href="/invoices">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to invoices
          </Button>
        </Link>
      </div>
    );
  }

  const total = inv.grandTotalPaise || 0;
  const paid = inv.paidPaise || 0;
  const due = Math.max(0, total - paid);
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const isFullyPaid = total > 0 && due === 0;
  const isCancelled = inv.status === 'cancelled';
  const meta = statusMeta(inv.status);
  const StatusIcon = meta.icon;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/invoices">
            <Button variant="ghost" size="sm" className="gap-1.5 text-zinc-600">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="h-8 w-px bg-zinc-200" />
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <ReceiptText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
                  {inv.invoiceNo}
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
                Issued to {inv.partySnapshot.name}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button
            size="sm"
            onClick={() => window.open(invoicesApi.downloadPdfUrl(id), '_blank')}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Download className="h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Payment summary strip */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-6">
          {/* Donut */}
          <PaymentDonut paid={paid} total={total} />

          {/* Numbers */}
          <div className="flex flex-1 flex-wrap items-center justify-between gap-6">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {isFullyPaid ? 'Paid In Full' : 'Amount Due'}
              </div>
              <div
                className={
                  'mt-1 text-2xl font-bold tabular-nums ' +
                  (isFullyPaid ? 'text-emerald-600' : 'text-zinc-900')
                }
              >
                {rupees(isFullyPaid ? 0 : due)}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                {rupees(paid)} paid of {rupees(total)}
              </div>
            </div>

            <div className="flex gap-6">
              <StatBlock icon={<IndianRupee className="h-3.5 w-3.5" />} label="Total" value={rupees(total)} />
              <StatBlock icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Paid" value={rupees(paid)} tone="emerald" />
              <StatBlock icon={<Calendar className="h-3.5 w-3.5" />} label="Date" value={dateFmt(inv.issuedAt)} />
              <StatBlock icon={<User className="h-3.5 w-3.5" />} label="Tax" value={inv.isInterState ? 'IGST' : 'CGST + SGST'} />
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={
              'h-full rounded-full transition-all duration-500 ' +
              (isFullyPaid
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500')
            }
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* 👇 E-WAY BILL SECTION 👇 */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Truck className="h-5 w-5 text-indigo-500" /> Logistics & E-Way Bill
          </h3>
          <Button variant="outline" size="sm" onClick={copyToPortal} className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 shadow-sm">
            <ShieldCheck className="h-4 w-4 mr-2" /> Copy & Open GST Portal
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label className="text-xs text-zinc-500 font-semibold">E-Way Bill Number</Label>
            <Input 
              placeholder="Enter 12-digit E-Way Bill No" 
              value={ewayForm.ewayBillNo} 
              onChange={(e) => setEwayForm(f => ({ ...f, ewayBillNo: e.target.value }))} 
              className="font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-zinc-500 font-semibold">Vehicle Number</Label>
            <Input 
              placeholder="e.g. MH-01-AB-1234" 
              value={ewayForm.vehicleNo} 
              onChange={(e) => setEwayForm(f => ({ ...f, vehicleNo: e.target.value.toUpperCase() }))} 
              className="font-mono uppercase"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <Button size="sm" onClick={() => updateEwayMut.mutate(ewayForm)} disabled={updateEwayMut.isPending} className="bg-indigo-600 hover:bg-indigo-700">
            {updateEwayMut.isPending ? 'Saving...' : 'Save Logistics Info'}
          </Button>
        </div>
      </div>

      {/* Invoice paper */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />

        {/* PAID / CANCELLED stamp */}
        {isFullyPaid && (
          <div className="pointer-events-none absolute right-6 top-14 rotate-[-8deg] select-none sm:right-10">
            <div className="flex items-center gap-1.5 rounded-lg border-[3px] border-emerald-500/70 px-4 py-1.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-500/80" />
              <span className="text-xl font-black tracking-[0.15em] text-emerald-500/80">PAID</span>
            </div>
          </div>
        )}
        {isCancelled && (
          <div className="pointer-events-none absolute right-6 top-14 rotate-[-8deg] select-none sm:right-10">
            <div className="flex items-center gap-1.5 rounded-lg border-[3px] border-red-500/70 px-4 py-1.5">
              <XCircle className="h-5 w-5 text-red-500/80" />
              <span className="text-xl font-black tracking-[0.15em] text-red-500/80">
                CANCELLED
              </span>
            </div>
          </div>
        )}

        <div className="p-8 sm:p-10">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-zinc-200 pb-8">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                <span className="text-lg font-bold">
                  {inv.businessSnapshot.name?.[0] || 'B'}
                </span>
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                  {inv.businessSnapshot.name}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  GSTIN:{' '}
                  <span className="font-mono text-zinc-700">{inv.businessSnapshot.gstin}</span>
                </p>
                <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-zinc-500">
                  {inv.businessSnapshot.address}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-600">
                Tax Invoice
              </div>
              <div className="mt-1 text-sm font-semibold text-zinc-900">{inv.invoiceNo}</div>
              <div className="mt-0.5 text-xs text-zinc-500">{dateFmt(inv.issuedAt)}</div>
            </div>
          </div>

          {/* Bill to + meta */}
          <div className="grid gap-6 border-b border-zinc-200 py-8 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                Billed To
              </div>
              <p className="text-sm font-semibold text-zinc-900">{inv.partySnapshot.name}</p>
              {inv.partySnapshot.gstin && (
                <p className="mt-0.5 text-xs text-zinc-500">
                  GSTIN:{' '}
                  <span className="font-mono text-zinc-700">{inv.partySnapshot.gstin}</span>
                </p>
              )}
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">
                {inv.partySnapshot.address}
              </p>
            </div>
            <div className="sm:text-right">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                Invoice Details
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between sm:justify-end sm:gap-2">
                  <span className="text-zinc-500">Status</span>
                  <span className="font-medium capitalize text-zinc-900">
                    {meta.label}
                  </span>
                </div>
                <div className="flex justify-between sm:justify-end sm:gap-2">
                  <span className="text-zinc-500">Tax type</span>
                  <span className="font-medium text-zinc-900">
                    {inv.isInterState ? 'IGST' : 'CGST + SGST'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="overflow-x-auto py-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                  <th className="pb-3 font-semibold">#</th>
                  <th className="pb-3 font-semibold">Item</th>
                  <th className="pb-3 font-semibold">HSN</th>
                  <th className="pb-3 text-right font-semibold">Qty</th>
                  <th className="pb-3 text-right font-semibold">Rate</th>
                  <th className="pb-3 text-right font-semibold">Tax</th>
                  <th className="pb-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((i, idx) => (
                  <tr key={idx} className="border-t border-zinc-100">
                    <td className="py-3 text-xs tabular-nums text-zinc-400">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 font-medium text-zinc-900">{i.name}</td>
                    <td className="py-3 text-xs text-zinc-500">{i.hsnCode || '—'}</td>
                    <td className="py-3 text-right tabular-nums text-zinc-700">
                      {i.qty}{' '}
                      <span className="text-xs text-zinc-400">{i.unitSymbol}</span>
                    </td>
                    <td className="py-3 text-right tabular-nums text-zinc-700">
                      {rupees(i.unitPricePaise)}
                    </td>
                    <td className="py-3 text-right tabular-nums text-zinc-500">{i.taxRate}%</td>
                    <td className="py-3 text-right font-semibold tabular-nums text-zinc-900">
                      {rupees(i.lineTotalPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals + payment breakdown */}
          <div className="flex justify-end border-t border-zinc-200 pt-6">
            <div className="w-full max-w-xs space-y-3">
              {/* Tax block */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 text-sm">
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="tabular-nums text-zinc-900">
                      {rupees(inv.subTotalPaise)}
                    </span>
                  </div>
                  {inv.isInterState ? (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">IGST</span>
                      <span className="tabular-nums text-zinc-900">
                        {rupees(inv.taxBreakdown.igstPaise)}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">CGST</span>
                        <span className="tabular-nums text-zinc-900">
                          {rupees(inv.taxBreakdown.cgstPaise)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">SGST</span>
                        <span className="tabular-nums text-zinc-900">
                          {rupees(inv.taxBreakdown.sgstPaise)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-t border-zinc-200 pt-2">
                    <span className="font-semibold text-zinc-900">Total</span>
                    <span className="font-bold tabular-nums text-zinc-900">
                      {rupees(total)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Paid + balance */}
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Paid</span>
                  <span className="font-medium tabular-nums text-emerald-600">
                    {rupees(paid)}
                  </span>
                </div>
                <div
                  className={
                    'flex items-center justify-between rounded-xl px-3 py-2.5 ring-1 ring-inset ' +
                    (isFullyPaid
                      ? 'bg-emerald-50 ring-emerald-100'
                      : 'bg-red-50 ring-red-100')
                  }
                >
                  <span
                    className={
                      'text-xs font-semibold uppercase tracking-wider ' +
                      (isFullyPaid ? 'text-emerald-700' : 'text-red-700')
                    }
                  >
                    {isFullyPaid ? 'Paid in full' : 'Balance due'}
                  </span>
                  <span
                    className={
                      'text-lg font-bold tabular-nums ' +
                      (isFullyPaid ? 'text-emerald-700' : 'text-red-700')
                    }
                  >
                    {rupees(isFullyPaid ? 0 : due)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/60 px-8 py-4 text-[11px] text-zinc-500 sm:px-10">
          <span>This is a computer-generated invoice.</span>
          <span className="font-mono text-zinc-400">{inv.invoiceNo}</span>
        </div>
      </div>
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
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#f4f4f5"
          strokeWidth="8"
        />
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