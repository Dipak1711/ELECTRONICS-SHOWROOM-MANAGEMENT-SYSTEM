import { useNavigate } from 'react-router-dom';
import React, { createContext, useContext, useState, useCallback } from 'react';
import { Check, X, Pencil, Send, Trash2, Truck, Phone, ShoppingCart, MessageSquare, Image as ImageIcon, UserPlus, Play, PackageCheck, BadgeIndianRupee, ReceiptText } from 'lucide-react';
import { Badge, Drawer, EmptyState, Row, Timeline, useUI } from './ui';
import { AssignForm, CompleteDeliveryForm, ConfirmSaleForm, PaymentForm, PriceDecisionForm, tryRun } from './forms';
import { useAuth } from '../lib/auth';
import { DB, Q } from '../lib/store';
import { fmtDate, fmtDateTime, money, cn } from '../lib/utils';
import * as W from '../lib/workflow';

interface A {
  viewSale: (id: string) => void; viewLP: (id: string) => void; viewDelivery: (id: string) => void; viewPayment: (id: string) => void;
  newSale: (preset?: any) => void; editSale: (id: string) => void; newLP: () => void; newDelivery: (saleId?: string) => void;
  approveSale: (id: string) => void; rejectSale: (id: string) => void; confirmSale: (id: string) => void; submitDraft: (id: string) => void; deleteDraft: (id: string) => void;
  lpApprove: (id: string) => void; lpReject: (id: string) => void; lpCounter: (id: string) => void; lpAccept: (id: string) => void; lpDecline: (id: string) => void;
  delLP: (id: string) => void; delDL: (id: string) => void;
  dlApprove: (id: string) => void; dlReject: (id: string) => void; dlAssign: (id: string) => void; dlStart: (id: string) => void; dlComplete: (id: string) => void; pay: (id: string) => void;
}
const Ctx = createContext<A>(null as any);
export const useActions = () => useContext(Ctx);

const hx = (rec: any) => (rec.history || []).slice().map((h: any) => ({ action: h.action, byName: Q.userName(h.by), when: fmtDateTime(h.at), note: h.note }));

export function ActionsProvider({ children }: { children: React.ReactNode }) {
  const ui = useUI(); const { user } = useAuth(); const nav = useNavigate();
  const [drawer, setDrawer] = useState<{ kind: string; id: string } | null>(null);
  const [modal, setModal] = useState<React.ReactNode>(null);
  const close = () => setModal(null);
  const M = (n: React.ReactNode) => setModal(n);

  const decide = async (kind: 'sale' | 'dl', id: string, approve: boolean) => {
    const rec = DB.find(kind === 'sale' ? 'sale_requests' : 'delivery_requests', id);
    const r = await ui.confirm({ title: approve ? 'Approve this request?' : 'Reject this request?', message: `${id} · ${rec.customerName}`, confirmText: approve ? 'Approve' : 'Reject', tone: approve ? 'success' : 'danger', input: { label: approve ? 'Remarks (optional)' : 'Reason for rejecting', required: !approve } });
    if (r.ok) tryRun(ui, () => kind === 'sale' ? W.decideSale(id, approve, r.text) : W.decideDelivery(id, approve, r.text), approve ? 'Approved' : 'Rejected');
  };
  const lpDecide = async (id: string) => {
    const r = await ui.confirm({ title: 'Reject this price request?', message: id, confirmText: 'Reject', tone: 'danger', input: { label: 'Reason for rejecting', required: true } });
    if (r.ok) tryRun(ui, () => W.decideLowPrice(id, 'reject', 0, r.text), 'Request rejected');
  };
  const A: A = {
    viewSale: id => setDrawer({ kind: 'sale', id }), viewLP: id => setDrawer({ kind: 'lp', id }), viewDelivery: id => setDrawer({ kind: 'dl', id }), viewPayment: id => setDrawer({ kind: 'pay', id }),
    newSale: preset => { setDrawer(null); nav('/sales/new', { state: { preset } }); }, editSale: id => { setDrawer(null); nav(`/sales/${id}/edit`); }, newLP: () => { setDrawer(null); nav('/lowprice/new'); }, newDelivery: sid => { setDrawer(null); nav('/deliveries/new' + (sid ? `?sale=${sid}` : '')); },
    approveSale: id => decide('sale', id, true), rejectSale: id => decide('sale', id, false), confirmSale: id => M(<ConfirmSaleForm id={id} onClose={close} />),
    submitDraft: async id => { const r = await ui.confirm({ title: 'Send for HO approval?', message: 'The Head Office will review this request.', confirmText: 'Send' }); if (r.ok) tryRun(ui, () => W.submitDraft(id), 'Sent to HO for approval'); },
    deleteDraft: async id => { const r = await ui.confirm({ title: 'Delete this sale request?', message: id, confirmText: 'Delete', tone: 'danger' }); if (r.ok) { W.deleteDraft(id); setDrawer(null); ui.toast('Request deleted'); } },
    lpApprove: id => M(<PriceDecisionForm id={id} mode="approve" onClose={close} />), lpCounter: id => M(<PriceDecisionForm id={id} mode="counter" onClose={close} />), lpReject: lpDecide,
    lpAccept: async id => { const r = await ui.confirm({ title: 'Accept the counter price?', confirmText: 'Accept', tone: 'success' }); if (r.ok) tryRun(ui, () => W.answerCounter(id, true), 'Counter price accepted'); },
    lpDecline: async id => { const r = await ui.confirm({ title: 'Decline the counter price?', confirmText: 'Decline', tone: 'danger' }); if (r.ok) tryRun(ui, () => W.answerCounter(id, false), 'Counter price declined'); },
    delLP: async id => { const r = await ui.confirm({ title: 'Delete this low price request?', message: id + ' will be removed permanently.', confirmText: 'Delete', tone: 'danger' }); if (r.ok) tryRun(ui, () => W.deleteLowPrice(id), 'Request deleted'); },
    delDL: async id => { const r = await ui.confirm({ title: 'Delete this delivery request?', message: id + ' will be removed permanently.', confirmText: 'Delete', tone: 'danger' }); if (r.ok) tryRun(ui, () => W.deleteDelivery(id), 'Delivery request deleted'); },
    dlApprove: id => decide('dl', id, true), dlReject: id => decide('dl', id, false), dlAssign: id => M(<AssignForm id={id} onClose={close} />),
    dlStart: async id => { const r = await ui.confirm({ title: 'Start this delivery?', message: 'The status will change to Out for Delivery.', confirmText: 'Start Delivery' }); if (r.ok) tryRun(ui, () => W.startDelivery(id), 'Delivery started'); },
    dlComplete: id => M(<CompleteDeliveryForm id={id} onClose={close} />), pay: id => M(<PaymentForm id={id} onClose={close} />)
  };
  const closeD = useCallback(() => setDrawer(null), []);
  return (
    <Ctx.Provider value={A}>
      {children}
      {drawer?.kind === 'sale' && <SaleDrawer id={drawer.id} onClose={closeD} />}
      {drawer?.kind === 'lp' && <LPDrawer id={drawer.id} onClose={closeD} />}
      {drawer?.kind === 'dl' && <DLDrawer id={drawer.id} onClose={closeD} />}
      {drawer?.kind === 'pay' && <PayDrawer id={drawer.id} onClose={closeD} />}
      {modal}
    </Ctx.Provider>
  );
}

const Denied = ({ onClose }: { onClose: () => void }) => <Drawer title="No access" onClose={onClose}><EmptyState title="You cannot open this record" message="It belongs to another branch." /></Drawer>;
const useOwn = () => { const { user, isHO } = useAuth(); return (rec: any) => isHO || rec.branch === user.branch; };
const Btn = ({ icon: I, children, cls = 'btn-ghost', onClick, href }: any) => href ? <a href={href} className={cn('btn', cls)}><I size={16} />{children}</a> : <button className={cn('btn', cls)} onClick={onClick}><I size={16} />{children}</button>;

function SaleDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const A = useActions(); const own = useOwn(); const { user, isHO } = useAuth();
  const r = DB.find('sale_requests', id);
  if (!r || !own(r)) return <Denied onClose={onClose} />;
  const sale = r.saleId ? DB.find('sales', r.saleId) : null; const hasDl = sale && DB.all('delivery_requests').some((d: any) => d.saleId === sale.id && d.status !== 'Rejected');
  const lp = r.lowPriceId ? DB.find('low_price_requests', r.lowPriceId) : null;
  const mine = r.createdBy === user.id || user.role === 'branch_manager' || isHO;
  return (
    <Drawer title={r.id} subtitle={<span className="flex items-center gap-2"><Badge status={r.status} />{Q.branchName(r.branch)}</span>} onClose={onClose}
      footer={<>
        {r.status === 'Pending HO Approval' && W.canApprove(r) && <><Btn icon={Check} cls="btn-success" onClick={() => A.approveSale(id)}>Approve</Btn><Btn icon={X} cls="btn-danger" onClick={() => A.rejectSale(id)}>Reject</Btn></>}
        {r.status === 'Draft' && mine && <><Btn icon={Send} cls="btn-primary" onClick={() => A.submitDraft(id)}>Submit</Btn><Btn icon={Pencil} onClick={() => { onClose(); A.editSale(id); }}>Edit</Btn><Btn icon={Trash2} cls="btn-ghost text-red-600" onClick={() => A.deleteDraft(id)}>Delete</Btn></>}
        {r.status === 'Rejected' && mine && <Btn icon={Pencil} cls="btn-primary" onClick={() => { onClose(); A.editSale(id); }}>Edit and Resubmit</Btn>}
        {r.status === 'Approved' && <Btn icon={ShoppingCart} cls="btn-success" onClick={() => A.confirmSale(id)}>Confirm Sale</Btn>}
        {r.status === 'Confirmed' && !hasDl && <Btn icon={Truck} cls="btn-primary" onClick={() => A.newDelivery(r.saleId)}>Request Delivery</Btn>}
        {r.status === 'Confirmed' && sale && <Btn icon={BadgeIndianRupee} onClick={() => A.viewPayment(sale.paymentId)}>Payment</Btn>}
      </>}>
      <div className="space-y-5">
        {r.saleId && <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-sm font-semibold text-emerald-800">Sale ID: {r.saleId}</div>}
        {r.hoRemarks && <div className="rounded-xl bg-slate-50 p-3 text-sm flex gap-2"><MessageSquare size={16} className="mt-0.5 text-slate-400 shrink-0" /><span><b>HO remarks:</b> {r.hoRemarks}</span></div>}
        <section><h4 className="font-bold mb-1">Customer</h4>
          <Row label="Name">{r.customerName}</Row><Row label="Mobile"><a className="text-brand-600" href={`tel:${r.mobile}`}>{r.mobile}</a></Row>{r.altMobile && <Row label="Alternate">{r.altMobile}</Row>}<Row label="Address">{r.address}</Row></section>
        <section><h4 className="font-bold mb-1">Product & Price</h4>
          <Row label="Product">{Q.productFull(r.productId)}</Row><Row label="Quantity">{r.qty}</Row>{r.serial && <Row label="Serial No.">{r.serial}</Row>}
          <Row label="MRP">{money(r.mrp)}</Row><Row label="Current selling price">{money(r.listPrice)}</Row><Row label="Minimum price">{money(r.minPrice)}</Row>
          <Row label="Requested price (each)">{money(r.requestedPrice)}</Row><Row label="Discount">{money(r.discountAmt)} ({r.discountPct}%)</Row><Row label="Final amount"><span className="text-brand-700 text-base">{money(r.total)}</span></Row>
          {lp && <Row label="Low price approval">{lp.id} · {money(lp.approvedPrice)}</Row>}</section>
        <section><h4 className="font-bold mb-1">Other Details</h4>
          <Row label="Payment mode">{r.payMode}</Row><Row label="Exchange">{r.exchange ? r.exchangeDetails : 'No'}</Row><Row label="Sales staff">{Q.userName(r.staffId)}</Row><Row label="Requested by">{Q.userName(r.createdBy)} · {fmtDateTime(r.createdAt)}</Row>{r.remarks && <Row label="Remarks">{r.remarks}</Row>}</section>
        <section><h4 className="font-bold mb-3">History</h4><Timeline items={hx(r)} /></section>
      </div>
    </Drawer>
  );
}

function LPDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const A = useActions(); const own = useOwn(); const r = DB.find('low_price_requests', id);
  if (!r || !own(r)) return <Denied onClose={onClose} />;
  const { user } = useAuth();
  return (
    <Drawer title={r.id} subtitle={<span className="flex items-center gap-2"><Badge status={r.status} />{Q.branchName(r.branch)}</span>} onClose={onClose}
      footer={<>
        {r.status === 'Pending' && W.canApprove(r) && <><Btn icon={Check} cls="btn-success" onClick={() => A.lpApprove(id)}>Approve</Btn><Btn icon={MessageSquare} cls="btn-soft" onClick={() => A.lpCounter(id)}>Counter Price</Btn><Btn icon={X} cls="btn-danger" onClick={() => A.lpReject(id)}>Reject</Btn></>}
        {r.status === 'Counter Offered' && user.role !== 'ho_admin' && <><Btn icon={Check} cls="btn-success" onClick={() => A.lpAccept(id)}>Accept {money(r.counterPrice)}</Btn><Btn icon={X} onClick={() => A.lpDecline(id)}>Decline</Btn></>}
        {r.status === 'Approved' && !r.usedBy && user.role !== 'ho_admin' && <Btn icon={ShoppingCart} cls="btn-primary" onClick={() => { onClose(); A.newSale(r); }}>Create Sale Request</Btn>}
      </>}>
      <div className="space-y-5">
        {r.status === 'Approved' && <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-sm font-semibold text-emerald-800">Approved price: {money(r.approvedPrice)}{r.usedBy ? ` · Used in ${r.usedBy}` : ' · Not used yet'}</div>}
        {r.status === 'Counter Offered' && <div className="rounded-xl bg-violet-50 border border-violet-100 p-3 text-sm font-semibold text-violet-800">HO counter price: {money(r.counterPrice)}</div>}
        {r.hoRemarks && <div className="rounded-xl bg-slate-50 p-3 text-sm"><b>HO remarks:</b> {r.hoRemarks}</div>}
        <section><Row label="Customer">{r.customerName}</Row><Row label="Mobile">{r.mobile}</Row><Row label="Product">{Q.productFull(r.productId)}</Row>
          <Row label="Current selling price">{money(r.currentPrice)}</Row><Row label="Minimum price">{money(r.minPrice)}</Row><Row label="Maximum discount">{money(r.maxDiscount)}</Row>
          <Row label="Requested price">{money(r.requestedPrice)}</Row><Row label="Customer expected price">{r.expectedPrice ? money(r.expectedPrice) : '-'}</Row><Row label="Competitor price">{r.competitorPrice ? money(r.competitorPrice) : '-'}</Row>
          <Row label="Reason">{r.reason}</Row><Row label="Staff">{Q.userName(r.staffId)}</Row>{r.remarks && <Row label="Remarks">{r.remarks}</Row>}</section>
        <section><h4 className="font-bold mb-3">History</h4><Timeline items={hx(r)} /></section>
      </div>
    </Drawer>
  );
}

function DLDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const A = useActions(); const own = useOwn(); const { user, isHO } = useAuth(); const r = DB.find('delivery_requests', id);
  if (!r || !(own(r) || r.staffId === user.id)) return <Denied onClose={onClose} />;
  const isDriver = user.role === 'delivery_staff';
  return (
    <Drawer title={r.id} subtitle={<span className="flex items-center gap-2"><Badge status={r.status} />{Q.branchName(r.branch)}</span>} onClose={onClose}
      footer={<>
        {r.status === 'Pending' && W.canApprove(r) && <><Btn icon={Check} cls="btn-success" onClick={() => A.dlApprove(id)}>Approve</Btn><Btn icon={X} cls="btn-danger" onClick={() => A.dlReject(id)}>Reject</Btn></>}
        {['Approved', 'Assigned'].includes(r.status) && !isDriver && <Btn icon={UserPlus} cls="btn-primary" onClick={() => A.dlAssign(id)}>{r.staffId ? 'Change Staff' : 'Assign Staff'}</Btn>}
        {isDriver && r.status === 'Assigned' && r.staffId === user.id && <Btn icon={Play} cls="btn-primary" onClick={() => A.dlStart(id)}>Start Delivery</Btn>}
        {isDriver && r.status === 'Out for Delivery' && r.staffId === user.id && <Btn icon={PackageCheck} cls="btn-success" onClick={() => A.dlComplete(id)}>Complete Delivery</Btn>}
        <Btn icon={Phone} href={`tel:${r.mobile}`}>Call Customer</Btn>
      </>}>
      <div className="space-y-5">
        <section><Row label="Sale ID">{r.saleId}</Row><Row label="Customer">{r.customerName}</Row><Row label="Mobile"><a className="text-brand-600" href={`tel:${r.mobile}`}>{r.mobile}</a></Row>
          <Row label="Product">{Q.productFull(r.productId)}</Row><Row label="Quantity">{r.qty}</Row><Row label="Serial No.">{r.serial}</Row><Row label="Address">{r.address}</Row>
          <Row label="Delivery date">{fmtDate(r.date)}</Row><Row label="Preferred time">{r.time}</Row><Row label="Installation">{r.install ? 'Required' : 'Not required'}</Row>
          <Row label="Delivery staff">{r.staffId ? Q.userName(r.staffId) : 'Not assigned'}</Row>{r.remarks && <Row label="Remarks">{r.remarks}</Row>}</section>
        {r.status === 'Delivered' && <section className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
          <h4 className="font-bold mb-2 text-emerald-800">Delivery Completed</h4>
          <Row label="Delivered on">{fmtDateTime(r.deliveredAt)}</Row><Row label="Received by">{r.confirmedBy}</Row>{r.notes && <Row label="Notes">{r.notes}</Row>}
          {r.proof ? <img src={r.proof} alt="Delivery proof" className="mt-3 rounded-xl border max-h-56" /> : <p className="text-xs text-slate-500 mt-2 flex items-center gap-1"><ImageIcon size={14} />No photo saved</p>}
          {r.signature && <img src={r.signature} alt="Signature" className="mt-3 h-16 bg-white rounded-lg border" />}</section>}
        <section><h4 className="font-bold mb-3">History</h4><Timeline items={hx(r)} /></section>
      </div>
    </Drawer>
  );
}

function PayDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const A = useActions(); const own = useOwn(); const p = DB.find('payments', id);
  if (!p || !own(p)) return <Denied onClose={onClose} />;
  const st = W.paymentStatus(p); const sale = DB.find('sales', p.saleId);
  return (
    <Drawer title={p.id} subtitle={<Badge status={st} />} onClose={onClose} footer={p.total - p.paid > 0 ? <Btn icon={ReceiptText} cls="btn-primary" onClick={() => A.pay(id)}>Record Payment</Btn> : undefined}>
      <section><Row label="Sale ID">{p.saleId}</Row><Row label="Customer">{Q.customer(p.customerId)?.name}</Row>{sale && <Row label="Product">{Q.productFull(sale.productId)}</Row>}<Row label="Total amount">{money(p.total)}</Row>
        <Row label="Paid">{money(p.paid)}</Row><Row label="Pending"><span className={p.total - p.paid > 0 ? 'text-red-600' : ''}>{money(p.total - p.paid)}</span></Row></section>
      <h4 className="font-bold mt-6 mb-3">Payments received</h4>
      {(p.entries || []).length === 0 ? <p className="text-sm text-slate-500">No payment received yet.</p> :
        <div className="space-y-2">{p.entries.map((e: any, i: number) => <div key={i} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm"><div><p className="font-semibold">{money(e.amount)} · {e.mode}</p><p className="text-xs text-slate-500">{fmtDate(e.at)}{e.ref ? ' · Ref ' + e.ref : ''}</p></div><span className="text-xs text-slate-500">{Q.userName(e.by)}</span></div>)}</div>}
    </Drawer>
  );
}
