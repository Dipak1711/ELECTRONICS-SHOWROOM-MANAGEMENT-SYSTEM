import React, { useMemo } from 'react';
import { Combo, Field, Select } from './ui';
import { DB, Q } from '../lib/store';
import { money } from '../lib/utils';
import { Package } from 'lucide-react';

export function ProductThumb({ p, size = 40 }: { p: any; size?: number }) {
  if (p?.image) return <img src={p.image} alt="" style={{ width: size, height: size }} className="rounded-lg object-cover border border-slate-200" />;
  return <div style={{ width: size, height: size }} className="rounded-lg bg-brand-50 text-brand-600 grid place-items-center shrink-0"><Package size={size * 0.5} /></div>;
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
