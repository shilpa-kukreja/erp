'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Button } from '@/app/components/ui/button';

const schema = z.object({
  type: z.enum(['customer', 'dealer', 'distributor', 'supplier']),
  name: z.string().trim().min(2, 'Min 2 characters').max(120, 'Max 120 characters'),
  gstin: z.string().trim().max(15, 'Max 15 characters').optional(),
  phone: z.string().trim().max(20, 'Max 20 characters').optional(),
  email: z.union([z.string().trim().email('Invalid email'), z.literal('')]).optional(),
  line1: z.string().trim().max(200, 'Max 200 characters').optional(),
  city: z.string().trim().max(60, 'Max 60 characters').optional(),
  state: z.string().trim().max(60, 'Max 60 characters').optional(),
  pincode: z.string().trim().max(10, 'Max 10 characters').optional(),
  creditLimitRupees: z.coerce.number().min(0, 'Must be 0 or more').optional(),
  creditDays: z.coerce.number().int().min(0, 'Min 0 days').max(365, 'Max 365 days').optional(),
  isActive: z.boolean(),
});

const formatRupees = (paise = 0) => (Number(paise || 0) / 100).toFixed(2);

export function PartyDialog({
  open,
  onOpenChange,
  mode,
  party,
  products = [],
  onSubmit,
  saving = false,
}) {
  const isEdit = mode === 'edit';
  const safeProducts = Array.isArray(products) ? products : [];
  const [rules, setRules] = useState([]);
  const [newRule, setNewRule] = useState({ productId: '', priceRupees: '' });
  const [ruleError, setRuleError] = useState('');

  const safeRules = Array.isArray(rules) ? rules : [];

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'customer',
      name: '',
      gstin: '',
      phone: '',
      email: '',
      line1: '',
      city: '',
      state: '',
      pincode: '',
      creditLimitRupees: 0,
      creditDays: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        type: party?.type || 'customer',
        name: party?.name || '',
        gstin: party?.gstin || '',
        phone: party?.phone || '',
        email: party?.email || '',
        line1: party?.address?.line1 || '',
        city: party?.address?.city || '',
        state: party?.address?.state || '',
        pincode: party?.address?.pincode || '',
        creditLimitRupees: party ? Number(party.creditLimitPaise || 0) / 100 : 0,
        creditDays: party?.creditDays ?? 0,
        isActive: party?.isActive ?? true,
      });

      const initialRules = Array.isArray(party?.pricingRules) ? party.pricingRules : [];
      setRules(
        initialRules.map((r) => ({
          productId: r.productId,
          priceRupees: formatRupees(r.pricePaise),
        }))
      );
      setNewRule({ productId: '', priceRupees: '' });
      setRuleError('');
    }
  }, [open, party, form]);

  const addRule = () => {
    setRuleError('');
    const price = Number(newRule.priceRupees);

    if (!newRule.productId) {
      setRuleError('Select a product first.');
      return;
    }
    if (newRule.priceRupees === '' || Number.isNaN(price) || price < 0) {
      setRuleError('Enter a valid price (₹0 or higher).');
      return;
    }
    if (safeRules.some((r) => r.productId === newRule.productId)) {
      setRuleError('Pricing override already added for this product.');
      return;
    }

    setRules((prev) => [
      ...(Array.isArray(prev) ? prev : []),
      { productId: newRule.productId, priceRupees: price.toFixed(2) },
    ]);
    setNewRule({ productId: '', priceRupees: '' });
  };

  const removeRule = (productId) => {
    setRules((prev) =>
      (Array.isArray(prev) ? prev : []).filter((item) => item.productId !== productId)
    );
  };

  const handleSubmit = form.handleSubmit(async (v) => {
    const payload = {
      type: v.type,
      name: v.name,
      gstin: (v.gstin || '').toUpperCase(),
      phone: v.phone || '',
      email: v.email || '',
      address: {
        line1: v.line1 || '',
        city: v.city || '',
        state: v.state || '',
        pincode: v.pincode || '',
      },
      pricingRules: safeRules.map((r) => ({
        productId: r.productId,
        pricePaise: Math.round(Number(r.priceRupees) * 100),
      })),
      creditLimitPaise: Math.round((v.creditLimitRupees || 0) * 100),
      creditDays: v.creditDays || 0,
      isActive: v.isActive,
    };
    if (typeof onSubmit === 'function') {
      await onSubmit(payload);
    }
  });

  const productLabel = (id) => {
    const p = safeProducts.find((item) => item.id === id);
    return p ? `${p.name} (${p.sku})` : id;
  };

  const availableProducts = safeProducts.filter(
    (p) => !safeRules.some((r) => r.productId === p.id)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Edit Party' : 'New Party'}</DialogTitle>
        <DialogDescription>
          Customer, dealer, distributor, or supplier details &amp; pricing overrides
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit}>
        <DialogContent className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="partyType">Type</Label>
              <Select id="partyType" {...form.register('type')}>
                <option value="customer">Customer</option>
                <option value="dealer">Dealer</option>
                <option value="distributor">Distributor</option>
                <option value="supplier">Supplier</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="partyName">Name *</Label>
              <Input id="partyName" placeholder="Party / Company name" {...form.register('name')} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="partyPhone">Phone</Label>
              <Input id="partyPhone" placeholder="+91 98XXX XXXXX" {...form.register('phone')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="partyGstin">GSTIN</Label>
              <Input
                id="partyGstin"
                placeholder="27ABCDE1234F1Z5"
                maxLength={15}
                className="uppercase"
                {...form.register('gstin')}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="partyEmail">Email</Label>
            <Input
              id="partyEmail"
              type="email"
              placeholder="accounts@company.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="partyLine1">Address Line</Label>
            <Input id="partyLine1" placeholder="Plot / Street / Industrial Area" {...form.register('line1')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="partyCity">City</Label>
              <Input id="partyCity" {...form.register('city')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="partyState">State</Label>
              <Input id="partyState" {...form.register('state')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="partyPincode">Pincode</Label>
              <Input id="partyPincode" maxLength={10} {...form.register('pincode')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="partyCreditLimit">Credit Limit (₹)</Label>
              <Input
                id="partyCreditLimit"
                type="number"
                step="0.01"
                min={0}
                {...form.register('creditLimitRupees')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="partyCreditDays">Credit Days</Label>
              <Input
                id="partyCreditDays"
                type="number"
                min={0}
                max={365}
                {...form.register('creditDays')}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Pricing Overrides</Label>
            <div className="rounded-md border p-3 space-y-2.5 bg-muted/20">
              {safeRules.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No overrides added. Base product price will apply.
                </p>
              )}

              {safeRules.map((r) => (
                <div
                  key={r.productId}
                  className="flex items-center justify-between gap-2 text-sm rounded bg-background px-2.5 py-1.5 border"
                >
                  <span className="truncate font-medium">{productLabel(r.productId)}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold font-mono">₹{r.priceRupees}</span>
                    <button
                      type="button"
                      aria-label={`Remove override for ${productLabel(r.productId)}`}
                      className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                      onClick={() => removeRule(r.productId)}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <Select
                  className="flex-1"
                  aria-label="Select product for pricing override"
                  value={newRule.productId}
                  onChange={(e) => {
                    setNewRule((n) => ({ ...n, productId: e.target.value }));
                    if (ruleError) setRuleError('');
                  }}
                >
                  <option value="">Select product…</option>
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </Select>

                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="₹ Rate"
                  aria-label="Override price in rupees"
                  className="sm:w-28"
                  value={newRule.priceRupees}
                  onChange={(e) => {
                    setNewRule((n) => ({ ...n, priceRupees: e.target.value }));
                    if (ruleError) setRuleError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addRule();
                    }
                  }}
                />

                <Button type="button" variant="outline" onClick={addRule}>
                  Add
                </Button>
              </div>

              {ruleError && <p className="text-xs text-destructive">{ruleError}</p>}
            </div>
          </div>

          {isEdit && (
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="partyActive"
                checked={form.watch('isActive')}
                onChange={(e) =>
                  form.setValue('isActive', e.target.checked, { shouldDirty: true })
                }
              />
              <Label htmlFor="partyActive" className="cursor-pointer">
                Active
              </Label>
            </div>
          )}
        </DialogContent>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Party'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}