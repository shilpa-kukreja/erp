'use client';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, AlertTriangle, ShieldCheck, XCircle, CheckCircle2 } from 'lucide-react';
import { whatsappApi } from '@/lib/api';
import { Badge } from '@/app/components/ui/badge';

export default function WhatsAppSettingsPage() {
  // Poll every 3 seconds to check for QR code / connection
  const statusQ = useQuery({ 
    queryKey: ['wa-status'], 
    queryFn: whatsappApi.getStatus,
    refetchInterval: 3000 
  });
  
  const logsQ = useQuery({ queryKey: ['wa-logs'], queryFn: whatsappApi.getLogs });
  
  const status = statusQ.data?.data;
  const logs = logsQ.data?.data || [];

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-8 pb-10">
        
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 mb-1">
            <MessageCircle className="h-4 w-4" />
            <span>Communication</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">WhatsApp Automation</h1>
          <p className="text-sm text-zinc-500 mt-1">Connect your WhatsApp to send automated order updates.</p>
        </div>

        {/* WARNING BANNER */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3 text-amber-800 shadow-sm">
          <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-bold mb-1">Using Unofficial WhatsApp (Baileys)</p>
            <p>Do <strong>NOT</strong> use the client's main business number. Use a throwaway SIM. Sending bulk messages too fast can result in a WhatsApp ban. Our system limits messages to 1 per 8 seconds to protect you.</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* CONNECTION STATUS */}
          <div className="rounded-2xl border bg-white shadow-sm p-6 flex flex-col items-center justify-center text-center">
            {status?.isConnected ? (
              <>
                <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                  <ShieldCheck className="h-10 w-10 text-emerald-600" />
                </div>
                <h2 className="text-xl font-bold text-emerald-700">Connected</h2>
                <p className="text-sm text-zinc-500 mt-2">Your ERP is connected to WhatsApp. Automated messages are active.</p>
              </>
            ) : status?.qr ? (
              <>
                <h2 className="text-lg font-bold text-zinc-900 mb-2">Scan to Connect</h2>
                <p className="text-sm text-zinc-500 mb-4">Open WhatsApp on your phone → Linked Devices → Link a Device</p>
                <div className="p-4 border rounded-xl bg-white shadow-sm">
                  <img src={status.qr} alt="WhatsApp QR Code" className="w-64 h-64" />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center py-10">
                <XCircle className="h-10 w-10 text-zinc-300 mb-2 animate-pulse" />
                <p className="text-sm text-zinc-500">Connecting to WhatsApp servers...</p>
              </div>
            )}
          </div>

          {/* LOGS */}
          <div className="rounded-2xl border bg-white shadow-sm flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-bold text-zinc-900">Recent Messages</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[400px]">
              {logs.length === 0 && <p className="text-sm text-zinc-500 text-center mt-10">No messages sent yet.</p>}
              {logs.map((log) => (
                <div key={log._id} className="text-sm border-b pb-3 last:border-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-zinc-900">{log.to}</span>
                    {log.status === 'sent' ? (
                      <Badge variant="success" className="bg-emerald-50 text-emerald-700">Sent</Badge>
                    ) : (
                      <Badge variant="destructive" className="bg-red-50 text-red-700">Failed</Badge>
                    )}
                  </div>
                  <p className="text-xs text-zinc-600 line-clamp-2">{log.message}</p>
                  <div className="text-[10px] text-zinc-400 mt-1">{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}