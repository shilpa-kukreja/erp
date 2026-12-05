'use client';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Mail, AlertTriangle, PlayCircle, CheckCircle2 } from 'lucide-react';
import { reorderApi, stockApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';

export default function ReorderPage() {
  const { toast } = useToast();
  
  // Fetch current low stock items for preview
  const lowStockQ = useQuery({ 
    queryKey: ['stock-low'], 
    queryFn: () => stockApi.listBalances({ onlyLowStock: 'true', page: 1, limit: 100 }) 
  });

  const lowItems = lowStockQ.data?.data?.items || [];

  const triggerMut = useMutation({
    mutationFn: reorderApi.trigger,
    onSuccess: (res) => {
      toast(`Email sent successfully for ${res.data.count} items!`, 'success');
    },
    onError: (e) => toast(e.message || 'Failed to trigger email', 'error'),
  });

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-8 pb-10">
        
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 mb-1">
              <Mail className="h-4 w-4" />
              <span>Automation</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Reorder Alerts</h1>
            <p className="text-sm text-zinc-500 mt-1">
              System automatically emails you every morning at 8:00 AM for low stock.
            </p>
          </div>
          
          <Button 
            onClick={() => triggerMut.mutate()} 
            disabled={triggerMut.isPending}
            className="bg-zinc-900 hover:bg-zinc-800"
          >
            <PlayCircle className="h-4 w-4 mr-2" /> 
            {triggerMut.isPending ? 'Sending Email...' : 'Trigger Manual Alert'}
          </Button>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-zinc-900">Current Low Stock Preview</h2>
            </div>
            <Badge variant="outline">{lowItems.length} items</Badge>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50/50 text-xs font-semibold uppercase text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">SKU</th>
                  <th className="px-6 py-4 text-right">Current Stock</th>
                  <th className="px-6 py-4 text-right">Reorder Point</th>
                  <th className="px-6 py-4 text-right">Suggested Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {lowStockQ.isLoading && <tr><td colSpan={5} className="px-6 py-8 text-center text-zinc-500">Loading...</td></tr>}
                {!lowStockQ.isLoading && lowItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400 mb-2" />
                      <p className="text-zinc-900 font-medium">All stock levels are healthy.</p>
                      <p className="text-zinc-500 text-xs mt-1">The email will not trigger if there are no low items.</p>
                    </td>
                  </tr>
                )}
                {lowItems.map((item) => (
                  <tr key={item.productId} className="hover:bg-zinc-50/50">
                    <td className="px-6 py-4 font-medium text-zinc-900">{item.name}</td>
                    <td className="px-6 py-4 font-mono text-xs text-zinc-500">{item.sku}</td>
                    <td className="px-6 py-4 text-right font-bold text-red-600">{item.physicalQty}</td>
                    <td className="px-6 py-4 text-right text-zinc-500">{item.reorderPoint}</td>
                    <td className="px-6 py-4 text-right font-medium text-indigo-600">
                      {Math.max(0, item.reorderPoint - item.physicalQty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}