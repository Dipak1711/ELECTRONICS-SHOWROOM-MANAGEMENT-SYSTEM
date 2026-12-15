import React from 'react';
import { Mail, MapPin, Phone, Briefcase, KeyRound } from 'lucide-react';
import { Field, PageHeader, useForm, useUI, Row } from '../components/ui';
import { useAuth, ROLE_LABEL } from '../lib/auth';
import { DB, Q, logActivity } from '../lib/store';

export default function Profile() {
  const { user } = useAuth(); const ui = useUI();
  const { v, set, errors, setErrors } = useForm<any>({ cur: '', pw: '', pw2: '' });
  const save = () => {
    const e: Record<string, string> = {};
    if (v.cur !== user.password) e.cur = 'Current password is not correct'; if (v.pw.length < 6) e.pw = 'At least 6 characters'; if (v.pw !== v.pw2) e.pw2 = 'Passwords do not match';
    setErrors(e); if (Object.keys(e).length) return;
    DB.update('users', user.id, { password: v.pw }); logActivity('Changed password', 'Profile'); ui.toast('Password changed'); set({ cur: '', pw: '', pw2: '' });
  };
  return (
    <>
      <PageHeader title="My Profile" />
      <div className="grid lg:grid-cols-2 gap-5 max-w-4xl">
        <div className="card p-6"><div className="flex items-center gap-4 mb-4"><span className="size-16 rounded-2xl bg-brand-600 text-white grid place-items-center text-2xl font-bold">{user.name.split(' ').map((x: string) => x[0]).slice(0, 2).join('')}</span><div><h3 className="font-bold text-lg">{user.name}</h3><p className="text-sm text-slate-500">{ROLE_LABEL[user.role]} · {user.empId}</p></div></div>
          <Row label="Branch">{Q.branchName(user.branch)}</Row><Row label="Mobile">{user.mobile}</Row><Row label="Email">{user.email}</Row><Row label="Username">{user.username}</Row></div>
        <div className="card p-6 space-y-4"><h3 className="font-bold flex items-center gap-2"><KeyRound size={18} />Change Password</h3>
          <Field label="Current Password" error={errors.cur}><input className="input" type="password" value={v.cur} onChange={e => set({ cur: e.target.value })} /></Field>
          <Field label="New Password" error={errors.pw}><input className="input" type="password" value={v.pw} onChange={e => set({ pw: e.target.value })} /></Field>
          <Field label="Repeat New Password" error={errors.pw2}><input className="input" type="password" value={v.pw2} onChange={e => set({ pw2: e.target.value })} /></Field>
          <button className="btn btn-primary" onClick={save}>Update Password</button></div>
      </div>
    </>
  );
}
