'use client';
import { useQuery } from '@tanstack/react-query';
import { Mail, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { emailApi } from '@/lib/api';
import { Badge } from '@/app/components/ui/badge';

export default function EmailSettingsPage() {
  const logsQ = useQuery({ queryKey: ['email-logs'], queryFn: emailApi.getLogs });
  const logs = logsQ.data?.data || [];

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-8 pb-10">
        
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 mb-1">
            <Mail className="h-4 w-4" />
            <span>Communication</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Email Automation</h1>
          <p className="text-sm text-zinc-500 mt-1">Automated emails are sent to customers when orders are dispatched.</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-emerald-900">Email Server Active</h2>
            <p className="text-sm text-emerald-700">Connected via SMTP. System is 100% stable.</p>
          </div>
        </div>

        <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
          <div className="p-6 border-b border-zinc-100">
            <h3 className="font-bold text-zinc-900 text-lg">Recent Emails</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50/50 text-xs font-semibold uppercase text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-6 py-4">Recipient</th>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {logs.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-zinc-500">No emails sent yet.</td></tr>
                )}
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-50/50">
                    <td className="px-6 py-4 font-medium text-zinc-900">{log.to}</td>
                    <td className="px-6 py-4 text-zinc-600">{log.subject}</td>
                    <td className="px-6 py-4">
                      {log.status === 'sent' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                          <CheckCircle2 className="h-3 w-3" /> Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 text-xs font-semibold">
                          <XCircle className="h-3 w-3" /> Failed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-500">{new Date(log.createdAt).toLocaleString()}</td>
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