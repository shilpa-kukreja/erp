'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer, Plus, Trash2, ScanLine, Package, Layers } from 'lucide-react';
import { masterdataApi, barcodeApi } from '@/lib/api';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';

export default function BarcodePrintPage() {
  const productsQ = useQuery({
    queryKey: ['products', { isActive: 'true', limit: 200 }],
    queryFn: () => masterdataApi.products.list({ isActive: 'true', limit: 200 }),
  });
  const products = productsQ.data?.data?.items || [];

  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ productId: '', qty: '' });

  const addLabel = () => {
    if (!newItem.productId || !newItem.qty) return;
    const p = products.find((x) => x.id === newItem.productId);
    if (!p) return;
    // merge if product already added
    setItems((prev) => {
      const existing = prev.findIndex((it) => it.productId === p.id);
      if (existing >= 0) {
        const copy = [...prev];
        copy[existing] = { ...copy[existing], qty: copy[existing].qty + Number(newItem.qty) };
        return copy;
      }
      return [...prev, { productId: p.id, name: p.name, sku: p.sku, qty: Number(newItem.qty) }];
    });
    setNewItem({ productId: '', qty: '' });
  };

  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const totalLabels = useMemo(
    () => items.reduce((sum, i) => sum + (i.qty || 0), 0),
    [items]
  );
  const printList = useMemo(() => items.flatMap((item) => Array(item.qty).fill(item)), [items]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hide while printing */}
      <div className="space-y-6 print:hidden">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
              <span className="h-1 w-1 rounded-full bg-indigo-500" />
              Inventory
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
              Print Barcode Labels
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Generate Code128 barcodes for your products — preview updates live.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <StatPill icon={<Layers className="h-3.5 w-3.5" />} label="Products" value={items.length} />
            <StatPill icon={<ScanLine className="h-3.5 w-3.5" />} label="Labels" value={totalLabels} tone="indigo" />
          </div>
        </div>

        {/* Add form */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1 space-y-1.5">
              <Label className="text-xs font-medium text-zinc-600">Select Product</Label>
              <Select
                value={newItem.productId}
                onChange={(e) => setNewItem((n) => ({ ...n, productId: e.target.value }))}
              >
                <option value="">Choose a product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-32 space-y-1.5">
              <Label className="text-xs font-medium text-zinc-600">Qty of Labels</Label>
              <Input
                type="number"
                min="1"
                value={newItem.qty}
                onChange={(e) => setNewItem((n) => ({ ...n, qty: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && addLabel()}
                placeholder="1"
              />
            </div>
            <Button onClick={addLabel} disabled={!newItem.productId || !newItem.qty} className="gap-1.5">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </div>

        {/* Selected list */}
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
              Selected Products
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setItems([])}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                <Package className="h-6 w-6 text-zinc-400" />
              </div>
              <div>
                <div className="text-sm font-semibold text-zinc-900">No products added</div>
                <div className="mt-1 text-xs text-zinc-500">
                  Pick a product above to start building your print batch.
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 font-semibold">SKU</th>
                    <th className="px-5 py-3 text-right font-semibold">Labels</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((i, idx) => (
                    <tr
                      key={i.productId}
                      className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-bold text-indigo-600">
                            {i.name?.[0] || 'P'}
                          </div>
                          <span className="font-medium text-zinc-900">{i.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-zinc-500">{i.sku}</td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-zinc-700">
                          {i.qty}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(idx)}
                          className="h-7 w-7 p-0 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3">
              <div className="text-xs text-zinc-500">
                <span className="font-semibold text-zinc-900">{totalLabels}</span> label
                {totalLabels !== 1 && 's'} will print across{' '}
                <span className="font-semibold text-zinc-900">3</span> per row.
              </div>
              <Button onClick={() => window.print()} className="gap-1.5 bg-zinc-900 hover:bg-zinc-800">
                <Printer className="h-4 w-4" /> Print Labels
              </Button>
            </div>
          )}
        </div>

        {/* Live preview */}
        {printList.length > 0 && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                Preview
              </div>
              <div className="text-xs text-zinc-500">First 9 labels</div>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4">
              {printList.slice(0, 9).map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-center shadow-sm"
                >
                  <div className="w-full truncate text-[10px] font-bold text-zinc-900">
                    {item.name}
                  </div>
                  <img
                    src={barcodeApi.getCode128Url(`PRD-${item.sku}`)}
                    alt={`Barcode ${item.sku}`}
                    className="my-1 h-10 w-full object-contain"
                    crossOrigin="use-credentials"
                  />
                  <div className="font-mono text-[10px] text-zinc-600">{item.sku}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* PRINT ONLY */}
      <div className="hidden w-full print:block">
        <div className="grid grid-cols-3 gap-4">
          {printList.map((item, idx) => (
            <div
              key={idx}
              className="flex break-inside-avoid flex-col items-center justify-center border border-gray-300 p-2 text-center"
            >
              <div className="w-full truncate text-[10px] font-bold">{item.name}</div>
              <img
                src={barcodeApi.getCode128Url(`PRD-${item.sku}`)}
                alt={`Barcode for ${item.sku}`}
                className="my-1 h-12 w-full object-contain"
                crossOrigin="use-credentials"
              />
              <div className="font-mono text-[10px]">{item.sku}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatPill({ icon, label, value, tone }) {
  return (
    <div
      className={
        'flex items-center gap-2 rounded-xl border px-3 py-2 shadow-sm ' +
        (tone === 'indigo'
          ? 'border-indigo-100 bg-indigo-50 text-indigo-700'
          : 'border-zinc-200 bg-white text-zinc-700')
      }
    >
      <span className={tone === 'indigo' ? 'text-indigo-500' : 'text-zinc-400'}>{icon}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      <span className="text-sm font-bold tabular-nums">{value}</span>
    </div>
  );
}