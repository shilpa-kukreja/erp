'use client';
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Pencil, Power, FlaskConical, Layers, CheckCircle2,
  XCircle, Package, X, ChevronLeft, ChevronRight, ArrowUpRight,
  ClipboardList, Beaker, Factory,
} from 'lucide-react';
import { productionApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { BomDialog } from '@/app/components/production/BomDialog';

const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'B';

const TONE_STYLES = {
  emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100' },
  red:     { bg: 'bg-red-50 text-red-600',         val: 'text-red-600',     dot: 'bg-red-500',     pill: 'bg-red-50 text-red-700 ring-red-100' },
  indigo:  { bg: 'bg-indigo-50 text-indigo-600',   val: 'text-indigo-700',  dot: 'bg-indigo-500',  pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100' },
  zinc:    { bg: 'bg-zinc-100 text-zinc-500',      val: 'text-zinc-900',    dot: 'bg-zinc-400',    pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200' },
  violet:  { bg: 'bg-violet-50 text-violet-600',   val: 'text-violet-700',  dot: 'bg-violet-500',  pill: 'bg-violet-50 text-violet-700 ring-violet-100' },
  amber:   { bg: 'bg-amber-50 text-amber-600',     val: 'text-amber-600',   dot: 'bg-amber-500',   pill: 'bg-amber-50 text-amber-700 ring-amber-100' },
};

// complexity tiers based on material count
const complexityOf = (n) => {
  if (n <= 3) return { label: 'Simple', tone: 'emerald' };
  if (n <= 7) return { label: 'Moderate', tone: 'amber' };
  return { label: 'Complex', tone: 'violet' };
};

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export default function BomsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const canWrite = ['owner', 'store', 'office'].includes(user?.role);

  const [filters, setFilters] = useState({ search: '', isActive: '', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'create', bom: null });

  const listQ = useQuery({
    queryKey: ['boms', filters],
    queryFn: () => productionApi.boms.list(filters),
  });
  const items = listQ.data?.data?.items || [];
  const pagination = listQ.data?.data?.pagination;

  // derived stats
  const stats = useMemo(() => {
    const active = items.filter((b) => b.isActive).length;
    const inactive = items.length - active;
    const totalMaterials = items.reduce((s, b) => s + (b.items?.length || 0), 0);
    const complex = items.filter((b) => (b.items?.length || 0) > 7).length;
    return { total: items.length, active, inactive, totalMaterials, complex };
  }, [items]);

  const statusCounts = useMemo(() => {
    const counts = { '': items.length, true: 0, false: 0 };
    items.forEach((b) => {
      if (b.isActive) counts.true++;
      else counts.false++;
    });
    return counts;
  }, [items]);

  const saveMut = useMutation({
    mutationFn: ({ id, data }) =>
      id ? productionApi.boms.update(id, data) : productionApi.boms.create(data),
    onSuccess: () => {
      toast(dialog.mode === 'edit' ? 'BOM updated' : 'BOM created', 'success');
      qc.invalidateQueries({ queryKey: ['boms'] });
      setDialog({ open: false, mode: 'create', bom: null });
    },
    onError: (e) => toast(e.message || 'Save failed', 'error'),
  });

  const deactivateMut = useMutation({
    mutationFn: (id) => productionApi.boms.update(id, { isActive: false }),
    onSuccess: () => {
      toast('BOM deactivated', 'success');
      qc.invalidateQueries({ queryKey: ['boms'] });
    },
    onError: (e) => toast(e.message, 'error'),
  });

  const onSearch = () =>
    setFilters((f) => ({ ...f, search: searchInput, page: 1 }));

  const clearSearch = () => {
    setSearchInput('');
    setFilters((f) => ({ ...f, search: '', page: 1 }));
  };

  const hasFilters = !!filters.search || !!filters.isActive;

  // pagination
  const currentPage = pagination?.page || filters.page;
  const totalPages = pagination?.totalPages || 1;
  const totalCount = pagination?.total || items.length;
  const showPagination = totalCount > 0;
  const showPageNumbers = totalPages > 1;

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const set = new Set([
      1, totalPages,
      Math.max(1, currentPage - 1),
      currentPage,
      Math.min(totalPages, currentPage + 1),
    ]);
    const arr = [...set].sort((a, b) => a - b);
    const out = [];
    arr.forEach((n, i) => {
      if (i > 0 && n - arr[i - 1] > 1) out.push('…');
      out.push(n);
    });
    return out;
  }, [currentPage, totalPages]);

  const gotoPage = (n) =>
    setFilters((f) => ({ ...f, page: Math.min(Math.max(1, n), totalPages) }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Production
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            BOMs & Recipes
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Bill of materials — one active recipe per product.
          </p>
        </div>
        {canWrite && (
          <Button
            onClick={() => setDialog({ open: true, mode: 'create', bom: null })}
            className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> New BOM
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<FlaskConical className="h-3.5 w-3.5" />}
          label="Total BOMs"
          value={stats.total}
          tone="indigo"
        />
        <StatCard
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          label="Active"
          value={stats.active}
          tone="emerald"
        />
        <StatCard
          icon={<Layers className="h-3.5 w-3.5" />}
          label="Materials"
          value={stats.totalMaterials}
          tone="violet"
        />
        <StatCard
          icon={<Beaker className="h-3.5 w-3.5" />}
          label="Complex"
          value={stats.complex}
          tone={stats.complex > 0 ? 'amber' : 'zinc'}
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            placeholder="Search product or SKU…"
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

        <Button variant="outline" onClick={onSearch} className="gap-1.5">
          <Search className="h-3.5 w-3.5" /> Search
        </Button>

        {hasFilters && (
          <Button
            variant="outline"
            onClick={() => {
              setSearchInput('');
              setFilters({ search: '', isActive: '', page: 1, limit: 20 });
            }}
            className="gap-1.5 text-zinc-600"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Status tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm w-fit">
        {STATUS_TABS.map((t) => {
          const active = filters.isActive === t.value;
          const count = statusCounts[t.value] ?? 0;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, isActive: t.value, page: 1 }))}
              className={
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
                (active
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
              }
            >
              {t.label}
              <span
                className={
                  'rounded-full px-1.5 py-0.5 text-[9px] font-semibold ' +
                  (active ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500')
                }
              >
                {count}
              </span>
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
                <th className="px-5 py-3 text-right font-semibold">Output</th>
                <th className="px-5 py-3 font-semibold">Materials</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listQ.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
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
                    <td className="px-5 py-4"><div className="ml-auto h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-24 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    <td className="px-5 py-4" />
                  </tr>
                ))}

              {!listQ.isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
                        <FlaskConical className="h-6 w-6 text-indigo-500" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {hasFilters ? 'No matching BOMs' : 'No BOMs yet'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {hasFilters
                            ? 'Try clearing filters or searching for something else.'
                            : 'Create your first recipe to start producing products.'}
                        </div>
                      </div>
                      {!hasFilters && canWrite && (
                        <Button
                          size="sm"
                          onClick={() => setDialog({ open: true, mode: 'create', bom: null })}
                          className="mt-2 gap-1.5 bg-zinc-900 hover:bg-zinc-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> New BOM
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!listQ.isLoading &&
                items.map((b) => {
                  const materialCount = b.items?.length || 0;
                  const complexity = complexityOf(materialCount);
                  const cTone = TONE_STYLES[complexity.tone];
                  const statusTone = b.isActive ? TONE_STYLES.emerald : TONE_STYLES.red;

                  return (
                    <tr
                      key={b.id}
                      className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                              {initialsOf(b.productName)}
                            </div>
                            {b.isActive && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-900">
                              {b.productName}
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                              {b.productSku}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Output qty */}
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-zinc-700">
                          <Factory className="h-3 w-3 text-zinc-500" />
                          {b.outputQty}
                        </span>
                      </td>

                      {/* Materials + complexity */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                              cTone.pill
                            }
                          >
                            <Layers className="h-3 w-3" />
                            {materialCount} {materialCount === 1 ? 'item' : 'items'}
                          </span>
                          <span
                            className={
                              'text-[10px] font-medium uppercase tracking-wider ' +
                              cTone.val
                            }
                          >
                            {complexity.label}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            statusTone.pill
                          }
                        >
                          <span className={'h-1.5 w-1.5 rounded-full ' + statusTone.dot} />
                          {b.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          {canWrite && (
                            <>
                              <ActionBtn
                                title="Edit BOM"
                                onClick={() => setDialog({ open: true, mode: 'edit', bom: b })}
                                tone="zinc"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </ActionBtn>
                              {b.isActive && (
                                <ActionBtn
                                  title="Deactivate BOM"
                                  onClick={() => deactivateMut.mutate(b.id)}
                                  disabled={deactivateMut.isPending}
                                  tone="red"
                                >
                                  <Power className="h-3.5 w-3.5" />
                                </ActionBtn>
                              )}
                            </>
                          )}
                          {!canWrite && (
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

        {/* Pagination — always shown when there's data */}
        {!listQ.isLoading && showPagination && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing{' '}
              <span className="font-semibold text-zinc-900">
                {(currentPage - 1) * filters.limit + 1}–
                {(currentPage - 1) * filters.limit + items.length}
              </span>{' '}
              of <span className="font-semibold text-zinc-900">{totalCount}</span>{' '}
              {totalCount === 1 ? 'BOM' : 'BOMs'}
              {showPageNumbers && (
                <>
                  {' '}· page{' '}
                  <span className="font-semibold text-zinc-900">{currentPage}</span> of{' '}
                  <span className="font-semibold text-zinc-900">{totalPages}</span>
                </>
              )}
            </div>

            {showPageNumbers && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2"
                  disabled={currentPage <= 1}
                  onClick={() => gotoPage(currentPage - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>

                {pageNumbers.map((n, i) =>
                  n === '…' ? (
                    <span key={'e' + i} className="px-1 text-zinc-400">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => gotoPage(n)}
                      className={
                        'flex h-7 min-w-[28px] items-center justify-center rounded-md px-2 text-xs font-medium transition-colors ' +
                        (n === currentPage
                          ? 'bg-zinc-900 text-white shadow-sm'
                          : 'text-zinc-600 hover:bg-zinc-100')
                      }
                    >
                      {n}
                    </button>
                  )
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2"
                  disabled={currentPage >= totalPages}
                  onClick={() => gotoPage(currentPage + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <BomDialog
        open={dialog.open}
        onOpenChange={(o) => !o && setDialog({ open: false, mode: 'create', bom: null })}
        mode={dialog.mode}
        bom={dialog.bom}
        onSubmit={(data) => saveMut.mutate({ id: dialog.bom?.id, data })}
        saving={saveMut.isPending}
      />
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const t = TONE_STYLES[tone] || TONE_STYLES.zinc;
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

function ActionBtn({ children, title, onClick, disabled, tone = 'zinc' }) {
  const tones = {
    zinc: 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900',
    red: 'text-zinc-500 hover:bg-red-50 hover:text-red-600',
    indigo: 'text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600',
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