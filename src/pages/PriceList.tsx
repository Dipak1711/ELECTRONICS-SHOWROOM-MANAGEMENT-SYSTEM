import React, { useState } from 'react';
import { ClipboardList, Pencil, Trash2 } from 'lucide-react';
import { Badge, DataTable, EmptyState, Field, IconBtn, Modal, PageHeader, useForm, useUI } from '../components/ui';
import { ProductCell, stockBadge } from '../components/common';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { tryRun } from '../components/forms';
import { useAuth } from '../lib/auth';
import { DB, Q } from '../lib/store';
import { savePrice, deleteProduct } from '../lib/workflow';
import { fmtDate, money } from '../lib/utils';

function PriceForm({ pid, onClose }: { pid: string; onClose: () => void }) {
  const ui = useUI(); const pl = Q.price(pid);
  const { v, set, errors, setErrors } = useForm<any>({ mrp: String(pl.mrp), price: String(pl.price), minPrice: String(pl.minPrice), offer: pl.offer || '' });
  const save = () => {
    const e: Record<string, string> = {};
    if (!(+v.mrp > 0)) e.mrp = 'Enter MRP'; if (!(+v.price > 0)) e.price = 'Enter sale price'; if (!(+v.minPrice > 0)) e.minPrice = 'Enter minimum price';
    if (!Object.keys(e).length && !(+v.minPrice <= +v.price && +v.price <= +v.mrp)) e.price = 'Must be: Minimum ≤ Sale price ≤ MRP';
    setErrors(e); if (Object.keys(e).length) return;
    if (tryRun(ui, () => savePrice(pid, v), 'Price updated for all branches').ok) onClose();
  };
  return (
    <Modal title={`Update Price · ${Q.productName(pid)}`} size="md" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save Price</button></>}>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="MRP" required error={errors.mrp}><input className="input" type="number" value={v.mrp} onChange={e => set({ mrp: e.target.value })} /></Field>
        <Field label="Sale Price" required error={errors.price}><input className="input" type="number" value={v.price} onChange={e => set({ price: e.target.value })} /></Field>
        <Field label="Minimum Price" required error={errors.minPrice}><input className="input" type="number" value={v.minPrice} onChange={e => set({ minPrice: e.target.value })} /></Field>
        <Field label="Offer" className="sm:col-span-3"><input className="input" value={v.offer} onChange={e => set({ offer: e.target.value })} placeholder="e.g. Free installation" /></Field>
      </div>
      {pl.history?.length > 0 && <div className="mt-5"><p className="label">Earlier prices</p><div className="space-y-1.5 text-sm">{pl.history.slice(0, 4).map((h: any, i: number) => <div key={i} className="flex justify-between bg-slate-50 rounded-lg px-3 py-2"><span>{fmtDate(h.at)} · by {Q.userName(h.by)}</span><span>Sale {money(h.price)} · Min {money(h.minPrice)}</span></div>)}</div></div>}
    </Modal>
  );
}
export default function PriceList() {
  const { scope, isHO } = useAuth(); const S = Q.settings();
  const ui = useUI();
  const del = async (p: any) => { const r = await ui.confirm({ title: 'Delete this product?', message: `${p.brand} ${p.model} will be removed from the price list and stock.`, confirmText: 'Delete', tone: 'danger' }); if (r.ok) tryRun(ui, () => deleteProduct(p.id), 'Product deleted'); };
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [brand, setBrand] = useState(''); const [edit, setEdit] = useState('');
  const rows = DB.all('products').filter((p: any) => (!cat || p.category === cat) && (!brand || p.brand === brand) && matches(q, p.brand, p.model, p.name, p.category)).sort((a: any, b: any) => a.category.localeCompare(b.category));
  return (
    <>
      <PageHeader title="Price List" subtitle={isHO ? 'Master prices. Changes show in every branch straight away.' : 'Latest prices and offers from the Head Office.'} />
      <Toolbar q={q} setQ={setQ} placeholder="Search brand or model"><Filter value={cat} onChange={setCat} options={S.categories} all="All categories" /><Filter value={brand} onChange={setBrand} options={S.brands} all="All brands" /></Toolbar>
      <DataTable rows={rows} empty={<EmptyState icon={ClipboardList} title="No products found" />} cols={[
        { h: 'Product', cell: (p: any) => <ProductCell pid={p.id} /> }, { h: 'Category', cell: (p: any) => p.category }, { h: 'Size', cell: (p: any) => p.size || '-' },
        { h: 'MRP', cell: (p: any) => money(Q.price(p.id).mrp) }, { h: 'Sale Price', cell: (p: any) => <b className="text-brand-700">{money(Q.price(p.id).price)}</b> }, { h: 'Minimum Price', cell: (p: any) => money(Q.price(p.id).minPrice) },
        { h: 'NLC', cell: (p: any) => <Badge status={p.nlc ? 'NLC' : 'Non-NLC'} /> }, { h: 'Offer', cell: (p: any) => Q.price(p.id).offer ? <span className="text-emerald-700 text-xs font-semibold">{Q.price(p.id).offer}</span> : '-' },
        { h: scope === 'ALL' ? 'Stock (All)' : 'Stock', cell: (p: any) => { const n = Q.stockQty(p.id, scope); return <Badge status={stockBadge(n)}>{n}</Badge>; } },
        ...(isHO ? [{ h: 'Actions', cls: 'text-right', cell: (p: any) => <div className="flex justify-end"><IconBtn icon={Pencil} tip="Update price" onClick={() => setEdit(p.id)} /><IconBtn icon={Trash2} tip="Delete" onClick={() => del(p)} /></div> }] : [])
      ]} />
      {edit && <PriceForm pid={edit} onClose={() => setEdit('')} />}
    </>
  );
}
