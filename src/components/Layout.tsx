import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Activity, BarChart3, Bell, Building2, CheckCheck, ChevronLeft, CreditCard, LayoutDashboard, LogOut, ChevronDown, Check, Menu, PackageSearch, Settings, ShoppingCart, Store, Tag, Truck, UserCircle, Users, Warehouse, Zap, ClipboardList, Contact, History } from 'lucide-react';
import { useAuth, ROLE_LABEL } from '../lib/auth';
import { DB, Q, notificationsFor } from '../lib/store';
import { ago, cn } from '../lib/utils';
import { Select } from './ui';

export function Logo({ size = 36 }: { size?: number }) {
  const c = Q.settings().company || {};
  return c.logo ? <img src={c.logo} alt="" style={{ width: size, height: size }} className="rounded-xl object-contain bg-white" />
    : <div style={{ width: size, height: size }} className="rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white grid place-items-center shadow-md shadow-brand-600/30"><Zap size={size * 0.55} /></div>;
}

type NavItem = { page: string; label: string; icon: any; badge?: number };
function useNav(): NavItem[] {
  const { user } = useAuth();
  const pending = DB.all('sale_requests').filter((r: any) => r.status === 'Pending HO Approval').length + DB.all('low_price_requests').filter((r: any) => r.status === 'Pending').length + DB.all('delivery_requests').filter((r: any) => r.status === 'Pending').length;
  const unread = notificationsFor(user).filter((n: any) => !n.readBy.includes(user.id)).length;
  const active = DB.all('delivery_requests').filter((d: any) => d.staffId === user.id && ['Assigned', 'Out for Delivery'].includes(d.status)).length;
  if (user.role === 'ho_admin') return [
    { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { page: 'branches', label: 'Branch Management', icon: Building2 }, { page: 'sales', label: 'Sale Requests', icon: ShoppingCart },
    { page: 'lowprice', label: 'Low Price Requests', icon: Tag }, { page: 'deliveries', label: 'Delivery Management', icon: Truck }, { page: 'approvals', label: 'Approval Center', icon: CheckCheck, badge: pending },
    { page: 'products', label: 'Products', icon: PackageSearch }, { page: 'stock', label: 'Stock Management', icon: Warehouse }, { page: 'pricelist', label: 'Price List', icon: ClipboardList },
    { page: 'customers', label: 'Customers', icon: Contact }, { page: 'payments', label: 'Payments', icon: CreditCard }, { page: 'staff', label: 'Staff Management', icon: Users },
    { page: 'reports', label: 'Reports', icon: BarChart3 }, { page: 'notifications', label: 'Notifications', icon: Bell, badge: unread }, { page: 'activity', label: 'Activity Logs', icon: Activity }, { page: 'settings', label: 'Settings', icon: Settings }
  ];
  if (user.role === 'delivery_staff') return [
    { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { page: 'mydeliveries', label: 'My Deliveries', icon: Truck, badge: active }, { page: 'history', label: 'Delivery History', icon: History },
    { page: 'notifications', label: 'Notifications', icon: Bell, badge: unread }, { page: 'profile', label: 'My Profile', icon: UserCircle }
  ];
  return [
    { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { page: 'sales', label: 'Sale Requests', icon: ShoppingCart }, { page: 'lowprice', label: 'Low Price Requests', icon: Tag },
    { page: 'deliveries', label: 'Delivery Requests', icon: Truck }, { page: 'stock', label: 'Stock', icon: Warehouse }, { page: 'pricelist', label: 'Price List', icon: ClipboardList },
    { page: 'customers', label: 'Customers', icon: Contact }, { page: 'payments', label: 'Payments', icon: CreditCard }, { page: 'staff', label: 'Staff', icon: Users },
    { page: 'reports', label: 'Reports', icon: BarChart3 }, { page: 'notifications', label: 'Notifications', icon: Bell, badge: unread }
  ];
}

const SWITCH = [
  { u: 'admin', p: 'admin123', label: 'HO Admin', sub: 'Himatnagar' },
  { u: 'manager.hmt', p: 'manager123', label: 'Branch Manager', sub: 'Himatnagar' },
  { u: 'manager.rns', p: 'manager123', label: 'Branch Manager', sub: 'Ranasan' },
  { u: 'staff.hmt', p: 'staff123', label: 'Branch Staff', sub: 'Himatnagar' },
  { u: 'staff.rns', p: 'staff123', label: 'Branch Staff', sub: 'Ranasan' },
  { u: 'delivery.hmt', p: 'delivery123', label: 'Delivery Staff', sub: 'Himatnagar' },
  { u: 'delivery.rns', p: 'delivery123', label: 'Delivery Staff', sub: 'Ranasan' }
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const { user, can, logout, login, isHO, scope, setBranchFilter, branchFilter } = useAuth();
  const nav = useNav().filter(n => can(n.page));
  const [open, setOpen] = useState(false); const [mini, setMini] = useState(false);
  const [bell, setBell] = useState(false); const [prof, setProf] = useState(false);
  const loc = useLocation(); const go = useNavigate();
  useEffect(() => { setOpen(false); setBell(false); setProf(false); window.scrollTo(0, 0); }, [loc.pathname]);
  const company = Q.settings().company || {};
  const notes = notificationsFor(user); const unread = notes.filter((n: any) => !n.readBy.includes(user.id));
  const title = nav.find(n => loc.pathname.startsWith('/' + n.page))?.label || (loc.pathname === '/profile' ? 'My Profile' : '');
  const readAll = () => { unread.forEach((n: any) => DB.update('notifications', n.id, (r: any) => r.readBy.push(user.id))); };
  return (
    <div className="min-h-screen flex">
      {open && <div className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden no-print" onClick={() => setOpen(false)} />}
      <aside className={cn('no-print fixed lg:sticky top-0 h-screen z-50 bg-white border-r border-slate-200 flex flex-col transition-all duration-200', mini ? 'lg:w-[76px]' : 'lg:w-64', 'w-72', open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-100 shrink-0">
          <Logo />{!mini && <div className="min-w-0"><p className="font-bold leading-tight truncate">{company.name}</p><p className="text-[11px] text-slate-500 truncate">Showroom Management</p></div>}
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {nav.map(n => (
            <NavLink key={n.page} to={'/' + n.page} title={n.label} className={({ isActive }) => cn('flex items-center gap-3 px-3 h-11 rounded-xl text-sm font-semibold transition-all', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink', mini && 'lg:justify-center lg:px-0')}>
              <n.icon size={19} className="shrink-0" />{!mini && <span className="flex-1 truncate">{n.label}</span>}
              {!!n.badge && <span className={cn('bg-red-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1.5 grid place-items-center', mini && 'lg:absolute lg:ml-5 lg:-mt-5')}>{n.badge}</span>}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => setMini(!mini)} className="hidden lg:flex items-center justify-center h-11 border-t border-slate-100 text-slate-400 hover:text-ink"><ChevronLeft size={18} className={cn('transition', mini && 'rotate-180')} /></button>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-white/85 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center gap-3">
          <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={21} /></button>
          <h2 className="font-bold text-lg truncate">{title}</h2>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {isHO ? <div className="flex items-center gap-2"><Store size={17} className="text-slate-400 hidden sm:block" />
              <Select className="!h-9 !w-44 !rounded-lg font-semibold" value={branchFilter} onChange={v => { setBranchFilter(v); }} options={[{ value: 'ALL', label: 'All Branches' }, ...Q.branches().map((b: any) => ({ value: b.id, label: b.name }))]} /></div>
              : <span className="hidden sm:flex items-center gap-2 text-sm font-semibold bg-slate-100 rounded-lg px-3 h-9"><Store size={15} />{Q.branchName(user.branch)}</span>}
            <div className="relative">
              <button className="icon-btn relative size-10" data-tip="Notifications" onClick={() => { setBell(!bell); setProf(false); }}><Bell size={20} />{unread.length > 0 && <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-4 h-4 px-1 grid place-items-center">{unread.length}</span>}</button>
              {bell && <div className="absolute right-0 mt-2 w-[min(92vw,380px)] card shadow-2xl anim-pop overflow-hidden">
                <div className="flex justify-between items-center px-4 py-3 border-b border-slate-100"><b>Notifications</b>{unread.length > 0 && <button className="text-xs font-semibold text-brand-600" onClick={readAll}>Mark all as read</button>}</div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notes.slice(0, 7).map((n: any) => <button key={n.id} className="w-full text-left px-4 py-3 hover:bg-slate-50 flex gap-3" onClick={() => { DB.update('notifications', n.id, (r: any) => { if (!r.readBy.includes(user.id)) r.readBy.push(user.id); }); go('/notifications'); }}>
                    <span className={cn('mt-1.5 size-2 rounded-full shrink-0', n.readBy.includes(user.id) ? 'bg-slate-200' : 'bg-brand-600')} /><span className="min-w-0"><p className="text-sm font-semibold">{n.title}</p><p className="text-xs text-slate-500 line-clamp-2">{n.message}</p><p className="text-[11px] text-slate-400 mt-0.5">{ago(n.createdAt)}</p></span></button>)}
                  {notes.length === 0 && <p className="p-6 text-center text-sm text-slate-500">You have no notifications.</p>}
                </div>
                <button className="w-full py-3 text-sm font-semibold text-brand-600 border-t border-slate-100 hover:bg-slate-50" onClick={() => go('/notifications')}>View all</button>
              </div>}
            </div>
            <div className="relative">
              <button className="flex items-center gap-2.5 pl-1 pr-2 h-10 rounded-xl hover:bg-slate-100" onClick={() => { setProf(!prof); setBell(false); }}>
                <span className="size-9 rounded-full bg-brand-600 text-white grid place-items-center font-bold text-sm">{user.name.split(' ').map((x: string) => x[0]).slice(0, 2).join('')}</span>
                <span className="hidden md:block text-left leading-tight"><span className="block text-sm font-bold">{user.name}</span><span className="block text-[11px] text-slate-500">{ROLE_LABEL[user.role]}</span></span><ChevronDown size={16} className="hidden md:block text-slate-500" /></button>
              {prof && <div className="absolute right-0 mt-2 w-64 card shadow-2xl anim-pop p-1.5">
                <p className="px-3 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Switch role</p>
                {SWITCH.map(a => { const cur = user.username?.toLowerCase() === a.u; return <button key={a.u} className="w-full flex items-center justify-between gap-2 px-3 h-10 rounded-lg text-sm hover:bg-slate-100" onClick={() => { if (!cur && !login(a.u, a.p, true)) go('/dashboard'); setProf(false); }}>
                  <span className="text-left"><span className="font-semibold">{a.label}</span> <span className="text-xs text-slate-500">· {a.sub}</span></span>{cur && <Check size={16} className="text-brand-600" />}</button>; })}
                <div className="my-1.5 border-t border-slate-100" />
                <button className="w-full flex items-center gap-2.5 px-3 h-10 rounded-lg text-sm font-semibold hover:bg-slate-100" onClick={() => go('/profile')}><UserCircle size={17} />My Profile</button>
                <button className="w-full flex items-center gap-2.5 px-3 h-10 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50" onClick={logout}><LogOut size={17} />Log out</button></div>}
            </div>
          </div>
        </header>
        <main className="p-4 sm:px-6 sm:py-4 max-w-[1500px] w-full mx-auto flex-1">{children}</main>
      </div>
    </div>
  );
}
