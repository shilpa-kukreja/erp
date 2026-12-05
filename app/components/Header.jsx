'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/app/components/providers/AuthProvider';
import { Button } from '@/app/components/ui/button';
import {
  Bell, ChevronRight, Command, LogOut, Search, CornerDownLeft, ArrowUpDown,
} from 'lucide-react';

const LABELS = {
  dashboard: 'Dashboard', users: 'Users & Roles', masterdata: 'Master Data',
  products: 'Products', parties: 'Parties', units: 'Units', godowns: 'Godowns',
  stock: 'Stock', ledger: 'Stock Ledger', orders: 'Sales Orders',
  purchase: 'Purchase', payables: 'Payables', invoices: 'Invoices',
  production: 'Production', boms: 'BOMs (Recipes)', batches: 'Batches',
};

const pretty = (s) =>
  !s ? '' : LABELS[s] || s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// searchable index — keep in sync with Sidebar sections
const SEARCH_INDEX = [
  { href: '/dashboard', label: 'Dashboard', group: 'Main' },
  { href: '/users', label: 'Users & Roles', group: 'Main', roles: ['owner'] },
  { href: '/masterdata/products', label: 'Products', group: 'Master Data' },
  { href: '/masterdata/parties', label: 'Parties', group: 'Master Data' },
  { href: '/masterdata/units', label: 'Units', group: 'Master Data' },
  { href: '/masterdata/godowns', label: 'Godowns', group: 'Master Data' },
  { href: '/stock', label: 'Stock', group: 'Master Data' },
  { href: '/stock/ledger', label: 'Stock Ledger', group: 'Master Data' },
  { href: '/orders', label: 'Sales Orders', group: 'Operations' },
  { href: '/purchase', label: 'Purchase', group: 'Operations' },
  { href: '/payables', label: 'Payables', group: 'Operations' },
  { href: '/invoices', label: 'Invoices (GST)', group: 'Operations', roles: ['owner', 'office'] },
  { href: '/production/boms', label: 'BOMs (Recipes)', group: 'Production' },
  { href: '/production/batches', label: 'Batches', group: 'Production' },
];

export function Header() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  const crumbs = (pathname || '/').split('/').filter(Boolean);
  const displayName = user?.name || user?.email || 'Account';
  const initials =
    displayName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

  // open / close with ⌘K
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // reset + focus when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      const t = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
  }, [open]);

  const results = useMemo(() => {
    const role = user?.role;
    const q = query.trim().toLowerCase();
    return SEARCH_INDEX.filter((i) => {
      if (i.roles && !i.roles.includes(role)) return false;
      if (!q) return true;
      return i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q);
    });
  }, [query, user]);

  const go = (href) => {
    setOpen(false);
    router.push(href);
  };

  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIdx];
      if (target) go(target.href);
    }
  };

  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6">
        {/* Breadcrumb */}
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="text-zinc-400">Workspace</span>
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-zinc-300" />
              <span
                className={
                  i === crumbs.length - 1
                    ? 'font-medium text-zinc-900'
                    : 'text-zinc-500'
                }
              >
                {pretty(c)}
              </span>
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Search trigger */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-500 transition-colors hover:border-zinc-300 hover:bg-white hover:text-zinc-900 md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="pr-8">Search…</span>
            <kbd className="flex items-center gap-0.5 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </button>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-500 ring-2 ring-white" />
          </button>

          <div className="mx-1 h-6 w-px bg-zinc-200" />

          {/* User */}
          <div className="flex items-center gap-2.5">
            <div className="relative shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white">
                {initials}
              </div>
              <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            <div className="hidden min-w-0 leading-tight sm:block">
              <div className="max-w-[140px] truncate text-xs font-semibold text-zinc-900">
                {displayName}
              </div>
              <div className="max-w-[140px] truncate text-[10px] capitalize text-zinc-500">
                {user?.role || 'member'}
              </div>
            </div>
          </div>

          {/* Logout */}
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="ml-1 gap-1.5 rounded-lg border-zinc-200 text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </header>

      {/* Command Palette */}
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/40 px-4 pt-[15vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl"
          >
            {/* Search input */}
            <div className="flex items-center gap-2 border-b border-zinc-100 px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={onInputKey}
                placeholder="Search pages, actions…"
                className="flex-1 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto p-1.5">
              {results.length === 0 ? (
                <div className="px-3 py-10 text-center text-sm text-zinc-500">
                  No results for “{query}”
                </div>
              ) : (
                results.map((r, i) => {
                  const active = i === activeIdx;
                  return (
                    <button
                      key={r.href}
                      type="button"
                      onMouseEnter={() => setActiveIdx(i)}
                      onClick={() => go(r.href)}
                      className={
                        'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ' +
                        (active
                          ? 'bg-indigo-50 text-indigo-900'
                          : 'text-zinc-700 hover:bg-zinc-50')
                      }
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                          {r.group}
                        </span>
                        <ChevronRight className="h-3 w-3 shrink-0 text-zinc-300" />
                        <span className="truncate font-medium">{r.label}</span>
                      </div>
                      {active && <CornerDownLeft className="h-3.5 w-3.5 text-indigo-500" />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/60 px-4 py-2 text-[11px] text-zinc-500">
              <span className="flex items-center gap-1.5">
                <ArrowUpDown className="h-3 w-3" />
                Navigate
              </span>
              <span className="flex items-center gap-1.5">
                <CornerDownLeft className="h-3 w-3" />
                Open
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 text-[10px]">ESC</kbd>
                Close
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}