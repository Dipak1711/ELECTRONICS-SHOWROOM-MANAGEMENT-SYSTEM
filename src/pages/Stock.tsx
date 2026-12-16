import React, { useState } from 'react';
import { ArrowLeftRight, Boxes, Layers, PackageMinus, PackagePlus, PackageX, Undo2, SlidersHorizontal, AlertTriangle, Warehouse } from 'lucide-react';
import { Badge, Combo, DataTable, EmptyState, Field, Modal, PageHeader, Select, StatCard, Tabs, useForm, useUI } from '../components/ui';
import { ProductCell, stockBadge } from '../components/common';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { tryRun } from '../components/forms';
import { useAuth, inScope } from '../lib/auth';
import { DB, Q } from '../lib/store';
import { stockTransaction } from '../lib/workflow';
import { fmtDateTime, num } from '../lib/utils';

const TYPES = [['Stock In', PackagePlus], ['Stock Out', PackageMinus], ['Branch Transfer', ArrowLeftRight], ['Return', Undo2], ['Stock Adjustment', SlidersHorizontal]] as const;
function TxnForm({ type, onClose }: { type: string; onClose: () => void }) {
  const ui = useUI(); const { scope } = useAuth();
  const branches = Q.branches();
  const { v, set, errors, setErrors } = useForm<any>({ type, productId: '', branch: scope !== 'ALL' ? scope : branches[0]?.id, toBranch: '', qty: '', note: '' });
  const have = v.productId ? Q.stockQty(v.productId, v.branch) : 0;
  const save = () => {
    const e: Record<string, string> = {}; if (!v.productId) e.productId = 'Choose a product';
    if (v.type !== 'Stock Adjustment' && !(+v.qty > 0)) e.qty = 'Enter at least 1'; if (v.type === 'Stock Adjustment' && v.qty === '') e.qty = 'Enter the correct count';
    if (v.type === 'Branch Transfer' && !v.toBranch) e.toBranch = 'Choose the branch to send to';
    setErrors(e); if (Object.keys(e).length) return;
    if (tryRun(ui, () => stockTransaction(v), v.type + ' saved. Reference {r}').ok) onClose();
  };
  return (
    <Modal title={v.type} size="md" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Type" className="sm:col-span-2"><Select value={v.type} onChange={x => set({ type: x })} options={TYPES.map(t => t[0])} /></Field>
        <Field label="Product" required error={errors.productId} className="sm:col-span-2"><Combo value={v.productId} onChange={x => set({ productId: x })} options={DB.all('products').map((p: any) => ({ value: p.id, label: `${p.brand} ${p.model}`, sub: p.category }))} /></Field>
        <Field label={v.type === 'Branch Transfer' ? 'From Branch' : 'Branch'}><Select value={v.branch} onChange={x => set({ branch: x })} options={branches.map((b: any) => ({ value: b.id, label: b.name }))} /></Field>
        {v.type === 'Branch Transfer' && <Field label="To Branch" required error={errors.toBranch}><Select value={v.toBranch} onChange={x => set({ toBranch: x })} options={branches.filter((b: any) => b.id !== v.branch).map((b: any) => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /></Field>}
        <Field label={v.type === 'Stock Adjustment' ? 'Correct Count' : 'Quantity'} required error={errors.qty} hint={v.productId ? `Current stock: ${have}` : ''}><input className="input" type="number" min={0} value={v.qty} onChange={e => set({ qty: e.target.value })} /></Field>
        <Field label="Reason / Remarks" className="sm:col-span-2"><textarea className="input" value={v.note} onChange={e => set({ note: e.target.value })} /></Field>
        <p className="text-xs text-slate-500 sm:col-span-2">Date, reference number and your name are saved automatically.</p>
      </div>
    </Modal>
  );
}
export default function StockPage() {
  const { scope, isHO } = useAuth(); const S = Q.settings(); const limit = S.general?.lowStockLimit ?? 2;
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [brand, setBrand] = useState(''); const [br, setBr] = useState(''); const [av, setAv] = useState('');
  const [txn, setTxn] = useState<string | null>(null);
  const stock = inScope(DB.all('stock'), scope);
  const nlcOf = (pid: string) => !!Q.product(pid)?.nlc;
  const base = stock.filter(s => Q.product(s.productId));
  const rows = base.filter(s => {
    const p = Q.product(s.productId);
    return (tab === 'all' || (tab === 'nlc' ? p.nlc : tab === 'non' ? !p.nlc : tab === 'low' ? s.qty <= limit : true)) && (!cat || p.category === cat) && (!brand || p.brand === brand) && (!br || s.branch === br)
      && (!av || (av === 'in' ? s.qty > 0 : s.qty === 0)) && matches(q, p.brand, p.model, p.name, p.sku);
  }).sort((a, b) => Q.productName(a.productId).localeCompare(Q.productName(b.productId)));
  const total = base.reduce((a, s) => a + s.qty, 0), nlc = base.filter(s => nlcOf(s.productId)).reduce((a, s) => a + s.qty, 0);
  const moves = inScope(DB.all('stock_moves'), scope).filter(m => (!br || m.branch === br) && matches(q, Q.productName(m.productId), m.ref, m.type, m.note)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeader title={isHO ? 'Stock Management' : 'Stock'} subtitle={isHO ? 'Add, move and correct stock in every branch.' : `Stock available at ${Q.branchName(scope)}.`}
        actions={isHO && <div className="flex flex-wrap gap-2">{TYPES.map(([t, I]) => <button key={t} className={t === 'Stock In' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setTxn(t)}><I size={16} />{t}</button>)}</div>} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Stock" value={num(total)} icon={Boxes} tone="blue" /><StatCard label="NLC Stock" value={num(nlc)} icon={Layers} tone="violet" />
        <StatCard label="Stock Without NLC" value={num(total - nlc)} icon={Warehouse} tone="green" /><StatCard label="Low / Out of Stock Items" value={base.filter(s => s.qty <= limit).length} icon={AlertTriangle} tone="amber" />
      </div>
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All Stock' }, { key: 'nlc', label: 'NLC' }, { key: 'non', label: 'Non-NLC' }, { key: 'low', label: 'Low Stock', count: base.filter(s => s.qty <= limit).length }, ...(isHO ? [{ key: 'moves', label: 'Stock Movement History' }] : [])]} />} q={q} setQ={setQ} placeholder="Search brand or model">
        {tab !== 'moves' && <><Filter value={cat} onChange={setCat} options={S.categories} all="All categories" /><Filter value={brand} onChange={setBrand} options={S.brands} all="All brands" /><Filter value={av} onChange={setAv} options={[{ value: 'in', label: 'Available only' }, { value: 'out', label: 'Out of stock' }]} all="All availability" /></>}
        {scope === 'ALL' && <Filter value={br} onChange={setBr} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} all="All branches" />}</Toolbar>
      {tab === 'moves' ? <DataTable rows={moves} empty={<EmptyState title="No stock movements" />} cols={[
        { h: 'Date', cell: m => fmtDateTime(m.date) }, { h: 'Reference', cell: m => <span className="font-mono text-xs">{m.ref}</span> }, { h: 'Type', cell: m => <Badge tone={m.qty > 0 ? 'green' : 'amber'}>{m.type}</Badge> },
        { h: 'Product', cell: m => Q.productName(m.productId) }, { h: 'Branch', cell: m => Q.branchName(m.branch) }, { h: 'Quantity', cell: m => <b className={m.qty > 0 ? 'text-emerald-600' : 'text-red-600'}>{m.qty > 0 ? '+' : ''}{m.qty}</b> },
        { h: 'Balance', cell: m => m.after }, { h: 'By', cell: m => Q.userName(m.by) }, { h: 'Note', cell: m => <span className="text-xs text-slate-500">{m.note}</span> }]} /> :
        <DataTable defaultView="cards" rows={rows} empty={<EmptyState icon={PackageX} title="No stock found" message="Try changing the filters." />} cols={[
          { h: 'Product', cell: s => <ProductCell pid={s.productId} /> }, { h: 'Brand', cell: s => Q.product(s.productId).brand }, { h: 'Model', cell: s => Q.product(s.productId).model },
          { h: 'Branch', hide: scope !== 'ALL', cell: s => Q.branchName(s.branch) }, { h: 'Stock', cell: s => <b className="text-base">{s.qty}</b> },
          { h: 'NLC Status', cell: s => <Badge status={nlcOf(s.productId) ? 'NLC' : 'Non-NLC'} /> }, { h: 'Availability', cell: s => <Badge status={stockBadge(s.qty, limit)} /> }]} />}
      {txn && <TxnForm type={txn} onClose={() => setTxn(null)} />}
    </>
  );
}
