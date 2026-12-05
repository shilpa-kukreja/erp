'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { 
  IndianRupee, ShoppingCart, AlertTriangle, TrendingUp, 
  ArrowRight, Package, ArrowUpRight, ArrowDownRight,
  BarChart3, Clock, ShieldCheck
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { dashboardApi } from '@/lib/api';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const rupees = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function DashboardPage() {
  const { user } = useAuth();
  

  const router = useRouter();
  useEffect(() => {
    if (user && !['owner', 'office'].includes(user.role)) {
      router.replace(user.role === 'store' ? '/stock' : '/orders/packing');
    }
  }, [user, router]);
  const q = useQuery({ 
  queryKey: ['dashboard'], 
  queryFn: dashboardApi.getStats,
  staleTime: 0,               // 👈 Always consider data stale
  refetchOnMount: 'always'    // 👈 Force a fresh fetch every time you load the page
});
  const data = q.data?.data;

  if (q.isLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-zinc-500 animate-pulse">Loading your empire...</p>
        </div>
      </div>
    );
  }
  if (!data) return <div className="p-8 text-center text-destructive">Failed to load dashboard</div>;

  const { stats, salesTrend, lowStockItems, recentOrders } = data;

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-8 pb-10">
        
        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 mb-1">
              <ShieldCheck className="h-4 w-4" />
              <span>Enterprise Dashboard</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
              Welcome back, {user?.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Here is what's happening with your business today.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/orders/new">
              <Button className="bg-zinc-900 hover:bg-zinc-800 shadow-md shadow-zinc-900/20">
                + New Order
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI CARDS (Bento Grid Top) */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Today's Sales */}
          <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg hover:ring-indigo-200">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 to-emerald-600" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-500">Today's Sales</p>
              <div className="rounded-full bg-emerald-50 p-2 text-emerald-600 ring-1 ring-emerald-100">
                <IndianRupee className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <h3 className="text-3xl font-bold tracking-tight text-zinc-900">{rupees(stats.todaySalesPaise)}</h3>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600">
              <ArrowUpRight className="h-3 w-3" />
              <span>Live tracking</span>
            </div>
          </div>

          {/* Receivables */}
          <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg hover:ring-indigo-200">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-400 to-indigo-600" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-500">Total Receivables</p>
              <div className="rounded-full bg-indigo-50 p-2 text-indigo-600 ring-1 ring-indigo-100">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <h3 className="text-3xl font-bold tracking-tight text-zinc-900">{rupees(stats.totalReceivablesPaise)}</h3>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs font-medium text-zinc-500">
              <Clock className="h-3 w-3" />
              <span>Pending from dealers</span>
            </div>
          </div>

          {/* Pending Orders */}
          <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg hover:ring-indigo-200">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-amber-600" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-500">Pending Orders</p>
              <div className="rounded-full bg-amber-50 p-2 text-amber-600 ring-1 ring-amber-100">
                <ShoppingCart className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <h3 className="text-3xl font-bold tracking-tight text-zinc-900">{stats.pendingOrdersCount}</h3>
              <span className="text-sm font-medium text-zinc-500">orders</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600">
              <span>Needs packing/dispatch</span>
            </div>
          </div>

          {/* Low Stock */}
          <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg hover:ring-red-200">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-400 to-red-600" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-500">Low Stock Alerts</p>
              <div className="rounded-full bg-red-50 p-2 text-red-600 ring-1 ring-red-100">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <h3 className="text-3xl font-bold tracking-tight text-red-600">{stats.lowStockCount}</h3>
              <span className="text-sm font-medium text-zinc-500">items</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <ArrowDownRight className="h-3 w-3" />
              <span>Requires immediate reorder</span>
            </div>
          </div>
        </div>

        {/* MIDDLE ROW: Chart + Alerts */}
        <div className="grid gap-6 lg:grid-cols-3">
          
          {/* SALES CHART */}
          <div className="lg:col-span-2 relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200">
            <div className="flex items-center justify-between p-6 border-b border-zinc-100">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">Sales Performance</h3>
                <p className="text-sm text-zinc-500">Revenue over the last 7 days</p>
              </div>
              <div className="rounded-lg bg-zinc-100 p-1 flex">
                <button className="rounded-md bg-white px-3 py-1 text-xs font-medium text-zinc-900 shadow-sm">7D</button>
                <button className="rounded-md px-3 py-1 text-xs font-medium text-zinc-500 hover:text-zinc-900">1M</button>
              </div>
            </div>
            <div className="p-6">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#a1a1aa', fontWeight: 500 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#a1a1aa', fontWeight: 500 }} tickFormatter={(val) => `₹${val}`} />
                    <Tooltip 
                      formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)', fontWeight: 600, color: '#18181b' }}
                    />
                    <Area type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* LOW STOCK LIST */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <h3 className="text-lg font-bold text-zinc-900">Inventory Alerts</h3>
              </div>
              <Link href="/stock" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                View All
              </Link>
            </div>
            <div className="p-6 flex-1 overflow-auto">
              {lowStockItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="rounded-full bg-emerald-50 p-4 mb-3">
                    <ShieldCheck className="h-8 w-8 text-emerald-500" />
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-900">Stock Levels Optimal</h4>
                  <p className="text-xs text-zinc-500 mt-1">All items are above the reorder point.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {lowStockItems.map((item) => {
                    const percent = Math.min(100, Math.round((item.physical / item.reorderPoint) * 100));
                    return (
                      <div key={item.sku}>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-semibold text-zinc-900">{item.name}</p>
                          <span className="text-xs font-bold text-red-600">{item.physical} left</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                            <div 
                              className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600" 
                              style={{ width: `${Math.max(5, percent)}%` }} 
                            />
                          </div>
                          <span className="text-[10px] font-medium text-zinc-400 w-8 text-right">{percent}%</span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-1">Reorder point: {item.reorderPoint}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: Recent Orders */}
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200">
          <div className="flex items-center justify-between p-6 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-500" />
              <h3 className="text-lg font-bold text-zinc-900">Recent Orders</h3>
            </div>
            <Link href="/orders">
              <Button variant="outline" size="sm" className="text-xs h-8">
                View All Orders <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-6 py-4">Order No</th>
                  <th className="px-6 py-4">Party</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-right">Amount</th>
                  <th className="px-6 py-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recentOrders.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-zinc-500">No recent orders found.</td></tr>
                )}
                {recentOrders.map((o) => (
                  <tr key={o.id} className="group hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-indigo-600">
                      <Link href={`/orders/${o.id}`} className="hover:underline">{o.orderNo}</Link>
                    </td>
                    <td className="px-6 py-4 font-medium text-zinc-900">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center text-xs font-bold text-indigo-700">
                          {o.partyName.charAt(0)}
                        </div>
                        {o.partyName}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-zinc-500">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td className="px-6 py-4 text-right font-semibold text-zinc-900">{rupees(o.amountPaise)}</td>
                    <td className="px-6 py-4 text-center">
                      <Badge 
                        variant={o.status === 'delivered' ? 'success' : o.status === 'cancelled' ? 'destructive' : 'outline'} 
                        className={`capitalize ${o.status === 'confirmed' ? 'bg-indigo-50 text-indigo-700 ring-indigo-100' : ''}`}
                      >
                        {o.status}
                      </Badge>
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