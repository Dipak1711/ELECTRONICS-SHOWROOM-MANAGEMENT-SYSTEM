import React, { useState } from 'react';
import { Check, Eye, Pencil, Plus, ShoppingCart, Trash2, Truck, X, Send } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconBtn, PageHeader, Tabs } from '../components/ui';
import { Person, ProductCell } from '../components/common';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { useAuth } from '../lib/auth';
import { useVisible, byDateDesc } from '../lib/hooks';
import { DB, Q } from '../lib/store';
import { canApprove } from '../lib/workflow';
import { fmtDate, money } from '../lib/utils';

export default function Sales() {
  const A = useActions(); const { scope, user } = useAuth();
  const all = useVisible('sale_requests').sort(byDateDesc());
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [staff, setStaff] = useState('');
  const tabs = [['all', 'All'], ['Draft', 'Draft'], ['Pending HO Approval', 'Pending Approval'], ['Approved', 'Approved'], ['Confirmed', 'Confirmed'], ['Rejected', 'Rejected']];
  const rows = all.filter(r => (tab === 'all' || r.status === tab) && (!staff || r.staffId === staff) && matches(q, r.id, r.customerName, r.mobile, Q.productName(r.productId), r.saleId));
  const staffOpts = Array.from(new Set(all.map(r => r.staffId))).map(id => ({ value: id, label: Q.userName(id) }));
  return (
    <>
      <PageHeader title="Sale Requests" subtitle="Create a request, get HO approval, then confirm the sale." actions={<button className="btn btn-primary" onClick={() => A.newSale()}><Plus size={17} />New Sale Request</button>} />
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={tabs.map(([k, l]) => ({ key: k, label: l, count: k === 'all' ? all.length : all.filter(r => r.status === k).length }))} />} q={q} setQ={setQ} placeholder="Search by ID, customer, mobile or product"><Filter value={staff} onChange={setStaff} options={staffOpts} all="All staff" /></Toolbar>
      <DataTable rows={rows} onRowClick={r => A.viewSale(r.id)} empty={<EmptyState icon={ShoppingCart} title="No sale requests found" message="Create a new sale request to get started." action={<button className="btn btn-primary" onClick={() => A.newSale()}><Plus size={16} />New Sale Request</button>} />}
        cols={[
          { h: 'Request', cell: r => <Person name={r.id} sub={fmtDate(r.createdAt)} /> },
          { h: 'Branch', hide: scope !== 'ALL', cell: r => Q.branchName(r.branch) },
          { h: 'Customer', cell: r => <Person name={r.customerName} sub={r.mobile} /> },
          { h: 'Product', cell: r => <ProductCell pid={r.productId} /> },
          { h: 'Qty', cell: r => r.qty },
          { h: 'Amount', cell: r => <Person name={money(r.total)} sub={r.discountAmt ? `Discount ${money(r.discountAmt)}` : ''} /> },
          { h: 'Staff', cell: r => Q.userName(r.staffId) },
          { h: 'Status', cell: r => <Badge status={r.status} /> },
          { h: 'Actions', cls: 'text-right', cell: r => (
            <div className="flex justify-end gap-0.5">
              <IconBtn icon={Eye} tip="View" onClick={() => A.viewSale(r.id)} />
              {r.status === 'Pending HO Approval' && canApprove(r) && <><IconBtn icon={Check} tip="Approve" tone="green" onClick={() => A.approveSale(r.id)} /><IconBtn icon={X} tip="Reject" tone="red" onClick={() => A.rejectSale(r.id)} /></>}
              {r.status === 'Draft' && <><IconBtn icon={Send} tip="Send for approval" tone="blue" onClick={() => A.submitDraft(r.id)} /><IconBtn icon={Pencil} tip="Edit" onClick={() => A.editSale(r.id)} /></>}
              {r.status === 'Rejected' && <IconBtn icon={Pencil} tip="Edit and resubmit" onClick={() => A.editSale(r.id)} />}
              {['Draft', 'Rejected'].includes(r.status) && <IconBtn icon={Trash2} tip="Delete" onClick={() => A.deleteDraft(r.id)} />}
              {r.status === 'Approved' && <IconBtn icon={ShoppingCart} tip="Confirm sale" tone="green" onClick={() => A.confirmSale(r.id)} />}
              {r.status === 'Confirmed' && !DB.all('delivery_requests').some((d: any) => d.saleId === r.saleId && d.status !== 'Rejected') && <IconBtn icon={Truck} tip="Request delivery" tone="blue" onClick={() => A.newDelivery(r.saleId)} />}
            </div>) }
        ]} />
    </>
  );
}
