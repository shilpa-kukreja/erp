'use client';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  Trash2, Plus, User, MapPin, FileText, Package, CheckCircle2,
  ArrowRight, ShoppingCart, Wallet, ReceiptText, AlertCircle, X,
  Hash, Calendar, Sparkles, Truck, TrendingUp, IndianRupee, Percent,
} from 'lucide-react';
import { purchaseApi, masterdataApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Button } from '@/app/components/ui/button';

const rupees = (p) =>
  `₹${((p || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'S';

export default function NewPurchasePage() {
  const router = useRouter();
  const { toast } = useToast();
  const qc = useQueryClient();

  // ---- queries ----
  const suppliersQ = useQuery({
    queryKey: ['parties', { type: 'supplier', isActive: 'true', limit: 200 }],
    queryFn: () =>
      masterdataApi.parties.list({ type: 'supplier', isActive: 'true', limit: 200 }),
  });
  const godownsQ = useQuery({
    queryKey: ['godowns', { limit: 200 }],
    queryFn: () => masterdataApi.godowns.list({ limit: 200 }),
  });
  const productsQ = useQuery({
    queryKey: ['products', { isActive: 'true', limit: 200 }],
    queryFn: () => masterdataApi.products.list({ isActive: 'true', limit: 200 }),
  });

  const suppliers = suppliersQ.data?.data?.items || [];
  const godowns = godownsQ.data?.data?.items || [];
  const products = productsQ.data?.data?.items || [];
  const defaultGodown = godowns.find((g) => g.isDefault);

  // ---- state ----
  const [header, setHeader] = useState({
    supplierId: '',
    godownId: '',
    billNo: '',
    billDate: todayISO(),
    dueDate: '',
    notes: '',
  });
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({ productId: '', qty: '', rateRupees: '' });

  // UX fix: default godown pre-select once godowns load
  useEffect(() => {
    if (defaultGodown && !header.godownId) {
      setHeader((h) => ({ ...h, godownId: defaultGodown.id }));
    }
  }, [defaultGodown]);

  // ---- derived ----
  const selectedSupplier = suppliers.find((s) => s.id === header.supplierId);
  const selectedGodown = godowns.find((g) => g.id === header.godownId);
  const selectedProduct = products.find((p) => p.id === newItem.productId);

  const productById = (id) => products.find((p) => p.id === id);

  // ---- item helpers ----
  const addItem = () => {
    if (!newItem.productId || !newItem.qty || newItem.rateRupees === '') return;
    const p = productById(newItem.productId);
    if (!p) return;
    const qty = Number(newItem.qty);
    const rateRupees = Number(newItem.rateRupees);
    if (qty <= 0 || rateRupees < 0) return;

    setItems((arr) => [
      ...arr,
      {
        productId: p.id,
        productName: p.name,
        productSku: p.sku,
        unitSymbol: p.unit?.symbol,
        qty,
        ratePaise: Math.round(rateRupees * 100),
        taxRate: p.taxRate,
        sellingPaise: p.basePricePaise,
      },
    ]);
    setNewItem({ productId: '', qty: '', rateRupees: '' });
  };

  const removeItem = (idx) => setItems((arr) => arr.filter((_, i) => i !== idx));

  // ---- totals ----
  const computedItems = items.map((i) => {
    const lineSub = Math.round(i.qty * i.ratePaise);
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

  // estimated resale value → margin
  const potentialResale = computedItems.reduce(
    (s, i) => s + Math.round(i.qty * (i.sellingPaise || 0)),
    0
  );
  const potentialMargin = potentialResale - subTotal;
  const marginPct = subTotal > 0 ? Math.round((potentialMargin / subTotal) * 100) : 0;

  // ---- mutation ----
  const createMutation = useMutation({
    mutationFn: (data) => purchaseApi.create(data),
    onSuccess: (res) => {
      toast('Purchase bill created (draft)', 'success');
      qc.invalidateQueries({ queryKey: ['purchases'] });
      router.replace(`/purchase/${res.data.bill.id}`);
    },
    onError: (e) => toast(e.message || 'Create failed', 'error'),
  });

  const handleSubmit = () => {
    if (!header.supplierId) return toast('Select a supplier', 'error');
    if (!header.godownId) return toast('Select a godown', 'error');
    if (!header.billNo.trim()) return toast('Enter bill number', 'error');
    if (!header.billDate) return toast('Select bill date', 'error');
    if (items.length === 0) return toast('Add at least one item', 'error');

    createMutation.mutate({
      supplierId: header.supplierId,
      godownId: header.godownId,
      billNo: header.billNo.trim(),
      billDate: header.billDate,
      dueDate: header.dueDate || null,
      notes: header.notes || undefined,
      items: computedItems.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        ratePaise: i.ratePaise,
        taxRate: i.taxRate,
      })),
    });
  };

  // ---- steps ----
  const steps = [
    { label: 'Supplier', done: !!header.supplierId, icon: User },
    { label: 'Godown', done: !!header.godownId, icon: MapPin },
    { label: 'Bill', done: !!header.billNo.trim() && !!header.billDate, icon: FileText },
    { label: 'Items', done: items.length > 0, icon: Package },
    { label: 'Save', done: false, icon: CheckCircle2 },
  ];
  const activeStep = steps.findIndex((s) => !s.done);

  const canSave =
    !!header.supplierId &&
    !!header.godownId &&
    !!header.billNo.trim() &&
    !!header.billDate &&
    items.length > 0 &&
    !createMutation.isPending;

  const saveHint = !header.supplierId
    ? 'Select a supplier to continue'
    : !header.godownId
    ? 'Select a receiving godown'
    : !header.billNo.trim()
    ? 'Enter the supplier bill number'
    : !header.billDate
    ? 'Pick the bill date'
    : items.length === 0
    ? 'Add at least one line item'
    : 'Ready to save';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Procurement
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            New Purchase Bill
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Record goods received. Stock updates when you confirm.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push('/purchase')}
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

      {/* ============ SOURCE + DESTINATION ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <Truck className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-zinc-900">Supplier & Destination</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Supplier */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <User className="h-3 w-3 text-zinc-400" />
                Supplier
                <span className="text-zinc-400">· from whom you bought</span>
              </Label>
              <Select
                value={header.supplierId}
                onChange={(e) => setHeader((h) => ({ ...h, supplierId: e.target.value }))}
              >
                <option value="">Select supplier…</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              {selectedSupplier && (
                <div className="mt-1.5 flex items-center gap-2 rounded-lg bg-zinc-50 p-2 ring-1 ring-inset ring-zinc-100">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-[9px] font-bold text-white shadow-sm">
                    {initialsOf(selectedSupplier.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-zinc-900">
                      {selectedSupplier.name}
                    </div>
                    <div className="truncate text-[10px] text-zinc-500">
                      {selectedSupplier.gstin ? `GSTIN ${selectedSupplier.gstin}` : 'Supplier'}
                      {selectedSupplier.phone ? ` · ${selectedSupplier.phone}` : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Godown */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <MapPin className="h-3 w-3 text-zinc-400" />
                Receiving Godown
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
                      Stock will increase here on confirm
                      {selectedGodown.isDefault ? ' · primary' : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============ BILL INFO ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <ReceiptText className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-zinc-900">Supplier Bill Details</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Hash className="h-3 w-3 text-zinc-400" />
                Bill No
              </Label>
              <Input
                placeholder="INV-001"
                value={header.billNo}
                onChange={(e) => setHeader((h) => ({ ...h, billNo: e.target.value }))}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Calendar className="h-3 w-3 text-zinc-400" />
                Bill Date
              </Label>
              <Input
                type="date"
                value={header.billDate}
                onChange={(e) => setHeader((h) => ({ ...h, billDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Calendar className="h-3 w-3 text-zinc-400" />
                Due Date <span className="text-zinc-400">· optional</span>
              </Label>
              <Input
                type="date"
                value={header.dueDate}
                onChange={(e) => setHeader((h) => ({ ...h, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
              <FileText className="h-3 w-3 text-zinc-400" />
              Notes <span className="text-zinc-400">· optional</span>
            </Label>
            <Textarea
              rows={2}
              placeholder="Delivery remarks, payment terms, etc."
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
                onChange={(e) => {
                  const pid = e.target.value;
                  const p = productById(pid);
                  setNewItem((n) => ({
                    ...n,
                    productId: pid,
                    rateRupees: p ? (p.costPerUnitPaise / 100).toString() : '',
                  }));
                }}
              >
                <option value="">Select product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </Select>
              {selectedProduct && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-500">
                  <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-600">
                    {selectedProduct.type}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5">
                    Cost {rupees(selectedProduct.costPerUnitPaise)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                    Sells {rupees(selectedProduct.basePricePaise)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5">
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

            <div className="w-32 space-y-1.5">
              <Label className="text-xs font-medium text-zinc-600">Rate (₹)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={newItem.rateRupees}
                onChange={(e) => setNewItem((n) => ({ ...n, rateRupees: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
              />
            </div>

            <Button
              onClick={addItem}
              disabled={!newItem.productId || !newItem.qty || newItem.rateRupees === ''}
              className="gap-1.5 bg-indigo-600 shadow-md shadow-indigo-200 hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>

          {selectedProduct && newItem.rateRupees !== '' && (
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Percent className="h-3 w-3 text-zinc-400" />
              {(() => {
                const buyPaise = Math.round(Number(newItem.rateRupees) * 100);
                const sellPaise = selectedProduct.basePricePaise || 0;
                if (sellPaise <= 0 || buyPaise <= 0) return 'No comparison available';
                const diff = sellPaise - buyPaise;
                const pct = Math.round((diff / buyPaise) * 100);
                if (diff === 0) return 'Buying at selling price — zero margin';
                return (
                  <span>
                    Margin at this rate:{' '}
                    <span
                      className={
                        'font-semibold ' +
                        (diff > 0 ? 'text-emerald-600' : 'text-red-600')
                      }
                    >
                      {diff > 0 ? '+' : '−'}
                      {rupees(Math.abs(diff))} ({pct}%)
                    </span>{' '}
                    vs MRP {rupees(sellPaise)}
                  </span>
                );
              })()}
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
                        <ShoppingCart className="h-5 w-5 text-zinc-400" />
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
                        {initialsOf(i.productName)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-900">
                          {i.productName}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                          {i.productSku}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    <span className="font-medium">{i.qty}</span>
                    <span className="ml-1 text-[10px] text-zinc-400">{i.unitSymbol}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-zinc-700">
                    {rupees(i.ratePaise)}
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
        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_340px] sm:items-end">
          {/* Left: margin preview */}
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <TrendingUp className="h-3 w-3" />
              Margin preview
            </div>
            {items.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Add items to preview potential resale margin against your buying cost.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Buying Cost
                  </div>
                  <div className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                    {rupees(subTotal)}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Potential Resale
                  </div>
                  <div className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                    {rupees(potentialResale)}
                  </div>
                </div>
                <div
                  className={
                    'col-span-2 rounded-xl p-3 ring-1 ring-inset ' +
                    (potentialMargin > 0
                      ? 'bg-emerald-50 ring-emerald-100'
                      : potentialMargin < 0
                      ? 'bg-red-50 ring-red-100'
                      : 'bg-zinc-50 ring-zinc-200')
                  }
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={
                        'text-[10px] font-semibold uppercase tracking-wider ' +
                        (potentialMargin > 0
                          ? 'text-emerald-700'
                          : potentialMargin < 0
                          ? 'text-red-700'
                          : 'text-zinc-600')
                      }
                    >
                      Estimated Margin
                    </span>
                    <span
                      className={
                        'text-base font-bold tabular-nums ' +
                        (potentialMargin > 0
                          ? 'text-emerald-700'
                          : potentialMargin < 0
                          ? 'text-red-700'
                          : 'text-zinc-600')
                      }
                    >
                      {potentialMargin >= 0 ? '+' : '−'}
                      {rupees(Math.abs(potentialMargin))}
                      {marginPct !== 0 && (
                        <span className="ml-1 text-xs font-medium">({marginPct}%)</span>
                      )}
                    </span>
                  </div>
                </div>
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
          <div className="text-xs text-zinc-500">{saveHint}</div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => router.push('/purchase')}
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
                  Save as Draft <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}