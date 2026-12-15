import React, { createContext, useContext, useState, useCallback } from 'react';
import { DB, Q, setCurrentUserId, logActivity } from './store';

export type Role = 'ho_admin' | 'branch_manager' | 'branch_staff' | 'delivery_staff';
export const ROLE_LABEL: Record<string, string> = { ho_admin: 'HO Admin', branch_manager: 'Branch Manager', branch_staff: 'Branch Staff', delivery_staff: 'Delivery Staff' };
const ALL: Role[] = ['ho_admin', 'branch_manager', 'branch_staff', 'delivery_staff'];
const BR: Role[] = ['ho_admin', 'branch_manager', 'branch_staff'];

/* Which roles may open which page (HO Admin can change the flexible ones in Settings) */
export const PAGE_ROLES: Record<string, Role[]> = {
  dashboard: ALL, branches: ['ho_admin'], sales: BR, lowprice: BR, deliveries: BR, approvals: ['ho_admin'], products: ['ho_admin'],
  stock: BR, pricelist: BR, customers: BR, payments: BR, staff: ['ho_admin', 'branch_manager'], reports: ['ho_admin', 'branch_manager'],
  notifications: ALL, activity: ['ho_admin'], settings: ['ho_admin'], mydeliveries: ['delivery_staff'], history: ['delivery_staff'], profile: ALL
};
export const FLEX_PAGES = ['sales', 'lowprice', 'deliveries', 'stock', 'pricelist', 'customers', 'payments', 'staff', 'reports'];
export const PAGE_TITLE: Record<string, string> = {
  sales: 'Sale Requests', lowprice: 'Low Price Requests', deliveries: 'Delivery Requests', stock: 'Stock', pricelist: 'Price List', customers: 'Customers',
  payments: 'Payments', staff: 'Staff', reports: 'Reports'
};

interface Ctx {
  user: any; scope: string; branchFilter: string; setBranchFilter: (b: string) => void;
  login: (id: string, pw: string, remember: boolean) => string | null; logout: () => void; can: (page: string) => boolean;
  isHO: boolean; role: Role;
}
const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

const SKEY = 'showroom_session';
function restore(): any {
  const id = localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY);
  const u = id ? DB.find('users', id) : null;
  if (u && u.status === 'Active') { setCurrentUserId(u.id); return u; }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(restore);
  const [bf, setBf] = useState<string>(() => sessionStorage.getItem('showroom_branch') || 'ALL');
  const login = useCallback((ident: string, pw: string, remember: boolean) => {
    const id = ident.trim().toLowerCase();
    const u = DB.all('users').find((x: any) => x.username.toLowerCase() === id || x.email.toLowerCase() === id);
    if (!u || u.password !== pw) return 'The username or password is not correct.';
    if (u.status !== 'Active') return 'This account is switched off. Please contact the head office.';
    setCurrentUserId(u.id);
    (remember ? localStorage : sessionStorage).setItem(SKEY, u.id);
    logActivity('Logged in', 'Login');
    setUser(u); return null;
  }, []);
  const logout = useCallback(() => {
    logActivity('Logged out', 'Login');
    localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); setCurrentUserId(null); setUser(null);
    window.location.hash = '#/';
  }, []);
  const fresh = user ? (DB.find('users', user.id) || user) : null;
  const isHO = fresh?.role === 'ho_admin';
  /* Branch users can never leave their own branch, whatever is in storage or the address bar. */
  const scope = !fresh ? 'ALL' : isHO ? (bf === 'ALL' || Q.branch(bf) ? bf : 'ALL') : fresh.branch;
  const setBranchFilter = (b: string) => { if (!isHO) return; sessionStorage.setItem('showroom_branch', b); setBf(b); };
  const can = (page: string) => {
    if (!fresh) return false;
    if (fresh.role === 'ho_admin') return PAGE_ROLES[page]?.includes('ho_admin') ?? false;
    const ov = Q.settings().permissions?.[page]?.[fresh.role];
    if (ov !== undefined && FLEX_PAGES.includes(page)) return !!ov;
    return PAGE_ROLES[page]?.includes(fresh.role) ?? false;
  };
  return <AuthCtx.Provider value={{ user: fresh, scope, branchFilter: bf, setBranchFilter, login, logout, can, isHO, role: fresh?.role }}>{children}</AuthCtx.Provider>;
}

/* Rows belonging to the branch currently in view */
export const inScope = (rows: any[], scope: string, key = 'branch') => (scope === 'ALL' ? rows : rows.filter(r => r[key] === scope));
