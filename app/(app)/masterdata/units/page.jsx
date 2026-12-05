// 'use client';
// import { useState, useEffect } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { Plus, Search, Pencil } from 'lucide-react';
// import { masterdataApi } from '@/lib/api';
// import { useAuth } from '@/app/components/providers/AuthProvider';
// import { useToast } from '@/app/components/providers/ToastProvider';
// import { Input } from '@/app/components/ui/input';
// import { Select } from '@/app/components/ui/select';
// import { Button } from '@/app/components/ui/button';
// import { Badge } from '@/app/components/ui/badge';
// import { UnitDialog } from '@/app/components/masterdata/UnitDialog';

// export default function UnitsPage() {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const qc = useQueryClient();
//   const canWrite = ['owner', 'office'].includes(user?.role);

//   const [filters, setFilters] = useState({ search: '', type: '', isActive: '', page: 1, limit: 20 });
//   const [searchInput, setSearchInput] = useState('');
//   const [dialog, setDialog] = useState({ open: false, mode: 'create', unit: null });

//   const listQuery = useQuery({
//     queryKey: ['units', filters],
//     queryFn: () => masterdataApi.units.list(filters),
//   });

//   const items = listQuery.data?.data?.items || [];
//   const pagination = listQuery.data?.data?.pagination;

//   const saveMutation = useMutation({
//     mutationFn: ({ id, data }) => id ? masterdataApi.units.update(id, data) : masterdataApi.units.create(data),
//     onSuccess: () => {
//       toast(dialog.mode === 'edit' ? 'Unit updated' : 'Unit created', 'success');
//       qc.invalidateQueries({ queryKey: ['units'] });
//       setDialog({ open: false, mode: 'create', unit: null });
//     },
//     onError: (e) => toast(e.message || 'Save failed', 'error'),
//   });

//   const seedMutation = useMutation({
//     mutationFn: () => masterdataApi.seedDefaults(),
//     onSuccess: (res) => {
//       toast(`Seeded ${res.data.unitsCreated} units, ${res.data.godownsCreated} godowns`, 'success');
//       qc.invalidateQueries({ queryKey: ['units'] });
//       qc.invalidateQueries({ queryKey: ['godowns'] });
//     },
//     onError: (e) => toast(e.message, 'error'),
//   });

//   const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

//   return (
//     <div className="space-y-6">
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <div>
//           <h1 className="text-2xl font-semibold">Units</h1>
//           <p className="text-sm text-muted-foreground">Measurement units used across products</p>
//         </div>
//         <div className="flex gap-2">
//           {canWrite && items.length === 0 && !listQuery.isLoading && (
//             <Button variant="outline" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
//               {seedMutation.isPending ? 'Seeding…' : 'Seed Defaults'}
//             </Button>
//           )}
//           {canWrite && (
//             <Button onClick={() => setDialog({ open: true, mode: 'create', unit: null })}>
//               <Plus className="h-4 w-4" /> New Unit
//             </Button>
//           )}
//         </div>
//       </div>

//       <div className="flex flex-wrap items-center gap-2">
//         <div className="relative flex-1 min-w-[220px]">
//           <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//           <Input placeholder="Search name or symbol…" className="pl-9" value={searchInput}
//             onChange={(e) => setSearchInput(e.target.value)}
//             onKeyDown={(e) => e.key === 'Enter' && onSearch()} />
//         </div>
//         <Select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value, page: 1 }))} className="w-40">
//           <option value="">All Types</option>
//           <option value="weight">Weight</option>
//           <option value="volume">Volume</option>
//           <option value="count">Count</option>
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
//                 <th className="px-4 py-3 font-medium">Symbol</th>
//                 <th className="px-4 py-3 font-medium">Type</th>
//                 <th className="px-4 py-3 font-medium">Decimals</th>
//                 <th className="px-4 py-3 font-medium">Status</th>
//                 <th className="px-4 py-3 font-medium text-right">Actions</th>
//               </tr>
//             </thead>
//             <tbody>
//               {listQuery.isLoading && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>}
//               {!listQuery.isLoading && items.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">No units yet</td></tr>}
//               {items.map((u) => (
//                 <tr key={u.id} className="border-b last:border-0">
//                   <td className="px-4 py-3 font-medium">{u.name}</td>
//                   <td className="px-4 py-3">{u.symbol}</td>
//                   <td className="px-4 py-3 capitalize">{u.type}</td>
//                   <td className="px-4 py-3">{u.decimalPlaces}</td>
//                   <td className="px-4 py-3"><Badge variant={u.isActive ? 'success' : 'destructive'}>{u.isActive ? 'Active' : 'Inactive'}</Badge></td>
//                   <td className="px-4 py-3 text-right">
//                     {canWrite && (
//                       <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setDialog({ open: true, mode: 'edit', unit: u })}>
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

//       <UnitDialog
//         open={dialog.open}
//         onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', unit: null })}
//         mode={dialog.mode}
//         unit={dialog.unit}
//         onSubmit={(data) => saveMutation.mutate({ id: dialog.unit?.id, data })}
//         saving={saveMutation.isPending}
//       />
//     </div>
//   );
// }





'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Trash2, Ruler, Scale, Droplets, Hash,
  Sparkles, X, CheckCircle2, Layers, ArrowUpRight,
} from 'lucide-react';
import { masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { UnitDialog } from '@/app/components/masterdata/UnitDialog';

// each unit type gets its own visual identity
const TYPE_META = {
  weight: {
    label: 'Weight',
    icon: Scale,
    avatar: 'bg-gradient-to-br from-amber-500 to-orange-600',
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
  },
  volume: {
    label: 'Volume',
    icon: Droplets,
    avatar: 'bg-gradient-to-br from-sky-500 to-blue-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-100',
  },
  count: {
    label: 'Count',
    icon: Hash,
    avatar: 'bg-gradient-to-br from-violet-500 to-purple-600',
    pill: 'bg-violet-50 text-violet-700 ring-violet-100',
  },
};

const typeMeta = (t) => TYPE_META[t] || TYPE_META.count;

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'weight', label: 'Weight' },
  { value: 'volume', label: 'Volume' },
  { value: 'count', label: 'Count' },
];

export default function UnitsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const canWrite = ['owner', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', type: '', isActive: '', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'create', unit: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const listQuery = useQuery({
    queryKey: ['units', filters],
    queryFn: () => masterdataApi.units.list(filters),
  });

  const items = listQuery.data?.data?.items || [];
  const pagination = listQuery.data?.data?.pagination;

  // derived stats for current page
  const stats = useMemo(() => {
    const active = items.filter((u) => u.isActive).length;
    const inactive = items.length - active;
    const types = new Set(items.map((u) => u.type)).size;
    return { total: items.length, active, inactive, types };
  }, [items]);

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? masterdataApi.units.update(id, data) : masterdataApi.units.create(data),
    onSuccess: () => {
      toast(dialog.mode === 'edit' ? 'Unit updated' : 'Unit created', 'success');
      qc.invalidateQueries({ queryKey: ['units'] });
      setDialog({ open: false, mode: 'create', unit: null });
    },
    onError: (e) => toast(e.message || 'Save failed', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => masterdataApi.units.delete(id),
    onSuccess: () => {
      toast('Deleted', 'success');
      qc.invalidateQueries({ queryKey: ['units'] });
      setDeleteTarget(null);
    },
    onError: (e) => toast(e.message || 'Delete failed', 'error'),
  });

  const seedMutation = useMutation({
    mutationFn: () => masterdataApi.seedDefaults(),
    onSuccess: (res) => {
      toast(
        `Seeded ${res.data.unitsCreated} units, ${res.data.godownsCreated} godowns`,
        'success'
      );
      qc.invalidateQueries({ queryKey: ['units'] });
      qc.invalidateQueries({ queryKey: ['godowns'] });
    },
    onError: (e) => toast(e.message, 'error'),
  });

  const onSearch = () => setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

  const clearSearch = () => {
    setSearchInput('');
    setFilters((f) => ({ ...f, search: '', page: 1 }));
  };

  const hasFilters = filters.search || filters.type || filters.isActive;
  const isEmptyFresh = !listQuery.isLoading && items.length === 0 && !hasFilters;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Master Data
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Units
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Measurement units used across products — weight, volume and count.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && items.length === 0 && !listQuery.isLoading && (
            <Button
              variant="outline"
              onClick={() => seedMutation.mutate()}
              disabled={seedMutation.isPending}
              className="gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 hover:text-violet-800"
            >
              <Sparkles className="h-4 w-4" />
              {seedMutation.isPending ? 'Seeding…' : 'Seed Defaults'}
            </Button>
          )}
          {canWrite && (
            <Button
              onClick={() => setDialog({ open: true, mode: 'create', unit: null })}
              className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" /> New Unit
            </Button>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Ruler className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Active" value={stats.active} tone="emerald" />
        <StatCard icon={<X className="h-3.5 w-3.5" />} label="Inactive" value={stats.inactive} tone="red" />
        <StatCard icon={<Layers className="h-3.5 w-3.5" />} label="Types" value={stats.types} tone="indigo" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search name or symbol…"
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
                <th className="px-5 py-3 font-semibold">Unit</th>
                <th className="px-5 py-3 font-semibold">Symbol</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Precision</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-24 animate-pulse rounded bg-zinc-100" />
                          <div className="h-2.5 w-16 animate-pulse rounded bg-zinc-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-5 w-12 animate-pulse rounded-md bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!listQuery.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Ruler className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching units' : 'No units yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing the filters or searching for something else.'
                            : 'Seed the common defaults or create your own.'}
                        </div>
                      </div>
                      {isEmptyFresh && canWrite && (
                        <div className="mt-2 flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => seedMutation.mutate()}
                            disabled={seedMutation.isPending}
                            className="gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {seedMutation.isPending ? 'Seeding…' : 'Seed Defaults'}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => setDialog({ open: true, mode: 'create', unit: null })}
                            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                          >
                            <Plus className="h-3.5 w-3.5" /> New Unit
                          </Button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!listQuery.isLoading &&
                items.map((u) => {
                  const meta = typeMeta(u.type);
                  const TypeIcon = meta.icon;

                  return (
                    <tr
                      key={u.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Unit identity — symbol on gradient tile */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <div
                              className={
                                'flex h-9 w-9 items-center justify-center rounded-lg text-[11px] font-bold tracking-tight text-white shadow-sm ' +
                                meta.avatar
                              }
                            >
                              {u.symbol || '—'}
                            </div>
                            <span
                              className={
                                'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ' +
                                (u.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-900">
                              {u.name}
                            </div>
                            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                              {meta.label}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Symbol chip */}
                      <td className="px-5 py-3.5">
                        {u.symbol ? (
                          <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700">
                            {u.symbol}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* Type pill */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            meta.pill
                          }
                        >
                          <TypeIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </td>

                      {/* Precision */}
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center rounded-md bg-zinc-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600 ring-1 ring-inset ring-zinc-100">
                          {u.decimalPlaces ?? 0} dp
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            (u.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-zinc-100 text-zinc-500 ring-zinc-200')
                          }
                        >
                          <span
                            className={
                              'h-1.5 w-1.5 rounded-full ' +
                              (u.isActive ? 'bg-emerald-500' : 'bg-zinc-400')
                            }
                          />
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          {canWrite && (
                            <ActionBtn
                              title="Edit unit"
                              onClick={() => setDialog({ open: true, mode: 'edit', unit: u })}
                              tone="zinc"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </ActionBtn>
                          )}
                          {user?.role === 'owner' && (
                            <ActionBtn
                              title="Delete permanently"
                              onClick={() => setDeleteTarget(u)}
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

      <UnitDialog
        open={dialog.open}
        onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', unit: null })}
        mode={dialog.mode}
        unit={dialog.unit}
        onSubmit={(data) => saveMutation.mutate({ id: dialog.unit?.id, data })}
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