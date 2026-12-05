// 'use client';
// import { useState } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { Plus, Search, Pencil } from 'lucide-react';
// import { masterdataApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { useToast } from '@/app/components/providers/ToastProvider';
// import { Input } from '@/app/components/ui/input';
// import { Select } from '@/app/components/ui/select';
// import { Button } from '@/app/components/ui/button';
// import { Badge } from '@/app/components/ui/badge';
// import { PartyDialog } from '@/app/components/masterdata/PartyDialog';

// const TYPE_LABELS = { customer: 'Customer', dealer: 'Dealer', distributor: 'Distributor', supplier: 'Supplier' };


// export default function PartiesPage() {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const qc = useQueryClient();
//   const canWrite = ['owner', 'office'].includes(user?.role);

//   const [filters, setFilters] = useState({ search: '', type: '', isActive: '', page: 1, limit: 20 });
//   const [searchInput, setSearchInput] = useState('');
//   const [dialog, setDialog] = useState({ open: false, mode: 'create', party: null });

//   const listQuery = useQuery({ queryKey: ['parties', filters], queryFn: () => masterdataApi.parties.list(filters) });
//   const productsQuery = useQuery({ queryKey: ['products', { limit: 200 }], queryFn: () => masterdataApi.products.list({ limit: 200 }) });

//   const items = listQuery.data?.data?.items || [];
//   const pagination = listQuery.data?.data?.pagination;
//   const products = productsQuery.data?.data?.items || [];

//   const saveMutation = useMutation({
//     mutationFn: ({ id, data }) => id ? masterdataApi.parties.update(id, data) : masterdataApi.parties.create(data),
//     onSuccess: () => {
//       toast(dialog.mode === 'edit' ? 'Party updated' : 'Party created', 'success');
//       qc.invalidateQueries({ queryKey: ['parties'] });
//       setDialog({ open: false, mode: 'create', party: null });
//     },
//     onError: (e) => toast(e.message || 'Save failed', 'error'),
//   });

//   const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

//   return (
//     <div className="space-y-6">
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h1 className="text-2xl font-semibold">Parties</h1>
//           <p className="text-sm text-muted-foreground">Customers, dealers, distributors and suppliers</p>
//         </div>
//         {canWrite && (
//           <Button onClick={() => setDialog({ open: true, mode: 'create', party: null })}>
//             <Plus className="h-4 w-4" /> New Party
//           </Button>
//         )}
//       </div>

//       <div className="flex flex-wrap items-center gap-2">
//         <div className="relative flex-1 min-w-[220px]">
//           <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//           <Input placeholder="Search name, phone, GSTIN…" className="pl-9" value={searchInput}
//             onChange={(e) => setSearchInput(e.target.value)}
//             onKeyDown={(e) => e.key === 'Enter' && onSearch()} />
//         </div>
//         <Select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value, page: 1 }))} className="w-44">
//           <option value="">All Types</option>
//           {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//         </Select>
//         <Select value={filters.isActive} onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value, page: 1 }))} className="w-36">
//           <option value="">All Status</option>
//           <option value="true">Active</option>
//           <option value="false">Inactive</option>
//         </Select>
//         <Button variant="outline" onClick={onSearch}>Search</Button>
//       </div>

//       <div className="rounded-lg border bg-white">
//         <div className="overflow-x-auto">
//           <table className="w-full text-sm">
//             <thead className="border-b bg-muted/40 text-left">
//               <tr>
//                 <th className="px-4 py-3 font-medium">Name</th>
//                 <th className="px-4 py-3 font-medium">Type</th>
//                 <th className="px-4 py-3 font-medium">Phone</th>
//                 <th className="px-4 py-3 font-medium">GSTIN</th>
//                 <th className="px-4 py-3 font-medium">City</th>
//                 <th className="px-4 py-3 font-medium">Rules</th>
//                 <th className="px-4 py-3 font-medium">Status</th>
//                 <th className="px-4 py-3 font-medium text-right">Actions</th>
//               </tr>
//             </thead>
//             <tbody>
//               {listQuery.isLoading && <tr><td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>}
//               {!listQuery.isLoading && items.length === 0 && <tr><td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">No parties yet</td></tr>}
//               {items.map((p) => (
//                 <tr key={p.id} className="border-b last:border-0">
//                   <td className="px-4 py-3 font-medium">{p.name}</td>
//                   <td className="px-4 py-3"><Badge variant="secondary">{TYPE_LABELS[p.type]}</Badge></td>
//                   <td className="px-4 py-3">{p.phone || '—'}</td>
//                   <td className="px-4 py-3 font-mono text-xs">{p.gstin || '—'}</td>
//                   <td className="px-4 py-3">{p.address?.city || '—'}</td>
//                   <td className="px-4 py-3">{p.pricingRules?.length ? `${p.pricingRules.length} override${p.pricingRules.length > 1 ? 's' : ''}` : '—'}</td>
//                   <td className="px-4 py-3"><Badge variant={p.isActive ? 'success' : 'destructive'}>{p.isActive ? 'Active' : 'Inactive'}</Badge></td>
//                   <td className="px-4 py-3 text-right">
//                     {canWrite && (
//                       <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setDialog({ open: true, mode: 'edit', party: p })}>
//                         <Pencil className="h-4 w-4" />
//                       </Button>
//                     )}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//         {pagination && pagination.totalPages > 1 && (
//           <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
//             <div className="text-muted-foreground">Page {pagination.page} of {pagination.totalPages} • {pagination.total} total</div>
//             <div className="flex gap-2">
//               <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</Button>
//               <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</Button>
//             </div>
//           </div>
//         )}
//       </div>

//       <PartyDialog
//         open={dialog.open}
//         onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', party: null })}
//         mode={dialog.mode}
//         party={dialog.party}
//         products={products}
//         onSubmit={(data) => saveMutation.mutate({ id: dialog.party?.id, data })}
//         saving={saveMutation.isPending}
//       />
//     </div>
//   );
// }



'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Trash2, Users, ShoppingBag, Truck, Store,
  Building2, MapPin, Phone, Tag, X, UserCheck, UserX, ReceiptText,
  ArrowUpRight,
} from 'lucide-react';
import { masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { PartyDialog } from '@/app/components/masterdata/PartyDialog';

const TYPE_LABELS = {
  customer: 'Customer',
  dealer: 'Dealer',
  distributor: 'Distributor',
  supplier: 'Supplier',
};

// distinct premium identity per party type
const TYPE_META = {
  customer: {
    icon: UserCheck,
    avatar: 'bg-gradient-to-br from-indigo-500 to-violet-600',
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
    accent: 'text-indigo-600',
  },
  dealer: {
    icon: Store,
    avatar: 'bg-gradient-to-br from-amber-500 to-orange-600',
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
    accent: 'text-amber-600',
  },
  distributor: {
    icon: Truck,
    avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    accent: 'text-emerald-600',
  },
  supplier: {
    icon: Building2,
    avatar: 'bg-gradient-to-br from-sky-500 to-blue-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-100',
    accent: 'text-sky-600',
  },
};

const typeMeta = (t) => TYPE_META[t] || TYPE_META.customer;

const initialsOf = (name = '') =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'customer', label: 'Customer' },
  { value: 'dealer', label: 'Dealer' },
  { value: 'distributor', label: 'Distributor' },
  { value: 'supplier', label: 'Supplier' },
];

export default function PartiesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const canWrite = ['owner', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', type: '', isActive: '', page: 1, limit: 10 });
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'create', party: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const listQuery = useQuery({
    queryKey: ['parties', filters],
    queryFn: () => masterdataApi.parties.list(filters),
  });
  const productsQuery = useQuery({
    queryKey: ['products', { limit: 200 }],
    queryFn: () => masterdataApi.products.list({ limit: 200 }),
  });

  const items = listQuery.data?.data?.items || [];
  const pagination = listQuery.data?.data?.pagination;
  const products = productsQuery.data?.data?.items || [];

  // derived stats for current page
  const stats = useMemo(() => {
    const active = items.filter((p) => p.isActive).length;
    const inactive = items.length - active;
    const withGst = items.filter((p) => !!p.gstin).length;
    return { total: items.length, active, inactive, withGst };
  }, [items]);

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? masterdataApi.parties.update(id, data) : masterdataApi.parties.create(data),
    onSuccess: () => {
      toast(dialog.mode === 'edit' ? 'Party updated' : 'Party created', 'success');
      qc.invalidateQueries({ queryKey: ['parties'] });
      setDialog({ open: false, mode: 'create', party: null });
    },
    onError: (e) => toast(e.message || 'Save failed', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => masterdataApi.parties.delete(id),
    onSuccess: () => {
      toast('Deleted', 'success');
      qc.invalidateQueries({ queryKey: ['parties'] });
      setDeleteTarget(null);
    },
    onError: (e) => toast(e.message || 'Delete failed', 'error'),
  });

  const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

  const clearSearch = () => {
    setSearchInput('');
    setFilters((f) => ({ ...f, search: '', page: 1 }));
  };

  const hasFilters = filters.search || filters.type || filters.isActive;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Network
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Parties
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Customers, dealers, distributors and suppliers — all your business relationships.
          </p>
        </div>
        {canWrite && (
          <Button
            onClick={() => setDialog({ open: true, mode: 'create', party: null })}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> New Party
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Users className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<UserCheck className="h-3.5 w-3.5" />} label="Active" value={stats.active} tone="emerald" />
        <StatCard icon={<UserX className="h-3.5 w-3.5" />} label="Inactive" value={stats.inactive} tone="red" />
        <StatCard icon={<ReceiptText className="h-3.5 w-3.5" />} label="GST Registered" value={stats.withGst} tone="indigo" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search name, phone, GSTIN…"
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

        <Select
          value={filters.isActive}
          onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value, page: 1 }))}
          className="w-36"
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>

        <Button variant="outline" onClick={onSearch} className="gap-1.5">
          <Search className="h-3.5 w-3.5" /> Search
        </Button>
      </div>

      {/* Type segmented filter */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {TYPE_TABS.map((t) => {
          const meta = t.value ? typeMeta(t.value) : null;
          const Icon = meta?.icon;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, type: t.value, page: 1 }))}
              className={
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
                (filters.type === t.value
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
              }
            >
              {Icon && <Icon className="h-3 w-3" />}
              {t.label}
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
                <th className="px-5 py-3 font-semibold">Party</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Phone</th>
                <th className="px-5 py-3 font-semibold">GSTIN</th>
                <th className="px-5 py-3 font-semibold">City</th>
                <th className="px-5 py-3 font-semibold">Pricing</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-32 animate-pulse rounded bg-zinc-100" />
                          <div className="h-2.5 w-24 animate-pulse rounded bg-zinc-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-28 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!listQuery.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Users className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching parties' : 'No parties yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing the filters or searching for something else.'
                            : 'Add your first customer, dealer, or supplier to get started.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && (
                        <Button
                          onClick={() => setDialog({ open: true, mode: 'create', party: null })}
                          size="sm"
                          className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> New Party
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!listQuery.isLoading &&
                items.map((p) => {
                  const meta = typeMeta(p.type);
                  const TypeIcon = meta.icon;
                  const ruleCount = p.pricingRules?.length || 0;
                  const city = p.address?.city;

                  return (
                    <tr
                      key={p.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Party identity */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <div
                              className={
                                'flex h-9 w-9 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-sm ' +
                                meta.avatar
                              }
                            >
                              {initialsOf(p.name)}
                            </div>
                            <span
                              className={
                                'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ' +
                                (p.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-900">
                              {p.name}
                            </div>
                            {p.contactPerson && (
                              <div className="mt-0.5 truncate text-[10px] text-zinc-500">
                                {p.contactPerson}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            meta.pill
                          }
                        >
                          <TypeIcon className="h-3 w-3" />
                          {TYPE_LABELS[p.type] || p.type}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="px-5 py-3.5">
                        {p.phone ? (
                          <a
                            href={`tel:${p.phone}`}
                            className="inline-flex items-center gap-1.5 text-xs text-zinc-700 hover:text-indigo-600"
                          >
                            <Phone className="h-3 w-3 text-zinc-400" />
                            <span className="font-mono tabular-nums">{p.phone}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* GSTIN */}
                      <td className="px-5 py-3.5">
                        {p.gstin ? (
                          <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-medium tracking-tight text-zinc-700">
                            {p.gstin}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* City */}
                      <td className="px-5 py-3.5">
                        {city ? (
                          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                            <MapPin className="h-3 w-3 text-zinc-400" />
                            <span className="truncate">{city}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* Pricing rules */}
                      <td className="px-5 py-3.5">
                        {ruleCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-100">
                            <Tag className="h-3 w-3" />
                            {ruleCount} override{ruleCount !== 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300">Default</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            (p.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-zinc-100 text-zinc-500 ring-zinc-200')
                          }
                        >
                          <span
                            className={
                              'h-1.5 w-1.5 rounded-full ' +
                              (p.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                            }
                          />
                          {p.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          {canWrite && (
                            <ActionBtn
                              title="Edit party"
                              onClick={() => setDialog({ open: true, mode: 'edit', party: p })}
                              tone="zinc"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </ActionBtn>
                          )}
                          {user?.role === 'owner' && (
                            <ActionBtn
                              title="Delete permanently"
                              onClick={() => setDeleteTarget(p)}
                              tone="red"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </ActionBtn>
                          )}
                          {!canWrite && user?.role !== 'owner' && (
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                              Read only
                            </span>
                          )}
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
              <span className="font-semibold text-zinc-900">{pagination.total}</span> total
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <PartyDialog
        open={dialog.open}
        onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', party: null })}
        mode={dialog.mode}
        party={dialog.party}
        products={products}
        onSubmit={(data) => saveMutation.mutate({ id: dialog.party?.id, data })}
        saving={saveMutation.isPending}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Permanently"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" forever? This only works if it has never been used. If it's been used, deactivate instead.`
            : ''
        }
        confirmText="Delete"
        confirmVariant="destructive"
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc: { bg: 'bg-zinc-100 text-zinc-500', val: 'text-zinc-900' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red: { bg: 'bg-red-50 text-red-600', val: 'text-red-600' },
    indigo: { bg: 'bg-indigo-50 text-indigo-600', val: 'text-indigo-700' },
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
      <div className={'mt-2 text-lg font-bold tabular-nums ' + t.val}>{value}</div>
    </div>
  );
}

function ActionBtn({ children, title, onClick, disabled, tone = 'zinc' }) {
  const tones = {
    zinc: 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900',
    indigo: 'text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600',
    red: 'text-zinc-500 hover:bg-red-50 hover:text-red-600',
    emerald: 'text-zinc-500 hover:bg-emerald-50 hover:text-emerald-600',
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={
        'flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ' +
        tones[tone]
      }
    >
      {children}
    </button>
  );
}