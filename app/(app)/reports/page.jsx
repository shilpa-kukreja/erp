'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  TrendingUp, IndianRupee, PieChart, 
  BarChart3, Users, ArrowRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { reportsApi } from '@/lib/api';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import Link from 'next/link';

const rupees = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function ReportsPage() {
  const [tab, setTab] = useState('profit'); // 'profit' | 'dealers'

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-8 pb-10">
        
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 mb-1">
              <BarChart3 className="h-4 w-4" />
              <span>Analytics & Insights</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
              Business Reports
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Real-time profitability and dealer performance metrics.
            </p>
          </div>
        </div>

        {/* TABS */}
        <div className="flex border-b border-zinc-200">
          <button
            onClick={() => setTab('profit')}
            className={`-mb-px border-b-2 px-6 py-3 text-sm font-semibold transition-colors flex items-center gap-2 ${
              tab === 'profit' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <TrendingUp className="h-4 w-4" /> Profit & Margin
          </button>
          <button
            onClick={() => setTab('dealers')}
            className={`-mb-px border-b-2 px-6 py-3 text-sm font-semibold transition-colors flex items-center gap-2 ${
              tab === 'dealers' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Users className="h-4 w-4" /> Dealer Performance
          </button>
        </div>

        {tab === 'profit' && <ProfitReport />}
        {tab === 'dealers' && <DealerReport />}
      </div>
    </div>
  );
}

function ProfitReport() {
  const q = useQuery({ queryKey: ['report-profit'], queryFn: reportsApi.getProfit });
  const data = q.data?.data;

  if (q.isLoading) return <LoadingState />;
  if (!data) return <div className="text-destructive">Failed to load.</div>;

  const { summary, productList, chartData } = data;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* KPI CARDS */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Revenue (Excl. GST)" value={rupees(summary.totalRevenuePaise)} icon={<IndianRupee className="h-4 w-4 text-indigo-600" />} bg="bg-indigo-50" />
        <StatCard title="Total COGS" value={rupees(summary.totalCogsPaise)} icon={<PieChart className="h-4 w-4 text-amber-600" />} bg="bg-amber-50" />
        <StatCard title="Gross Profit" value={rupees(summary.totalProfitPaise)} icon={<TrendingUp className="h-4 w-4 text-emerald-600" />} bg="bg-emerald-50" highlight />
        <StatCard title="Average Margin" value={`${summary.marginPercent}%`} icon={<BarChart3 className="h-4 w-4 text-violet-600" />} bg="bg-violet-50" />
      </div>

      {/* CHART */}
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 p-6">
        <h3 className="text-lg font-bold text-zinc-900 mb-6">Revenue vs Profit Trend</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#a1a1aa' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#a1a1aa' }} tickFormatter={(val) => `₹${val}`} />
              <Tooltip 
                formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                cursor={{ fill: '#f4f4f5' }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={40} />
              <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PRODUCT TABLE */}
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200">
        <div className="p-6 border-b border-zinc-100">
          <h3 className="text-lg font-bold text-zinc-900">Product-wise Profitability</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4 text-right">Qty Sold</th>
                <th className="px-6 py-4 text-right">Revenue</th>
                <th className="px-6 py-4 text-right">COGS</th>
                <th className="px-6 py-4 text-right">Profit</th>
                <th className="px-6 py-4 text-center">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {productList.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-zinc-500">No sales data yet.</td></tr>}
              {productList.map((p, i) => (
                <tr key={i} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-zinc-900">{p.name}</div>
                    <div className="text-xs text-zinc-500 font-mono">{p.sku}</div>
                  </td>
                  <td className="px-6 py-4 text-right tabular-nums text-zinc-600">{p.qtySold}</td>
                  <td className="px-6 py-4 text-right tabular-nums text-zinc-900">{rupees(p.revenuePaise)}</td>
                  <td className="px-6 py-4 text-right tabular-nums text-zinc-500">{rupees(p.cogsPaise)}</td>
                  <td className="px-6 py-4 text-right tabular-nums font-bold text-emerald-600">{rupees(p.profitPaise)}</td>
                  <td className="px-6 py-4 text-center">
                    <Badge variant={parseFloat(p.margin) > 20 ? 'success' : 'outline'} className="tabular-nums">
                      {p.margin}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function DealerReport() {
  const q = useQuery({ queryKey: ['report-dealers'], queryFn: reportsApi.getDealerSales });
  const data = q.data?.data;

  if (q.isLoading) return <LoadingState />;
  if (!data) return <div className="text-destructive">Failed to load.</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200">
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-zinc-900">Dealer Sales & Outstanding</h3>
            <p className="text-sm text-zinc-500">Ranked by total lifetime revenue generated.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-6 py-4">Dealer Name</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4 text-center">Orders</th>
                <th className="px-6 py-4 text-right">Total Sales</th>
                <th className="px-6 py-4 text-right text-emerald-600">Paid</th>
                <th className="px-6 py-4 text-right text-red-600">Outstanding</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.length === 0 && <tr><td colSpan={7} className="px-6 py-8 text-center text-zinc-500">No dealer orders yet.</td></tr>}
              {data.map((d, i) => (
                <tr key={d.id} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center text-xs font-bold text-indigo-700">
                        {d.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-900">{d.name}</div>
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500">{d.type}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-zinc-600">{d.city}</td>
                  <td className="px-6 py-4 text-center font-medium">{d.ordersCount}</td>
                  <td className="px-6 py-4 text-right font-bold tabular-nums text-zinc-900">{rupees(d.totalSalesPaise)}</td>
                  <td className="px-6 py-4 text-right tabular-nums text-emerald-600">{rupees(d.paidPaise)}</td>
                  <td className="px-6 py-4 text-right tabular-nums font-bold text-red-600">{rupees(d.balancePaise)}</td>
                  <td className="px-6 py-4 text-right">
                    <Link href={`/payments/party/${d.id}`}>
                      <Button variant="ghost" size="sm" className="text-indigo-600 text-xs h-8">
                        Ledger <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, bg, highlight }) {
  return (
    <div className={`group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg ${highlight ? 'ring-emerald-200 bg-emerald-50/10' : 'hover:ring-indigo-200'}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-zinc-500">{title}</p>
        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${bg}`}>
          {icon}
        </div>
      </div>
      <div className={`mt-4 text-2xl font-bold tracking-tight ${highlight ? 'text-emerald-700' : 'text-zinc-900'}`}>{value}</div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
    </div>
  );
}