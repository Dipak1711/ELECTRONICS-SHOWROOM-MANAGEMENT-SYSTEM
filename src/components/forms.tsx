import React, { useMemo, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, ShieldAlert } from 'lucide-react';
import { Combo, Field, FormPage, Modal, Seg, Select, useForm, useUI } from './ui';
import { ProductPicker } from './common';
import { useAuth } from '../lib/auth';
import { DB, Q } from '../lib/store';
import { isMobile, money, resizeImage, todayYmd, cn } from '../lib/utils';
import * as W from '../lib/workflow';

const tryRun = (ui: any, fn: () => any, ok?: string) => { try { const r = fn(); if (ok) ui.toast(ok.replace('{r}', r?.id || r || '')); return { ok: true, r }; } catch (e: any) { ui.toast(e.message || 'Something went wrong', 'error'); return { ok: false }; } };
export { tryRun };

/* ===== Sale request: step-by-step form ===== */
const STEPS = ['Customer', 'Product & Price', 'Payment & Other', 'Review'];
export function SaleWizard({ editId, onClose, presetLP }: { editId?: string; onClose: () => void; presetLP?: any }) {
  const { user, scope, isHO } = useAuth(); const ui = useUI();
  const ex = editId ? DB.find('sale_requests', editId) : null;
  const defBranch = ex?.branch || (scope !== 'ALL' ? scope : '');
  const { v, set, errors, setErrors } = useForm<any>(() => ({
    id: ex?.id, branch: defBranch, customerId: ex?.customerId || '', customerName: ex?.customerName || '', mobile: ex?.mobile || '', altMobile: ex?.altMobile || '', address: ex?.address || '',
    productId: ex?.productId || presetLP?.productId || '', qty: String(ex?.qty || 1), serial: ex?.serial || '', requestedPrice: ex ? String(ex.requestedPrice) : presetLP ? String(presetLP.approvedPrice) : '',
    lowPriceId: ex?.lowPriceId || presetLP?.id || '', payMode: ex?.payMode || 'Cash', exchange: ex?.exchange ? 'Yes' : 'No', exchangeDetails: ex?.exchangeDetails || '',
    staffId: ex?.staffId || (user.role === 'branch_staff' ? user.id : ''), remarks: ex?.remarks || ''
  }));
  const [step, setStep] = useState(0);
  const branch = v.branch;
  const custs = DB.all('customers').filter((c: any) => !branch || (c.branches || [c.branch]).includes(branch) || isHO);
  const staff = Q.staffOf(branch, ['branch_staff', 'branch_manager']);
  const pl = v.productId ? Q.price(v.productId) : null;
  const qty = Math.floor(+v.qty) || 0, price = +v.requestedPrice || 0;
  const avail = v.productId && branch ? Q.stockQty(v.productId, branch) : 0;
  const disc = pl ? Math.max(0, (pl.price - price) * qty) : 0;
  const pct = pl && pl.price && qty ? (disc / (pl.price * qty)) * 100 : 0;
  const below = pl && price > 0 && price < pl.minPrice;
  const lps = DB.all('low_price_requests').filter((l: any) => l.status === 'Approved' && l.productId === v.productId && l.branch === branch && (!l.usedBy || l.usedBy === v.id));

  const pickCustomer = (id: string) => { const c = Q.customer(id); set(c ? { customerId: id, customerName: c.name, mobile: c.mobile, altMobile: c.altMobile || '', address: c.address || '' } : { customerId: '' }); };
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (isHO && !v.branch) e.branch = 'Please choose a branch';
      if (!v.customerName.trim()) e.customerName = 'Please enter the customer name';
      if (!isMobile(v.mobile)) e.mobile = 'Enter a valid 10-digit mobile number';
      if (v.altMobile && !isMobile(v.altMobile)) e.altMobile = 'Enter a valid 10-digit number';
      if (!v.address.trim()) e.address = 'Please enter the address';
    }
    if (s === 1) {
      if (!v.productId) e.productId = 'Please choose a product';
      if (qty < 1) e.qty = 'Quantity must be at least 1'; else if (v.productId && qty > avail) e.qty = `Only ${avail} in stock`;
      if (!(price > 0)) e.requestedPrice = 'Enter the selling price';
      else if (v.productId) { const m = W.priceCheck(v.productId, branch, price, v.lowPriceId, v.id); if (m) e.requestedPrice = m; }
    }
    if (s === 2) {
      if (!v.staffId) e.staffId = 'Please choose the sales staff';
      if (v.exchange === 'Yes' && !v.exchangeDetails.trim()) e.exchangeDetails = 'Please describe the exchange product';
    }
    setErrors(e); return Object.keys(e).length === 0;
  };
  const next = () => { if (validate(step)) setStep(step + 1); };
  const save = (submit: boolean) => {
    for (let s = 0; s < 3; s++) if (!validate(s)) { setStep(s); return; }
    const res = tryRun(ui, () => W.saveSaleRequest({ ...v, exchange: v.exchange === 'Yes' }, submit), submit ? 'Sale request sent to HO for approval' : 'Saved as draft');
    if (res.ok) onClose();
  };
  return (
    <FormPage title={editId ? `Edit Sale Request ${editId}` : 'New Sale Request'} size="lg" onClose={onClose}
      footer={<>
        {step > 0 && <button className="btn btn-ghost mr-auto" onClick={() => setStep(step - 1)}><ChevronLeft size={16} />Back</button>}
        {step < 3 ? <button className="btn btn-primary" onClick={next}>Next<ChevronRight size={16} /></button> : <>
          <button className="btn btn-ghost" onClick={() => save(false)}>Save as Draft</button>
          <button className="btn btn-primary" onClick={() => save(true)}>Submit for HO Approval</button></>}
      </>}>
      <div className="flex items-center gap-2 mb-6 overflow-x-auto">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className="flex items-center gap-2 shrink-0"><span className={cn('size-7 rounded-full grid place-items-center text-xs font-bold', i <= step ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>{i + 1}</span>
              <span className={cn('text-sm font-semibold', i === step ? 'text-ink' : 'text-slate-400')}>{s}</span></div>
            {i < 3 && <div className={cn('h-0.5 flex-1 min-w-4 rounded', i < step ? 'bg-brand-600' : 'bg-slate-100')} />}
          </React.Fragment>
        ))}
      </div>
      {step === 0 && <div className="grid sm:grid-cols-2 gap-4">
        {isHO && <Field label="Branch" required error={errors.branch} className="sm:col-span-2"><Select value={v.branch} onChange={b => set({ branch: b, productId: '', staffId: '' })} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /></Field>}
        <Field label="Find an existing customer (optional)" className="sm:col-span-2" hint="Pick a customer to fill the details automatically, or type a new customer below.">
          <Combo value={v.customerId} onChange={pickCustomer} options={custs.map((c: any) => ({ value: c.id, label: c.name, sub: c.mobile }))} placeholder="Search by name or mobile..." /></Field>
        <Field label="Customer Name" required error={errors.customerName}><input className="input" value={v.customerName} onChange={e => set({ customerName: e.target.value, customerId: '' })} /></Field>
        <Field label="Mobile Number" required error={errors.mobile}><input className="input" inputMode="numeric" maxLength={10} value={v.mobile} onChange={e => set({ mobile: e.target.value.replace(/\D/g, ''), customerId: '' })} placeholder="10-digit number" /></Field>
        <Field label="Alternate Mobile Number" error={errors.altMobile}><input className="input" inputMode="numeric" maxLength={10} value={v.altMobile} onChange={e => set({ altMobile: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Address" required error={errors.address} className="sm:col-span-2"><textarea className="input" value={v.address} onChange={e => set({ address: e.target.value })} /></Field>
      </div>}
      {step === 1 && <div className="space-y-4">
        <ProductPicker value={v.productId} branch={branch} error={errors.productId} onChange={id => { const p = id ? Q.price(id) : null; set({ productId: id, requestedPrice: p ? String(p.price) : '', lowPriceId: '' }); }} />
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Quantity" required error={errors.qty} hint={v.productId ? `${avail} available` : ''}><input className="input" type="number" min={1} value={v.qty} onChange={e => set({ qty: e.target.value })} /></Field>
          <Field label="Selling Price (each)" required error={errors.requestedPrice}><input className="input" type="number" value={v.requestedPrice} onChange={e => set({ requestedPrice: e.target.value })} /></Field>
          <Field label="Serial Number" hint="Can be added when the sale is confirmed"><input className="input" value={v.serial} onChange={e => set({ serial: e.target.value })} /></Field>
        </div>
        {pl && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[['MRP', money(pl.mrp)], ['Current Price', money(pl.price)], ['Discount', `${money(disc)} (${pct.toFixed(1)}%)`], ['Final Amount', money(price * qty)]].map(([l, x], i) => (
            <div key={l} className={cn('rounded-xl p-3 border', i === 3 ? 'bg-brand-50 border-brand-100' : 'bg-slate-50 border-slate-100')}><p className="text-[11px] font-semibold text-slate-500 uppercase">{l}</p><p className="font-bold mt-0.5">{x}</p></div>))}
        </div>}
        {below && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 font-semibold text-amber-800 text-sm"><ShieldAlert size={17} />This price is below the minimum price of {money(pl.minPrice)}</p>
          <p className="text-xs text-amber-700 mt-1 mb-3">HO must approve a low price first. Select the approved low price request for this product.</p>
          <Combo value={v.lowPriceId} onChange={id => set({ lowPriceId: id })} placeholder={lps.length ? 'Choose approved request...' : 'No approved request available'} options={lps.map((l: any) => ({ value: l.id, label: `${l.id} — approved ${money(l.approvedPrice)}`, sub: l.customerName }))} />
        </div>}
      </div>}
      {step === 2 && <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Payment Mode" required><Select value={v.payMode} onChange={x => set({ payMode: x })} options={Q.settings().paymentModes} /></Field>
        <Field label="Sales Staff" required error={errors.staffId}><Combo value={v.staffId} onChange={x => set({ staffId: x })} options={staff.map((s: any) => ({ value: s.id, label: s.name, sub: s.role === 'branch_manager' ? 'Manager' : 'Staff' }))} /></Field>
        <Field label="Exchange"><Seg value={v.exchange} onChange={x => set({ exchange: x })} options={['No', 'Yes']} /></Field>
        {v.exchange === 'Yes' && <Field label="Exchange Product Details" required error={errors.exchangeDetails} className="sm:col-span-2"><textarea className="input" placeholder="Brand, model, age and condition of the old product" value={v.exchangeDetails} onChange={e => set({ exchangeDetails: e.target.value })} /></Field>}
        <Field label="Remarks" className="sm:col-span-2"><textarea className="input" value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>}
      {step === 3 && <div className="space-y-3 text-sm">
        {[['Branch', Q.branchName(branch)], ['Customer', `${v.customerName} · ${v.mobile}`], ['Address', v.address], ['Product', `${Q.productFull(v.productId)} × ${qty}`], ['Selling price', `${money(price)} each`], ['Discount', `${money(disc)} (${pct.toFixed(1)}%)`], ['Final amount', money(price * qty)],
          ['Payment mode', v.payMode], ['Exchange', v.exchange === 'Yes' ? v.exchangeDetails : 'No'], ['Sales staff', Q.userName(v.staffId)], ['Remarks', v.remarks || '-']].map(([l, x]) => (
          <div key={l} className="flex justify-between gap-6 py-2 border-b border-dashed border-slate-200"><span className="text-slate-500">{l}</span><span className="font-semibold text-right">{x}</span></div>))}
        <p className="text-xs text-slate-500 pt-2">After you submit, the request goes to the Head Office for approval.</p>
      </div>}
    </FormPage>
  );
}

/* ===== Confirm an approved sale ===== */
export function ConfirmSaleForm({ id, onClose }: { id: string; onClose: () => void }) {
  const ui = useUI(); const r = DB.find('sale_requests', id);
  const { v, set, errors, setErrors } = useForm<any>({ mode: r.payMode, paid: String(r.total), ref: '', date: todayYmd(), serial: r.serial || '' });
  const submit = () => {
    const e: Record<string, string> = {};
    if (!v.serial.trim()) e.serial = 'Enter the serial number';
    if (!(+v.paid >= 0) || +v.paid > r.total) e.paid = 'Enter an amount between 0 and the total';
    if (+v.paid > 0 && v.mode !== 'Cash' && !v.ref.trim()) e.ref = 'Enter the transaction reference';
    setErrors(e); if (Object.keys(e).length) return;
    const res = tryRun(ui, () => W.confirmSale(id, { ...v, paid: +v.paid }));
    if (res.ok) { ui.toast(`Sale confirmed. Sale ID ${res.r}`); onClose(); }
  };
  return (
    <Modal title={`Confirm Sale · ${r.id}`} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-success" onClick={submit}>Confirm Sale</button></>}>
      <div className="rounded-xl bg-slate-50 p-4 mb-4 text-sm"><p className="font-semibold">{r.customerName} · {Q.productFull(r.productId)} × {r.qty}</p><p className="text-slate-500 mt-1">Approved amount <b className="text-ink">{money(r.total)}</b>. Stock will reduce after you confirm.</p></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Product Serial Number" required error={errors.serial} className="sm:col-span-2"><input className="input" value={v.serial} onChange={e => set({ serial: e.target.value })} placeholder={r.qty > 1 ? 'Separate serial numbers with commas' : ''} /></Field>
        <Field label="Amount Received Now" required error={errors.paid} hint="Enter 0 if nothing is received yet"><input className="input" type="number" value={v.paid} onChange={e => set({ paid: e.target.value })} /></Field>
        <Field label="Payment Mode"><Select value={v.mode} onChange={x => set({ mode: x })} options={Q.settings().paymentModes} /></Field>
        <Field label="Transaction Reference" error={errors.ref}><input className="input" value={v.ref} onChange={e => set({ ref: e.target.value })} disabled={v.mode === 'Cash'} /></Field>
        <Field label="Payment Date"><input className="input" type="date" value={v.date} max={todayYmd()} onChange={e => set({ date: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

/* ===== Low price request ===== */
export function LowPriceForm({ onClose }: { onClose: () => void }) {
  const { user, scope, isHO } = useAuth(); const ui = useUI();
  const { v, set, errors, setErrors } = useForm<any>({ branch: scope !== 'ALL' ? scope : '', customerName: '', mobile: '', productId: '', requestedPrice: '', expectedPrice: '', competitorPrice: '', reason: 'Competitor is offering a lower price', staffId: user.role === 'branch_staff' ? user.id : '', remarks: '' });
  const pl = v.productId ? Q.price(v.productId) : null;
  const staff = Q.staffOf(v.branch, ['branch_staff', 'branch_manager']);
  const submit = () => {
    const e: Record<string, string> = {};
    if (!v.branch) e.branch = 'Choose a branch';
    if (!v.customerName.trim()) e.customerName = 'Enter the customer name';
    if (!isMobile(v.mobile)) e.mobile = 'Enter a valid 10-digit mobile number';
    if (!v.productId) e.productId = 'Choose a product';
    if (!(+v.requestedPrice > 0)) e.requestedPrice = 'Enter the price you want';
    else if (pl && +v.requestedPrice >= pl.price) e.requestedPrice = `Must be lower than the current selling price (${money(pl.price)}). Below the minimum price (${money(pl.minPrice)}) needs HO approval.`;
    else if (pl && +v.requestedPrice < Math.ceil(pl.minPrice * 0.8)) e.requestedPrice = `Too low. The lowest price you can request is ${money(Math.ceil(pl.minPrice * 0.8))} (80% of the minimum price ${money(pl.minPrice)}).`;
    if (!v.staffId) e.staffId = 'Choose the staff name';
    setErrors(e); if (Object.keys(e).length) return;
    if (tryRun(ui, () => W.saveLowPrice(v), 'Low price request sent to HO').ok) onClose();
  };
  return (
    <FormPage title="New Low Price Request" size="lg" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={submit}>Send to HO</button></>}>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isHO && <Field label="Branch" required error={errors.branch}><Select value={v.branch} onChange={b => set({ branch: b, staffId: '' })} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /></Field>}
        <Field label="Customer Name" required error={errors.customerName}><input className="input" value={v.customerName} onChange={e => set({ customerName: e.target.value })} /></Field>
        <Field label="Mobile Number" required error={errors.mobile}><input className="input" inputMode="numeric" maxLength={10} value={v.mobile} onChange={e => set({ mobile: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Staff Name" required error={errors.staffId}><Combo value={v.staffId} onChange={x => set({ staffId: x })} options={staff.map((s: any) => ({ value: s.id, label: s.name }))} /></Field>
        <div className="col-span-full"><ProductPicker value={v.productId} branch={v.branch} error={errors.productId} onChange={id => set({ productId: id })} /></div>
        <Field label="Requested Price (each)" required error={errors.requestedPrice} hint={pl ? `Allowed: ${money(Math.ceil(pl.minPrice * 0.8))} to ${money(pl.price - 1)} · Minimum price ${money(pl.minPrice)}` : 'Choose a product to see the allowed price'}><input className="input" type="number" value={v.requestedPrice} onChange={e => set({ requestedPrice: e.target.value })} /></Field>
        <Field label="Customer Expected Price"><input className="input" type="number" value={v.expectedPrice} onChange={e => set({ expectedPrice: e.target.value })} /></Field>
        <Field label="Competitor Price"><input className="input" type="number" value={v.competitorPrice} onChange={e => set({ competitorPrice: e.target.value })} /></Field>
        <Field label="Reason"><Select value={v.reason} onChange={x => set({ reason: x })} options={['Competitor is offering a lower price', 'Customer buying two or more items', 'Bulk purchase / multiple items', 'Festival season offer expected', 'Customer comparing with online price', 'Regular customer', 'Other']} /></Field>
        <Field label="Remarks" className="col-span-full"><textarea className="input" rows={2} value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>
    </FormPage>
  );
}
/* HO: approve / counter price */
export function PriceDecisionForm({ id, mode, onClose }: { id: string; mode: 'approve' | 'counter'; onClose: () => void }) {
  const ui = useUI(); const r = DB.find('low_price_requests', id);
  const { v, set, errors, setErrors } = useForm<any>({ price: mode === 'approve' ? String(r.requestedPrice) : String(Math.round((r.requestedPrice + r.currentPrice) / 2 / 10) * 10), remarks: '' });
  const submit = () => {
    if (!(+v.price > 0)) { setErrors({ price: 'Enter a price' }); return; }
    if (tryRun(ui, () => W.decideLowPrice(id, mode, +v.price, v.remarks), mode === 'approve' ? 'Price approved' : 'Counter price sent to branch').ok) onClose();
  };
  return (
    <Modal title={mode === 'approve' ? 'Approve Price' : 'Suggest Counter Price'} size="sm" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className={cn('btn', mode === 'approve' ? 'btn-success' : 'btn-primary')} onClick={submit}>{mode === 'approve' ? 'Approve' : 'Send Counter Price'}</button></>}>
      <div className="rounded-xl bg-slate-50 p-3 text-sm mb-4 space-y-1">
        <p className="font-semibold">{Q.productFull(r.productId)}</p>
        <p className="text-slate-500">Current price {money(r.currentPrice)} · Minimum {money(r.minPrice)} · Customer wants {money(r.requestedPrice)}</p>
      </div>
      <div className="space-y-4">
        <Field label={mode === 'approve' ? 'Approved Price' : 'Counter Price'} required error={errors.price}><input className="input" type="number" value={v.price} onChange={e => set({ price: e.target.value })} /></Field>
        <Field label="Remarks"><textarea className="input" value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

/* ===== Delivery request ===== */
export function DeliveryForm({ saleId, onClose }: { saleId?: string; onClose: () => void }) {
  const { scope } = useAuth(); const ui = useUI();
  const taken = new Set(DB.all('delivery_requests').filter((d: any) => d.status !== 'Rejected').map((d: any) => d.saleId));
  const eligible = DB.all('sales').filter((s: any) => !taken.has(s.id) && (scope === 'ALL' || s.branch === scope)).sort((a: any, b: any) => b.date.localeCompare(a.date));
  const slots = Q.settings().general?.timeSlots || [];
  const { v, set, errors, setErrors } = useForm<any>({ saleId: saleId || '', address: '', date: todayYmd(), time: slots[0] || '', install: 'No', staffId: '', remarks: '' });
  const sale = v.saleId ? DB.find('sales', v.saleId) : null; const cust = sale ? Q.customer(sale.customerId) : null;
  const pick = (id: string) => { const s = DB.find('sales', id); const c = s ? Q.customer(s.customerId) : null; set({ saleId: id, address: c?.address || '', install: s && ['Air Conditioner', 'Washing Machine', 'LED TV', 'Dishwasher', 'Water Purifier'].includes(Q.product(s.productId)?.category) ? 'Yes' : 'No', staffId: '' }); };
  React.useEffect(() => { if (saleId) pick(saleId); }, []);
  const drivers = sale ? Q.staffOf(sale.branch, ['delivery_staff']) : [];
  const submit = () => {
    const e: Record<string, string> = {};
    if (!v.saleId) e.saleId = 'Choose a sale'; if (!v.address.trim()) e.address = 'Enter the delivery address';
    if (!v.date || v.date < todayYmd()) e.date = 'Choose today or a future date';
    setErrors(e); if (Object.keys(e).length) return;
    if (tryRun(ui, () => W.saveDelivery({ ...v, install: v.install === 'Yes' }), 'Delivery request sent to HO').ok) onClose();
  };
  return (
    <FormPage title="New Delivery Request" size="lg" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={submit}>Send Request</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Sale ID" required error={errors.saleId} className="sm:col-span-2" hint="Only confirmed sales without a delivery request are shown.">
          <Combo value={v.saleId} onChange={pick} placeholder="Search sale ID or customer..." disabled={!!saleId}
            options={eligible.map((s: any) => ({ value: s.id, label: `${s.id} — ${Q.customer(s.customerId)?.name}`, sub: `${Q.productName(s.productId)} · ${Q.branchName(s.branch)}` }))} /></Field>
        {sale && <div className="sm:col-span-2 rounded-xl bg-slate-50 p-4 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <span>Customer: <b>{cust?.name}</b></span><span>Mobile: <b>{cust?.mobile}</b></span><span>Product: <b>{Q.productFull(sale.productId)}</b></span><span>Quantity: <b>{sale.qty}</b></span><span className="sm:col-span-2">Serial: <b>{sale.serial}</b></span></div>}
        <Field label="Delivery Address" required error={errors.address} className="sm:col-span-2"><textarea className="input" value={v.address} onChange={e => set({ address: e.target.value })} /></Field>
        <Field label="Delivery Date" required error={errors.date}><input className="input" type="date" min={todayYmd()} value={v.date} onChange={e => set({ date: e.target.value })} /></Field>
        <Field label="Preferred Time"><Select value={v.time} onChange={x => set({ time: x })} options={slots} /></Field>
        <Field label="Installation Required"><Seg value={v.install} onChange={x => set({ install: x })} options={['No', 'Yes']} /></Field>
        <Field label="Delivery Staff" hint="You can leave this empty. HO can assign later."><Combo value={v.staffId} onChange={x => set({ staffId: x })} options={drivers.map((d: any) => ({ value: d.id, label: d.name, sub: d.mobile }))} placeholder={sale ? 'Choose delivery staff...' : 'Choose a sale first'} disabled={!sale} /></Field>
        <Field label="Remarks" className="sm:col-span-2"><textarea className="input" value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>
    </FormPage>
  );
}
export function AssignForm({ id, onClose }: { id: string; onClose: () => void }) {
  const ui = useUI(); const r = DB.find('delivery_requests', id);
  const [staff, setStaff] = useState(r.staffId || '');
  return (
    <Modal title="Assign Delivery Staff" size="sm" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => tryRun(ui, () => W.assignDelivery(id, staff), 'Delivery assigned').ok && onClose()}>Assign</button></>}>
      <Field label="Delivery Staff" required><Combo value={staff} onChange={setStaff} options={Q.staffOf(r.branch, ['delivery_staff']).map((d: any) => ({ value: d.id, label: d.name, sub: d.mobile }))} /></Field>
    </Modal>
  );
}

/* ===== Delivery completion (delivery staff) ===== */
export function CompleteDeliveryForm({ id, onClose }: { id: string; onClose: () => void }) {
  const ui = useUI(); const r = DB.find('delivery_requests', id);
  const { v, set } = useForm<any>({ notes: '', proof: '', confirmedBy: r.customerName, confirmed: false, signature: '' });
  const fileRef = useRef<HTMLInputElement>(null);
  const cv = useRef<HTMLCanvasElement>(null); const drawing = useRef(false);
  const pos = (e: any) => { const b = cv.current!.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return [(t.clientX - b.left) * (cv.current!.width / b.width), (t.clientY - b.top) * (cv.current!.height / b.height)]; };
  const start = (e: any) => { drawing.current = true; const c = cv.current!.getContext('2d')!; const [x, y] = pos(e); c.beginPath(); c.moveTo(x, y); };
  const move = (e: any) => { if (!drawing.current) return; e.preventDefault(); const c = cv.current!.getContext('2d')!; c.lineWidth = 2.2; c.lineCap = 'round'; c.strokeStyle = '#0f172a'; const [x, y] = pos(e); c.lineTo(x, y); c.stroke(); };
  const end = () => { if (drawing.current) { drawing.current = false; set({ signature: cv.current!.toDataURL('image/png') }); } };
  const clear = () => { cv.current!.getContext('2d')!.clearRect(0, 0, 600, 200); set({ signature: '' }); };
  const photo = async (f?: File) => { if (!f) return; try { set({ proof: await resizeImage(f) }); } catch (e: any) { ui.toast(e.message, 'error'); } };
  const submit = () => { if (tryRun(ui, () => W.completeDelivery(id, v), 'Delivery completed. Thank you!').ok) onClose(); };
  return (
    <Modal title={`Complete Delivery · ${r.id}`} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-success" onClick={submit}>Mark as Delivered</button></>}>
      <div className="space-y-4">
        <Field label="Delivery Photo (proof)" required>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => photo(e.target.files?.[0])} />
          {v.proof ? <div className="relative inline-block"><img src={v.proof} className="h-40 rounded-xl border border-slate-200" alt="proof" /><button className="btn btn-ghost btn-sm absolute bottom-2 right-2" onClick={() => fileRef.current?.click()}>Change</button></div>
            : <button className="w-full border-2 border-dashed border-slate-300 rounded-xl py-8 flex flex-col items-center gap-2 text-slate-500 hover:border-brand-500 hover:text-brand-600 transition" onClick={() => fileRef.current?.click()}><Camera size={26} /><span className="text-sm font-semibold">Tap to take or upload a photo</span></button>}
        </Field>
        <Field label="Delivery Notes"><textarea className="input" value={v.notes} onChange={e => set({ notes: e.target.value })} placeholder="Installation done, demo given, etc." /></Field>
        <Field label="Customer Name (who received)" required><input className="input" value={v.confirmedBy} onChange={e => set({ confirmedBy: e.target.value })} /></Field>
        <Field label="Customer Signature (optional)">
          <canvas ref={cv} width={600} height={200} className="w-full h-28 border border-slate-200 rounded-xl bg-white touch-none" onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end} onTouchStart={start} onTouchMove={move} onTouchEnd={end} />
          <button className="text-xs text-brand-600 font-semibold mt-1" onClick={clear}>Clear signature</button></Field>
        <label className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100 cursor-pointer">
          <input type="checkbox" className="mt-1 size-4 accent-emerald-600" checked={v.confirmed} onChange={e => set({ confirmed: e.target.checked })} />
          <span className="text-sm font-medium">The customer has received the product in good condition and confirmed the delivery.</span></label>
        <p className="text-xs text-slate-500">Delivery time will be saved as now: {new Date().toLocaleString('en-IN')}</p>
      </div>
    </Modal>
  );
}

/* ===== Payments ===== */
export function PaymentForm({ id, onClose }: { id: string; onClose: () => void }) {
  const ui = useUI(); const p = DB.find('payments', id); const bal = p.total - p.paid;
  const { v, set, errors, setErrors } = useForm<any>({ amount: String(bal), mode: 'Cash', ref: '', date: todayYmd() });
  const submit = () => {
    const e: Record<string, string> = {}; if (!(+v.amount > 0) || +v.amount > bal) e.amount = `Enter an amount up to ${money(bal)}`;
    if (v.mode !== 'Cash' && !v.ref.trim()) e.ref = 'Enter the transaction reference';
    setErrors(e); if (Object.keys(e).length) return;
    if (tryRun(ui, () => W.addPayment(id, { ...v, amount: +v.amount }), 'Payment recorded').ok) onClose();
  };
  return (
    <Modal title={`Record Payment · ${p.saleId}`} size="sm" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={submit}>Save Payment</button></>}>
      <div className="rounded-xl bg-slate-50 p-3 text-sm mb-4">Pending balance: <b>{money(bal)}</b> of {money(p.total)}</div>
      <div className="space-y-4">
        <Field label="Amount Received" required error={errors.amount}><input className="input" type="number" value={v.amount} onChange={e => set({ amount: e.target.value })} /></Field>
        <Field label="Payment Mode"><Select value={v.mode} onChange={x => set({ mode: x })} options={Q.settings().paymentModes} /></Field>
        <Field label="Transaction Reference" error={errors.ref}><input className="input" value={v.ref} onChange={e => set({ ref: e.target.value })} disabled={v.mode === 'Cash'} /></Field>
        <Field label="Payment Date"><input className="input" type="date" max={todayYmd()} value={v.date} onChange={e => set({ date: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
