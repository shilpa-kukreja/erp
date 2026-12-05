'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentsApi, masterdataApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select } from '@/app/components/ui/select';
import { Button } from '@/app/components/ui/button';

const rupees = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const todayISO = () => new Date().toISOString().slice(0, 10);

export function RecordPaymentDialog({ open, onOpenChange }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    partyId: '', amountRupees: '', mode: 'bank', referenceNo: '', paidAt: todayISO(), notes: '',
  });

  const partiesQ = useQuery({ queryKey: ['parties', { limit: 200 }], queryFn: () => masterdataApi.parties.list({ isActive: 'true', limit: 200 }), enabled: open });
  const parties = (partiesQ.data?.data?.items || []).filter(p => p.type !== 'supplier');

  const createMut = useMutation({
    mutationFn: (data) => paymentsApi.create(data),
    onSuccess: () => {
      toast('Payment recorded & allocated', 'success');
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['payments-aging'] });
      qc.invalidateQueries({ queryKey: ['invoices'] });
      onOpenChange(false);
      setForm({ partyId: '', amountRupees: '', mode: 'bank', referenceNo: '', paidAt: todayISO(), notes: '' });
    },
    onError: (e) => toast(e.message || 'Failed to record payment', 'error'),
  });

  const handleSubmit = () => {
    if (!form.partyId) return toast('Select a party', 'error');
    const amt = parseFloat(form.amountRupees);
    if (!amt || amt <= 0) return toast('Enter a valid amount', 'error');

    createMut.mutate({
      partyId: form.partyId,
      amountPaise: Math.round(amt * 100),
      mode: form.mode,
      referenceNo: form.referenceNo || undefined,
      paidAt: form.paidAt,
      notes: form.notes || undefined,
      // No manual allocations sent — backend will FIFO auto-allocate
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Record Customer Payment</DialogTitle>
        <DialogDescription>Amount will automatically adjust against the oldest unpaid invoices.</DialogDescription>
      </DialogHeader>
      <DialogContent className="space-y-4">
        <div className="space-y-2">
          <Label>Party (Customer/Dealer)</Label>
          <Select value={form.partyId} onChange={(e) => setForm((f) => ({ ...f, partyId: e.target.value }))}>
            <option value="">Select party…</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
          </Select>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Amount Received (₹)</Label>
            <Input type="number" step="0.01" min="0" placeholder="e.g. 5000" value={form.amountRupees} onChange={(e) => setForm((f) => ({ ...f, amountRupees: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Payment Mode</Label>
            <Select value={form.mode} onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value }))}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank">Bank Transfer</option>
              <option value="cheque">Cheque</option>
              <option value="card">Card</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Reference No (Optional)</Label>
            <Input placeholder="UTR / Cheque No" value={form.referenceNo} onChange={(e) => setForm((f) => ({ ...f, referenceNo: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Payment Date</Label>
            <Input type="date" value={form.paidAt} onChange={(e) => setForm((f) => ({ ...f, paidAt: e.target.value }))} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Notes (Optional)</Label>
          <Input placeholder="Any remarks…" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
        </div>
      </DialogContent>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMut.isPending}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={createMut.isPending}>
          {createMut.isPending ? 'Recording…' : 'Record Payment'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}