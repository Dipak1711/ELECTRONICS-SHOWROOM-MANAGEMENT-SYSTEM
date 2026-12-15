import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Check, Search, CalendarDays, Zap, Package, ListChecks, Users, AlertTriangle, ArrowRight, Boxes, CheckCheck, Clock, IndianRupee, Layers, PackageCheck, PackageSearch, Plus, ShoppingCart, Tag, Truck, TrendingUp, Wallet, Warehouse, ClipboardList, Eye } from 'lucide-react';
import { Badge, EmptyState, StatCard, Sticker, Tabs } from '../components/ui';
import { Donut, DONUT_COLORS, HBars, SalesArea, Spark } from '../components/charts';
import { Person, ProductThumb, ProductArt } from '../components/common';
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
  const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, v]) => ({ id, label: Q.productName(id), value: v }));
  const low = stock.filter(s => s.qty <= limit).sort((a, b) => a.qty - b.qty).slice(0, 7);
  const recentReq = reqs.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const recentDl = dls.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const pend = [...pendSale.map(r => ({ ...r, t: 'sale', amt: r.total })), ...pendLP.map(r => ({ ...r, t: 'lp', amt: r.requestedPrice })), ...pendDL.map(r => ({ ...r, t: 'dl', amt: 0 }))].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const rangeTabs = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom']];
  const view = (p: any) => p.t === 'sale' ? A.viewSale(p.id) : p.t === 'lp' ? A.viewLP(p.id) : A.viewDelivery(p.id);
  const unpaid = sum(pays.filter(p => p.paid < p.total), 'total') - sum(pays.filter(p => p.paid < p.total), 'paid');

  // trends (compared with the period just before) and sparkline values
  const trend = (cur: number, prev: number) => prev ? Math.round((cur - prev) / prev * 100) : null;
  const shift = (r: any[]) => { const len = +r[1] - +r[0]; return [new Date(+r[0] - len - 1), new Date(+r[0] - 1)] as any; };
  const tTrend = trend(sum(sToday), sum(sales.filter(s => inRange(s.date, rangeFor('yesterday')))));
  const mTrend = trend(sum(sMonth), sum(sales.filter(s => inRange(s.date, shift(month)))));
  const rTrend = trend(sum(sRange), sum(sales.filter(s => inRange(s.date, shift(range)))));
  const spark = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 86400000); const k = ymd(d); return sales.filter(s => ymd(new Date(s.date)) === k).reduce((a, s) => a + s.total, 0); });
  const catMap: Record<string, number> = {}; stock.forEach(st => { const c = prods.find(p => p.id === st.productId)?.category || 'Other'; catMap[c] = (catMap[c] || 0) + st.qty; });
  const catSorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const catData = [...catSorted.slice(0, 4), ['Others', catSorted.slice(4).reduce((a, x) => a + x[1], 0)] as [string, number]].filter(x => x[1] > 0).map(([name, value]) => ({ name, value }));
  const unpaidCount = pays.filter(p => p.paid < p.total).length;
  const lowAll = stock.filter(s => s.qty <= limit).length;
  const logs = DB.all('activity_logs').filter(l => scope === 'ALL' || l.branch === scope || !l.branch).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  const pendingItems: [string, number, any, string, string][] = [
    ['Sale Approvals', pendSale.length, ShoppingCart, 'bg-blue-50 text-blue-600', isHO ? '/approvals' : '/sales'],
    ['Low Price Requests', pendLP.length, Tag, 'bg-orange-50 text-orange-600', isHO ? '/approvals' : '/lowprice'],
    ['Delivery Requests', pendDL.length, Truck, 'bg-violet-50 text-violet-600', isHO ? '/approvals' : '/deliveries'],
    ['Pending Payments', unpaidCount, Wallet, 'bg-emerald-50 text-emerald-600', '/payments'],
    ['Low Stock Items', lowAll, AlertTriangle, 'bg-rose-50 text-rose-600', '/stock']];
  const Trend = ({ v }: { v: number | null }) => v === null ? <span className="text-xs text-slate-400 font-semibold">—</span> : <span className={'text-xs font-bold flex items-center gap-0.5 ' + (v >= 0 ? 'text-emerald-600' : 'text-red-500')}>{v >= 0 ? '↑' : '↓'} {Math.abs(v)}%</span>;
  const BigCard = ({ label, value, icon: I, tone, caption, onClick }: any) => (
    <div onClick={onClick} className={'rounded-2xl p-4 bg-gradient-to-br to-white ring-1 shadow-sm min-w-0 transition ' + tone[0] + (onClick ? ' cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : '')}>
      <div className="flex items-center gap-2 min-w-0"><span className={'size-8 rounded-lg grid place-items-center shrink-0 ' + tone[1]}><I size={16} /></span><p className="text-sm font-semibold text-slate-600 truncate">{label}</p></div>
      <p className="text-2xl font-bold tracking-tight text-slate-900 mt-2.5 truncate">{value}</p>
      <p className="text-xs text-slate-500 mt-1 truncate">{caption}</p>
    </div>);
  const today_ = new Date();
  const QUICK: any[] = [['New Sale Request', ShoppingCart, 'bg-blue-50/80 text-blue-500', () => A.newSale()], ['Low Price Request', Tag, 'bg-emerald-50/80 text-emerald-500', () => A.newLP()], ['Delivery Request', Truck, 'bg-violet-50/80 text-violet-500', () => A.newDelivery()],
    ['View Stock', Package, 'bg-orange-50/80 text-orange-500', () => go('/stock')], ['View Price List', ListChecks, 'bg-teal-50/80 text-teal-500', () => go('/pricelist')], ['Add Customer', Users, 'bg-indigo-50/80 text-indigo-500', () => go('/customers')]];

  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        <div className="rounded-2xl p-5 bg-gradient-to-r from-brand-50 via-sky-50 to-indigo-100 border border-white shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5"><div className="relative w-32 h-20 hidden md:block shrink-0"><Sticker e="📺" size={62} rotate={-8} className="absolute left-0 top-2" /><Sticker e="❄️" size={50} rotate={10} className="absolute left-16 top-0" /><Sticker e="🧺" size={44} rotate={-6} className="absolute left-[72px] top-[38px]" /></div><div><h1 className="text-3xl font-extrabold tracking-tight text-brand-900">{isBranchView ? `${Q.branchName(scope)} Dashboard` : 'Shree Electronics'}</h1>
            <p className="font-semibold text-slate-700 mt-1">{isHO && !isBranchView ? 'Head Office · Smart Showroom Management' : `Welcome back, ${user.name.split(' ')[0]} · Better Sales, Better Service`}</p></div></div>
          <div className="flex flex-wrap items-center gap-3 no-print">
            <Tabs value={rk} onChange={k => setRk(k as RangeKey)} tabs={rangeTabs.map(([k, l]) => ({ key: k, label: l }))} />
            {rk === 'custom' && <div className="flex items-center gap-2"><input type="date" className="input !w-36" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /><span className="text-slate-400">to</span><input type="date" className="input !w-36" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></div>}
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4"><span className="size-12 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><CalendarDays size={24} /></span>
          <div><p className="text-sm font-semibold text-brand-600">Today's Date</p><p className="text-xl font-extrabold">{today_.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p><p className="text-sm text-slate-500">{today_.toLocaleDateString('en-GB', { weekday: 'long' })}</p></div></div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <BigCard label="Sales Today" value={money(sum(sToday))} icon={IndianRupee} tone={['from-emerald-50 ring-emerald-100', 'bg-emerald-100 text-emerald-600']} caption={`${sToday.length} sale(s)`} />
        <BigCard label="Monthly Sales" value={money(sum(sMonth))} icon={TrendingUp} tone={['from-amber-50 ring-amber-100', 'bg-amber-100 text-amber-600']} caption={`${sMonth.length} sale(s)`} />
        <BigCard label="Total Sales" value={money(sum(sRange))} icon={Wallet} tone={['from-violet-50 ring-violet-100', 'bg-violet-100 text-violet-600']} caption={`${sRange.length} sale(s)`} />
        <BigCard label={isBranchView ? 'Stock Available' : 'Total Stock'} value={num(totalStock) + ' pcs'} icon={Boxes} tone={['from-sky-50 ring-sky-100', 'bg-sky-100 text-sky-600']} caption={`${num(nlcStock)} NLC · ${num(totalStock - nlcStock)} other`} onClick={() => go('/stock')} />
        <BigCard label="Approvals" value={pendSale.length + pendLP.length + pendDL.length} icon={CheckCheck} tone={['from-orange-50 ring-orange-100', 'bg-orange-100 text-orange-600']} caption="Waiting for approval" onClick={() => go(isHO ? '/approvals' : '/sales')} />
        <BigCard label="Payments Due" value={money(unpaid)} icon={Clock} tone={['from-rose-50 ring-rose-100', 'bg-rose-100 text-rose-600']} caption={`${unpaidCount} bill(s) unpaid`} onClick={() => go('/payments')} />
      </div>

      <div className="card p-4 no-print">
        <div className="flex items-center justify-between mb-3"><h3 className="font-bold flex items-center gap-2"><Sticker e="🏬" size={34} rotate={-6} />Shop by category</h3><Link to="/stock">View stock</Link></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">{catSorted.map(([c, q]) => (
          <button key={c} onClick={() => go('/stock')} className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 hover:ring-brand-500 hover:bg-white hover:shadow-md transition p-3 flex flex-col items-center gap-1.5 text-center"><span className="size-14 rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm grid place-items-center"><ProductArt category={c} size={46} /></span><b className="text-[13px] leading-tight">{c}</b><span className="text-xs text-slate-500">{q} pcs</span></button>))}</div>
      </div>

      <div className="grid xl:grid-cols-[1.5fr_1.1fr_1fr] gap-4">
        <Section title="Sales Overview">{days.length ? <SalesArea data={days} /> : <EmptyState title="No dates selected" />}</Section>
        <Section title="Stock by Category" action={<Link to="/stock">View stock</Link>}>
          {catData.length ? <div className="flex items-center gap-4 flex-wrap justify-center"><Donut data={catData} center={num(totalStock)} sub="Total Pieces" />
            <div className="space-y-2.5 text-sm flex-1 min-w-[140px]">{catData.map((c, i) => <div key={c.name} className="flex items-center gap-2"><span className="size-2.5 rounded-full shrink-0" style={{ background: DONUT_COLORS[i] }} /><span className="flex-1 truncate">{c.name}</span><b>{Math.round(c.value / Math.max(totalStock, 1) * 100)}%</b></div>)}</div></div> : <EmptyState title="No stock yet" />}
        </Section>
        <Section title="Top Selling Products" action={<Link to="/sales">View all</Link>}>{topList.length ? <div className="space-y-3">{topList.map((t, i) => (
          <div key={t.id} className="flex items-center gap-3"><ProductThumb p={Q.product(t.id)} size={42} /><div className="flex-1 min-w-0"><div className="flex justify-between gap-2 text-sm"><b className="truncate">{t.label}</b><span className="text-slate-500 shrink-0">{t.value} sold</span></div><div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-indigo-500" style={{ width: Math.round(t.value / Math.max(1, topList[0].value) * 100) + '%' }} /></div></div></div>))}</div> : <EmptyState title="No sales in this period" />}</Section>
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <Section title="Recent Activities" action={isHO && <Link to="/activity">View All</Link>}>
          {logs.length === 0 ? <EmptyState title="No activity yet" /> : <div className="space-y-3">{logs.map(l => (
            <div key={l.id} className="flex items-center gap-3"><span className="size-9 rounded-full bg-brand-50 text-brand-600 grid place-items-center shrink-0"><Zap size={16} /></span>
              <span className="min-w-0"><span className="block text-sm font-bold truncate">{l.action}</span><span className="block text-xs text-slate-500 truncate">{l.userName} · {l.module} · {ago(l.at)}</span></span></div>))}</div>}
        </Section>
        <Section title="Pending Items" action={<Link to={isHO ? '/approvals' : '/sales'}>View All</Link>}>
          <div className="divide-y divide-slate-100">{pendingItems.map(([l, n, I, t, to]) => (
            <button key={l} onClick={() => go(to)} className="w-full flex items-center gap-3 py-2 hover:bg-slate-50 -mx-2 px-2 rounded-lg text-left"><span className={'size-8 rounded-lg grid place-items-center ' + t}><I size={16} /></span><span className="flex-1 text-sm font-medium">{l}</span><span className={'min-w-7 text-center rounded-full px-2 py-0.5 text-xs font-bold ' + t}>{n}</span></button>))}</div>
        </Section>
        <Section title="Quick Actions">
          <div className="grid grid-cols-3 gap-2.5">{QUICK.map(([l, I, t, fn]) => (
            <button key={l} onClick={fn} className={'rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 text-center min-h-[84px] transition hover:-translate-y-0.5 hover:shadow-md ' + t}><I size={26} strokeWidth={1.8} /><span className="text-[12px] font-bold leading-tight text-ink">{l}</span></button>))}</div>
        </Section>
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
  const [q, setQ] = useState('');
  const mine = DB.all('delivery_requests').filter((d: any) => d.staffId === user.id);
  const todayStr = ymd(new Date());
  const wk = rangeFor('week'); const len = +wk[1] - +wk[0]; const prevWk: any = [new Date(+wk[0] - len - 1), new Date(+wk[0] - 1)];
  const todayList = mine.filter(d => d.date === todayStr || ymd(new Date(d.date)) === todayStr);
  const delivered = mine.filter(d => d.status === 'Delivered');
  const pending = mine.filter(d => d.status === 'Assigned');
  const outFor = mine.filter(d => d.status === 'Out for Delivery');
  const thisWeek = mine.filter(d => inRange(d.date, wk)), lastWeek = mine.filter(d => inRange(d.date, prevWk));
  const delThis = delivered.filter(d => inRange(d.deliveredAt || d.date, wk)).length, delLast = delivered.filter(d => inRange(d.deliveredAt || d.date, prevWk)).length;
  const pct = (c: number, p: number) => p ? Math.round((c - p) / p * 100) : 0;
  const Chip = ({ v }: { v: number }) => <span className={'inline-flex items-center gap-1 text-xs font-bold rounded-md px-2 py-0.5 ' + (v >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600')}>{v >= 0 ? '↑' : '↓'} {Math.abs(v)}%</span>;
  const base = pending.length + outFor.length ? [...outFor, ...pending] : mine.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const needle = q.trim().toLowerCase();
  const list = base.filter(d => !needle || [d.id, d.customerName, Q.productName(d.productId), d.status].join(' ').toLowerCase().includes(needle)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const Card = ({ label, value, icon: I, tint, ring, color, foot }: any) => (
    <div className={'rounded-2xl border shadow-md shadow-blue-900/5 p-4 bg-gradient-to-br ' + tint + ' ' + ring}>
      <div className="flex items-start gap-4"><span className={'size-12 rounded-full grid place-items-center shrink-0 shadow-sm ' + color}><I size={24} /></span>
        <div><p className="text-sm font-semibold text-slate-700">{label}</p><p className="text-3xl font-extrabold leading-tight">{value}</p></div></div>
      <div className="mt-2 h-6 flex items-center">{foot}</div>
    </div>);
  const steps: [string, number][] = [['Assigned', pending.length], ['Out for Delivery', outFor.length], ['Delivered', delivered.length]];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight text-[#0b1230]">Welcome Back, {user.name.split(' ')[0]}!</h1><p className="text-base text-slate-700 mt-0.5">Your Delivery Dashboard</p></div>
        <div className="relative w-full sm:w-80"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full h-11 rounded-full bg-blue-50/80 border border-blue-100 pl-10 pr-4 text-sm outline-none focus:bg-white focus:ring-4 focus:ring-brand-100" placeholder="Search my deliveries..." value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card label="Today Deliveries" value={todayList.length} icon={Truck} tint="from-blue-50 to-sky-100/60" ring="border-blue-200" color="bg-blue-100 text-blue-600" foot={<Chip v={0} />} />
        <Card label="Completed" value={delivered.length} icon={CheckCheck} tint="from-emerald-50 to-teal-100/60" ring="border-emerald-200" color="bg-emerald-100 text-emerald-600" foot={<Chip v={pct(delThis, delLast)} />} />
        <Card label="Pending" value={pending.length + outFor.length} icon={Clock} tint="from-orange-50 to-amber-100/70" ring="border-orange-200" color="bg-orange-100 text-orange-500" foot={<button className="text-xs font-bold text-brand-600" onClick={() => go('/mydeliveries')}>View All →</button>} />
        <Card label="This Week" value={thisWeek.length} icon={CalendarDays} tint="from-violet-50 to-indigo-100/60" ring="border-violet-200" color="bg-violet-100 text-violet-600" foot={<Chip v={pct(thisWeek.length, lastWeek.length)} />} />
      </div>
      <div className="grid xl:grid-cols-[1.75fr_1fr] gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="text-lg font-extrabold">My Assigned Deliveries</h3><Link to="/mydeliveries">View All</Link></div>
          {list.length === 0 ? <EmptyState icon={Truck} title="No deliveries right now" message="New deliveries assigned to you will show here." /> :
            <div className="overflow-x-auto"><table className="rt w-full"><thead><tr className="bg-slate-50/80">{['ID', 'Customer', 'Product', 'Date', 'Status'].map(h => <th key={h} className="th !text-slate-800 !normal-case !text-sm">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{list.map(d => (
                <tr key={d.id} onClick={() => A.viewDelivery(d.id)} className="cursor-pointer hover:bg-slate-50"><td data-label="ID" className="td !text-sm">{d.id}</td><td data-label="Customer" className="td !text-sm font-medium">{d.customerName}</td><td data-label="Product" className="td !text-sm">{Q.productName(d.productId)}</td><td data-label="Date" className="td !text-sm">{fmtDate(d.date)}</td><td data-label="Status" className="td"><span className={'inline-block rounded-full px-3 py-1 text-xs font-semibold ' + (d.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : d.status === 'Out for Delivery' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700')}>{d.status === 'Assigned' ? 'Pending' : d.status}</span></td></tr>))}</tbody></table></div>}
        </div>
        <div className="relative rounded-2xl overflow-hidden min-h-[240px] p-5 bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 border border-white shadow-md shadow-blue-900/5">
          <span className="absolute -right-8 -top-10 size-36 rounded-full bg-white/60" /><span className="absolute -left-6 bottom-0 size-28 rounded-full bg-white/50" />
          <div className="relative grid grid-cols-[auto_1fr] items-center gap-3 h-full">
            <div className="relative w-[170px] h-[200px] shrink-0">
              <span className="rounded-3xl bg-white border-[5px] border-white shadow-xl shadow-blue-900/20 grid place-items-center select-none ring-1 ring-slate-200/70 absolute left-0 top-6 size-[104px] text-[62px] -rotate-6">🚚</span>
              <span className="rounded-3xl bg-white border-[5px] border-white shadow-xl shadow-blue-900/20 grid place-items-center select-none ring-1 ring-slate-200/70 absolute left-[88px] top-0 size-16 text-[36px] rotate-12">📦</span>
              <span className="rounded-3xl bg-white border-[5px] border-white shadow-xl shadow-blue-900/20 grid place-items-center select-none ring-1 ring-slate-200/70 absolute left-[96px] top-[84px] size-[72px] text-[42px] rotate-6">😄</span>
              <span className="rounded-3xl bg-white border-[5px] border-white shadow-xl shadow-blue-900/20 grid place-items-center select-none ring-1 ring-slate-200/70 absolute left-[6px] top-[132px] size-16 text-[34px] rotate-12">🎁</span>
              <span className="rounded-3xl bg-white border-[5px] border-white shadow-xl shadow-blue-900/20 grid place-items-center select-none ring-1 ring-slate-200/70 absolute left-[92px] top-[160px] size-12 text-[26px] -rotate-12">⭐</span>
            </div>
            <div className="flex flex-col items-center text-center gap-4">
              <h3 className="text-xl font-extrabold leading-snug text-[#0b1a4a]">Deliver Happiness<br />to Every Customer</h3>
              <span className="size-12 rounded-full bg-teal-600 text-white grid place-items-center shadow-lg ring-4 ring-white"><Check size={24} strokeWidth={3} /></span>
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold text-brand-700 shadow-sm ring-1 ring-slate-200">{pending.length + outFor.length} to deliver now</span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid xl:grid-cols-[1.75fr_1fr] gap-4">
        <div className="card p-5">
          <h3 className="text-lg font-extrabold mb-4">Delivery Status Overview</h3>
          <div className="flex items-start justify-between px-6 relative">
            <div className="absolute left-[17%] right-[17%] top-5 h-0.5 rounded bg-gradient-to-r from-teal-600 to-sky-300" />
            {steps.map(([l, n]) => <div key={l} className="relative z-10 flex flex-col items-center gap-2 w-1/3"><span className="size-10 rounded-full bg-teal-600 text-white grid place-items-center shadow-md"><Check size={20} /></span><span className="text-sm font-bold" title={n + ' delivery(s)'}>{l}</span></div>)}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="text-lg font-extrabold mb-4">Quick Links</h3>
          <div className="grid grid-cols-2 gap-3"><button className="btn btn-primary !h-11 !rounded-lg !text-sm" onClick={() => go('/mydeliveries')}>Update Delivery</button><button className="btn btn-ghost !h-11 !rounded-lg !text-sm !border-2 !border-brand-200 !text-brand-700 !bg-blue-50/50" onClick={() => go('/history')}>View History</button></div>
        </div>
      </div>
    </div>
  );
}
