import React, { useMemo } from 'react';
import { Combo, Field, Select } from './ui';
import { DB, Q } from '../lib/store';
import { money } from '../lib/utils';
import { Package } from 'lucide-react';

/* Electronics category stickers (used when a product has no photo) */
export const CAT_EMOJI: Record<string, string> = { 'Air Conditioner': '❄️', 'LED TV': '📺', 'Refrigerator': '🧊', 'Washing Machine': '🧺', 'Microwave': '🍲', 'Dishwasher': '🍽️', 'Water Purifier': '💧', 'Small Appliances': '🔌' };
export const catEmoji = (c?: string) => CAT_EMOJI[c || ''] || '🔌';
/* Product pictures: a real uploaded photo is always preferred; otherwise a clean product illustration for the category */
export function ProductArt({ category, size = 40 }: { category?: string; size?: number }) {
  const u = (category || 'x').replace(/\W/g, '');
  const G = (id: string, a: string, b: string) => <linearGradient id={`${id}${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
  let body: React.ReactNode;
  switch (category) {
    case 'LED TV': body = <><defs>{G('s', '#1e3a8a', '#0ea5e9')}{G('b', '#334155', '#0f172a')}</defs><rect x="6" y="13" width="52" height="33" rx="2.5" fill={`url(#b${u})`} /><rect x="8.5" y="15.5" width="47" height="28" rx="1" fill={`url(#s${u})`} /><path d="M8.5 36l14-9 11 7 10-12 12 11v10h-47z" fill="#fff" opacity=".18" /><path d="M24 46h16l3 7H21z" fill="#475569" /><rect x="16" y="52.5" width="32" height="2.5" rx="1.2" fill="#64748b" /></>; break;
    case 'Air Conditioner': body = <><defs>{G('a', '#ffffff', '#dbe4ee')}</defs><rect x="4" y="14" width="56" height="22" rx="6" fill={`url(#a${u})`} stroke="#cbd5e1" /><rect x="9" y="28" width="46" height="4" rx="2" fill="#94a3b8" /><rect x="11" y="19" width="14" height="3" rx="1.5" fill="#e2e8f0" /><circle cx="52" cy="22" r="2" fill="#22c55e" /><path d="M14 40c-2 5 2 6 0 11M26 40c-2 5 2 6 0 11M38 40c-2 5 2 6 0 11M50 40c-2 5 2 6 0 11" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8" /></>; break;
    case 'Refrigerator': body = <><defs>{G('r', '#f1f5f9', '#cbd5e1')}</defs><rect x="16" y="5" width="32" height="54" rx="3.5" fill={`url(#r${u})`} stroke="#94a3b8" /><path d="M16 23h32" stroke="#94a3b8" strokeWidth="1.5" /><rect x="40" y="10" width="2.2" height="9" rx="1.1" fill="#64748b" /><rect x="40" y="28" width="2.2" height="14" rx="1.1" fill="#64748b" /><rect x="19" y="8" width="18" height="2" rx="1" fill="#fff" opacity=".7" /></>; break;
    case 'Washing Machine': body = <><defs>{G('w', '#ffffff', '#dbe4ee')}{G('g', '#7dd3fc', '#1d4ed8')}</defs><rect x="9" y="5" width="46" height="54" rx="4" fill={`url(#w${u})`} stroke="#cbd5e1" /><rect x="9" y="5" width="46" height="11" rx="4" fill="#e2e8f0" /><circle cx="18" cy="10.5" r="2.6" fill="#64748b" /><rect x="28" y="9" width="20" height="3.4" rx="1.7" fill="#94a3b8" /><circle cx="32" cy="38" r="15" fill="#94a3b8" /><circle cx="32" cy="38" r="12" fill={`url(#g${u})`} /><path d="M23 38c3-3 6 3 9 0s6 3 9 0" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".7" /></>; break;
    case 'Microwave': body = <><defs>{G('m', '#475569', '#1e293b')}</defs><rect x="4" y="15" width="56" height="34" rx="4" fill={`url(#m${u})`} /><rect x="9" y="20" width="33" height="24" rx="2.5" fill="#0f172a" /><path d="M11 42l10-12 8 7 8-9v14z" fill="#38bdf8" opacity=".25" /><rect x="46" y="20" width="10" height="7" rx="1.5" fill="#22d3ee" opacity=".8" /><circle cx="51" cy="35" r="3" fill="#94a3b8" /><circle cx="51" cy="43" r="2" fill="#64748b" /></>; break;
    case 'Dishwasher': body = <><defs>{G('d', '#e2e8f0', '#94a3b8')}</defs><rect x="8" y="6" width="48" height="52" rx="4" fill={`url(#d${u})`} stroke="#94a3b8" /><rect x="8" y="6" width="48" height="9" rx="4" fill="#cbd5e1" /><circle cx="16" cy="10.5" r="2" fill="#475569" /><rect x="40" y="9" width="12" height="3" rx="1.5" fill="#22d3ee" /><rect x="14" y="21" width="36" height="3.2" rx="1.6" fill="#475569" /><rect x="14" y="30" width="36" height="22" rx="2" fill="#f8fafc" opacity=".6" /><path d="M20 48c4-9 8-9 12 0s8 0 12-6" stroke="#94a3b8" strokeWidth="1.4" fill="none" /></>; break;
    case 'Water Purifier': body = <><defs>{G('p', '#60a5fa', '#1d4ed8')}</defs><rect x="14" y="5" width="36" height="46" rx="6" fill="#f8fafc" stroke="#cbd5e1" /><rect x="19" y="10" width="26" height="22" rx="4" fill={`url(#p${u})`} /><path d="M32 14c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#fff" opacity=".85" /><rect x="22" y="36" width="20" height="4" rx="2" fill="#94a3b8" /><rect x="28" y="51" width="8" height="5" rx="1.5" fill="#64748b" /><path d="M32 56v3" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" /></>; break;
    default: body = <><defs>{G('k', '#f1f5f9', '#cbd5e1')}{G('j', '#fda4af', '#e11d48')}</defs><path d="M20 24h24l-3 28a4 4 0 0 1-4 3.5H27A4 4 0 0 1 23 52z" fill={`url(#k${u})`} stroke="#94a3b8" /><rect x="22" y="14" width="20" height="10" rx="3" fill="#64748b" /><rect x="28" y="8" width="8" height="6" rx="2" fill="#334155" /><rect x="24.5" y="32" width="15" height="14" rx="3" fill={`url(#j${u})`} opacity=".85" /></>;
  }
  return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>{body}</svg>;
}
const CAT_TINT: Record<string, string> = { 'Air Conditioner': 'from-sky-50 to-cyan-100', 'LED TV': 'from-indigo-50 to-blue-100', 'Refrigerator': 'from-cyan-50 to-teal-100', 'Washing Machine': 'from-violet-50 to-purple-100', 'Microwave': 'from-orange-50 to-amber-100', 'Dishwasher': 'from-emerald-50 to-teal-100', 'Water Purifier': 'from-blue-50 to-sky-100', 'Small Appliances': 'from-rose-50 to-pink-100' };
export function ProductThumb({ p, size = 40 }: { p: any; size?: number }) {
  if (p?.image) return <img src={p.image} alt="" style={{ width: size, height: size }} className="rounded-lg object-cover border border-slate-200" />;
  return <div style={{ width: size, height: size }} className={'rounded-xl bg-gradient-to-br ring-1 ring-slate-200/70 grid place-items-center shrink-0 select-none ' + (CAT_TINT[p?.category] || 'from-slate-50 to-slate-100')}><ProductArt category={p?.category} size={size * 0.82} /></div>;
}
export const ProductCell = ({ pid }: { pid: string }) => {
  const p = Q.product(pid);
  return <div className="flex items-center gap-3 min-w-0"><ProductThumb p={p} size={32} /><div className="min-w-0"><p className="font-semibold truncate">{p?.brand} {p?.model}</p><p className="text-xs text-slate-500 truncate">{p?.category}{p?.size ? ' · ' + p.size : ''}</p></div></div>;
};
export const Person = ({ name, sub }: { name: string; sub?: string }) => (
  <div className="min-w-0"><p className="font-semibold truncate">{name || '-'}</p>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>
);
export const stockBadge = (qty: number, limit = Q.settings().general?.lowStockLimit ?? 2) => qty <= 0 ? 'Out of Stock' : qty <= limit ? 'Low Stock' : 'In Stock';

/* Category → Brand → Model chooser. Returns the chosen product id. */
export function ProductPicker({ value, onChange, branch, error }: { value: string; onChange: (id: string) => void; branch: string; error?: string }) {
  const sel = Q.product(value);
  const [cat, setCat] = React.useState(sel?.category || '');
  const [brand, setBrand] = React.useState(sel?.brand || '');
  const all = DB.all('products');
  const cats = Q.settings().categories as string[];
  const brands = useMemo(() => Array.from(new Set(all.filter(p => !cat || p.category === cat).map(p => p.brand))).sort(), [cat, all.length]);
  const models = all.filter(p => (!cat || p.category === cat) && (!brand || p.brand === brand));
  const pl = value ? Q.price(value) : null;
  const qty = value && branch ? Q.stockQty(value, branch) : 0;
  return (
    <div className="space-y-3">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Field label="Product Category"><Select value={cat} onChange={v => { setCat(v); setBrand(''); onChange(''); }} options={cats} placeholder="All categories" /></Field>
        <Field label="Brand"><Select value={brand} onChange={v => { setBrand(v); onChange(''); }} options={brands} placeholder="All brands" /></Field>
        <Field label="Model" required error={error} className="lg:col-span-2">
          <Combo value={value} onChange={id => { onChange(id); const p = Q.product(id); if (p) { setCat(p.category); setBrand(p.brand); } }} placeholder="Search model..."
            options={models.map(p => ({ value: p.id, label: `${p.brand} ${p.model}`, sub: `${p.category}${p.size ? ' · ' + p.size : ''} · ${money(Q.price(p.id).price)}${branch ? ' · Stock ' + Q.stockQty(p.id, branch) : ''}` }))} />
        </Field>
      </div>
      {pl && sel && (
        <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-sm flex flex-wrap gap-x-6 gap-y-1">
          <span>MRP <b>{money(pl.mrp)}</b></span><span>Selling price <b>{money(pl.price)}</b></span><span>Minimum price <b>{money(pl.minPrice)}</b></span>
          <span>Stock at branch <b className={qty <= 0 ? 'text-red-600' : ''}>{qty}</b></span>{sel.nlc && <span className="text-violet-700 font-semibold">NLC product</span>}
          {pl.offer && <span className="text-emerald-700 font-semibold">Offer: {pl.offer}</span>}
        </div>
      )}
    </div>
  );
}
