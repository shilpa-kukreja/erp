'use client';
import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  Trash2, Plus, User, MapPin, FileText, Package, CheckCircle2,
  ArrowRight, ShoppingBag, Wallet, ReceiptText, ShoppingCart,
  Sparkles, AlertCircle, X, Hash,
} from 'lucide-react';
import { ordersApi, masterdataApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Button } from '@/app/components/ui/button';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const PARTY_AVATAR = {
  customer: 'bg-gradient-to-br from-indigo-500 to-violet-600',
  dealer: 'bg-gradient-to-br from-amber-500 to-orange-600',
  distributor: 'bg-gradient-to-br from-emerald-500 to-teal-600',
  supplier: 'bg-gradient-to-br from-sky-500 to-blue-600',
};
const partyAvatar = (t) => PARTY_AVATAR[t] || 'bg-gradient-to-br from-zinc-500 to-zinc-600';
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

const TYPE_LABEL = { finished: 'Finished', traded: 'Traded' };

export default function NewOrderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const qc = useQueryClient();

  // ---- queries ----
  const partiesQ = useQuery({
    queryKey: ['parties', { type: 'dealer', limit: 200 }],
    queryFn: () => masterdataApi.parties.list({ isActive: 'true', limit: 200 }),
  });
  const godownsQ = useQuery({
    queryKey: ['godowns', { limit: 200 }],
    queryFn: () => masterdataApi.godowns.list({ limit: 200 }),
  });
  const productsQ = useQuery({
    queryKey: ['products', { isActive: 'true', limit: 200 }],
    queryFn: () => masterdataApi.products.list({ isActive: 'true', limit: 200 }),
  });

  // filter out suppliers from party dropdown
  const parties = (partiesQ.data?.data?.items || []).filter((p) => p.type !== 'supplier');
  const godowns = godownsQ.data?.data?.items || [];
  const products = productsQ.data?.data?.items || [];
  const defaultGodown = godowns.find((g) => g.isDefault);

  // ---- state ----
  const [header, setHeader] = useState({ partyId: '', godownId: '', notes: '' });
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ productId: '', qty: '' });

  // UX fix: auto-select default godown once godowns load
  useEffect(() => {
    if (defaultGodown && !header.godownId) {
      setHeader((h) => ({ ...h, godownId: defaultGodown.id }));
    }
  }, [defaultGodown]);

  // ---- derived selections ----
  const selectedParty = parties.find((p) => p.id === header.partyId);
  const selectedGodown = godowns.find((g) => g.id === header.godownId);
  const selectedProduct = products.find((p) => p.id === newItem.productId);

  // ---- item helpers ----
  const addItem = async () => {
    if (!newItem.productId || !newItem.qty) return;
    const qty = Number(newItem.qty);
    if (qty <= 0) return;

    const p = products.find((x) => x.id === newItem.productId);
    if (!p) return;

    let effectivePrice = p.basePricePaise;
    if (header.partyId) {
      try {
        const res = await masterdataApi.parties.effectivePrice(header.partyId, p.id);
        effectivePrice = res.data.unitPricePaise;
      } catch (e) {
        console.warn('Could not fetch effective price, using base', e);
      }
    }

    setItems((arr) => [
      ...arr,
      {
        productId: p.id,
        name: p.name,
        sku: p.sku,
        unitSymbol: p.unit?.symbol,
        qty,
        unitPricePaise: effectivePrice,
        taxRate: p.taxRate,
      },
    ]);
    setNewItem({ productId: '', qty: '' });
  };

  const removeItem = (idx) => setItems((arr) => arr.filter((_, i) => i !== idx));

  // ---- totals ----
  const computedItems = items.map((i) => {
    const lineSub = Math.round(i.qty * i.unitPricePaise);
    const lineTax = Math.round((lineSub * i.taxRate) / 100);
    return {
      ...i,
      lineSubtotalPaise: lineSub,
      lineTaxPaise: lineTax,
      lineTotalPaise: lineSub + lineTax,
    };
  });

  const subTotal = computedItems.reduce((s, i) => s + i.lineSubtotalPaise, 0);
  const taxTotal = computedItems.reduce((s, i) => s + i.lineTaxPaise, 0);
  const grandTotal = subTotal + taxTotal;
  const totalQty = items.reduce((s, i) => s + i.qty, 0);

  // ---- mutation ----
  const createMutation = useMutation({
    mutationFn: (data) => ordersApi.create(data),
    onSuccess: (res) => {
      toast('Order created as draft', 'success');
      qc.invalidateQueries({ queryKey: ['orders'] });
      router.replace(`/orders/${res.data.order.id}`);
    },
    onError: (e) => toast(e.message || 'Create failed', 'error'),
  });

  const handleSubmit = () => {
    if (!header.partyId) return toast('Select party', 'error');
    if (!header.godownId) return toast('Select godown', 'error');
    if (items.length === 0) return toast('Add at least one item', 'error');

    createMutation.mutate({
      partyId: header.partyId,
      godownId: header.godownId,
      notes: header.notes || undefined,
      items: computedItems.map((i) => ({ productId: i.productId, qty: i.qty })),
    });
  };

  // ---- steps ----
  const steps = [
    { label: 'Party', done: !!header.partyId, icon: User },
    { label: 'Godown', done: !!header.godownId, icon: MapPin },
    { label: 'Items', done: items.length > 0, icon: Package },
    { label: 'Save', done: false, icon: CheckCircle2 },
  ];
  const activeStep = steps.findIndex((s) => !s.done);

  const canSave =
    !!header.partyId && !!header.godownId && items.length > 0 && !createMutation.isPending;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Sales
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            New Sales Order
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Save as draft first. Confirm later to reserve stock.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push('/orders')}
          className="gap-1.5 text-zinc-600"
        >
          <X className="h-3.5 w-3.5" /> Cancel
        </Button>
      </div>

      {/* ============ STEPPER ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-1">
          {steps.map((step, idx) => {
            const StepIcon = step.icon;
            const isActive = idx === activeStep;
            const isDone = step.done;

            return (
              <div key={step.label} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={
                      'flex h-8 w-8 items-center justify-center rounded-full transition-all ' +
                      (isDone
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : isActive
                        ? 'bg-zinc-900 text-white shadow-md ring-4 ring-zinc-100'
                        : 'bg-zinc-100 text-zinc-400')
                    }
                  >
                    {isDone ? <CheckCircle2 className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
                  </div>
                  <span
                    className={
                      'text-[10px] font-medium uppercase tracking-wider ' +
                      (isActive
                        ? 'text-zinc-900'
                        : isDone
                        ? 'text-emerald-600'
                        : 'text-zinc-400')
                    }
                  >
                    {step.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className="mx-1 h-0.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={
                        'h-full rounded-full transition-all ' +
                        (isDone ? 'w-full bg-emerald-500' : 'w-0')
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ============ SETUP ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <ShoppingCart className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-zinc-900">Order Setup</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Party */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <User className="h-3 w-3 text-zinc-400" />
                Party
                <span className="text-zinc-400">· dealer / customer</span>
              </Label>
              <Select
                value={header.partyId}
                onChange={(e) => setHeader((h) => ({ ...h, partyId: e.target.value }))}
              >
                <option value="">Select party…</option>
                {parties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.type})
                  </option>
                ))}
              </Select>
              {selectedParty && (
                <div className="mt-1.5 flex items-center gap-2 rounded-lg bg-zinc-50 p-2 ring-1 ring-inset ring-zinc-100">
                  <div
                    className={
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white shadow-sm ' +
                      partyAvatar(selectedParty.type)
                    }
                  >
                    {initialsOf(selectedParty.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-zinc-900">
                      {selectedParty.name}
                    </div>
                    <div className="text-[10px] capitalize text-zinc-500">
                      {selectedParty.type}
                      {selectedParty.phone ? ` · ${selectedParty.phone}` : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Godown */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <MapPin className="h-3 w-3 text-zinc-400" />
                Fulfillment Godown
              </Label>
              <Select
                value={header.godownId}
                onChange={(e) => setHeader((h) => ({ ...h, godownId: e.target.value }))}
              >
                <option value="">Select godown…</option>
                {godowns.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                    {g.isDefault ? ' (default)' : ''}
                  </option>
                ))}
              </Select>
              {selectedGodown && (
                <div className="mt-1.5 flex items-center gap-2 rounded-lg bg-zinc-50 p-2 ring-1 ring-inset ring-zinc-100">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-zinc-900">
                      {selectedGodown.name}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Dispatch location
                      {selectedGodown.isDefault ? ' · primary' : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
              <FileText className="h-3 w-3 text-zinc-400" />
              Notes (optional)
            </Label>
            <Textarea
              rows={2}
              placeholder="Special instructions, delivery notes, etc."
              value={header.notes}
              onChange={(e) => setHeader((h) => ({ ...h, notes: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {/* ============ ITEMS ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-indigo-600" />
            <span className="text-sm font-semibold text-zinc-900">Line Items</span>
          </div>
          <div className="text-xs text-zinc-500">
            {items.length} {items.length === 1 ? 'line' : 'lines'}
            {totalQty > 0 && <> · {totalQty} units</>}
          </div>
        </div>

        {/* Composer */}
        <div className="border-b border-zinc-100 bg-gradient-to-br from-indigo-50/40 via-white to-violet-50/30 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
              Add item
            </span>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[240px] flex-1 space-y-1.5">
              <Label className="text-xs font-medium text-zinc-600">Product</Label>
              <Select
                value={newItem.productId}
                onChange={(e) => setNewItem((n) => ({ ...n, productId: e.target.value }))}
              >
                <option value="">Select product…</option>
                {products
                  .filter((p) => ['finished', 'traded'].includes(p.type))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
              </Select>
              {selectedProduct && (
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-600">
                    {TYPE_LABEL[selectedProduct.type] || selectedProduct.type}
                  </span>
                  <span>
                    Base {rupees(selectedProduct.basePricePaise)} ·{' '}
                    {selectedProduct.taxRate}% GST
                  </span>
                </div>
              )}
            </div>

            <div className="w-28 space-y-1.5">
              <Label className="text-xs font-medium text-zinc-600">Qty</Label>
              <Input
                type="number"
                step="0.001"
                min="0"
                placeholder="0"
                value={newItem.qty}
                onChange={(e) => setNewItem((n) => ({ ...n, qty: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
              />
            </div>

            <Button
              onClick={addItem}
              disabled={!header.partyId || !newItem.productId || !newItem.qty}
              className="gap-1.5 bg-indigo-600 shadow-md shadow-indigo-200 hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>

          {!header.partyId && (
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-700">
              <AlertCircle className="h-3 w-3" />
              Select a party first to fetch effective pricing.
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 text-right font-semibold">Qty</th>
                <th className="px-5 py-3 text-right font-semibold">Rate</th>
                <th className="px-5 py-3 text-right font-semibold">GST</th>
                <th className="px-5 py-3 text-right font-semibold">Subtotal</th>
                <th className="px-5 py-3 text-right font-semibold">Tax</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {computedItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                        <ShoppingBag className="h-5 w-5 text-zinc-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">No items yet</div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          Pick a product above to start adding lines.
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {computedItems.map((i, idx) => (
                <tr
                  key={idx}
                  className="group border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
                        {initialsOf(i.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-900">
                          {i.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                          {i.sku}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    <span className="font-medium">{i.qty}</span>
                    <span className="ml-1 text-[10px] text-zinc-400">{i.unitSymbol}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.unitPricePaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-600">
                      {i.taxRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.lineSubtotalPaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-500">
                    {rupees(i.lineTaxPaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                    {rupees(i.lineTotalPaise)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(idx)}
                      className="h-7 w-7 p-0 text-zinc-400 opacity-100 transition-opacity hover:bg-red-50 hover:text-red-600 md:opacity-0 md:group-hover:opacity-100"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============ TOTALS + SAVE ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_320px] sm:items-end">
          {/* Left: hint */}
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <ReceiptText className="h-3 w-3" />
              Draft order
            </div>
            <p className="text-zinc-600">
              Saving now creates a <span className="font-semibold text-zinc-900">draft</span>{' '}
              order. You can confirm it later to reserve stock, or cancel it before confirming.
            </p>
            {items.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5">
                  <Hash className="h-2.5 w-2.5" /> {items.length} lines
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5">
                  <Package className="h-2.5 w-2.5" /> {totalQty} units
                </span>
              </div>
            )}
          </div>

          {/* Right: totals */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span className="tabular-nums text-zinc-900">{rupees(subTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Tax</span>
              <span className="tabular-nums text-zinc-900">{rupees(taxTotal)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 px-3 py-3 ring-1 ring-inset ring-indigo-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Grand Total
              </span>
              <span className="text-lg font-bold tabular-nums text-indigo-700">
                {rupees(grandTotal)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <div className="text-xs text-zinc-500">
            {!header.partyId
              ? 'Select a party to continue'
              : !header.godownId
              ? 'Select a fulfillment godown'
              : items.length === 0
              ? 'Add at least one line item'
              : 'Ready to save'}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => router.push('/orders')}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canSave}
              className="gap-1.5 bg-zinc-900 shadow-md shadow-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
            >
              {createMutation.isPending ? (
                'Saving…'
              ) : (
                <>
                  Save Draft Order <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}