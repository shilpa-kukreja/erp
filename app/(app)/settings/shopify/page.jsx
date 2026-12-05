'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, CheckCircle2, XCircle, ShoppingBag, Link as LinkIcon, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api'; // Assuming you have a generic api for logs
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';


export default function ShopifySettingsPage() {
  const [copied, setCopied] = useState(false);
  const webhookUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/webhooks/shopify/orders`;

  // Fetch webhook logs
  const logsQ = useQuery({
    queryKey: ['webhook-logs'],
    queryFn: () => api.get('/api/webhooks/shopify/logs'), // We will add this route next
  });
  const logs = logsQ.data?.data || [];

  const copyToClipboard = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-8 pb-10">
        
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 mb-1">
            <ShoppingBag className="h-4 w-4" />
            <span>E-Commerce Integration</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Shopify Sync</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Automatically sync online orders into your ERP and reserve stock in real-time.
          </p>
        </div>

       {/* <div className="rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-zinc-900">Setup Instructions</h2>
          <div className="space-y-3 text-sm text-zinc-600">
            <p>1. Go to your Shopify Admin → <strong>Settings → Notifications → Webhooks</strong>.</p>
            <p>2. Click <strong>Create webhook</strong>.</p>
            <p>3. Set <strong>Event</strong> to <code>Order creation</code>.</p>
            <p>4. Set <strong>Format</strong> to <code>JSON</code>.</p>
            <p>5. Paste this URL:</p>
            <div className="flex items-center gap-2 bg-zinc-100 p-3 rounded-lg border border-zinc-200">
              <LinkIcon className="h-4 w-4 text-zinc-400" />
              <code className="flex-1 text-xs font-mono text-zinc-800">{webhookUrl}</code>
              <Button size="sm" variant="outline" onClick={copyToClipboard} className="h-8">
                {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div> */}

        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 overflow-hidden">
          <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-zinc-900">Webhook Logs</h2>
            <Badge variant="outline">{logs.length} events</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50/50 text-xs font-semibold uppercase text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-6 py-4">Time</th>
                  <th className="px-6 py-4">Shopify Order ID</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-50/50">
                    <td className="px-6 py-4 text-xs text-zinc-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs">{log.eventId}</td>
                    <td className="px-6 py-4">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                          <CheckCircle2 className="h-3 w-3" /> Success
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 text-xs font-semibold">
                          <XCircle className="h-3 w-3" /> Failed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-600">
                      {log.status === 'failed' ? (
                        <span className="text-red-500 flex items-center gap-1"><ShieldAlert className="h-3 w-3"/> {log.error}</span>
                      ) : (
                        <span>Order {log.payload?.orderNo} created</span>
                      )}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-zinc-500">No webhooks received yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}