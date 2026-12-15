import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, ShieldCheck, Store, Truck, Users } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { Q } from '../lib/store';
import { Logo } from '../components/Layout';
import { ProductArt } from '../components/common';

const ACCOUNTS = [
  { u: 'admin', p: 'admin123', label: 'HO Admin', sub: 'Himatnagar', icon: ShieldCheck },
  { u: 'manager.hmt', p: 'manager123', label: 'Branch Manager', sub: 'Himatnagar', icon: Store },
  { u: 'staff.rns', p: 'staff123', label: 'Branch Staff', sub: 'Ranasan', icon: Users },
  { u: 'delivery.hmt', p: 'delivery123', label: 'Delivery Staff', sub: 'Himatnagar', icon: Truck }
];
export default function Login() {
  const { login } = useAuth(); const company = Q.settings().company || {};
  const [id, setId] = useState(''); const [pw, setPw] = useState(''); const [rm, setRm] = useState(true); const [show, setShow] = useState(false); const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!id.trim() || !pw) { setErr('Please enter your username and password.'); return; } setErr(login(id, pw, rm) || ''); };
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-ink via-slate-900 to-brand-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand-500/20 blur-3xl" /><div className="absolute -left-20 bottom-0 size-80 rounded-full bg-brand-600/20 blur-3xl" />
        <div className="flex items-center gap-3 relative"><Logo size={44} /><span className="text-xl font-bold">{company.name}</span></div>
        <div className="relative"><div className="relative h-44 mb-6"><span className="absolute left-0 top-10 rounded-3xl bg-white/95 shadow-2xl shadow-black/30 grid place-items-center" style={{ width: 110, height: 110, transform: 'rotate(-6deg)' }}><ProductArt category="LED TV" size={85} /></span><span className="absolute left-32 top-0 rounded-3xl bg-white/95 shadow-2xl shadow-black/30 grid place-items-center" style={{ width: 84, height: 84, transform: 'rotate(8deg)' }}><ProductArt category="Air Conditioner" size={65} /></span><span className="absolute left-48 top-[72px] rounded-3xl bg-white/95 shadow-2xl shadow-black/30 grid place-items-center" style={{ width: 96, height: 96, transform: 'rotate(-4deg)' }}><ProductArt category="Washing Machine" size={74} /></span><span className="absolute left-[220px] top-2 rounded-3xl bg-white/95 shadow-2xl shadow-black/30 grid place-items-center" style={{ width: 84, height: 84, transform: 'rotate(10deg)' }}><ProductArt category="Refrigerator" size={65} /></span><span className="absolute left-[300px] top-[88px] rounded-3xl bg-white/95 shadow-2xl shadow-black/30 grid place-items-center" style={{ width: 70, height: 70, transform: 'rotate(-10deg)' }}><ProductArt category="Water Purifier" size={54} /></span></div><h1 className="text-4xl font-bold leading-tight">Run every showroom<br />from one simple place.</h1>
          <p className="mt-4 text-slate-300 max-w-md">Sales, approvals, stock, deliveries and payments for Himatnagar and Ranasan — clear, fast and easy for everyone on the team.</p></div>
        <p className="text-sm text-slate-400 relative">{company.tagline}</p>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8"><Logo /><span className="text-lg font-bold">{company.name}</span></div>
          <h2 className="text-2xl font-bold">Welcome back</h2><p className="text-slate-500 text-sm mt-1 mb-6">Sign in to continue to your dashboard.</p>
          <form onSubmit={submit} className="card p-6 space-y-4">
            <div><label className="label">Email or Username</label><div className="relative"><User size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" autoFocus value={id} onChange={e => setId(e.target.value)} placeholder="Enter your username" autoComplete="username" /></div></div>
            <div><label className="label">Password</label><div className="relative"><Lock size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9 pr-10" type={show ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
              <button type="button" className="absolute right-3 top-2.5 text-slate-400 hover:text-ink" onClick={() => setShow(!show)} aria-label="Show password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer"><input type="checkbox" className="size-4 accent-brand-600" checked={rm} onChange={e => setRm(e.target.checked)} />Remember me</label>
            {err && <p className="text-sm text-red-600 font-medium bg-red-50 rounded-lg px-3 py-2">{err}</p>}
            <button className="btn btn-primary w-full h-11">Log in</button>
          </form>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-7 mb-3">Quick sign-in</p>
          <div className="grid grid-cols-2 gap-3">
            {ACCOUNTS.map(a => <button key={a.u} onClick={() => { setErr(login(a.u, a.p, rm) || ''); }} className="card p-3 text-left flex items-center gap-3 hover:border-brand-500 hover:shadow-md transition">
              <span className="size-9 rounded-lg bg-brand-50 text-brand-600 grid place-items-center"><a.icon size={18} /></span><span><span className="block text-sm font-bold leading-tight">{a.label}</span><span className="block text-[11px] text-slate-500">{a.sub}</span></span></button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
