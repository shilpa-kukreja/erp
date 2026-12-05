'use client';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  Package, MapPin, Hash, Calendar, CheckCircle2, Factory, FlaskConical,
  Layers, Beaker, ArrowRight, X, AlertCircle, Sparkles, Clock3,
  Info, TrendingUp, ListChecks, FileWarning,
} from 'lucide-react';
import { productionApi, masterdataApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';

const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });
const initialsOf = (s = '') =>
  s.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'P';

// complexity tiers — same language as BOM page
const complexityOf = (n) => {
  if (n <= 3) return { label: 'Simple', tone: 'emerald' };
  if (n <= 7) return { label: 'Moderate', tone: 'amber' };
  return { label: 'Complex', tone: 'violet' };
};
const COMPLEXITY_TONE = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
};

export default function NewBatchPage() {
  const router = useRouter();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    productId: '',
    godownId: '',
    plannedQty: '',
    mfgDate: todayISO(),
    expDate: '',
  });

  // ---- queries ----
  const godownsQ = useQuery({
    queryKey: ['godowns', { limit: 200 }],
    queryFn: () => masterdataApi.godowns.list({ limit: 200 }),
  });
  const productsQ = useQuery({
    queryKey: ['products', { isActive: 'true', limit: 200 }],
    queryFn: () => masterdataApi.products.list({ isActive: 'true', limit: 200 }),
  });
  const bomsQ = useQuery({
    queryKey: ['boms', { isActive: 'true', limit: 200 }],
    queryFn: () => productionApi.boms.list({ isActive: 'true', limit: 200 }),
  });

  const godowns = godownsQ.data?.data?.items || [];
  const products = productsQ.data?.data?.items || [];
  const boms = bomsQ.data?.data?.items || [];
  const defaultGodown = godowns.find((g) => g.isDefault);

  // ---- UX fix: default godown pre-select once godowns load ----
  useEffect(() => {
    if (defaultGodown && !form.godownId) {
      setForm((f) => ({ ...f, godownId: defaultGodown.id }));
    }
  }, [defaultGodown]);

  // ---- derived ----
  const producible = products.filter((p) => ['finished', 'semi'].includes(p.type));
  const productsWithBom = producible.filter((p) =>
    boms.some((b) => b.productId === p.id)
  );
  const selectedProduct = products.find((p) => p.id === form.productId);
  const selectedBom = boms.find((b) => b.productId === form.productId);
  const selectedGodown = godowns.find((g) => g.id === form.godownId);

  // live material preview
  const preview =
    selectedBom && form.plannedQty
      ? selectedBom.items.map((i) => ({
          ...i,
          qtyRequired: (i.qty / selectedBom.outputQty) * Number(form.plannedQty),
        }))
      : [];

  const materialCount = preview.length;
  const complexity = complexityOf(materialCount);
  const planned = Number(form.plannedQty) || 0;
  const outputQty = selectedBom?.outputQty || 0;
  const batchMultiplier = outputQty > 0 ? planned / outputQty : 0;

  // ---- mutation ----
  const createMut = useMutation({
    mutationFn: (data) => productionApi.batches.create(data),
    onSuccess: (res) => {
      toast('Batch created (draft)', 'success');
      qc.invalidateQueries({ queryKey: ['batches'] });
      router.replace(`/production/batches/${res.data.batch.id}`);
    },
    onError: (e) => toast(e.message || 'Create failed', 'error'),
  });

  const handleSubmit = () => {
    if (!form.productId) return toast('Select product', 'error');
    if (!form.godownId) return toast('Select godown', 'error');
    if (!form.plannedQty || Number(form.plannedQty) <= 0)
      return toast('Enter planned qty', 'error');
    if (!form.mfgDate) return toast('Enter mfg date', 'error');

    createMut.mutate({
      productId: form.productId,
      godownId: form.godownId,
      plannedQty: Number(form.plannedQty),
      mfgDate: form.mfgDate,
      expDate: form.expDate || null,
    });
  };

  // ---- stepper ----
  const steps = [
    { label: 'Product', done: !!form.productId && !!selectedBom, icon: Package },
    { label: 'Godown', done: !!form.godownId, icon: MapPin },
    { label: 'Quantity', done: planned > 0, icon: Hash },
    { label: 'Schedule', done: !!form.mfgDate, icon: Calendar },
    { label: 'Save', done: false, icon: CheckCircle2 },
  ];
  const activeStep = steps.findIndex((s) => !s.done);

  const canSave =
    !!form.productId &&
    !!selectedBom &&
    !!form.godownId &&
    planned > 0 &&
    !!form.mfgDate &&
    !createMut.isPending;

  const saveHint = !form.productId
    ? 'Select a product with an active BOM'
    : !selectedBom
    ? 'No active BOM for this product'
    : !form.godownId
    ? 'Select the godown that will receive output'
    : planned <= 0
    ? 'Enter a planned quantity'
    : !form.mfgDate
    ? 'Pick a manufacturing date'
    : 'Ready to create draft batch';

  const noProductsAvailable =
    !productsQ.isLoading && !bomsQ.isLoading && productsWithBom.length === 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ============ HEADER ============ */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            Production
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            New Production Batch
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Materials are auto-computed from the product&apos;s BOM.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push('/production/batches')}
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
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <StepIcon className="h-4 w-4" />
                    )}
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

      {/* ============ NO BOM WARNING ============ */}
      {noProductsAvailable && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 ring-1 ring-amber-100">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-sm shadow-amber-200">
            <FileWarning className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-semibold text-amber-900">
              No products with active BOMs
            </div>
            <div className="mt-0.5 text-amber-800/80">
              You need at least one active BOM to create a production batch.{' '}
              <a
                href="/production/boms"
                className="font-medium underline underline-offset-2"
              >
                Create a BOM →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ============ SETUP CARD ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <Factory className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-zinc-900">Product & Destination</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Product */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Package className="h-3 w-3 text-zinc-400" />
                Product to Produce
                <span className="text-zinc-400">· must have BOM</span>
              </Label>
              <Select
                value={form.productId}
                onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
              >
                <option value="">Select product with BOM…</option>
                {productsWithBom.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </Select>

              {selectedProduct && selectedBom && (
                <div className="mt-1.5 rounded-lg bg-gradient-to-br from-indigo-50/60 to-violet-50/40 p-2.5 ring-1 ring-inset ring-indigo-100">
                  <div className="flex items-start gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-bold text-white shadow-sm">
                      {initialsOf(selectedProduct.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-zinc-900">
                        {selectedProduct.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1">
                        <span className="inline-flex items-center rounded-md bg-white px-1.5 py-0.5 font-mono text-[9px] font-medium text-zinc-600 ring-1 ring-inset ring-zinc-200">
                          {selectedProduct.sku}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-white px-1.5 py-0.5 text-[9px] font-medium text-zinc-600 ring-1 ring-inset ring-zinc-200">
                          <Layers className="h-2.5 w-2.5" />
                          {selectedBom.items.length} materials
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-white px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <Factory className="h-2.5 w-2.5" />
                          ×{selectedBom.outputQty} per batch
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {form.productId && !selectedBom && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-red-600">
                  <AlertCircle className="h-3 w-3" />
                  No active BOM found for this product
                </div>
              )}
            </div>

            {/* Godown */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <MapPin className="h-3 w-3 text-zinc-400" />
                Output Godown
              </Label>
              <Select
                value={form.godownId}
                onChange={(e) => setForm((f) => ({ ...f, godownId: e.target.value }))}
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
                      Finished output will be added here
                      {selectedGodown.isDefault ? ' · primary' : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============ SCHEDULE CARD ============ */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <Calendar className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-zinc-900">Quantity & Schedule</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Hash className="h-3 w-3 text-zinc-400" />
                Planned Qty
              </Label>
              <Input
                type="number"
                step="0.001"
                min={0.001}
                placeholder="0"
                value={form.plannedQty}
                onChange={(e) => setForm((f) => ({ ...f, plannedQty: e.target.value }))}
              />
              {selectedProduct && planned > 0 && (
                <div className="mt-1 flex items-center gap-1 text-[10px] text-indigo-700">
                  <TrendingUp className="h-2.5 w-2.5" />
                  Will produce{' '}
                  <span className="font-semibold">
                    {fmt(planned)} {selectedProduct.unit?.symbol || 'units'}
                  </span>{' '}
                  of {selectedProduct.name}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Calendar className="h-3 w-3 text-zinc-400" />
                Manufacturing Date
              </Label>
              <Input
                type="date"
                value={form.mfgDate}
                onChange={(e) => setForm((f) => ({ ...f, mfgDate: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Calendar className="h-3 w-3 text-zinc-400" />
                Expiry Date <span className="text-zinc-400">· optional</span>
              </Label>
              <Input
                type="date"
                value={form.expDate}
                onChange={(e) => setForm((f) => ({ ...f, expDate: e.target.value }))}
              />
            </div>
          </div>

          {selectedBom && planned > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 p-3 ring-1 ring-inset ring-zinc-100">
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 ring-1 ring-inset ring-zinc-200">
                <Factory className="h-3 w-3 text-indigo-500" />
                {fmt(batchMultiplier)}× BOM
              </span>
              <span className="text-xs text-zinc-500">
                Each batch produces {fmt(outputQty)} units — you&apos;re planning{' '}
                <span className="font-semibold text-zinc-900">
                  {fmt(batchMultiplier)}
                </span>{' '}
                batch{batchMultiplier === 1 ? '' : 'es'} of output
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ============ MATERIALS PREVIEW ============ */}
      {selectedBom && preview.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/60 px-5 py-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-semibold text-zinc-900">
                Materials Required
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                auto-calculated
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-600 ring-1 ring-inset ring-zinc-200">
                <ListChecks className="h-3 w-3" />
                {materialCount} {materialCount === 1 ? 'item' : 'items'}
              </span>
              <span
                className={
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ' +
                  COMPLEXITY_TONE[complexity.tone]
                }
              >
                <Beaker className="h-3 w-3" />
                {complexity.label}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  <th className="px-5 py-3 font-semibold">#</th>
                  <th className="px-5 py-3 font-semibold">Material</th>
                  <th className="px-5 py-3 font-semibold">SKU</th>
                  <th className="px-5 py-3 text-right font-semibold">Required Qty</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((p, idx) => (
                  <tr
                    key={p.productId}
                    className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-indigo-50/30"
                  >
                    <td className="px-5 py-3 text-xs tabular-nums text-zinc-400">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-[10px] font-bold text-white shadow-sm">
                          {initialsOf(p.productName)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-zinc-900">
                            {p.productName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
                        {p.productSku}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-sm font-bold tabular-nums text-zinc-900">
                        {p.qtyRequired.toFixed(3)}
                      </span>
                      <span className="ml-1 text-[10px] text-zinc-400">
                        {p.unitSymbol || ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-start gap-2 border-t border-zinc-100 bg-zinc-50/40 px-5 py-3 text-[11px] text-zinc-500">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" />
            <span>
              These materials will be deducted from stock when you complete the batch.
              You can adjust quantities at completion.
            </span>
          </div>
        </div>
      )}

      {/* ============ EMPTY STATE (product not selected yet) ============ */}
      {!selectedBom && !noProductsAvailable && (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/40 p-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-zinc-200">
              <Sparkles className="h-6 w-6 text-indigo-500" />
            </div>
            <div>
              <div className="text-sm font-semibold text-zinc-900">
                Select a product to preview materials
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                Once you pick a BOM-enabled product and enter a quantity, we&apos;ll
                compute exactly what materials the batch will consume.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ SAVE FOOTER ============ */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Clock3 className="h-3.5 w-3.5 text-zinc-400" />
            {saveHint}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => router.push('/production/batches')}
              disabled={createMut.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canSave}
              className="gap-1.5 bg-zinc-900 shadow-md shadow-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
            >
              {createMut.isPending ? (
                'Creating…'
              ) : (
                <>
                  Create Draft Batch <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}