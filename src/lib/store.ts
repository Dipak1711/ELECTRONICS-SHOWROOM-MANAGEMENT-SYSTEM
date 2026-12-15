/* Centralised LocalStorage service. All reads/writes in the app go through DB. */
import { Seed } from './seed';

export const KEYS: Record<string, string> = {
  users: 'showroom_users', branches: 'showroom_branches', products: 'showroom_products',
  stock: 'showroom_stock', stock_moves: 'showroom_stock_movements', price_list: 'showroom_price_list',
  customers: 'showroom_customers', sales: 'showroom_sales', sale_requests: 'showroom_sale_requests',
  low_price_requests: 'showroom_low_price_requests', delivery_requests: 'showroom_delivery_requests',
  payments: 'showroom_payments', notifications: 'showroom_notifications',
  activity_logs: 'showroom_activity_logs', settings: 'showroom_settings', counters: 'showroom_counters'
};
const OBJ_KEYS = ['settings', 'counters'];
export type Coll = 'users' | 'branches' | 'products' | 'stock' | 'stock_moves' | 'price_list' | 'customers' | 'sales' | 'sale_requests' | 'low_price_requests' | 'delivery_requests' | 'payments' | 'notifications' | 'activity_logs';

/* current user id is registered by the auth layer */
let currentUserId: string | null = null;
export const setCurrentUserId = (id: string | null) => { currentUserId = id; };
export const getCurrentUser = (): any => (currentUserId ? DB.find('users', currentUserId) : null);

/* change listeners so React re-renders after any write */
const listeners = new Set<() => void>();
let version = 0;
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getVersion = () => version;
export const emitChange = () => { version++; listeners.forEach(f => f()); };

const cache: Record<string, any> = {};
const valid = (name: string, v: any) => OBJ_KEYS.includes(name) ? (v && typeof v === 'object' && !Array.isArray(v)) : Array.isArray(v);
function read(name: string) {
  if (name in cache) return cache[name];
  let v: any = null;
  try { v = JSON.parse(localStorage.getItem(KEYS[name]) as string); } catch { v = null; }
  if (!valid(name, v)) v = null;
  cache[name] = v;
  return v;
}
function write(name: string) {
  try { localStorage.setItem(KEYS[name], JSON.stringify(cache[name])); return true; }
  catch {
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { msg: 'Storage is full. Please remove some photos or old records.', type: 'error' } }));
    return false;
  }
}

export const DB = {
  init() {
    let seed: any = null;
    Object.keys(KEYS).forEach(k => {
      if (read(k) === null) { seed = seed || Seed.build(); cache[k] = seed[k]; write(k); }
    });
  },
  all(name: string): any[] { return read(name) || []; },
  obj(name: string): any { return read(name) || {}; },
  find(name: string, id: string): any { return DB.all(name).find((r: any) => r.id === id); },
  save(name: string) { write(name); emitChange(); },
  nextId(prefix: string, pad?: number) {
    const c = DB.obj('counters');
    c[prefix] = (c[prefix] || 1000) + 1;
    write('counters');
    return prefix + '-' + (pad ? String(c[prefix]).padStart(pad, '0') : c[prefix]);
  },
  insert(name: string, rec: any, prefix?: string, pad?: number) {
    if (!rec.id) rec.id = DB.nextId(prefix as string, pad);
    if (!rec.createdAt) rec.createdAt = new Date().toISOString();
    DB.all(name).push(rec); write(name); emitChange(); return rec;
  },
  update(name: string, id: string, patch: any | ((r: any) => void)) {
    const r = DB.find(name, id); if (!r) return null;
    if (typeof patch === 'function') patch(r); else Object.assign(r, patch);
    r.updatedAt = new Date().toISOString();
    write(name); emitChange(); return r;
  },
  remove(name: string, id: string) {
    const list = DB.all(name); const i = list.findIndex((r: any) => r.id === id);
    if (i >= 0) { list.splice(i, 1); write(name); emitChange(); }
  },
  setObj(name: string, value: any) { cache[name] = value; write(name); emitChange(); },
  reset() {
    Object.keys(KEYS).forEach(k => { localStorage.removeItem(KEYS[k]); delete cache[k]; });
    DB.init(); emitChange();
  },
  clearCache() { Object.keys(cache).forEach(k => delete cache[k]); emitChange(); },
  exportAll() { const o: any = {}; Object.keys(KEYS).forEach(k => o[k] = read(k)); return o; }
};

window.addEventListener('storage', e => { if (e.key && e.key.startsWith('showroom_')) DB.clearCache(); });

/* Handy lookups */
export const Q = {
  settings: (): any => DB.obj('settings'),
  branch: (id: string) => DB.find('branches', id),
  branchName: (id: string) => (DB.find('branches', id) || {}).name || id || '-',
  user: (id: string) => DB.find('users', id),
  userName: (id: string) => (DB.find('users', id) || {}).name || '-',
  product: (id: string) => DB.find('products', id),
  price: (pid: string): any => DB.all('price_list').find((p: any) => p.productId === pid) || { mrp: 0, price: 0, minPrice: 0, offer: '' },
  customer: (id: string) => DB.find('customers', id),
  customerByMobile: (m: string) => DB.all('customers').find((c: any) => c.mobile === m),
  productName(pid: string) { const p = Q.product(pid); return p ? `${p.brand} ${p.model}` : '-'; },
  productFull(pid: string) { const p = Q.product(pid); return p ? `${p.brand} ${p.model}${p.size ? ' (' + p.size + ')' : ''}` : '-'; },
  stockQty(pid: string, branch?: string) {
    return DB.all('stock').filter((s: any) => s.productId === pid && (!branch || branch === 'ALL' || s.branch === branch)).reduce((a: number, s: any) => a + (+s.qty || 0), 0);
  },
  branches: () => DB.all('branches').filter((b: any) => b.active !== false),
  staffOf(branch?: string, roles?: string[]) {
    return DB.all('users').filter((u: any) => u.status === 'Active' && (!branch || u.branch === branch) && (!roles || roles.includes(u.role)));
  }
};

/* Stock changes always go through here so a movement record is created. */
export const Stock = {
  change(productId: string, branch: string, delta: number, type: string, note?: string, ref?: string) {
    let s = DB.all('stock').find((x: any) => x.productId === productId && x.branch === branch);
    if (!s) s = DB.insert('stock', { productId, branch, qty: 0 }, 'STK', 3);
    s.qty = Math.max(0, (+s.qty || 0) + delta);
    DB.save('stock');
    const u = getCurrentUser();
    DB.insert('stock_moves', { ref: ref || DB.nextId('ST'), type, productId, branch, qty: delta, after: s.qty, note: note || '', by: u ? u.id : null, date: new Date().toISOString() }, 'MOV');
    return s.qty;
  }
};

export function logActivity(action: string, module: string, ref?: string) {
  const u = getCurrentUser();
  DB.insert('activity_logs', { userId: u ? u.id : null, userName: u ? u.name : 'System', role: u ? u.role : '', branch: u ? u.branch : '', action, module, ref: ref || '', at: new Date().toISOString() }, 'LOG');
}
/* kind: sale | lowprice | delivery | stock | price ; to: {ho, branch, roles, user} */
export function notify(kind: string, title: string, message: string, to: any, ref?: string) {
  const prefs = Q.settings().notify || {};
  if (prefs[kind] === false) return;
  DB.insert('notifications', { kind, title, message, to, ref: ref || '', readBy: [] }, 'NTF');
}
export function notificationsFor(u: any): any[] {
  if (!u) return [];
  return DB.all('notifications').filter((n: any) => {
    if ((n.hiddenBy || []).includes(u.id)) return false;
    const t = n.to || {};
    if (t.user) return t.user === u.id;
    if (u.role === 'ho_admin') return !!t.ho;
    if (u.role === 'delivery_staff') return false;
    return t.branch === u.branch && (!t.roles || t.roles.includes(u.role));
  }).sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));
}
