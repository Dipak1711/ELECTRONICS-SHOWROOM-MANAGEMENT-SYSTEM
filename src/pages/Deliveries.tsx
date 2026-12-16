import React, { useState } from 'react';
import { Check, Eye, Plus, Trash2, Truck, UserPlus, X } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconBtn, PageHeader, Tabs } from '../components/ui';
import { Person, ProductCell } from '../components/common';
import { Toolbar, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { useAuth } from '../lib/auth';
import { useVisible, byDateDesc } from '../lib/hooks';
import { Q } from '../lib/store';
import { canApprove } from '../lib/workflow';
import { fmtDate } from '../lib/utils';

export default function Deliveries() {
  const A = useActions(); const { scope, isHO, user } = useAuth();
  const all = useVisible('delivery_requests').sort(byDateDesc());
  const [tab, setTab] = useState('all'); const [q, setQ] = useState('');
  const tabs = ['all', 'Pending', 'Approved', 'Assigned', 'Out for Delivery', 'Delivered', 'Rejected'];
  const rows = all.filter(r => (tab === 'all' || r.status === tab) && matches(q, r.id, r.saleId, r.customerName, r.mobile, Q.productName(r.productId)));
  const canAssign = isHO || user.role === 'branch_manager';
  return (
    <>
      <PageHeader title={isHO ? 'Delivery Management' : 'Delivery Requests'} subtitle="Only confirmed sales can be sent for delivery." actions={<button className="btn btn-primary" onClick={() => A.newDelivery()}><Plus size={17} />New Delivery Request</button>} />
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={tabs.map(k => ({ key: k, label: k === 'all' ? 'All' : k, count: k === 'all' ? all.length : all.filter(r => r.status === k).length }))} />} q={q} setQ={setQ} placeholder="Search by ID, sale, customer or product" />
      <DataTable defaultView="cards" rows={rows} onRowClick={r => A.viewDelivery(r.id)} empty={<EmptyState icon={Truck} title="No deliveries found" message="Confirm a sale first, then create a delivery request." />}
        cols={[
          { h: 'Delivery', cell: r => <Person name={r.id} sub={'Sale ' + r.saleId} /> },
          { h: 'Branch', hide: scope !== 'ALL', cell: r => Q.branchName(r.branch) },
          { h: 'Customer', cell: r => <Person name={r.customerName} sub={r.mobile} /> },
          { h: 'Product', cell: r => <ProductCell pid={r.productId} /> },
          { h: 'Delivery On', cell: r => <Person name={fmtDate(r.date)} sub={r.time} /> },
          { h: 'Delivery Staff', cell: r => r.staffId ? Q.userName(r.staffId) : <span className="text-slate-400">Not assigned</span> },
          { h: 'Status', cell: r => <Badge status={r.status} /> },
          { h: 'Actions', cls: 'text-right', cell: r => <div className="flex justify-end gap-0.5">
            <IconBtn icon={Eye} tip="View" onClick={() => A.viewDelivery(r.id)} />
            {r.status === 'Pending' && canApprove(r) && <><IconBtn icon={Check} tip="Approve" tone="green" onClick={() => A.dlApprove(r.id)} /><IconBtn icon={X} tip="Reject" tone="red" onClick={() => A.dlReject(r.id)} /></>}
            {['Approved', 'Assigned'].includes(r.status) && canAssign && <IconBtn icon={UserPlus} tip="Assign staff" tone="blue" onClick={() => A.dlAssign(r.id)} />}
            {['Pending', 'Rejected'].includes(r.status) && <IconBtn icon={Trash2} tip="Delete" onClick={() => A.delDL(r.id)} />}
          </div> }
        ]} />
    </>
  );
}
