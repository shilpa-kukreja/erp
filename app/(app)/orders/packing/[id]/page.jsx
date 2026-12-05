'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, CheckCircle2, XCircle, ScanBarcode, PackageCheck,
  Camera, CameraOff, ScanLine, Package, PartyPopper,
} from 'lucide-react';
import { ordersApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Html5Qrcode } from 'html5-qrcode';

export default function ScanPackingPage() {
  const { id } = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [scannedItems, setScannedItems] = useState({});
  const [manualInput, setManualInput] = useState('');
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [lastScanned, setLastScanned] = useState(null);
  const scannerRef = useRef(null);

  const q = useQuery({ queryKey: ['order', id], queryFn: () => ordersApi.get(id) });
  const order = q.data?.data?.order;

  const packMut = useMutation({
    mutationFn: () => ordersApi.pack(id),
    onSuccess: () => {
      toast('Order packed successfully!', 'success');
      qc.invalidateQueries({ queryKey: ['orders'] });
      router.replace('/orders/packing');
    },
    onError: (e) => toast(e.message || 'Pack failed', 'error'),
  });

  const processBarcode = (code) => {
    if (!order) return;
    if (!code.startsWith('PRD-')) {
      toast('Invalid barcode format', 'error');
      return;
    }
    const sku = code.replace('PRD-', '');
    const item = order.items.find((i) => i.sku === sku);

    if (!item) {
      toast(`Product ${sku} is not in this order!`, 'error');
      return;
    }

    const alreadyScanned = scannedItems[item.productId] || 0;
    if (alreadyScanned >= item.qty) {
      toast(`Already scanned all ${item.qty} of ${item.name}`, 'warning');
      return;
    }

    setScannedItems((prev) => ({ ...prev, [item.productId]: alreadyScanned + 1 }));
    setLastScanned({ name: item.name, count: alreadyScanned + 1, qty: item.qty, at: Date.now() });
    toast(`Scanned: ${item.name} (${alreadyScanned + 1}/${item.qty})`, 'success');
  };

  useEffect(() => {
    if (isScannerActive && !scannerRef.current) {
      const html5Qrcode = new Html5Qrcode('reader');
      scannerRef.current = html5Qrcode;

      html5Qrcode
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => processBarcode(decodedText),
          () => {}
        )
        .catch((err) => {
          toast('Camera error: ' + err, 'error');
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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      processBarcode(manualInput.trim());
      setManualInput('');
    }
  };

  const totalItems = useMemo(
    () => (order?.items || []).reduce((sum, i) => sum + i.qty, 0),
    [order]
  );
  const totalScanned = useMemo(
    () => Object.values(scannedItems).reduce((sum, q) => sum + q, 0),
    [scannedItems]
  );
  const isFullyPacked = totalItems > 0 && totalScanned >= totalItems;
  const pct = totalItems > 0 ? Math.round((totalScanned / totalItems) * 100) : 0;

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="h-72 animate-pulse rounded-2xl bg-zinc-100" />
        </div>
      </div>
    );
  }
  if (!order) {
    return <div className="p-8 text-red-600">Order not found</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" onClick={() => router.back()} className="gap-1.5 text-zinc-600">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="h-8 w-px bg-zinc-200" />
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
                  {order.orderNo}
                </h1>
                {isFullyPacked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-100">
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-zinc-500">Packing for {order.partyName}</p>
            </div>
          </div>
        </div>

        {isFullyPacked && (
          <Button
            onClick={() => packMut.mutate()}
            disabled={packMut.isPending}
            className="gap-1.5 bg-emerald-600 text-white shadow-md shadow-emerald-200 hover:bg-emerald-700"
          >
            <PackageCheck className="h-4 w-4" />
            {packMut.isPending ? 'Packing…' : 'Mark as Packed'}
          </Button>
        )}
      </div>

      {/* Progress strip */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Packing Progress
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-zinc-900">
                {totalScanned}
              </span>
              <span className="text-sm text-zinc-500">of {totalItems} items</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={
                'flex h-14 w-14 items-center justify-center rounded-full text-sm font-bold tabular-nums ring-4 ' +
                (isFullyPacked
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                  : 'bg-indigo-50 text-indigo-700 ring-indigo-100')
              }
            >
              {pct}%
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={
              'h-full rounded-full transition-all duration-500 ' +
              (isFullyPacked
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500')
            }
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Scanner */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <ScanBarcode className="h-4 w-4 text-indigo-600" /> Scan Barcode
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsScannerActive((v) => !v)}
              className="gap-1.5"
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
              'mb-4 w-full overflow-hidden rounded-xl ring-1 ring-zinc-200 ' +
              (isScannerActive ? 'block' : 'hidden')
            }
          />

          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              USB / Bluetooth scanner or manual
            </p>
            <div className="relative">
              <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                autoFocus
                placeholder="Scan or type PRD-SKU, then press Enter"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="pl-9 font-mono text-base"
              />
            </div>
          </div>

          {lastScanned && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Last scanned
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="font-semibold text-emerald-900">{lastScanned.name}</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {lastScanned.count}/{lastScanned.qty}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Checklist */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Package className="h-4 w-4 text-indigo-600" /> Order Items
          </h2>

          <div className="space-y-2">
            {order.items.map((item) => {
              const scanned = scannedItems[item.productId] || 0;
              const isDone = scanned >= item.qty;
              const itemPct = item.qty > 0 ? Math.round((scanned / item.qty) * 100) : 0;

              return (
                <div
                  key={item.productId}
                  className={
                    'rounded-xl border p-3 transition-all ' +
                    (isDone
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : scanned > 0
                      ? 'border-amber-200 bg-amber-50/50'
                      : 'border-zinc-200 bg-white')
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-zinc-900">
                        {item.name}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500">PRD-{item.sku}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={
                          'text-sm font-bold tabular-nums ' +
                          (isDone ? 'text-emerald-600' : 'text-zinc-600')
                        }
                      >
                        {scanned}/{item.qty}
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-zinc-300" />
                      )}
                    </div>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={
                        'h-full rounded-full transition-all ' +
                        (isDone ? 'bg-emerald-500' : 'bg-amber-400')
                      }
                      style={{ width: `${itemPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4">
            {isFullyPacked ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                <PartyPopper className="h-5 w-5" />
                All items verified — click "Mark as Packed" above.
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
                <ScanBarcode className="h-5 w-5" />
                Scan all items to enable packing.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}