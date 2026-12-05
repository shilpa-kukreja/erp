'use client';
import { useState } from 'react';
import { 
  Download, FileSpreadsheet, FileCode2, Calendar, 
  Package, Users, TrendingDown, ShoppingCart, Receipt 
} from 'lucide-react';
import { tallyApi } from '@/lib/api';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';

const today = new Date().toISOString().split('T')[0];
const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

export default function TallyExportPage() {
  const [dateRange, setDateRange] = useState({ from: firstDay, to: today });

  const download = (endpoint, format, isDateBased = true) => {
    if (isDateBased && (!dateRange.from || !dateRange.to)) return alert('Please select both dates');
    const url = tallyApi.getExportUrl(endpoint, dateRange.from, dateRange.to, format);
    window.open(url, '_blank');
  };

  const ExportCard = ({ title, desc, icon: Icon, color, endpoint, isDateBased = true, badge }) => (
    <div className="group relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200 transition-all hover:-translate-y-1 hover:shadow-lg hover:ring-indigo-200">
      <div className={`absolute inset-x-0 top-0 h-1 ${color}`} />
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className={`p-2 rounded-lg bg-zinc-50 ring-1 ring-zinc-100 ${color.replace('bg-', 'text-')}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">{title}</h3>
            </div>
            <p className="text-sm text-zinc-500 mt-2">{desc}</p>
          </div>
          {badge && <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">{badge}</span>}
        </div>
        
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Button variant="outline" className="w-full justify-center" onClick={() => download(endpoint, 'csv', isDateBased)}>
            <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-600" /> CSV
          </Button>
          <Button variant="outline" className="w-full justify-center" onClick={() => download(endpoint, 'xml', isDateBased)}>
            <FileCode2 className="mr-2 h-4 w-4 text-indigo-600" /> XML
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-8 pb-10">
        
        {/* HEADER */}
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 mb-1">
            <Download className="h-4 w-4" />
            <span>Accounting Bridge</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Tally Export Center</h1>
          <p className="text-sm text-zinc-500 mt-1 max-w-2xl">
            Download your business data in Tally-compatible formats. 
            <strong className="text-zinc-900"> Import Masters first</strong>, then import Vouchers.
          </p>
        </div>

        {/* DATE FILTER */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-700">
            <Calendar className="h-4 w-4 text-indigo-500" />
            Transaction Date Range:
          </div>
          <div className="flex items-center gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">From Date</Label>
              <Input type="date" className="w-40" value={dateRange.from} onChange={(e) => setDateRange(d => ({ ...d, from: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">To Date</Label>
              <Input type="date" className="w-40" value={dateRange.to} onChange={(e) => setDateRange(d => ({ ...d, to: e.target.value }))} />
            </div>
          </div>
          <p className="text-xs text-zinc-400 ml-auto">* Date range only applies to Sales, Purchase, and Stock.</p>
        </div>

        {/* SECTION 1: MASTERS */}
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
            <span className="bg-zinc-200 text-zinc-700 h-6 w-6 rounded-full flex items-center justify-center text-xs">1</span>
            Import Masters (One-time setup)
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <ExportCard 
              title="Product Master" 
              desc="Export all products, HSN codes, and GST rates as Stock Items."
              icon={Package} 
              color="bg-blue-500"
              endpoint="products"
              isDateBased={false}
              badge="Required"
            />
            <ExportCard 
              title="Party Master" 
              desc="Export Dealers & Suppliers as Sundry Debtors/Creditors."
              icon={Users} 
              color="bg-violet-500"
              endpoint="parties"
              isDateBased={false}
              badge="Required"
            />
          </div>
        </div>

        {/* SECTION 2: TRANSACTIONS */}
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
            <span className="bg-zinc-200 text-zinc-700 h-6 w-6 rounded-full flex items-center justify-center text-xs">2</span>
            Import Transactions (Date Range)
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <ExportCard 
              title="Sales Vouchers" 
              desc="Export issued GST invoices."
              icon={Receipt} 
              color="bg-emerald-500"
              endpoint="sales"
            />
            <ExportCard 
              title="Purchase Vouchers" 
              desc="Export confirmed supplier bills."
              icon={ShoppingCart} 
              color="bg-amber-500"
              endpoint="purchase"
            />
            <ExportCard 
              title="Stock Summary" 
              desc="Current physical stock and cost value."
              icon={TrendingDown} 
              color="bg-zinc-800"
              endpoint="stock"
            />
          </div>
        </div>

      </div>
    </div>
  );
}