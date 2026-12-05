// 'use client';
// import { useEffect, useState } from 'react';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { cn } from '@/lib/utils';
// import {
//   LayoutDashboard, Users, Package, Users2, Ruler, Wallet, Warehouse, Boxes,
//   History, ShoppingCart, FlaskConical, Factory, ShoppingBag, ReceiptText,
//   ChevronLeft, ChevronRight, PieChart, Barcode, DownloadCloud,PackageCheck,Mail,ClipboardCheck,
//   BrainCircuit
// } from 'lucide-react';
// import { useAuth } from '@/app/components/providers/AuthProvider';

// const ALL = ['owner', 'office', 'store', 'dispatch'];

// const sections = [
//   {
//     title: 'Main',
//     items: [
//       { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ALL },
//       { href: '/users', label: 'Users & Roles', icon: Users, roles: ['owner'] },
//       { href: '/ai-assistant', label: 'AI Assistant', icon: BrainCircuit, roles: ['owner', 'office'] },
//     ],
//   },
//   {
//     title: 'Master Data',
//     items: [
//       { href: '/masterdata/products', label: 'Products', icon: Package, roles: ALL },
//       { href: '/masterdata/parties', label: 'Parties', icon: Users2, roles: ALL },
//       { href: '/masterdata/units', label: 'Units', icon: Ruler, roles: ALL },
//       { href: '/masterdata/godowns', label: 'Godowns', icon: Warehouse, roles: ALL },
//       { href: '/stock', label: 'Stock', icon: Boxes, roles: ALL },
//       { href: '/stock/ledger', label: 'Stock Ledger', icon: History, roles: ALL },
//       { href: '/stock/audit', label: 'Stock Audit', icon: ClipboardCheck, roles: ['owner', 'store'] },
//       { href: '/settings/tally', label: 'Tally Export', icon: DownloadCloud, roles: ['owner', 'office'] },
//     ],
//   },
//   {
//     title: 'Operations',
//     items: [
//       { href: '/orders', label: 'Sales Orders', icon: ShoppingBag, roles: ALL },
//       { href: '/purchase', label: 'Purchase', icon: ShoppingCart, roles: ALL },
//       { href: '/payables', label: 'Payables', icon: Wallet, roles: ALL },
//       { href: '/invoices', label: 'Invoices (GST)', icon: ReceiptText, roles: ['owner', 'office'] },
//       { href: '/payments', label: 'Payments & Dues', icon: Wallet, roles: ['owner', 'office'] },
//       { href: '/reports', label: 'Business Reports', icon: PieChart, roles: ['owner', 'office'] },
//       { href: '/barcode', label: 'Print Labels', icon: Barcode, roles: ['owner', 'store', 'dispatch'] },
//       { href: '/orders/packing', label: 'Packing Queue', icon: PackageCheck, roles: ['owner', 'office', 'dispatch'] },
//       { href: '/stock/reorder', label: 'Reorder Alerts', icon: Mail, roles: ['owner', 'office'] },
//     ],
//   },
//   {
//     title: 'Production',
//     items: [
//       { href: '/production/boms', label: 'BOMs (Recipes)', icon: FlaskConical, roles: ALL },
//       { href: '/production/batches', label: 'Batches', icon: Factory, roles: ALL },
//     ],
//   },
//   {
//     title: 'Integrations',
//     items: [
//       { href: '/settings/shopify', label: 'Shopify Sync', icon: ShoppingBag, roles: ['owner', 'office'] },
//       // { href: '/settings/whatsapp', label: 'WhatsApp Sync', icon: MessageCircle, roles: ['owner', 'office'] },
//       { href: '/settings/email', label: 'Email Sync', icon: Mail, roles: ['owner', 'office'] },
//     ],
//   },
// ];

// const EXPANDED_W = 256;
// const COLLAPSED_W = 76;
// const persist = (v) => { try { localStorage.setItem('sidebar:collapsed', v ? '1' : '0'); } catch {} };

// export function Sidebar() {
//   const pathname = usePathname();
//   const { user } = useAuth();
//   const [collapsed, setCollapsed] = useState(false);
//   const [tooltip, setTooltip] = useState(null);

//   useEffect(() => {
//     try { if (localStorage.getItem('sidebar:collapsed') === '1') setCollapsed(true); } catch {}
//   }, []);

//   useEffect(() => {
//     const onKey = (e) => {
//       if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
//         e.preventDefault();
//         setCollapsed((c) => { const n = !c; persist(n); return n; });
//       }
//     };
//     window.addEventListener('keydown', onKey);
//     return () => window.removeEventListener('keydown', onKey);
//   }, []);

//   if (!user) return null;

//   const toggle = () => setCollapsed((c) => { const n = !c; persist(n); return n; });
//   const displayName = user?.name || user?.email || 'Account';
//   const initials =
//     displayName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

//   return (
//     <>
//       {/* Floating collapse button — light theme */}
//       <button
//         type="button"
//         onClick={toggle}
//         aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
//         title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
//         style={{ left: (collapsed ? COLLAPSED_W : EXPANDED_W) - 12, top: 22 }}
//         className="fixed z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-md shadow-zinc-900/10 transition-all duration-200 hover:scale-110 hover:border-indigo-400 hover:bg-indigo-600 hover:text-white hover:shadow-indigo-500/30 md:flex"
//       >
//         {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
//       </button>

//       <aside
//         style={{ width: collapsed ? COLLAPSED_W : EXPANDED_W }}
//         className="relative hidden h-screen shrink-0 flex-col border-r border-zinc-200 bg-white transition-[width] duration-300 ease-in-out md:flex"
//       >
//         {/* Brand */}
//         <div className="flex h-16 shrink-0 items-center border-b border-zinc-100 px-3">
//           <div className={cn('flex items-center gap-2.5', collapsed && 'mx-auto')}>
//             <div className="relative shrink-0">
//               <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 blur-md opacity-40" />
//               <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm ring-1 ring-white/40">
//                 <span className="text-xs font-bold">E</span>
//               </div>
//             </div>
//             {!collapsed && (
//               <div className="min-w-0">
//                 <div className="truncate text-sm font-semibold tracking-tight text-zinc-900">
//                   ERP Suite
//                 </div>
//                 <div className="truncate text-[10px] font-medium text-zinc-500">
//                   Business Console
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Nav */}
//         <nav className="scrollbar-light flex-1 overflow-y-auto py-3">
//           <div className="px-2">
//             {sections.map((s, si) => {
//               const items = s.items.filter((i) => i.roles.includes(user.role));
//               if (!items.length) return null;

//               return (
//                 <div key={s.title} className={cn(si > 0 && 'mt-5')}>
//                   {!collapsed && (
//                     <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
//                       {s.title}
//                     </div>
//                   )}
//                   {collapsed && si > 0 && (
//                     <div className="mx-auto mb-2 h-px w-6 bg-zinc-200" />
//                   )}

//                   <div className="space-y-0.5">
//                     {items.map((item) => {
//                       const Icon = item.icon;
//                       const active =
//                         pathname === item.href || pathname.startsWith(item.href + '/');

//                       return (
//                         <Link
//                           key={item.href}
//                           href={item.href}
//                           onMouseEnter={
//                             collapsed
//                               ? (e) => {
//                                   const r = e.currentTarget.getBoundingClientRect();
//                                   setTooltip({
//                                     label: item.label,
//                                     top: r.top + r.height / 2,
//                                   });
//                                 }
//                               : undefined
//                           }
//                           onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
//                           className={cn(
//                             'group relative flex items-center rounded-lg text-sm transition-all duration-150',
//                             collapsed ? 'h-10 justify-center' : 'h-9 gap-2.5 px-2',
//                             active
//                               ? 'bg-indigo-50 font-medium text-indigo-900 ring-1 ring-inset ring-indigo-100'
//                               : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900'
//                           )}
//                         >
//                           {active && !collapsed && (
//                             <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r bg-indigo-500" />
//                           )}
//                           <Icon
//                             className={cn(
//                               'h-4 w-4 shrink-0 transition-colors',
//                               active
//                                 ? 'text-indigo-600'
//                                 : 'text-zinc-400 group-hover:text-zinc-700'
//                             )}
//                           />
//                           {!collapsed && <span className="truncate">{item.label}</span>}
//                         </Link>
//                       );
//                     })}
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         </nav>

//         {/* User card */}
//         <div className="shrink-0 border-t border-zinc-100 p-2">
//           <div
//             className={cn(
//               'flex items-center rounded-lg transition-colors',
//               collapsed
//                 ? 'justify-center p-1.5 hover:bg-zinc-100'
//                 : 'gap-2.5 p-2 hover:bg-zinc-100'
//             )}
//             title={collapsed ? `${displayName} · ${user.role}` : undefined}
//           >
//             <div className="relative shrink-0">
//               <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-semibold text-white shadow-sm ring-2 ring-white">
//                 {initials}
//               </div>
//               <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
//             </div>
//             {!collapsed && (
//               <div className="min-w-0 flex-1">
//                 <div className="truncate text-xs font-semibold text-zinc-900">{displayName}</div>
//                 <div className="truncate text-[10px] capitalize text-zinc-500">{user.role}</div>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Tooltip (collapsed) */}
//         {collapsed && tooltip && (
//           <div
//             className="pointer-events-none fixed z-[100] -translate-y-1/2"
//             style={{ left: COLLAPSED_W + 12, top: tooltip.top }}
//           >
//             <div className="relative whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl shadow-zinc-900/20">
//               <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-zinc-900" />
//               {tooltip.label}
//             </div>
//           </div>
//         )}
//       </aside>
//     </>
//   );
// }


'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, Package, Users2, Ruler, Wallet, Warehouse, Boxes,
  History, ShoppingCart, FlaskConical, Factory, ShoppingBag, ReceiptText,
  ChevronLeft, ChevronRight, PieChart, Barcode, DownloadCloud, PackageCheck, Mail, ClipboardCheck,
  BrainCircuit,FileSpreadsheet
} from 'lucide-react';
import { useAuth } from '@/app/components/providers/AuthProvider';

const ALL = ['owner', 'office', 'store', 'dispatch'];

const sections = [
  {
    title: 'Main',
    items: [
      // 👇 Dashboard removed from ALL, only Owner & Office
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['owner', 'office'] },
      { href: '/users', label: 'Users & Roles', icon: Users, roles: ['owner'] },
      { href: '/ai-assistant', label: 'AI Assistant', icon: BrainCircuit, roles: ['owner', 'office'] },
    ],
  },
  {
    title: 'Master Data',
    items: [
      { href: '/masterdata/products', label: 'Products', icon: Package, roles: ALL },
      { href: '/masterdata/parties', label: 'Parties', icon: Users2, roles: ALL },
      { href: '/masterdata/units', label: 'Units', icon: Ruler, roles: ALL },
      { href: '/masterdata/godowns', label: 'Godowns', icon: Warehouse, roles: ALL },
      { href: '/stock', label: 'Stock', icon: Boxes, roles: ALL },
      { href: '/stock/ledger', label: 'Stock Ledger', icon: History, roles: ALL },
      { href: '/stock/audit', label: 'Stock Audit', icon: ClipboardCheck, roles: ['owner', 'store'] },
      { href: '/settings/tally', label: 'Tally Export', icon: DownloadCloud, roles: ['owner', 'office'] },
    ],
  },
  {
    title: 'Operations',
    items: [
      { href: '/orders', label: 'Sales Orders', icon: ShoppingBag, roles: ALL },
      { href: '/purchase', label: 'Purchase', icon: ShoppingCart, roles: ['owner', 'office', 'store'] },
      { href: '/payables', label: 'Payables', icon: Wallet, roles: ['owner', 'office'] },
      { href: '/invoices', label: 'Invoices (GST)', icon: ReceiptText, roles: ['owner', 'office'] },
      { href: '/payments', label: 'Payments & Dues', icon: Wallet, roles: ['owner', 'office'] },
      { href: '/reports', label: 'Business Reports', icon: PieChart, roles: ['owner', 'office'] },
      { href: '/barcode', label: 'Print Labels', icon: Barcode, roles: ['owner', 'store', 'dispatch'] },
      { href: '/orders/packing', label: 'Packing Queue', icon: PackageCheck, roles: ['owner', 'office', 'dispatch'] },
      { href: '/stock/reorder', label: 'Reorder Alerts', icon: Mail, roles: ['owner', 'office', 'store'] },
    ],
  },
  {
    title: 'Production',
    items: [
      { href: '/production/boms', label: 'BOMs (Recipes)', icon: FlaskConical, roles: ['owner', 'store'] },
      { href: '/production/batches', label: 'Batches', icon: Factory, roles: ['owner', 'store'] },
    ],
  },
  {
    title: 'Integrations',
    items: [
      { href: '/settings/shopify', label: 'Shopify Sync', icon: ShoppingBag, roles: ['owner', 'office'] },
      { href: '/settings/email', label: 'Email Sync', icon: Mail, roles: ['owner', 'office'] },
      { href: '/settings/blinkit', label: 'Blinkit Import', icon: FileSpreadsheet, roles: ['owner', 'office'] },
    ],
  },
];

const EXPANDED_W = 256;
const COLLAPSED_W = 76;
const persist = (v) => { try { localStorage.setItem('sidebar:collapsed', v ? '1' : '0'); } catch {} };

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    try { if (localStorage.getItem('sidebar:collapsed') === '1') setCollapsed(true); } catch {}
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setCollapsed((c) => { const n = !c; persist(n); return n; });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!user) return null;

  const toggle = () => setCollapsed((c) => { const n = !c; persist(n); return n; });
  const displayName = user?.name || user?.email || 'Account';
  const initials =
    displayName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
        style={{ left: (collapsed ? COLLAPSED_W : EXPANDED_W) - 12, top: 22 }}
        className="fixed z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-md shadow-zinc-900/10 transition-all duration-200 hover:scale-110 hover:border-indigo-400 hover:bg-indigo-600 hover:text-white hover:shadow-indigo-500/30 md:flex"
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>

      <aside
        style={{ width: collapsed ? COLLAPSED_W : EXPANDED_W }}
        className="relative hidden h-screen shrink-0 flex-col border-r border-zinc-200 bg-white transition-[width] duration-300 ease-in-out md:flex"
      >
        <div className="flex h-16 shrink-0 items-center border-b border-zinc-100 px-3">
          <div className={cn('flex items-center gap-2.5', collapsed && 'mx-auto')}>
            <div className="relative shrink-0">
              <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 blur-md opacity-40" />
              <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm ring-1 ring-white/40">
                <span className="text-xs font-bold">E</span>
              </div>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-tight text-zinc-900">ERP Suite</div>
                <div className="truncate text-[10px] font-medium text-zinc-500">Business Console</div>
              </div>
            )}
          </div>
        </div>

        <nav className="scrollbar-light flex-1 overflow-y-auto py-3">
          <div className="px-2">
            {sections.map((s, si) => {
              const items = s.items.filter((i) => i.roles.includes(user.role));
              if (!items.length) return null;

              return (
                <div key={s.title} className={cn(si > 0 && 'mt-5')}>
                  {!collapsed && (
                    <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
                      {s.title}
                    </div>
                  )}
                  {collapsed && si > 0 && <div className="mx-auto mb-2 h-px w-6 bg-zinc-200" />}

                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href || pathname.startsWith(item.href + '/');

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onMouseEnter={collapsed ? (e) => {
                              const r = e.currentTarget.getBoundingClientRect();
                              setTooltip({ label: item.label, top: r.top + r.height / 2 });
                            } : undefined}
                          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
                          className={cn(
                            'group relative flex items-center rounded-lg text-sm transition-all duration-150',
                            collapsed ? 'h-10 justify-center' : 'h-9 gap-2.5 px-2',
                            active ? 'bg-indigo-50 font-medium text-indigo-900 ring-1 ring-inset ring-indigo-100' : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900'
                          )}
                        >
                          {active && !collapsed && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r bg-indigo-500" />}
                          <Icon className={cn('h-4 w-4 shrink-0 transition-colors', active ? 'text-indigo-600' : 'text-zinc-400 group-hover:text-zinc-700')} />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="shrink-0 border-t border-zinc-100 p-2">
          <div className={cn('flex items-center rounded-lg transition-colors', collapsed ? 'justify-center p-1.5 hover:bg-zinc-100' : 'gap-2.5 p-2 hover:bg-zinc-100')} title={collapsed ? `${displayName} · ${user.role}` : undefined}>
            <div className="relative shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-semibold text-white shadow-sm ring-2 ring-white">
                {initials}
              </div>
              <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-zinc-900">{displayName}</div>
                <div className="truncate text-[10px] capitalize text-zinc-500">{user.role}</div>
              </div>
            )}
          </div>
        </div>

        {collapsed && tooltip && (
          <div className="pointer-events-none fixed z-[100] -translate-y-1/2" style={{ left: COLLAPSED_W + 12, top: tooltip.top }}>
            <div className="relative whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl shadow-zinc-900/20">
              <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-zinc-900" />
              {tooltip.label}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}