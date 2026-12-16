import React, { useRef, useState } from 'react';
import { Pencil, Plus, Trash2, PackageSearch, ImagePlus } from 'lucide-react';
import { DataTable, EmptyState, Field, IconBtn, FormPage, Modal, PageHeader, Select, Seg, useForm, useUI, Badge } from '../components/ui';
import { ProductThumb } from '../components/common';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { tryRun } from '../components/forms';
import { DB, Q, Stock, logActivity, getCurrentUser } from '../lib/store';
import { money, resizeImage } from '../lib/utils';
import { savePrice, deleteProduct } from '../lib/workflow';

function ProductForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const ui = useUI(); const p = id ? Q.product(id) : null; const pl = id ? Q.price(id) : null;
  const S = Q.settings();
  const { v, set, errors, setErrors } = useForm<any>({
    category: p?.category || '', brand: p?.brand || '', model: p?.model || '', name: p?.name || '', size: p?.size || '', sku: p?.sku || '', nlc: p?.nlc ? 'Yes' : 'No', image: p?.image || '', remarks: p?.remarks || '',
    mrp: pl ? String(pl.mrp) : '', price: pl ? String(pl.price) : '', minPrice: pl ? String(pl.minPrice) : '', offer: pl?.offer || '', ...Object.fromEntries(Q.branches().map((b: any) => ['q_' + b.id, '0']))
  });
  const fr = useRef<HTMLInputElement>(null);
  const save = () => {
    const e: Record<string, string> = {};
    if (!v.category) e.category = 'Choose a category'; if (!v.brand) e.brand = 'Choose a brand'; if (!v.model.trim()) e.model = 'Enter the model';
    const sku = v.sku.trim() || `${v.brand.slice(0, 3)}-${v.category.slice(0, 2)}-${String(DB.all('products').length + 1).padStart(3, '0')}`.toUpperCase();
    if (DB.all('products').some((x: any) => x.sku === sku && x.id !== id)) e.sku = 'This SKU already exists';
    if (DB.all('products').some((x: any) => x.id !== id && x.brand === v.brand && x.model.toLowerCase() === v.model.trim().toLowerCase())) e.model = 'This model already exists';
    const [mrp, price, min] = [+v.mrp, +v.price, +v.minPrice];
    if (!(mrp > 0)) e.mrp = 'Enter MRP'; if (!(price > 0)) e.price = 'Enter selling price'; if (!(min > 0)) e.minPrice = 'Enter minimum price';
    if (!e.mrp && !e.price && !e.minPrice && !(min <= price && price <= mrp)) e.price = 'Must be: Minimum ≤ Selling ≤ MRP';
    setErrors(e); if (Object.keys(e).length) return;
    const r = tryRun(ui, () => {
      if (p) { DB.update('products', p.id, { category: v.category, brand: v.brand, model: v.model.trim(), name: v.name, size: v.size, sku, nlc: v.nlc === 'Yes', image: v.image, remarks: v.remarks }); savePrice(p.id, { mrp, price, minPrice: min, offer: v.offer }); logActivity('Edited product', 'Products', p.id); return p.id; }
      const np = DB.insert('products', { category: v.category, brand: v.brand, model: v.model.trim(), name: v.name, size: v.size, sku, nlc: v.nlc === 'Yes', image: v.image, remarks: v.remarks }, 'PRD', 3);
      DB.insert('price_list', { productId: np.id, mrp, price, minPrice: min, offer: v.offer, updatedAt: new Date().toISOString(), updatedBy: getCurrentUser()?.id, history: [] }, 'PL', 3);
      Q.branches().forEach((b: any) => { const qn = Math.max(0, Math.floor(+v['q_' + b.id] || 0)); DB.insert('stock', { productId: np.id, branch: b.id, qty: 0 }, 'STK', 3); if (qn) Stock.change(np.id, b.id, qn, 'Stock In', 'Opening stock'); });
      logActivity('Added product', 'Products', np.id); return np.id;
    }, p ? 'Product updated' : 'Product added');
    if (r.ok) onClose();
  };
  return (
    <FormPage title={p ? 'Edit Product' : 'Add Product'} size="lg" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save Product</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Product Category" required error={errors.category}><Select value={v.category} onChange={x => set({ category: x })} options={S.categories} placeholder="Choose category" /></Field>
        <Field label="Brand" required error={errors.brand}><Select value={v.brand} onChange={x => set({ brand: x })} options={S.brands} placeholder="Choose brand" /></Field>
        <Field label="Model" required error={errors.model}><input className="input" value={v.model} onChange={e => set({ model: e.target.value })} /></Field>
        <Field label="Product Name"><input className="input" value={v.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Double Door Refrigerator" /></Field>
        <Field label="Size / Capacity"><input className="input" value={v.size} onChange={e => set({ size: e.target.value })} placeholder="e.g. 253 L" /></Field>
        <Field label="SKU" error={errors.sku} hint="Leave empty to create automatically"><input className="input" value={v.sku} onChange={e => set({ sku: e.target.value })} /></Field>
        <Field label="MRP" required error={errors.mrp}><input className="input" type="number" value={v.mrp} onChange={e => set({ mrp: e.target.value })} /></Field>
        <Field label="Selling Price" required error={errors.price}><input className="input" type="number" value={v.price} onChange={e => set({ price: e.target.value })} /></Field>
        <Field label="Minimum Selling Price" required error={errors.minPrice}><input className="input" type="number" value={v.minPrice} onChange={e => set({ minPrice: e.target.value })} /></Field>
        <Field label="Offer"><input className="input" value={v.offer} onChange={e => set({ offer: e.target.value })} placeholder="e.g. Free installation" /></Field>
        <Field label="NLC Status"><Seg value={v.nlc} onChange={x => set({ nlc: x })} options={[{ value: 'No', label: 'Non-NLC' }, { value: 'Yes', label: 'NLC' }]} /></Field>
        <Field label="Product Image">
          <input type="file" ref={fr} accept="image/*" className="hidden" onChange={async e => { const f = e.target.files?.[0]; if (f) try { set({ image: await resizeImage(f, 400) }); } catch (x: any) { ui.toast(x.message, 'error'); } }} />
          <div className="flex items-center gap-3"><ProductThumb p={{ image: v.image }} size={44} /><button className="btn btn-ghost btn-sm" onClick={() => fr.current?.click()}><ImagePlus size={15} />{v.image ? 'Change' : 'Upload'}</button>{v.image && <button className="text-xs text-red-600 font-semibold" onClick={() => set({ image: '' })}>Remove</button>}</div></Field>
        {!p && <div className="sm:col-span-2"><p className="label">Opening Stock</p><div className="grid grid-cols-2 gap-3">{Q.branches().map((b: any) => <Field key={b.id} label={b.name}><input className="input" type="number" min={0} value={v['q_' + b.id]} onChange={e => set({ ['q_' + b.id]: e.target.value })} /></Field>)}</div></div>}
        <Field label="Remarks" className="sm:col-span-2"><textarea className="input" value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>
    </FormPage>
  );
}
export default function Products() {
  const ui = useUI(); const S = Q.settings();
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [brand, setBrand] = useState(''); const [nlc, setNlc] = useState(''); const [edit, setEdit] = useState<string | null | ''>(null);
  const rows = DB.all('products').filter((p: any) => (!cat || p.category === cat) && (!brand || p.brand === brand) && (!nlc || (nlc === 'nlc') === !!p.nlc) && matches(q, p.brand, p.model, p.name, p.sku, p.category));
  const del = async (p: any) => {
    const r = await ui.confirm({ title: 'Delete this product?', message: `${p.brand} ${p.model} and its stock will be removed.`, confirmText: 'Delete', tone: 'danger' });
    if (r.ok) tryRun(ui, () => deleteProduct(p.id), 'Product deleted');
  };
  if (edit !== null) return <ProductForm key={edit || 'new'} id={edit || undefined} onClose={() => setEdit(null)} />;
  return (
    <>
      <PageHeader title="Products" subtitle="Add and manage all products sold in the showrooms." actions={<button className="btn btn-primary" onClick={() => setEdit('')}><Plus size={17} />Add Product</button>} />
      <Toolbar q={q} setQ={setQ} placeholder="Search brand, model, SKU...">
        <Filter value={cat} onChange={setCat} options={S.categories} all="All categories" /><Filter value={brand} onChange={setBrand} options={S.brands} all="All brands" />
        <Filter value={nlc} onChange={setNlc} options={[{ value: 'nlc', label: 'NLC' }, { value: 'non', label: 'Non-NLC' }]} all="NLC and Non-NLC" /></Toolbar>
      <DataTable rows={rows} onRowClick={(p: any) => setEdit(p.id)} empty={<EmptyState icon={PackageSearch} title="No products found" />}
        cols={[
          { h: 'Product', cell: (p: any) => <div className="flex items-center gap-3"><ProductThumb p={p} /><div><p className="font-semibold">{p.brand} {p.model}</p><p className="text-xs text-slate-500">{p.name}</p></div></div> },
          { h: 'Category', cell: (p: any) => p.category }, { h: 'Size', cell: (p: any) => p.size || '-' }, { h: 'SKU', cell: (p: any) => <span className="text-xs font-mono">{p.sku}</span> },
          { h: 'MRP', cell: (p: any) => money(Q.price(p.id).mrp) }, { h: 'Selling', cell: (p: any) => <b>{money(Q.price(p.id).price)}</b> }, { h: 'Minimum', cell: (p: any) => money(Q.price(p.id).minPrice) },
          { h: 'NLC', cell: (p: any) => <Badge status={p.nlc ? 'NLC' : 'Non-NLC'} /> },
          { h: 'Stock', cell: (p: any) => Q.branches().map((b: any) => `${b.name.slice(0, 3)} ${Q.stockQty(p.id, b.id)}`).join(' · ') },
          { h: 'Actions', cls: 'text-right', cell: (p: any) => <div className="flex justify-end"><IconBtn icon={Pencil} tip="Edit" onClick={() => setEdit(p.id)} /><IconBtn icon={Trash2} tip="Delete" tone="red" onClick={() => del(p)} /></div> }
        ]} />
    </>
  );
}
