import { createPortal } from 'react-dom';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { ArrowLeft, X, Check, AlertTriangle, Info, Search, ChevronDown, Inbox, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { cn, TONES } from '../lib/utils';

/* ---------- toast + confirm ---------- */
interface ConfirmOpts { title: string; message?: React.ReactNode; confirmText?: string; tone?: 'primary' | 'danger' | 'success'; input?: { label: string; required?: boolean; placeholder?: string; defaultValue?: string } }
interface UICtx { toast: (m: string, t?: 'success' | 'error' | 'info') => void; confirm: (o: ConfirmOpts) => Promise<{ ok: boolean; text: string }>; }
const Ctx = createContext<UICtx>(null as any);
export const useUI = () => useContext(Ctx);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<any[]>([]);
  const [dlg, setDlg] = useState<any>(null);
  const toast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800);
  }, []);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<{ ok: boolean; text: string }>(res => setDlg({ ...o, res, text: o.input?.defaultValue || '' })), []);
  useEffect(() => {
    const h = (e: any) => toast(e.detail.msg, e.detail.type);
    window.addEventListener('app-toast', h); return () => window.removeEventListener('app-toast', h);
  }, [toast]);
  const close = (ok: boolean) => {
    if (ok && dlg.input?.required && !dlg.text.trim()) { setDlg({ ...dlg, err: 'This is required.' }); return; }
    dlg.res({ ok, text: dlg.text }); setDlg(null);
  };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[min(92vw,360px)] no-print">
        {toasts.map(t => (
          <div key={t.id} className="anim-pop flex items-start gap-3 bg-white rounded-xl border border-slate-200 shadow-lg p-3.5">
            <span className={cn('mt-0.5 size-6 rounded-full grid place-items-center text-white shrink-0', t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-red-500' : 'bg-brand-600')}>
              {t.type === 'success' ? <Check size={14} /> : t.type === 'error' ? <AlertTriangle size={14} /> : <Info size={14} />}
            </span>
            <p className="text-sm font-medium leading-snug pt-0.5">{t.msg}</p>
          </div>
        ))}
      </div>
      {dlg && (
        <Modal title={dlg.title} onClose={() => close(false)} size="sm"
          footer={<><button className="btn btn-ghost" onClick={() => close(false)}>Cancel</button>
            <button className={cn('btn', dlg.tone === 'danger' ? 'btn-danger' : dlg.tone === 'success' ? 'btn-success' : 'btn-primary')} onClick={() => close(true)}>{dlg.confirmText || 'Yes, continue'}</button></>}>
          {dlg.message && <div className="text-sm text-slate-600 mb-3">{dlg.message}</div>}
          {dlg.input && <Field label={dlg.input.label} required={dlg.input.required} error={dlg.err}>
            <textarea className="input" autoFocus placeholder={dlg.input.placeholder} value={dlg.text} onChange={e => setDlg({ ...dlg, text: e.target.value, err: '' })} /></Field>}
        </Modal>
      )}
    </Ctx.Provider>
  );
}

/* ---------- modal & drawer ---------- */
export function Modal({ title, children, footer, onClose, size = 'md' }: { title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; onClose: () => void; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] anim-fade" onClick={onClose} />
      <div className={cn('relative anim-pop bg-white w-full rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[94vh]', w)}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-base">{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap justify-end gap-2 bg-slate-50/60 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
}
export function Drawer({ title, subtitle, children, footer, onClose }: { title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; onClose: () => void }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[85] no-print">
      <div className="absolute inset-0 bg-slate-900/40 anim-fade" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full sm:w-[520px] bg-white shadow-2xl anim-slide flex flex-col">
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
          <div><h3 className="font-bold text-lg">{title}</h3>{subtitle && <div className="text-sm text-slate-500 mt-0.5">{subtitle}</div>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap gap-2 bg-slate-50/60">{footer}</div>}
      </div>
    </div>
  );
}

/* Full-page form (used instead of a dialog box for add / edit screens) */
export function FormPage({ title, children, footer, onClose }: { title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; onClose: () => void; size?: string }) {
  return (
    <div className="form-page w-full flex flex-col min-h-[calc(100vh-8.5rem)]">
      <button className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-ink mb-2" onClick={onClose}><ArrowLeft size={16} />Back</button>
      <div className="card overflow-hidden flex-1 flex flex-col">
        <div className="px-6 py-3.5 border-b border-slate-100"><h1 className="text-lg font-bold tracking-tight">{title}</h1></div>
        <div className="p-5 flex-1">{children}</div>
        {footer && <div className="px-6 py-3 border-t border-slate-100 flex flex-wrap justify-end gap-2 bg-slate-50/70 sticky bottom-0">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- form pieces ---------- */
export function Field({ label, required, error, hint, children, className }: { label?: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
      {children}
      {hint && !error && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-600 mt-1 font-medium">{error}</p>}
    </div>
  );
}
type Opt = { value: string; label: string; sub?: string } | string;
const norm = (o: Opt) => (typeof o === 'string' ? { value: o, label: o } : o);
export function Select({ value, onChange, options, placeholder, disabled, className }: { value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string; disabled?: boolean; className?: string }) {
  return (
    <div className="relative">
      <select className={cn('input pr-10 appearance-none cursor-pointer', !value && placeholder !== undefined && 'text-slate-500', className)} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map(norm).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={17} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
    </div>
  );
}
export function Combo({ value, onChange, options, placeholder = 'Search and choose...', disabled }: { value: string; onChange: (v: string) => void; options: { value: string; label: string; sub?: string }[]; placeholder?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const cur = options.find(o => o.value === value);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return (s ? options.filter(o => (o.label + ' ' + (o.sub || '')).toLowerCase().includes(s)) : options).slice(0, 60); }, [q, options]);
  return (
    <div className="relative" ref={ref}>
      <div className={cn('input flex items-center gap-2 cursor-text', disabled && 'bg-slate-50 pointer-events-none')} onClick={() => setOpen(true)}>
        <Search size={15} className="text-slate-400 shrink-0" />
        <input className="flex-1 min-w-0 outline-none bg-transparent placeholder:text-slate-400" disabled={disabled}
          placeholder={cur ? cur.label : placeholder} value={open ? q : (cur ? cur.label : '')}
          onFocus={() => { setOpen(true); setQ(''); }} onChange={e => { setQ(e.target.value); setOpen(true); }} />
        {value && !disabled && <button type="button" className="text-slate-400 hover:text-slate-700" onMouseDown={e => { e.preventDefault(); onChange(''); setQ(''); }}><X size={14} /></button>}
        <ChevronDown size={15} className="text-slate-400 shrink-0" />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full max-h-64 overflow-auto bg-white border border-slate-200 rounded-xl shadow-xl anim-pop">
          {list.length === 0 && <div className="p-3 text-sm text-slate-500">Nothing found</div>}
          {list.map(o => (
            <button type="button" key={o.value} onClick={() => { onChange(o.value); setOpen(false); setQ(''); }}
              className={cn('w-full text-left px-3 py-2 hover:bg-brand-50 flex flex-col', o.value === value && 'bg-brand-50')}>
              <span className="text-sm font-medium">{o.label}</span>{o.sub && <span className="text-xs text-slate-500">{o.sub}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Seg({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: Opt[] }) {
  return (
    <div className="inline-flex p-1 bg-slate-100 rounded-xl">
      {options.map(norm).map(o => (
        <button type="button" key={o.value} onClick={() => onChange(o.value)} className={cn('px-4 h-8 text-sm font-semibold rounded-lg transition', value === o.value ? 'bg-white shadow text-brand-700' : 'text-slate-500 hover:text-ink')}>{o.label}</button>
      ))}
    </div>
  );
}
export function useForm<T extends Record<string, any>>(init: T | (() => T)) {
  const [v, setV] = useState<T>(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<T>) => { setV(p => ({ ...p, ...patch })); const k = Object.keys(patch); if (k.some(x => errors[x])) setErrors(e => { const n = { ...e }; k.forEach(x => delete n[x]); return n; }); };
  return { v, set, errors, setErrors, setV };
}

/* ---------- display bits ---------- */
const TONE_CLS: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-600', amber: 'bg-amber-50 text-amber-700 ring-amber-200', blue: 'bg-blue-50 text-blue-700 ring-blue-200', red: 'bg-red-50 text-red-700 ring-red-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200', violet: 'bg-violet-50 text-violet-700 ring-violet-200', cyan: 'bg-cyan-50 text-cyan-700 ring-cyan-200'
};
export const Badge = ({ status, tone, children }: { status?: string; tone?: string; children?: React.ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset ring-transparent whitespace-nowrap', TONE_CLS[tone || TONES[status || ''] || 'slate'])}>
    <span className="size-1.5 rounded-full bg-current opacity-70" />{children ?? status}
  </span>
);
/* Sticker: a fun emoji tile with a white border and shadow, used across the app */
export function Sticker({ e, size = 52, rotate = 0, className = '' }: { e: string; size?: number; rotate?: number; className?: string }) {
  return <span aria-hidden className={'rounded-2xl bg-white border-[3px] border-white shadow-lg shadow-blue-900/15 ring-1 ring-slate-200/70 grid place-items-center select-none shrink-0 ' + className} style={{ width: size, height: size, fontSize: size * 0.56, lineHeight: 1, transform: rotate ? `rotate(${rotate}deg)` : undefined }}>{e}</span>;
}
const PAGE_STICKERS: [RegExp, string][] = [[/low price/i, '🏷️'], [/price list/i, '📋'], [/sale/i, '🛒'], [/deliver/i, '🚚'], [/stock/i, '📦'], [/product/i, '📺'], [/customer/i, '😊'], [/payment/i, '💳'], [/staff|profile/i, '🧑‍💼'], [/branch/i, '🏬'], [/report/i, '📊'], [/approval/i, '✅'], [/notification/i, '🔔'], [/activity/i, '🕘'], [/setting/i, '⚙️']];
export function PageHeader({ title, subtitle, actions, sticker }: { title: string; subtitle?: string; actions?: React.ReactNode; sticker?: string }) {
  const em = sticker || (PAGE_STICKERS.find(([r]) => r.test(title)) || [0, '✨'])[1] as string;
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-3 no-print">
      <div className="flex items-center gap-3.5"><Sticker e={em} size={52} rotate={-6} className="hidden sm:grid" /><div><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}</div></div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}
export function EmptyState({ icon: Icon = Inbox, title, message, action }: { icon?: any; title: string; message?: string; action?: React.ReactNode }) {
  const em = /healthy|nothing waiting|all /i.test(title + ' ' + (message || '')) ? '🎉' : /deliver/i.test(title) ? '🚚' : /sale/i.test(title) ? '🛒' : /stock/i.test(title) ? '📦' : '📭';
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      <Sticker e={em} size={72} rotate={-6} className="mb-4" />
      <h4 className="font-bold">{title}</h4>{message && <p className="text-sm text-slate-500 mt-1 max-w-sm">{message}</p>}{action && <div className="mt-4">{action}</div>}
    </div>
  );
}
const TONE_ICON: Record<string, string> = { blue: 'bg-brand-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-600', violet: 'bg-violet-50 text-violet-600', slate: 'bg-slate-100 text-slate-600', cyan: 'bg-cyan-50 text-cyan-600' };
export function StatCard({ label, value, icon: Icon, tone = 'blue', sub, onClick }: { label: string; value: React.ReactNode; icon: any; tone?: string; sub?: React.ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cn('card p-4 flex items-start gap-3.5 transition', onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg')}>
      <div className={cn('size-11 rounded-xl grid place-items-center shrink-0', TONE_ICON[tone])}><Icon size={21} /></div>
      <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="text-xl font-bold mt-0.5 truncate">{value}</p>{sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}</div>
    </div>
  );
}
export function Tabs({ tabs, value, onChange }: { tabs: { key: string; label: string; count?: number }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto p-1 bg-slate-100/80 rounded-2xl max-w-full w-fit no-print">
      {tabs.map(t => (
        <button key={t.key} onClick={() => onChange(t.key)} className={cn('px-3.5 h-9 rounded-xl text-sm font-semibold whitespace-nowrap flex items-center gap-2 transition', value === t.key ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-ink')}>
          {t.label}{t.count !== undefined && <span className={cn('text-[11px] px-1.5 rounded-full min-w-5 text-center', value === t.key ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600')}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
export function SearchBox({ value, onChange, placeholder = 'Search...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="input pl-9" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
const STICKY_TH = 'md:sticky md:right-0 md:z-10 md:bg-slate-50 md:shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.15)]';
const STICKY_TD = 'md:sticky md:right-0 md:z-10 md:bg-white md:group-hover:bg-slate-50 md:shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.15)] md:whitespace-nowrap';
export interface Col<T = any> { h: string; cell: (r: T) => React.ReactNode; cls?: string; hide?: boolean }
type ViewMode = 'table' | 'cards';
const VIEW_KEY = () => 'showroom_view:' + (typeof window !== 'undefined' ? window.location.hash.split('?')[0] : '');
export function DataTable<T = any>({ cols, rows, empty, pageSize = 10, rowKey, onRowClick, defaultView = 'table', card }: { cols: Col<T>[]; rows: T[]; empty?: React.ReactNode; pageSize?: number; rowKey?: (r: T, i: number) => string; onRowClick?: (r: T) => void; defaultView?: ViewMode; card?: (r: T) => React.ReactNode }) {
  const [page, setPage] = useState(0);
  const [view, setViewState] = useState<ViewMode>(() => { try { const v = localStorage.getItem(VIEW_KEY()) as ViewMode; if (v === 'table' || v === 'cards') return v; } catch { /* ignore */ } return defaultView; });
  const setView = (v: ViewMode) => { setViewState(v); setPage(0); try { localStorage.setItem(VIEW_KEY(), v); } catch { /* ignore */ } };
  useEffect(() => { setPage(0); }, [rows.length]);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById('view-slot')); });
  const size = view === 'cards' ? 9 : pageSize;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages - 1);
  const vis = rows.slice(cur * size, cur * size + size);
  const c = cols.filter(x => !x.hide);
  if (!rows.length) return <div className="card">{empty || <EmptyState title="Nothing to show" message="No records match your search or filters." />}</div>;
  const click = (r: T) => onRowClick ? (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest('button,a,input,select,textarea')) onRowClick(r); } : undefined;
  /* a card is built automatically from the table columns: title, status, product, details, actions */
  const actionCol = c.find(x => x.h === 'Actions');
  const statusCol = c.find(x => x.h === 'Status' || x.h === 'Availability');
  const titleCol = c[0];
  const productCol = c.find(x => x.h === 'Product' && x !== titleCol);
  const rest = c.filter(x => x !== actionCol && x !== statusCol && x !== productCol && x !== titleCol);
  const Card = ({ r }: { r: T }) => (
    <div onClick={click(r)} className={cn('card p-4 flex flex-col gap-3 transition', onRowClick && 'cursor-pointer hover:shadow-lg hover:-translate-y-0.5 hover:border-brand-200')}>
      <div className="flex items-start justify-between gap-2"><div className="min-w-0 font-bold">{titleCol.cell(r)}</div>{statusCol && <div className="shrink-0">{statusCol.cell(r)}</div>}</div>
      {card ? card(r) : <>
        {productCol && <div className="rounded-xl bg-slate-50 ring-1 ring-slate-100 p-2.5 min-w-0">{productCol.cell(r)}</div>}
        {rest.length > 0 && <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">{rest.slice(0, 8).map((o, i) => <div key={i} className="min-w-0"><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{o.h}</dt><dd className="font-medium break-words">{o.cell(r)}</dd></div>)}</dl>}
      </>}
      {actionCol && <div className="flex justify-end pt-2 mt-auto border-t border-slate-100">{actionCol.cell(r)}</div>}
    </div>);
  const toggle = (
    <div className={cn('no-print', !slot && 'flex justify-end mb-2')}><div className="inline-flex p-1 rounded-xl bg-slate-100 gap-0.5 h-10 items-center">
      {([['table', 'Table', TableIcon], ['cards', 'Cards', LayoutGrid]] as any[]).map(([k, l, I]) => (
        <button key={k} onClick={() => setView(k)} className={cn('px-3 h-8 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition', view === k ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-ink')}><I size={14} />{l}</button>))}
    </div></div>);
  const Pager = () => (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm text-slate-600 no-print', view === 'table' ? 'border-t border-slate-100' : 'mt-3')}>
      <span>Showing <b>{cur * size + 1}–{Math.min(rows.length, cur * size + size)}</b> of <b>{rows.length}</b></span>
      {pages > 1 && <div className="flex items-center gap-1">
        <button className="btn btn-ghost btn-sm" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</button>
        {Array.from({ length: pages }, (_, i) => i).filter(i => i === 0 || i === pages - 1 || Math.abs(i - cur) <= 1).map((i, k, arr) => (
          <React.Fragment key={i}>
            {k > 0 && i - arr[k - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
            <button onClick={() => setPage(i)} className={cn('size-8 rounded-lg text-xs font-semibold transition', i === cur ? 'bg-brand-600 text-white' : 'hover:bg-slate-100')}>{i + 1}</button>
          </React.Fragment>
        ))}
        <button className="btn btn-ghost btn-sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button>
      </div>}
    </div>);
  return (
    <div>
      {slot ? createPortal(toggle, slot) : toggle}
      {view === 'cards' ? (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{vis.map((r, i) => <Card key={rowKey ? rowKey(r, i) : (r as any).id ?? i} r={r} />)}</div>
          <Pager />
        </>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="rt w-full">
              <thead><tr className="border-b border-slate-100">{c.map((x, i) => <th key={i} className={cn('th', x.cls, x.h === 'Actions' && STICKY_TH)}>{x.h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {vis.map((r, i) => (
                  <tr key={rowKey ? rowKey(r, i) : (r as any).id ?? i} className={cn('group hover:bg-slate-50/70 transition-colors', onRowClick && 'cursor-pointer hover:bg-brand-50/50')} onClick={click(r)}>
                    {c.map((x, j) => <td key={j} data-label={x.h} className={cn('td', x.cls, x.h === 'Actions' && STICKY_TD)}>{x.cell(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager />
        </div>
      )}
    </div>
  );
}
const ICON_TONE: Record<string, string> = { Eye: 'blue', Pencil: 'amber', Trash2: 'red', Trash: 'red', ChartColumn: 'violet', Check: 'green', X: 'red', Send: 'blue', Truck: 'blue', ShoppingCart: 'green', UserPlus: 'violet', MessageSquare: 'violet', ReceiptText: 'green', BarChart3: 'violet', Power: 'red', Undo2: 'amber' };
const TONE_BTN: Record<string, string> = { blue: 'text-blue-600 bg-blue-50 hover:bg-blue-100', green: 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100', red: 'text-red-600 bg-red-50 hover:bg-red-100', amber: 'text-amber-600 bg-amber-50 hover:bg-amber-100', violet: 'text-violet-600 bg-violet-50 hover:bg-violet-100', slate: 'text-slate-600 bg-slate-100 hover:bg-slate-200' };
export const IconBtn = ({ icon: Icon, tip, onClick, tone, href }: { icon: any; tip: string; onClick?: () => void; tone?: 'green' | 'red' | 'blue' | 'amber' | 'violet'; href?: string }) => {
  const t = tone || ICON_TONE[Icon.displayName || Icon.name] || 'slate';
  const cls = cn('inline-flex items-center justify-center size-8 rounded-lg mx-0.5 transition cursor-pointer', TONE_BTN[t]);
  return href ? <a data-tip={tip} aria-label={tip} className={cls} href={href}><Icon size={16} /></a> : <button data-tip={tip} aria-label={tip} className={cls} onClick={onClick}><Icon size={16} /></button>;
};
export const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 py-2 border-b border-dashed border-slate-100 last:border-0 text-sm"><span className="text-slate-500">{label}</span><span className="font-semibold text-right">{children}</span></div>
);
export const Timeline = ({ items }: { items: any[] }) => (
  <ol className="relative border-l-2 border-slate-100 ml-2 space-y-4">
    {items.map((h, i) => (
      <li key={i} className="pl-5 relative">
        <span className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-brand-600 ring-4 ring-white" />
        <p className="text-sm font-semibold">{h.action}</p>
        <p className="text-xs text-slate-500">{h.byName} · {h.when}</p>{h.note && <p className="text-xs text-slate-600 mt-0.5 bg-slate-50 rounded-lg px-2 py-1 inline-block">{h.note}</p>}
      </li>
    ))}
  </ol>
);
