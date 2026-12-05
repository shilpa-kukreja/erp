// 'use client';
// import { useState } from 'react';
// import { useQuery } from '@tanstack/react-query';
// import Link from 'next/link';
// import { invoicesApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { Input } from '@/app/components/ui/input';
// import { Select } from '@/app/components/ui/select';
// import { Button } from '@/app/components/ui/button';
// import { Badge } from '@/app/components/ui/badge';

// const rupees = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// export default function InvoicesListPage() {
//   const { user } = useAuth();
//   const [filters, setFilters] = useState({ status: '', page: 1, limit: 20 });

//   const q = useQuery({ queryKey: ['invoices', filters], queryFn: () => invoicesApi.list(filters) });
//   const items = q.data?.data?.items || [];
//   const pagination = q.data?.data?.pagination;

//   return (
//     <div className="space-y-6">
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h1 className="text-2xl font-semibold">Tax Invoices</h1>
//           <p className="text-sm text-muted-foreground">Generated GST bills</p>
//         </div>
//       </div>

//       <div className="flex flex-wrap items-center gap-2">
//         <Select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))} className="w-40">
//           <option value="">All Status</option>
//           <option value="issued">Issued</option>
//           <option value="cancelled">Cancelled</option>
//         </Select>
//       </div>

//       <div className="rounded-lg border bg-white overflow-x-auto">
//         <table className="w-full text-sm">
//           <thead className="border-b bg-muted/40 text-left">
//             <tr>
//               <th className="px-4 py-3 font-medium">Invoice No</th>
//               <th className="px-4 py-3 font-medium">Party</th>
//               <th className="px-4 py-3 font-medium">Date</th>
//               <th className="px-4 py-3 font-medium text-right">Total Amount</th>
//               <th className="px-4 py-3 font-medium">Status</th>
//             </tr>
//           </thead>
//           <tbody>
//             {q.isLoading && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>}
//             {!q.isLoading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No invoices yet</td></tr>}
//             {items.map((inv) => (
//               <tr key={inv._id} className="border-b last:border-0 hover:bg-muted/20">
//                 <td className="px-4 py-3">
//                   <Link href={`/invoices/${inv._id}`} className="font-medium text-primary hover:underline">{inv.invoiceNo}</Link>
//                 </td>
//                 <td className="px-4 py-3">{inv.partyId?.name}</td>
//                 <td className="px-4 py-3 text-xs">{new Date(inv.issuedAt).toLocaleDateString('en-IN')}</td>
//                 <td className="px-4 py-3 text-right font-medium">{rupees(inv.grandTotalPaise)}</td>
//                 <td className="px-4 py-3"><Badge variant={inv.status === 'issued' ? 'success' : 'destructive'}>{inv.status}</Badge></td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }

'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Search, ReceiptText, ChevronLeft, ChevronRight, ArrowUpRight,
  CheckCircle2, Clock3, XCircle, Download,
} from 'lucide-react';
import { invoicesApi } from '@/lib/api';
import { Button } from '@/app/components/ui/button';

const rupees = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'issued', label: 'Issued' },
  { value: 'partially_paid', label: 'Partial' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

const statusMeta = (status) => {
  switch (status) {
    case 'paid':
      return {
        label: 'Paid',
        icon: CheckCircle2,
        pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
        dot: 'bg-emerald-500',
        bar: 'bg-emerald-500',
      };
    case 'partially_paid':
      return {
        label: 'Partial',
        icon: Clock3,
        pill: 'bg-amber-50 text-amber-700 ring-amber-100',
        dot: 'bg-amber-500',
        bar: 'bg-gradient-to-r from-amber-400 to-amber-500',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        icon: XCircle,
        pill: 'bg-red-50 text-red-700 ring-red-100',
        dot: 'bg-red-500',
        bar: 'bg-red-500',
      };
    default:
      return {
        label: 'Issued',
        icon: Clock3,
        pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
        dot: 'bg-indigo-500',
        bar: 'bg-gradient-to-r from-indigo-500 to-violet-500',
      };
  }
};

export default function InvoicesListPage() {
  const [filters, setFilters] = useState({ status: '', page: 1, limit: 20 });
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: ['invoices', filters],
    queryFn: () => invoicesApi.list(filters),
  });
  const items = q.data?.data?.items || [];
  const pagination = q.data?.data?.pagination;

  const visible = search.trim()
    ? items.filter((inv) => {
        const s = search.toLowerCase();
        return (
          inv.invoiceNo?.toLowerCase().includes(s) ||
          inv.partyId?.name?.toLowerCase().includes(s)
        );
      })
    : items;

  const currentPage = pagination?.page || pagination?.currentPage || filters.page;
  const totalPages = pagination?.pages || pagination?.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Billing
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Tax Invoices
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Browse, filter and download generated GST bills.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice or party…"
              className="w-44 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none sm:w-56"
            />
          </div>
        </div>
      </div>

      {/* Segmented filter */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilters((f) => ({ ...f, status: tab.value, page: 1 }))}
            className={
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
              (filters.status === tab.value
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Invoice</th>
                <th className="px-5 py-3 font-semibold">Party</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Balance</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {q.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!q.isLoading && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <ReceiptText className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {search ? 'No matches' : 'No invoices yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {search
                            ? `Nothing matches “${search}”. Try a different keyword.`
                            : 'Invoices you generate will appear here.'}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {!q.isLoading &&
                visible.map((inv) => {
                  const meta = statusMeta(inv.status);
                  const StatusIcon = meta.icon;
                  const total = inv.grandTotalPaise || 0;
                  const paid = inv.paidPaise ?? 0;
                  const due = Math.max(0, total - paid);
                  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
                  const isPaid = inv.status === 'paid' || (total > 0 && due === 0);
                  const hasPaidInfo = typeof inv.paidPaise === 'number';

                  return (
                    <tr
                      key={inv._id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/invoices/${inv._id}`}
                          className="inline-flex items-center gap-2 font-medium text-zinc-900 transition-colors hover:text-indigo-600"
                        >
                          <span
                            className={
                              'h-1.5 w-1.5 shrink-0 rounded-full ' + meta.dot
                            }
                          />
                          {inv.invoiceNo}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-zinc-700">
                        {inv.partyId?.name || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-500">
                        {dateFmt(inv.issuedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                        {rupees(total)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {hasPaidInfo ? (
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={
                                'text-sm font-semibold tabular-nums ' +
                                (due === 0 ? 'text-emerald-600' : 'text-zinc-900')
                              }
                            >
                              {rupees(due)}
                            </span>
                            {total > 0 && (
                              <div className="h-1 w-20 overflow-hidden rounded-full bg-zinc-100">
                                <div
                                  className={'h-full rounded-full transition-all ' + meta.bar}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>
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
                          href={`/invoices/${inv._id}`}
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

        {/* Pagination */}
        {!q.isLoading && items.length > 0 && (
          <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <span>
              Showing page{' '}
              <span className="font-semibold text-zinc-900">{currentPage}</span> of{' '}
              <span className="font-semibold text-zinc-900">{totalPages}</span>
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                className="h-7 gap-1 px-2"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                className="h-7 gap-1 px-2"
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