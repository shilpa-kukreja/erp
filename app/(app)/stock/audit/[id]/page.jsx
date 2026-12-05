'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle2, ScanBarcode, Save, Search, X,
  Camera, CameraOff, ScanLine, Package, ClipboardList, Warehouse,
  Calendar, TrendingUp, TrendingDown, ArrowRight, Minus,
  ChevronLeft, ChevronRight, AlertCircle, PackageCheck, Lock,
  FileWarning,
} from 'lucide-react';
import { auditApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { ConfirmDialog } from '@/app/components/ui/alert-dialog';
import { Html5Qrcode } from 'html5-qrcode';

const PAGE_SIZE = 15;

const STATUS_META = {
  open: {
    label: 'In Progress',
    icon: ClipboardList,
    pill: 'bg-amber-50 text-amber-700 ring-amber-100',
    dot: 'bg-amber-500',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    icon: X,
    pill: 'bg-red-50 text-red-700 ring-red-100',
    dot: 'bg-red-500',
  },
};

const statusMeta = (s) => STATUS_META[s] || STATUS_META.open;

const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });

const dateFmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

export default function AuditDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const canWrite = ['owner', 'store'].includes(user?.role);

  const [scanInput, setScanInput] = useState('');
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [localCounts, setLocalCounts] = useState({});
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [savePending, setSavePending] = useState({});
  const scannerRef = useRef(null);

  const q = useQuery({ queryKey: ['audit', id], queryFn: () => auditApi.get(id) });
  const audit = q.data?.data?.audit;

  useEffect(() => {
    if (audit) {
      const counts = {};
      audit.items.forEach((i) => {
        counts[i.productId] = i.countedQty ?? 0;
      });
      setLocalCounts(counts);
    }
  }, [audit]);

  const updateMut = useMutation({
    mutationFn: (data) => auditApi.updateCount(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['audit', id] }),
    onError: (e) => toast(e.message, 'error'),
    onSettled: (_, __, variables) => {
      setSavePending((p) => ({ ...p, [variables.productId]: false }));
    },
  });

  const completeMut = useMutation({
    mutationFn: () => auditApi.complete(id),
    onSuccess: () => {
      toast('Audit completed. Stock adjusted.', 'success');
      qc.invalidateQueries({ queryKey: ['audit', id] });
      qc.invalidateQueries({ queryKey: ['audits'] });
      qc.invalidateQueries({ queryKey: ['stock-balances'] });
      setCompleteOpen(false);
    },
    onError: (e) => toast(e.message, 'error'),
  });

  const handleScan = (code) => {
    if (!audit) return;
    const sku = code.replace('PRD-', '');
    const item = audit.items.find((i) => i.productSku === sku);
    if (!item) return toast('Product not in this audit list', 'error');

    const currentCount = Number(localCounts[item.productId] || 0);
    const newCount = currentCount + 1;

    setLocalCounts((prev) => ({ ...prev, [item.productId]: newCount }));
    setSavePending((p) => ({ ...p, [item.productId]: true }));
    updateMut.mutate({ productId: item.productId, countedQty: newCount });
    toast(`Scanned: ${item.productName} (${newCount})`, 'success');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleScan(scanInput.trim());
      setScanInput('');
    }
  };

  const saveManualCount = (productId, val) => {
    const num = Number(val);
    if (Number.isNaN(num) || num < 0) return;
    setLocalCounts((prev) => ({ ...prev, [productId]: num }));
    setSavePending((p) => ({ ...p, [productId]: true }));
    updateMut.mutate({ productId, countedQty: num });
  };

  useEffect(() => {
    if (isScannerActive && !scannerRef.current) {
      const html5Qrcode = new Html5Qrcode('reader');
      scannerRef.current = html5Qrcode;
      html5Qrcode
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => handleScan(decodedText),
          () => {}
        )
        .catch(() => {
          toast('Camera error', 'error');
          setIsScannerActive(false);
        });
    }
    return () => {
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .then(() => {
            scannerRef.current.clear();
            scannerRef.current = null;
          })
          .catch(console.error);
      }
    };
  }, [isScannerActive]);

  // ---------- derived ----------
  const items = audit?.items || [];
  const isEditable = audit?.status === 'open' && canWrite;

  // stats
  const stats = useMemo(() => {
    let totalSystem = 0;
    let totalCounted = 0;
    let countedItems = 0;
    let diffItems = 0;
    let netDiff = 0;

    items.forEach((i) => {
      const counted = Number(localCounts[i.productId] ?? i.countedQty ?? 0);
      totalSystem += Number(i.systemQty || 0);
      totalCounted += counted;
      if (counted > 0) countedItems += 1;
      const d = counted - Number(i.systemQty || 0);
      if (d !== 0) {
        diffItems += 1;
        netDiff += d;
      }
    });

    const progress = items.length ? Math.round((countedItems / items.length) * 100) : 0;
    return {
      totalSystem, totalCounted, countedItems, diffItems, netDiff, progress,
      totalItems: items.length,
    };
  }, [items, localCounts]);

  // filtered + paginated list
  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const s = search.toLowerCase();
    return items.filter(
      (i) =>
        i.productName?.toLowerCase().includes(s) ||
        i.productSku?.toLowerCase().includes(s)
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-10 w-56 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
          <FileWarning className="h-6 w-6 text-zinc-400" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">Audit not found</h2>
        <p className="text-sm text-zinc-500">
          This audit may have been removed or the link is invalid.
        </p>
        <Link href="/stock/audit">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to audits
          </Button>
        </Link>
      </div>
    );
  }

  const meta = statusMeta(audit.status);
  const StatusIcon = meta.icon;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/stock/audit">
            <Button variant="ghost" size="sm" className="gap-1.5 text-zinc-600">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="h-8 w-px bg-zinc-200" />
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
                  {audit.auditNo}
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
              <div className="mt-0.5 flex items-center gap-3 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Warehouse className="h-3 w-3" />
                  {audit.godownName}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {dateFmt(audit.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {isEditable && (
          <Button
            onClick={() => setCompleteOpen(true)}
            disabled={completeMut.isPending}
            className="gap-1.5 bg-emerald-600 shadow-md shadow-emerald-200 hover:bg-emerald-700"
          >
            <PackageCheck className="h-4 w-4" />
            {completeMut.isPending ? 'Finishing…' : 'Finish & Adjust Stock'}
          </Button>
        )}

        {!isEditable && (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-600">
            <Lock className="h-3.5 w-3.5" />
            {audit.status === 'completed' ? 'Completed — read only' : 'Read only'}
          </div>
        )}
      </div>

      {/* ============ STATS + PROGRESS ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Counting Progress
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-zinc-900">
                {stats.countedItems}
              </span>
              <span className="text-sm text-zinc-500">of {stats.totalItems} items counted</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stats.diffItems > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-orange-700 ring-1 ring-inset ring-orange-100">
                <AlertCircle className="h-3 w-3" />
                {stats.diffItems} {stats.diffItems === 1 ? 'variance' : 'variances'}
              </span>
            )}
            <div
              className={
                'flex h-14 w-14 items-center justify-center rounded-full text-sm font-bold tabular-nums ring-4 ' +
                (stats.progress === 100
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                  : 'bg-indigo-50 text-indigo-700 ring-indigo-100')
              }
            >
              {stats.progress}%
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={
              'h-full rounded-full transition-all duration-500 ' +
              (stats.progress === 100
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500')
            }
            style={{ width: `${stats.progress}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat
            icon={<Package className="h-3.5 w-3.5" />}
            label="System Qty"
            value={fmt(stats.totalSystem)}
            tone="zinc"
          />
          <MiniStat
            icon={<ClipboardList className="h-3.5 w-3.5" />}
            label="Counted Qty"
            value={fmt(stats.totalCounted)}
            tone="indigo"
          />
          <MiniStat
            icon={
              stats.netDiff > 0 ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : stats.netDiff < 0 ? (
                <TrendingDown className="h-3.5 w-3.5" />
              ) : (
                <Minus className="h-3.5 w-3.5" />
              )
            }
            label="Net Variance"
            value={
              stats.netDiff > 0
                ? '+' + fmt(stats.netDiff)
                : stats.netDiff < 0
                ? '−' + fmt(Math.abs(stats.netDiff))
                : '0'
            }
            tone={
              stats.netDiff > 0 ? 'emerald' : stats.netDiff < 0 ? 'red' : 'zinc'
            }
          />
          <MiniStat
            icon={<AlertCircle className="h-3.5 w-3.5" />}
            label="Variances"
            value={stats.diffItems}
            tone={stats.diffItems > 0 ? 'orange' : 'emerald'}
          />
        </div>
      </div>

      {/* ============ SCAN PANEL ============ */}
      {isEditable && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/50 p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
              <ScanBarcode className="h-4 w-4 text-indigo-600" /> Scan to Count
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsScannerActive((v) => !v)}
              className="gap-1.5 bg-white"
            >
              {isScannerActive ? (
                <>
                  <CameraOff className="h-3.5 w-3.5" /> Stop Camera
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" /> Use Camera
                </>
              )}
            </Button>
          </div>

          <div
            id="reader"
            className={
              'mb-4 w-full max-w-sm overflow-hidden rounded-xl ring-1 ring-indigo-200 ' +
              (isScannerActive ? 'mx-auto block' : 'hidden')
            }
          />

          <div className="relative">
            <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              autoFocus
              placeholder="Scan or type PRD-SKU, then press Enter"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="border-indigo-200 bg-white pl-9 font-mono text-base"
            />
          </div>
          <p className="mt-2 text-[11px] text-indigo-700/70">
            Each scan adds +1 to the counted quantity. Or edit counts directly in the table.
          </p>
        </div>
      )}

      {/* ============ ITEMS TABLE ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        {/* toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 transition-all focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
            <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products…"
              className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="flex h-4 w-4 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="text-xs text-zinc-500">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 text-right font-semibold">System</th>
                <th className="px-5 py-3 text-right font-semibold">Counted</th>
                <th className="px-5 py-3 text-right font-semibold">Variance</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-16">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                        <Package className="h-6 w-6 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">
                          {search ? 'No matching products' : 'No items'}
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          {search
                            ? `Nothing matches “${search}”.`
                            : 'This audit has no items.'}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {visible.map((item) => {
                const counted = Number(
                  localCounts[item.productId] ?? item.countedQty ?? 0
                );
                const system = Number(item.systemQty || 0);
                const diff = counted - system;
                const isDirty = savePending[item.productId];

                return (
                  <tr
                    key={item.productId}
                    className={
                      'border-b border-zinc-100 transition-colors last:border-0 ' +
                      (diff !== 0
                        ? 'bg-orange-50/30 hover:bg-orange-50/50'
                        : 'hover:bg-indigo-50/30')
                    }
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                          {initialsOf(item.productName)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-zinc-900">
                            {item.productName}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                            {item.productSku}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="text-sm font-medium tabular-nums text-zinc-700">
                        {fmt(system)}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {item.unitSymbol || ''}
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {isEditable ? (
                        <div className="relative inline-flex items-center">
                          <Input
                            type="number"
                            min={0}
                            value={counted}
                            onChange={(e) =>
                              setLocalCounts((p) => ({
                                ...p,
                                [item.productId]: e.target.value,
                              }))
                            }
                            onBlur={(e) => saveManualCount(item.productId, e.target.value)}
                            className="h-8 w-24 text-right text-sm tabular-nums"
                          />
                          {isDirty && (
                            <Save className="ml-1.5 h-3 w-3 animate-pulse text-indigo-500" />
                          )}
                        </div>
                      ) : (
                        <span className="text-sm font-semibold tabular-nums text-zinc-900">
                          {fmt(item.countedQty)}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {diff === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-100">
                          <CheckCircle2 className="h-3 w-3" />
                          Match
                        </span>
                      ) : (
                        <span
                          className={
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                            (diff > 0
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-red-50 text-red-700 ring-red-100')
                          }
                        >
                          {diff > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {diff > 0 ? '+' : ''}
                          {fmt(diff)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-xs text-zinc-500">
            <div>
              Showing{' '}
              <span className="font-semibold text-zinc-900">
                {(currentPage - 1) * PAGE_SIZE + 1}–
                {(currentPage - 1) * PAGE_SIZE + visible.length}
              </span>{' '}
              of <span className="font-semibold text-zinc-900">{filtered.length}</span> items
              {' '}· page{' '}
              <span className="font-semibold text-zinc-900">{currentPage}</span> of{' '}
              <span className="font-semibold text-zinc-900">{totalPages}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 px-2"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 px-2"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Complete dialog */}
      <ConfirmDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title="Finish Audit & Adjust Stock?"
        description="This will permanently update the system stock based on your counted quantities and log every difference in the Stock Ledger. This cannot be undone."
        confirmText="Confirm & Adjust"
        confirmVariant="default"
        onConfirm={() => completeMut.mutate()}
        loading={completeMut.isPending}
      />
    </div>
  );
}

function MiniStat({ icon, label, value, tone }) {
  const tones = {
    zinc:    { bg: 'bg-zinc-100 text-zinc-500',      val: 'text-zinc-900' },
    indigo:  { bg: 'bg-indigo-50 text-indigo-600',   val: 'text-indigo-700' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', val: 'text-emerald-600' },
    red:     { bg: 'bg-red-50 text-red-600',         val: 'text-red-600' },
    orange:  { bg: 'bg-orange-50 text-orange-600',   val: 'text-orange-600' },
  };
  const t = tones[tone] || tones.zinc;
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/40 p-3">
      <div className="flex items-center gap-1.5">
        <span className={'flex h-5 w-5 items-center justify-center rounded ' + t.bg}>
          {icon}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          {label}
        </span>
      </div>
      <div className={'mt-1.5 truncate text-base font-bold tabular-nums ' + t.val}>
        {value}
      </div>
    </div>
  );
}