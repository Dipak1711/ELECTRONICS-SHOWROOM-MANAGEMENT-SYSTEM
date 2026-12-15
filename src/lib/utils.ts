export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export const money = (n: number | string) => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
export const num = (n: number | string) => (+n || 0).toLocaleString('en-IN');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (v?: string | Date) => {
  if (!v) return '-';
  const d = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : new Date(v);
  if (isNaN(+d)) return '-';
  return `${String(d.getDate()).padStart(2, '0')} ${MON[d.getMonth()]} ${d.getFullYear()}`;
};
export const fmtTime = (v?: string) => {
  if (!v) return ''; const d = new Date(v); let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`;
};
export const fmtDateTime = (v?: string) => (v ? `${fmtDate(v)}, ${fmtTime(v)}` : '-');
export const ago = (v: string) => {
  const s = (Date.now() - +new Date(v)) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; if (s < 86400 * 7) return Math.floor(s / 86400) + ' day ago';
  return fmtDate(v);
};
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayYmd = () => ymd(new Date());
export const localYmd = (iso: string) => ymd(new Date(iso));

export type RangeKey = 'today' | 'yesterday' | 'week' | 'month' | 'custom';
export function rangeFor(key: RangeKey, from?: string, to?: string): [Date, Date] {
  const now = new Date(); const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const eod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  if (key === 'today') return [sod(now), eod(now)];
  if (key === 'yesterday') { const y = new Date(now); y.setDate(y.getDate() - 1); return [sod(y), eod(y)]; }
  if (key === 'week') { const s = sod(now); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return [s, eod(now)]; }
  if (key === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), eod(now)];
  const f = from ? new Date(from + 'T00:00:00') : new Date(2000, 0, 1);
  const t = to ? new Date(to + 'T23:59:59') : eod(now);
  return [f, t];
}
export const inRange = (iso: string, r: [Date, Date]) => { const d = +new Date(iso); return d >= +r[0] && d <= +r[1]; };

export function downloadCSV(name: string, headers: string[], rows: any[][]) {
  const esc = (v: any) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = [headers, ...rows].map(r => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function downloadJSON(name: string, data: any) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name + '.json'; a.click();
}
export function resizeImage(file: File, max = 800, quality = 0.65): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('Could not read the photo'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error('This file is not a valid photo'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', quality));
      };
      img.src = fr.result as string;
    };
    fr.readAsDataURL(file);
  });
}
export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v);

/* status → badge colour */
export const TONES: Record<string, string> = {
  'Draft': 'slate', 'Pending HO Approval': 'amber', 'Pending': 'amber', 'Approved': 'blue', 'Rejected': 'red', 'Confirmed': 'green', 'Counter Offered': 'violet', 'Declined': 'slate',
  'Assigned': 'violet', 'Out for Delivery': 'cyan', 'Delivered': 'green', 'Paid': 'green', 'Partial': 'amber', 'Active': 'green', 'Inactive': 'slate',
  'NLC': 'violet', 'Non-NLC': 'slate', 'In Stock': 'green', 'Low Stock': 'amber', 'Out of Stock': 'red', 'Completed': 'green', 'Cancelled': 'slate'
};
