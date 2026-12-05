'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Trash2, Package, FlaskConical, Box,
  Layers, ShoppingBag, Tag, AlertTriangle, ArrowUpRight, X, IndianRupee,
} from 'lucide-react';
import { masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { ProductDialog } from '@/app/components/masterdata/ProductDialog';

const TYPE_LABELS = {
  raw: 'Raw Material',
  packing: 'Packing',
  semi: 'Semi-Finished',
  finished: 'Finished',
  traded: 'Traded',
};

// premium identity per type — icon + avatar gradient + pill
const TYPE_META = {
  raw: {
    icon: FlaskConical,
    avatar: 'bg-gradient-to-br from-amber-500 to-orange-600',
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
  },
  packing: {
    icon: Box,
    avatar: 'bg-gradient-to-br from-sky-500 to-blue-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-100',
  },
  semi: {
    icon: Layers,
    avatar: 'bg-gradient-to-br from-violet-500 to-purple-600',
    pill: 'bg-violet-50 text-violet-700 ring-violet-100',
  },
  finished: {
    icon: Package,
    avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  },
  traded: {
    icon: ShoppingBag,
    avatar: 'bg-gradient-to-br from-indigo-500 to-violet-600',
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
  },
};

const typeMeta = (t) => TYPE_META[t] || TYPE_META.finished;

const rupees = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'raw', label: 'Raw' },
  { value: 'packing', label: 'Packing' },
  { value: 'semi', label: 'Semi' },
  { value: 'finished', label: 'Finished' },
  { value: 'traded', label: 'Traded' },
];

export default function ProductsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const canWrite = ['owner', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', type: '', isActive: '', page: 1, limit: 10 });
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'create', product: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const listQuery = useQuery({
    queryKey: ['products', filters],
    queryFn: () => masterdataApi.products.list(filters),
  });
  const unitsQuery = useQuery({
    queryKey: ['units', { limit: 200 }],
    queryFn: () => masterdataApi.units.list({ limit: 200 }),
  });

  const items = listQuery.data?.data?.items || [];
  const pagination = listQuery.data?.data?.pagination;
  const units = unitsQuery.data?.data?.items || [];

  // derived stats for current page
  const stats = useMemo(() => {
    const active = items.filter((p) => p.isActive).length;
    const inactive = items.length - active;
    const types = new Set(items.map((p) => p.type)).size;
    return { total: items.length, active, inactive, types };
  }, [items]);

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? masterdataApi.products.update(id, data) : masterdataApi.products.create(data),
    onSuccess: () => {
      toast(dialog.mode === 'edit' ? 'Product updated' : 'Product created', 'success');
      qc.invalidateQueries({ queryKey: ['products'] });
      setDialog({ open: false, mode: 'create', product: null });
    },
    onError: (e) => toast(e.message || 'Save failed', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => masterdataApi.products.delete(id),
    onSuccess: () => {
      toast('Deleted', 'success');
      qc.invalidateQueries({ queryKey: ['products'] });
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
            Inventory
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            Products
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Raw, packing, semi-finished, finished and traded items.
          </p>
        </div>
        {canWrite && (
          <Button
            onClick={() => setDialog({ open: true, mode: 'create', product: null })}
            disabled={units.length === 0}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> New Product
          </Button>
        )}
      </div>

      {/* Warning: no units */}
      {units.length === 0 && !unitsQuery.isLoading && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 ring-1 ring-amber-100">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-sm">
            <div className="font-semibold">You need a unit first</div>
            <div className="mt-0.5 text-amber-800/80">
              Products need a unit of measure.{' '}
              <a href="/masterdata/units" className="font-medium underline underline-offset-2">
                Create a Unit →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Package className="h-3.5 w-3.5" />} label="Total" value={stats.total} tone="zinc" />
        <StatCard icon={<Box className="h-3.5 w-3.5" />} label="Active" value={stats.active} tone="emerald" />
        <StatCard icon={<X className="h-3.5 w-3.5" />} label="Inactive" value={stats.inactive} tone="red" />
        <StatCard icon={<Tag className="h-3.5 w-3.5" />} label="Types" value={stats.types} tone="indigo" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search name, SKU, HSN…"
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
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Unit</th>
                <th className="px-5 py-3 font-semibold">HSN</th>
                <th className="px-5 py-3 font-semibold">GST</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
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
                          <div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-10 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-3 w-10 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!listQuery.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Package className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching products' : 'No products yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing the filters or searching for something else.'
                            : 'Create your first product to get started.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && units.length > 0 && (
                        <Button
                          onClick={() => setDialog({ open: true, mode: 'create', product: null })}
                          size="sm"
                          className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> New Product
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

                  return (
                    <tr
                      key={p.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm ' +
                              meta.avatar
                            }
                          >
                            <TypeIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-900">
                              {p.name}
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                              {p.sku}
                            </div>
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

                      {/* Unit */}
                      <td className="px-5 py-3.5">
                        {p.unit?.symbol ? (
                          <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                            {p.unit.symbol}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* HSN */}
                      <td className="px-5 py-3.5">
                        {p.hsnCode ? (
                          <span className="font-mono text-xs text-zinc-600">{p.hsnCode}</span>
                        ) : (
                          <span className="text-xs text-zinc-300">—</span>
                        )}
                      </td>

                      {/* GST */}
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-medium tabular-nums text-zinc-700">
                          {p.taxRate ?? 0}%
                        </span>
                      </td>

                      {/* Price */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-0.5 font-semibold tabular-nums text-zinc-900">
                          {rupees(p.basePricePaise)}
                        </div>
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
                              title="Edit product"
                              onClick={() => setDialog({ open: true, mode: 'edit', product: p })}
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

      <ProductDialog
        open={dialog.open}
        onOpenChange={(open) => !open && setDialog({ open: false, mode: 'create', product: null })}
        mode={dialog.mode}
        product={dialog.product}
        units={units}
        onSubmit={(data) => saveMutation.mutate({ id: dialog.product?.id, data })}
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