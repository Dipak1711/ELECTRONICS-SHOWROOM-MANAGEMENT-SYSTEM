import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Boxes, CheckCheck, Clock, IndianRupee, Layers, PackageCheck, PackageSearch, Plus, ShoppingCart, Tag, Truck, TrendingUp, Wallet, Warehouse, ClipboardList, Eye } from 'lucide-react';
import { Badge, EmptyState, StatCard, Tabs } from '../components/ui';
import { GroupBars, HBars, SalesArea } from '../components/charts';
import { Person } from '../components/common';
import { useActions } from '../components/actions';
import { useAuth, inScope } from '../lib/auth';
import { useVisible } from '../lib/hooks';
import { DB, Q } from '../lib/store';
import { RangeKey, fmtDate, inRange, money, num, rangeFor, ymd, ago, fmtDateTime } from '../lib/utils';
import { stockBadge } from '../components/common';

function Section({ title, action, children, className = '' }: any) {
  return <div className={'card p-5 ' + className}><div className="flex items-center justify-between mb-4"><h3 className="font-bold">{title}</h3>{action}</div>{children}</div>;
}
const Link = ({ to, children }: any) => { const go = useNavigate(); return <button className="text-sm font-semibold text-brand-600 flex items-center gap-1 hover:gap-2 transition-all" onClick={() => go(to)}>{children}<ArrowRight size={14} /></button>; };

export default function Dashboard() {
  const { user, scope, isHO } = useAuth();
  if (user.role === 'delivery_staff') return <DeliveryDash />;
  return <MainDash />;
}

function MainDash() {
  const { user, scope, isHO, setBranchFilter } = useAuth(); const go = useNavigate(); const A = useActions();
  const [rk, setRk] = useState<RangeKey>('month'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const range = rangeFor(rk, from, to);
  const limit = Q.settings().general?.lowStockLimit ?? 2;
  const sales = useVisible('sales'); const reqs = useVisible('sale_requests'); const lps = useVisible('low_price_requests'); const dls = useVisible('delivery_requests'); const pays = useVisible('payments');
  const stock = inScope(DB.all('stock'), scope);
  const prods = DB.all('products');
  const sum = (a: any[], k = 'total') => a.reduce((s, x) => s + (+x[k] || 0), 0);
  const today = rangeFor('today'), month = rangeFor('month');
  const sToday = sales.filter(s => inRange(s.date, today)), sMonth = sales.filter(s => inRange(s.date, month)), sRange = sales.filter(s => inRange(s.date, range));
  const pendSale = reqs.filter(r => r.status === 'Pending HO Approval'), pendLP = lps.filter(r => r.status === 'Pending'), pendDL = dls.filter(r => r.status === 'Pending');
  const totalStock = sum(stock, 'qty'); const nlcIds = new Set(prods.filter(p => p.nlc).map(p => p.id));
  const nlcStock = stock.filter(s => nlcIds.has(s.productId)).reduce((a, s) => a + s.qty, 0);
  const isBranchView = scope !== 'ALL';
  // chart data: one point per day (or per month day) inside the range
  const days: { label: string; value: number }[] = [];
  const d0 = new Date(range[0]); const dEnd = new Date(Math.min(+range[1], Date.now()));
  if (rk === 'custom' && !from) d0.setTime(Math.max(+d0, +new Date(Date.now() - 60 * 86400000)));
  for (let d = new Date(d0); d <= dEnd && days.length < 92; d.setDate(d.getDate() + 1)) {
    const k = ymd(d); days.push({ label: `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`, value: sRange.filter(s => ymd(new Date(s.date)) === k).reduce((a, s) => a + s.total, 0) });
  }
  const branches = Q.branches();
  const branchStats = branches.map((b: any) => {
    const bs = DB.all('sales').filter(s => s.branch === b.id && inRange(s.date, range)); const all = DB.all('sales').filter(s => s.branch === b.id);
    return { b, count: bs.length, amount: sum(bs), pending: DB.all('sale_requests').filter(r => r.branch === b.id && r.status === 'Pending HO Approval').length + DB.all('low_price_requests').filter(r => r.branch === b.id && r.status === 'Pending').length + DB.all('delivery_requests').filter(r => r.branch === b.id && r.status === 'Pending').length,
      stock: sum(DB.all('stock').filter(s => s.branch === b.id), 'qty'), pdl: DB.all('delivery_requests').filter(r => r.branch === b.id && ['Pending', 'Approved', 'Assigned', 'Out for Delivery'].includes(r.status)).length, all: sum(all), avgDisc: bs.length ? sum(bs, 'discount') / Math.max(1, sum(bs)) * 100 : 0 };
  });
  const top: Record<string, number> = {}; sRange.forEach(s => { top[s.productId] = (top[s.productId] || 0) + s.qty; });
  const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, v]) => ({ label: Q.productName(id), value: v }));
  const low = stock.filter(s => s.qty <= limit).sort((a, b) => a.qty - b.qty).slice(0, 7);
  const recentReq = reqs.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const recentDl = dls.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const pend = [...pendSale.map(r => ({ ...r, t: 'sale', amt: r.total })), ...pendLP.map(r => ({ ...r, t: 'lp', amt: r.requestedPrice })), ...pendDL.map(r => ({ ...r, t: 'dl', amt: 0 }))].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const rangeTabs = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom']];
  const view = (p: any) => p.t === 'sale' ? A.viewSale(p.id) : p.t === 'lp' ? A.viewLP(p.id) : A.viewDelivery(p.id);
  const unpaid = sum(pays.filter(p => p.paid < p.total), 'total') - sum(pays.filter(p => p.paid < p.total), 'paid');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">{isBranchView ? `${Q.branchName(scope)} Dashboard` : 'Head Office Dashboard'}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{isHO && isBranchView ? 'Viewing one branch. Use the branch menu at the top to switch.' : `Welcome back, ${user.name.split(' ')[0]}. Here is how the business is doing.`}</p></div>
        {isBranchView && <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => A.newSale()}><Plus size={16} />New Sale Request</button>
          <button className="btn btn-ghost" onClick={() => A.newLP()}><Tag size={16} />Low Price Request</button>
          <button className="btn btn-ghost" onClick={() => A.newDelivery()}><Truck size={16} />Delivery Request</button>
          <button className="btn btn-ghost" onClick={() => go('/stock')}><Warehouse size={16} />View Stock</button>
          <button className="btn btn-ghost" onClick={() => go('/pricelist')}><ClipboardList size={16} />Price List</button></div>}
      </div>

      <div className="flex flex-wrap items-center gap-3 no-print">
        <Tabs value={rk} onChange={k => setRk(k as RangeKey)} tabs={rangeTabs.map(([k, l]) => ({ key: k, label: l }))} />
        {rk === 'custom' && <div className="flex items-center gap-2"><input type="date" className="input !w-40" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /><span className="text-slate-400">to</span><input type="date" className="input !w-40" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></div>}
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard label="Total Sales Today" value={money(sum(sToday))} sub={`${sToday.length} sale(s)`} icon={IndianRupee} tone="blue" />
        <StatCard label="Monthly Sales" value={money(sum(sMonth))} sub={`${sMonth.length} sale(s) this month`} icon={TrendingUp} tone="green" />
        <StatCard label="Total Sales Amount" value={money(sum(sRange))} sub={`${sRange.length} sale(s) in selected dates`} icon={Wallet} tone="violet" />
        <StatCard label={isBranchView ? 'Pending Sale Requests' : 'Pending Sale Approvals'} value={pendSale.length} icon={ShoppingCart} tone="amber" onClick={() => go(isHO ? '/approvals' : '/sales')} />
        <StatCard label="Pending Low Price Requests" value={pendLP.length} icon={Tag} tone="amber" onClick={() => go(isHO ? '/approvals' : '/lowprice')} />
        <StatCard label="Pending Delivery Requests" value={pendDL.length} icon={Truck} tone="amber" onClick={() => go(isHO ? '/approvals' : '/deliveries')} />
        {isHO && !isBranchView && <StatCard label="Total Products" value={num(prods.length)} icon={PackageSearch} tone="slate" onClick={() => go('/products')} />}
        <StatCard label={isBranchView ? 'Available Stock' : 'Total Stock'} value={num(totalStock)} sub="pieces" icon={Boxes} tone="blue" onClick={() => go('/stock')} />
        {isHO && <StatCard label="NLC Stock" value={num(nlcStock)} icon={Layers} tone="violet" />}
        <StatCard label={isBranchView ? 'Stock Without NLC' : 'Available Stock Without NLC'} value={num(totalStock - nlcStock)} icon={PackageCheck} tone="green" />
        {isBranchView && <StatCard label="Pending Payments" value={money(unpaid)} icon={Clock} tone="red" onClick={() => go('/payments')} />}
      </div>

      {isHO && !isBranchView && <div className="grid md:grid-cols-2 gap-4">
        {branchStats.map(({ b, count, amount, pending, stock: st, pdl }) => (
          <div key={b.id} className="card p-5 cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition" onClick={() => { setBranchFilter(b.id); }}>
            <div className="flex items-center justify-between mb-4"><div><p className="font-bold text-lg">{b.name}</p><p className="text-xs text-slate-500">{b.type}</p></div><span className="text-sm font-semibold text-brand-600 flex items-center gap-1">Open dashboard<ArrowRight size={14} /></span></div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
              {[['Total Sales', count], ['Sales Amount', money(amount)], ['Pending Requests', pending], ['Available Stock', st], ['Pending Deliveries', pdl]].map(([l, v]) => <div key={l as string} className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] text-slate-500 font-semibold">{l}</p><p className="font-bold mt-0.5">{v}</p></div>)}</div>
          </div>))}
      </div>}

      <div className="grid xl:grid-cols-3 gap-4">
        <Section title="Sales Overview" className="xl:col-span-2">{days.length ? <SalesArea data={days} /> : <EmptyState title="No dates selected" />}</Section>
        {isBranchView ? <Section title="Top Selling Products">{topList.length ? <HBars data={topList} valueFmt={v => v + ' sold'} /> : <EmptyState title="No sales in this period" />}</Section>
          : <Section title="Branch-wise Sales"><GroupBars data={branchStats.map(x => ({ label: x.b.name, 'Sales Amount': x.amount }))} keys={['Sales Amount']} /></Section>}
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <Section title="Pending Approvals" action={isHO && <Link to="/approvals">Open Approval Center</Link>}>
          {pend.length === 0 ? <EmptyState icon={CheckCheck} title="Nothing waiting" message="All requests have been handled." /> :
            <div className="divide-y divide-slate-100">{pend.map(p => (
              <button key={p.id} onClick={() => view(p)} className="w-full text-left py-3 flex items-center gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg">
                <span className={'size-9 rounded-lg grid place-items-center shrink-0 ' + (p.t === 'sale' ? 'bg-brand-50 text-brand-600' : p.t === 'lp' ? 'bg-amber-50 text-amber-600' : 'bg-violet-50 text-violet-600')}>{p.t === 'sale' ? <ShoppingCart size={17} /> : p.t === 'lp' ? <Tag size={17} /> : <Truck size={17} />}</span>
                <span className="flex-1 min-w-0"><span className="block text-sm font-semibold truncate">{p.id} · {p.customerName}</span><span className="block text-xs text-slate-500 truncate">{Q.productName(p.productId)} · {Q.branchName(p.branch)} · {ago(p.createdAt)}</span></span>
                {p.amt > 0 && <b className="text-sm">{money(p.amt)}</b>}</button>))}</div>}
        </Section>
        <Section title="Recent Sale Requests" action={<Link to="/sales">View all</Link>}>
          {recentReq.length === 0 ? <EmptyState title="No sale requests yet" /> : <div className="divide-y divide-slate-100">{recentReq.map(r => (
            <button key={r.id} onClick={() => A.viewSale(r.id)} className="w-full text-left py-3 flex items-center gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg">
              <span className="flex-1 min-w-0"><span className="block text-sm font-semibold truncate">{r.customerName}</span><span className="block text-xs text-slate-500 truncate">{r.id} · {Q.productName(r.productId)}{!isBranchView && ' · ' + Q.branchName(r.branch)}</span></span>
              <span className="text-right"><b className="text-sm block">{money(r.total)}</b><Badge status={r.status} /></span></button>))}</div>}
        </Section>
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <Section title="Recent Deliveries" action={<Link to="/deliveries">View all</Link>}>
          {recentDl.length === 0 ? <EmptyState title="No deliveries yet" /> : <div className="space-y-3">{recentDl.map(d => (
            <button key={d.id} onClick={() => A.viewDelivery(d.id)} className="w-full text-left flex items-center gap-3"><span className="flex-1 min-w-0"><span className="block text-sm font-semibold truncate">{d.customerName}</span><span className="block text-xs text-slate-500 truncate">{Q.productName(d.productId)} · {fmtDate(d.date)}</span></span><Badge status={d.status} /></button>))}</div>}
        </Section>
        <Section title="Low Stock Alerts" action={<Link to="/stock">View stock</Link>}>
          {low.length === 0 ? <EmptyState icon={PackageCheck} title="Stock looks healthy" /> : <div className="space-y-3">{low.map(s => (
            <div key={s.id} className="flex items-center gap-3"><AlertTriangle size={16} className={s.qty === 0 ? 'text-red-500' : 'text-amber-500'} /><span className="flex-1 min-w-0"><span className="block text-sm font-semibold truncate">{Q.productName(s.productId)}</span>{!isBranchView && <span className="block text-xs text-slate-500">{Q.branchName(s.branch)}</span>}</span><Badge status={stockBadge(s.qty)}>{s.qty} left</Badge></div>))}</div>}
        </Section>
        {isBranchView ? <Section title="Current Price List" action={<Link to="/pricelist">View all</Link>}>
          <div className="space-y-3">{DB.all('price_list').slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 6).map(p => (
            <div key={p.id} className="flex items-center justify-between gap-3 text-sm"><span className="truncate font-semibold">{Q.productName(p.productId)}</span><b>{money(p.price)}</b></div>))}</div>
        </Section> : <Section title="Top Selling Products">{topList.length ? <HBars data={topList} valueFmt={v => v + ' sold'} /> : <EmptyState title="No sales in this period" />}</Section>}
      </div>

      {!isBranchView && <Section title="Branch Performance">
        <div className="overflow-x-auto"><table className="rt w-full"><thead><tr>{['Branch', 'Sales (selected dates)', 'Sales Amount', 'Pending Requests', 'Stock', 'Open Deliveries'].map(h => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{branchStats.map(x => <tr key={x.b.id}><td data-label="Branch" className="td font-bold">{x.b.name}</td><td data-label="Sales" className="td">{x.count}</td><td data-label="Amount" className="td font-semibold">{money(x.amount)}</td><td data-label="Pending" className="td">{x.pending}</td><td data-label="Stock" className="td">{x.stock}</td><td data-label="Deliveries" className="td">{x.pdl}</td></tr>)}</tbody></table></div>
      </Section>}
    </div>
  );
}

function DeliveryDash() {
  const { user } = useAuth(); const go = useNavigate(); const A = useActions();
  const mine = DB.all('delivery_requests').filter((d: any) => d.staffId === user.id);
  const todayStr = ymd(new Date());
  const act = mine.filter(d => ['Assigned', 'Out for Delivery'].includes(d.status)).sort((a, b) => a.date.localeCompare(b.date));
  const doneToday = mine.filter(d => d.status === 'Delivered' && ymd(new Date(d.deliveredAt)) === todayStr).length;
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Hello, {user.name.split(' ')[0]}</h1><p className="text-sm text-slate-500">Your delivery work at a glance.</p></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="To Deliver" value={mine.filter(d => d.status === 'Assigned').length} icon={Truck} tone="violet" />
        <StatCard label="Out for Delivery" value={mine.filter(d => d.status === 'Out for Delivery').length} icon={PackageCheck} tone="amber" />
        <StatCard label="Delivered Today" value={doneToday} icon={CheckCheck} tone="green" />
        <StatCard label="Total Delivered" value={mine.filter(d => d.status === 'Delivered').length} icon={Boxes} tone="blue" />
      </div>
      <Section title="Next Deliveries" action={<Link to="/mydeliveries">Open My Deliveries</Link>}>
        {act.length === 0 ? <EmptyState icon={Truck} title="No deliveries right now" message="New deliveries assigned to you will show here." /> :
          <div className="divide-y divide-slate-100">{act.slice(0, 6).map(d => (
            <button key={d.id} onClick={() => A.viewDelivery(d.id)} className="w-full text-left py-3 flex items-center gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg">
              <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{d.customerName}</span><span className="block text-xs text-slate-500 truncate">{Q.productName(d.productId)} · {fmtDate(d.date)} · {d.time}</span></span><Badge status={d.status} /></button>))}</div>}
      </Section>
    </div>
  );
}
