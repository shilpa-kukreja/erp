'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search, Plus, ArrowRightLeft, AlertTriangle, Package, Boxes,
  TrendingUp, Lock, X, CheckCircle2, PackageX, Clock3, MapPin, Layers,
  ChevronLeft, ChevronRight // 👈 Added pagination icons
} from 'lucide-react';
import { stockApi, masterdataApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';
import { AdjustDialog } from '@/app/components/stock/AdjustDialog';
import { TransferDialog } from '@/app/components/stock/TransferDialog';

const TABS = [
  { id: 'balances', label: 'Balances', icon: Boxes },
  { id: 'low', label: 'Low Stock', icon: AlertTriangle },
  { id: 'reservations', label: 'Reservations', icon: Lock },
];

const TYPE_LABELS = {
  raw: 'Raw',
  packing: 'Packing',
  semi: 'Semi',
  finished: 'Finished',
  traded: 'Traded',
};

const TYPE_META = {
  raw: { avatar: 'bg-gradient-to-br from-amber-500 to-orange-600', pill: 'bg-amber-50 text-amber-700 ring-amber-100' },
  packing: { avatar: 'bg-gradient-to-br from-sky-500 to-blue-600', pill: 'bg-sky-50 text-sky-700 ring-sky-100' },
  semi: { avatar: 'bg-gradient-to-br from-violet-500 to-purple-600', pill: 'bg-violet-50 text-violet-700 ring-violet-100' },
  finished: { avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100' },
  traded: { avatar: 'bg-gradient-to-br from-indigo-500 to-violet-600', pill: 'bg-indigo-50 text-indigo-700 ring-indigo-100' },
};
const typeMeta = (t) => TYPE_META[t] || TYPE_META.finished;

const num = (v) => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });
const initialsOf = (s = '') => s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';
const relTime = (d) => {
  if (!d) return '—';
  const ms = Date.now() - new Date(d).getTime();
  const h = Math.floor(ms / 3.6e6);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const stockStatus = (b) => {
  if (b.physicalQty <= 0) return { label: 'Out', pill: 'bg-zinc-100 text-zinc-600 ring-zinc-200', dot: 'bg-zinc-400', icon: PackageX };
  if (b.isLowStock) return { label: 'Low', pill: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500', icon: AlertTriangle };
  if (b.availableQty <= 0) return { label: 'Reserved', pill: 'bg-amber-50 text-amber-700 ring-amber-100', dot: 'bg-amber-500', icon: Lock };
  return { label: 'OK', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500', icon: CheckCircle2 };
};

export default function StockPage() {
  const { user } = useAuth();
  const canWrite = ['owner', 'office', 'store'].includes(user?.role);

  const [tab, setTab] = useState('balances');
  const [godownId, setGodownId] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [dialog, setDialog] = useState({ type: null, productId: null });
  
  // 👇 Pagination State 👇
  const [page, setPage] = useState(1);
  const limit = 10;

  const godownsQuery = useQuery({
    queryKey: ['godowns', { limit: 200 }],
    queryFn: () => masterdataApi.godowns.list({ limit: 200 }),
  });
  const godowns = godownsQuery.data?.data?.items || [];
  const defaultGodown = godowns.find((g) => g.isDefault);
  const effectiveGodownId = godownId || defaultGodown?.id || '';
  const activeGodown = godowns.find((g) => g.id === effectiveGodownId);

  const balanceFilters = { search, godownId: effectiveGodownId, page, limit };
  const balancesQuery = useQuery({
    queryKey: ['stock-balances', balanceFilters],
    queryFn: () => stockApi.listBalances(balanceFilters),
    enabled: tab === 'balances',
  });

  const lowQuery = useQuery({
    queryKey: ['stock-low', { search, page, limit }],
    queryFn: () => stockApi.listBalances({ search, onlyLowStock: 'true', page, limit }),
    enabled: tab === 'low',
  });

  const resQuery = useQuery({
    queryKey: ['stock-reservations', { page, limit }],
    queryFn: () => stockApi.listReservations({ status: 'active', page, limit }),
    enabled: tab === 'reservations',
  });

  const balances = balancesQuery.data?.data?.items || [];
  const lowItems = lowQuery.data?.data?.items || [];
  const reservations = resQuery.data?.data?.items || [];

  // Get pagination info based on active tab
  const activePagination = tab === 'balances' 
    ? balancesQuery.data?.data?.pagination 
    : tab === 'low' 
    ? lowQuery.data?.data?.pagination 
    : resQuery.data?.data?.pagination;

  // aggregate stats for the current view
  const stats = useMemo(() => {
    const source = tab === 'low' ? lowItems : balances;
    const totalPhysical = source.reduce((s, b) => s + (b.physicalQty || 0), 0);
    const totalReserved = source.reduce((s, b) => s + (b.reservedQty || 0), 0);
    const totalAvailable = source.reduce((s, b) => s + (b.availableQty || 0), 0);
    const lowCount = source.filter((b) => b.isLowStock).length;
    return { totalPhysical, totalReserved, totalAvailable, lowCount, skus: source.length };
  }, [tab, balances, lowItems]);

  // Handlers that reset page to 1
  const onSearch = () => { setSearch(searchInput); setPage(1); };
  const clearSearch = () => { setSearchInput(''); setSearch(''); setPage(1); };
  const changeTab = (newTab) => { setTab(newTab); setPage(1); };
  const changeGodown = (id) => { setGodownId(id); setPage(1); };

  const hasFilters = search || godownId;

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
            Stock
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Live physical, reserved, and available quantities across your godowns.
          </p>
        </div>

        {canWrite && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setDialog({ type: 'transfer', productId: null })}
              className="gap-1.5"
            >
              <ArrowRightLeft className="h-4 w-4" /> Transfer
            </Button>
            <Button
              onClick={() => setDialog({ type: 'adjust', productId: null })}
              className="gap-1.5 bg-zinc-900 hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" /> Adjust Stock
            </Button>
          </div>
        )}
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<Package className="h-3.5 w-3.5" />} label="SKUs" value={stats.skus} tone="indigo" />
        <StatCard icon={<Boxes className="h-3.5 w-3.5" />} label="Physical" value={num(stats.totalPhysical)} tone="zinc" />
        <StatCard icon={<Lock className="h-3.5 w-3.5" />} label="Reserved" value={num(stats.totalReserved)} tone="amber" />
        <StatCard icon={<AlertTriangle className="h-3.5 w-3.5" />} label="Low Stock" value={stats.lowCount} tone={stats.lowCount > 0 ? 'red' : 'emerald'} />
      </div>

      {/* Segmented tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
        {TABS.map((t) => {
          const Icon = t.icon;
          const count = t.id === 'balances' ? balances.length : t.id === 'low' ? lowItems.length : reservations.length;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => changeTab(t.id)}
              className={
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ' +
                (active ? 'bg-zinc-900 text-white shadow-sm' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900')
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              <span className={'rounded-full px-1.5 py-0.5 text-[9px] font-semibold ' + (active ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500')}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      {(tab === 'balances' || tab === 'low') && (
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
              <button type="button" onClick={clearSearch} className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {tab === 'balances' && (
            <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm">
              <MapPin className="h-3.5 w-3.5 text-zinc-400" />
              <select
                value={effectiveGodownId}
                onChange={(e) => changeGodown(e.target.value)}
                className="cursor-pointer bg-transparent text-sm text-zinc-900 focus:outline-none"
              >
                {godowns.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}{g.isDefault ? ' · default' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button variant="outline" onClick={onSearch} className="gap-1.5">
            <Search className="h-3.5 w-3.5" /> Search
          </Button>
        </div>
      )}

      {/* ============ BALANCES TAB ============ */}
      {tab === 'balances' && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          {activeGodown && (
            <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-5 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-zinc-600">
                <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                <span>
                  Showing stock for <span className="font-semibold text-zinc-900">{activeGodown.name}</span>
                  {activeGodown.isDefault && <span className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-700 ring-1 ring-inset ring-amber-100">default</span>}
                </span>
              </div>
              <span className="text-zinc-400">{balances.length} {balances.length === 1 ? 'SKU' : 'SKUs'}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 text-right font-semibold">Physical</th>
                  <th className="px-5 py-3 text-right font-semibold">Reserved</th>
                  <th className="px-5 py-3 text-right font-semibold">Available</th>
                  <th className="px-5 py-3 font-semibold">Level</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {balancesQuery.isLoading && Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-zinc-100 last:border-0">
                      <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" /><div className="space-y-1.5"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /><div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" /></div></div></td>
                      <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-2 w-32 animate-pulse rounded-full bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" /></td>
                    </tr>
                  ))}

                {!balancesQuery.isLoading && balances.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100"><Boxes className="h-6 w-6 text-zinc-400" /></div>
                        <div><div className="text-sm font-semibold text-zinc-900">{hasFilters ? 'No matching products' : 'No stock records'}</div><div className="mt-1 text-xs text-zinc-500">{hasFilters ? 'Try clearing filters or adjusting your search.' : 'Adjust stock to create your first balance.'}</div></div>
                      </div>
                    </td>
                  </tr>
                )}

                {!balancesQuery.isLoading && balances.map((b) => {
                    const meta = typeMeta(b.type);
                    const st = stockStatus(b);
                    const StIcon = st.icon;
                    const pct = b.reorderPoint > 0 ? Math.min(100, Math.round((b.availableQty / b.reorderPoint) * 100)) : b.availableQty > 0 ? 100 : 0;
                    const barColor = b.isLowStock ? 'bg-red-500' : pct >= 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-gradient-to-r from-indigo-500 to-violet-500' : 'bg-gradient-to-r from-amber-400 to-amber-500';

                    return (
                      <tr key={b.productId} className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className={'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-sm ' + meta.avatar}>{initialsOf(b.name)}</div>
                            <div className="min-w-0"><div className="truncate text-sm font-semibold text-zinc-900">{b.name}</div><div className="mt-0.5 font-mono text-[10px] text-zinc-500">{b.sku}</div></div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5"><span className={'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' + meta.pill}>{TYPE_LABELS[b.type] || b.type}</span></td>
                        <td className="px-5 py-3.5 text-right"><div className="text-sm font-medium tabular-nums text-zinc-900">{num(b.physicalQty)}</div><div className="text-[10px] text-zinc-400">{b.unit?.symbol || '—'}</div></td>
                        <td className="px-5 py-3.5 text-right"><div className="text-sm font-medium tabular-nums text-amber-600">{num(b.reservedQty)}</div><div className="text-[10px] text-zinc-400">{b.unit?.symbol || '—'}</div></td>
                        <td className="px-5 py-3.5 text-right"><div className={'text-sm font-bold tabular-nums ' + (b.availableQty <= 0 ? 'text-red-600' : 'text-zinc-900')}>{num(b.availableQty)}</div><div className="text-[10px] text-zinc-400">{b.unit?.symbol || '—'}</div></td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100"><div className={'h-full rounded-full transition-all ' + barColor} style={{ width: `${pct}%` }} /></div>
                            <span className="w-9 text-right text-[10px] tabular-nums text-zinc-500">{pct}%</span>
                          </div>
                          <div className="mt-1 text-[10px] text-zinc-400">reorder @ {num(b.reorderPoint)}</div>
                        </td>
                        <td className="px-5 py-3.5"><span className={'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' + st.pill}><StIcon className="h-3 w-3" />{st.label}</span></td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {/* 👇 PAGINATION 👇 */}
          {activePagination && (
            <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
              <div>Showing page <span className="font-semibold text-zinc-900">{activePagination.page}</span> of <span className="font-semibold text-zinc-900">{activePagination.totalPages}</span> · <span className="font-semibold text-zinc-900">{activePagination.total}</span> entries</div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-3.5 w-3.5" /> Prev</Button>
                <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page >= activePagination.totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============ LOW STOCK TAB ============ */}
      {tab === 'low' && (
        <>
          {lowItems.length > 0 && !lowQuery.isLoading && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-4 ring-1 ring-red-100">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500 text-white shadow-sm shadow-red-200"><AlertTriangle className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-red-900">{lowItems.length} {lowItems.length === 1 ? 'product is' : 'products are'} below their reorder point</div><div className="mt-0.5 text-xs text-red-700/80">Restock these items to avoid stock-outs.</div></div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 text-right font-semibold">On Hand</th>
                    <th className="px-5 py-3 text-right font-semibold">Reorder At</th>
                    <th className="px-5 py-3 text-right font-semibold">Shortage</th>
                    <th className="px-5 py-3 font-semibold">Breakdown</th>
                  </tr>
                </thead>
                <tbody>
                  {lowQuery.isLoading && Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i} className="border-b border-zinc-100 last:border-0">
                        <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" /><div className="space-y-1.5"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /><div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" /></div></div></td>
                        <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                        <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                        <td className="px-5 py-4"><div className="ml-auto h-3 w-14 animate-pulse rounded bg-zinc-100" /></td>
                        <td className="px-5 py-4"><div className="h-3 w-40 animate-pulse rounded bg-zinc-100" /></td>
                      </tr>
                    ))}

                  {!lowQuery.isLoading && lowItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-16">
                        <div className="flex flex-col items-center gap-3 text-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50"><CheckCircle2 className="h-6 w-6 text-emerald-500" /></div>
                          <div><div className="text-sm font-semibold text-zinc-900">All stocked up</div><div className="mt-1 text-xs text-zinc-500">Every product is above its reorder point.</div></div>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!lowQuery.isLoading && lowItems.map((b) => {
                      const meta = typeMeta(b.type);
                      const shortage = Math.max(0, (b.reorderPoint || 0) - (b.physicalQty || 0));
                      return (
                        <tr key={b.productId} className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-red-50/20">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-sm ' + meta.avatar}>{initialsOf(b.name)}</div>
                              <div className="min-w-0"><div className="truncate text-sm font-semibold text-zinc-900">{b.name}</div><div className="mt-0.5 font-mono text-[10px] text-zinc-500">{b.sku}</div></div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right"><span className="text-sm font-bold tabular-nums text-red-600">{num(b.physicalQty)}</span><span className="ml-1 text-[10px] text-zinc-400">{b.unit?.symbol || ''}</span></td>
                          <td className="px-5 py-3.5 text-right text-sm tabular-nums text-zinc-500">{num(b.reorderPoint)}</td>
                          <td className="px-5 py-3.5 text-right"><span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 ring-1 ring-inset ring-red-100">−{num(shortage)}</span></td>
                          <td className="px-5 py-3.5">
                            {b.breakdown?.length ? (
                              <div className="flex flex-wrap gap-1">
                                {b.breakdown.map((x, i) => (
                                  <span key={i} className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600"><MapPin className="h-2.5 w-2.5" />{x.godownName}: {num(x.physicalQty)}</span>
                                ))}
                              </div>
                            ) : <span className="text-xs text-zinc-300">—</span>}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            {/* 👇 PAGINATION 👇 */}
            {activePagination && (
              <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
                <div>Showing page <span className="font-semibold text-zinc-900">{activePagination.page}</span> of <span className="font-semibold text-zinc-900">{activePagination.totalPages}</span> · <span className="font-semibold text-zinc-900">{activePagination.total}</span> entries</div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-3.5 w-3.5" /> Prev</Button>
                  <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page >= activePagination.totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============ RESERVATIONS TAB ============ */}
      {tab === 'reservations' && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Godown</th>
                  <th className="px-5 py-3 text-right font-semibold">Qty</th>
                  <th className="px-5 py-3 font-semibold">Since</th>
                </tr>
              </thead>
              <tbody>
                {resQuery.isLoading && Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="border-b border-zinc-100 last:border-0">
                      <td className="px-5 py-4"><div className="h-3 w-20 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-9 w-9 animate-pulse rounded-lg bg-zinc-100" /><div className="space-y-1.5"><div className="h-3 w-32 animate-pulse rounded bg-zinc-100" /><div className="h-2.5 w-20 animate-pulse rounded bg-zinc-100" /></div></div></td>
                      <td className="px-5 py-4"><div className="h-3 w-24 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="ml-auto h-3 w-12 animate-pulse rounded bg-zinc-100" /></td>
                      <td className="px-5 py-4"><div className="h-3 w-16 animate-pulse rounded bg-zinc-100" /></td>
                    </tr>
                  ))}

                {!resQuery.isLoading && reservations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-16">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100"><Lock className="h-6 w-6 text-zinc-400" /></div>
                        <div><div className="text-sm font-semibold text-zinc-900">No active reservations</div><div className="mt-1 text-xs text-zinc-500">Reserved stock appears here while orders are pending.</div></div>
                      </div>
                    </td>
                  </tr>
                )}

                {!resQuery.isLoading && reservations.map((r) => (
                    <tr key={r.id} className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30">
                      <td className="px-5 py-3.5"><span className="font-mono text-xs font-semibold text-indigo-600">#{r.orderId?.slice(-8)}</span></td>
                      <td className="px-5 py-3.5"><div className="min-w-0"><div className="truncate text-sm font-medium text-zinc-900">{r.productName || '—'}</div><div className="mt-0.5 font-mono text-[10px] text-zinc-500">{r.productSku || '—'}</div></div></td>
                      <td className="px-5 py-3.5"><div className="flex items-center gap-1.5 text-xs text-zinc-600"><MapPin className="h-3 w-3 text-zinc-400" />{r.godownName || '—'}</div></td>
                      <td className="px-5 py-3.5 text-right"><span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-700 ring-1 ring-inset ring-amber-100">{num(r.qty)}</span></td>
                      <td className="px-5 py-3.5"><div className="flex items-center gap-1.5 text-xs text-zinc-500"><Clock3 className="h-3 w-3 text-zinc-400" />{relTime(r.createdAt)}</div></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {/* 👇 PAGINATION 👇 */}
          {activePagination && (
            <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
              <div>Showing page <span className="font-semibold text-zinc-900">{activePagination.page}</span> of <span className="font-semibold text-zinc-900">{activePagination.totalPages}</span> · <span className="font-semibold text-zinc-900">{activePagination.total}</span> entries</div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-3.5 w-3.5" /> Prev</Button>
                <Button variant="outline" size="sm" className="h-7 gap-1 px-2" disabled={activePagination.page >= activePagination.totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          )}
        </div>
      )}

      <AdjustDialog open={dialog.type === 'adjust'} onOpenChange={(o) => !o && setDialog({ type: null, productId: null })} godowns={godowns} defaultGodownId={effectiveGodownId} />
      <TransferDialog open={dialog.type === 'transfer'} onOpenChange={(o) => !o && setDialog({ type: null, productId: null })} godowns={godowns} />
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  const tones = {
    zinc: { bg: 'bg-zinc-100 text-zinc-500', val: 'text-zinc-900' },
    indigo: { bg: 'bg-indigo-50 text-indigo-600', val: 'text-indigo-700' },
    amber: { bg: 'bg-amber-50 text-amber-600', val: 'text-amber-600' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red: { bg: 'bg-red-50 text-red-600', val: 'text-red-600' },
  };
  const t = tones[tone] || tones.zinc;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={'flex h-6 w-6 items-center justify-center rounded-md ' + t.bg}>{icon}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</span>
      </div>
      <div className={'mt-2 truncate text-lg font-bold tabular-nums ' + t.val}>{value}</div>
    </div>
  );
}