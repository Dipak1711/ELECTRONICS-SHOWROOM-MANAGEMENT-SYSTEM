/* Business rules: every state change in the app goes through these functions. */
import { DB, Q, Stock, logActivity, notify, getCurrentUser } from './store';
import { money } from './utils';

const me = () => getCurrentUser();
const hist = (rec: any, action: string, note = '') => { (rec.history = rec.history || []).push({ at: new Date().toISOString(), by: me()?.id, action, note }); };
const fail = (m: string): never => { throw new Error(m); };
export const canApprove = (rec: any) => me()?.role === 'ho_admin' && rec.createdBy !== me()?.id;

export const paymentStatus = (p: any) => (p.paid >= p.total && p.total > 0 ? 'Paid' : p.paid > 0 ? 'Partial' : 'Pending');

/* ---------- customers ---------- */
export function upsertCustomer(d: { name: string; mobile: string; altMobile?: string; address?: string; branch: string }) {
  let c = Q.customerByMobile(d.mobile);
  if (c) {
    DB.update('customers', c.id, (r: any) => {
      if (!r.altMobile && d.altMobile) r.altMobile = d.altMobile;
      if (!r.address && d.address) r.address = d.address;
      r.branches = r.branches || [r.branch]; if (!r.branches.includes(d.branch)) r.branches.push(d.branch);
    });
    return c;
  }
  return DB.insert('customers', { name: d.name, mobile: d.mobile, altMobile: d.altMobile || '', address: d.address || '', branch: d.branch, branches: [d.branch], remarks: '' }, 'CUS', 3);
}

/* ---------- sale requests ---------- */
export function priceCheck(productId: string, branch: string, requestedPrice: number, lowPriceId: string, ignoreReq?: string) {
  const pl = Q.price(productId);
  if (requestedPrice > pl.mrp) return 'The selling price cannot be more than the MRP.';
  if (requestedPrice < pl.minPrice) {
    const lp = lowPriceId ? DB.find('low_price_requests', lowPriceId) : null;
    if (!lp) return `This price is below the minimum price (${money(pl.minPrice)}). Please link an approved low price request.`;
    if (lp.status !== 'Approved' || lp.productId !== productId || lp.branch !== branch) return 'The linked low price request is not approved for this product.';
    if (lp.usedBy && lp.usedBy !== ignoreReq) return 'This low price approval is already used for another sale.';
    if (requestedPrice < lp.approvedPrice) return `HO approved ${money(lp.approvedPrice)}. You cannot sell below that price.`;
  }
  return '';
}

export function saveSaleRequest(d: any, submit: boolean) {
  const u = me();
  const pl = Q.price(d.productId);
  const qty = +d.qty, price = +d.requestedPrice;
  const err = submit ? priceCheck(d.productId, d.branch, price, d.lowPriceId, d.id) : '';
  if (err) fail(err);
  const avail = Q.stockQty(d.productId, d.branch);
  if (submit && qty > avail) fail(`Only ${avail} piece(s) are in stock at ${Q.branchName(d.branch)}.`);
  const disc = Math.max(0, (pl.price - price) * qty);
  const fields = {
    branch: d.branch, customerId: d.customerId || (Q.customerByMobile(d.mobile)?.id ?? ''), customerName: d.customerName.trim(), mobile: d.mobile, altMobile: d.altMobile || '', address: d.address.trim(),
    productId: d.productId, qty, serial: d.serial || '', mrp: pl.mrp, listPrice: pl.price, minPrice: pl.minPrice, requestedPrice: price,
    discountAmt: disc, discountPct: pl.price ? +(disc / (pl.price * qty) * 100).toFixed(1) : 0, total: price * qty,
    payMode: d.payMode, exchange: !!d.exchange, exchangeDetails: d.exchange ? d.exchangeDetails : '', staffId: d.staffId, remarks: d.remarks || '', lowPriceId: d.lowPriceId || ''
  };
  let rec: any;
  if (d.id) {
    rec = DB.update('sale_requests', d.id, (r: any) => { Object.assign(r, fields); r.status = submit ? 'Pending HO Approval' : 'Draft'; r.hoRemarks = ''; hist(r, submit ? 'Submitted for HO approval' : 'Saved as draft'); });
  } else {
    rec = DB.insert('sale_requests', { ...fields, status: submit ? 'Pending HO Approval' : 'Draft', hoRemarks: '', saleId: '', createdBy: u.id, history: [] }, 'SR');
    hist(rec, submit ? 'Submitted for HO approval' : 'Saved as draft'); DB.save('sale_requests');
  }
  logActivity(submit ? 'Submitted sale request' : 'Saved sale request draft', 'Sales', rec.id);
  if (submit) notify('sale', 'New Sale Request Received', `${rec.id} from ${Q.branchName(rec.branch)} for ${rec.customerName} (${money(rec.total)})`, { ho: true }, rec.id);
  return rec;
}
export function submitDraft(id: string) {
  const r = DB.find('sale_requests', id);
  return saveSaleRequest({ ...r }, true);
}
export function decideSale(id: string, approve: boolean, remarks: string) {
  const r = DB.find('sale_requests', id);
  if (!r || r.status !== 'Pending HO Approval') fail('This request is no longer waiting for approval.');
  if (!canApprove(r)) fail('You cannot approve your own request.');
  if (!approve && !remarks.trim()) fail('Please write the reason for rejecting.');
  DB.update('sale_requests', id, (x: any) => { x.status = approve ? 'Approved' : 'Rejected'; x.hoRemarks = remarks; x.approvedBy = me().id; x.approvedAt = new Date().toISOString(); hist(x, approve ? 'Approved by HO' : 'Rejected by HO', remarks); });
  logActivity(approve ? 'Approved sale request' : 'Rejected sale request', 'Approvals', id);
  notify('sale', approve ? 'Sale Request Approved' : 'Sale Request Rejected', approve ? `${id} for ${r.customerName} is approved. You can confirm the sale now.` : `${id} for ${r.customerName} was rejected. ${remarks}`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, id);
}
export function confirmSale(id: string, d: { mode: string; paid: number; ref: string; date: string; serial: string }) {
  const r = DB.find('sale_requests', id);
  if (!r || r.status !== 'Approved') fail('Only approved requests can be confirmed.');
  if (!d.serial.trim()) fail('Please enter the serial number of the product.');
  const paid = +d.paid || 0;
  if (paid < 0 || paid > r.total) fail('Amount received must be between 0 and the total amount.');
  if (paid > 0 && d.mode !== 'Cash' && !d.ref.trim()) fail('Please enter the transaction reference.');
  const avail = Q.stockQty(r.productId, r.branch);
  if (r.qty > avail) fail(`Only ${avail} piece(s) are in stock. Cannot confirm this sale.`);
  const pr = priceCheck(r.productId, r.branch, r.requestedPrice, r.lowPriceId, r.id);
  if (pr) fail(pr);
  const cust = upsertCustomer({ name: r.customerName, mobile: r.mobile, altMobile: r.altMobile, address: r.address, branch: r.branch });
  const when = new Date().toISOString();
  const saleId = DB.nextId('SL'), payId = DB.nextId('PAY');
  DB.insert('sales', { id: saleId, requestId: r.id, branch: r.branch, customerId: cust.id, productId: r.productId, qty: r.qty, serial: d.serial.trim(), unitPrice: r.requestedPrice, mrp: r.mrp, listPrice: r.listPrice, total: r.total, discount: r.discountAmt, staffId: r.staffId, date: when, status: 'Completed', paymentId: payId, createdBy: me().id });
  DB.insert('payments', { id: payId, saleId, customerId: cust.id, branch: r.branch, total: r.total, paid, mode: d.mode, ref: d.ref, date: d.date ? new Date(d.date + 'T12:00:00').toISOString() : when, entries: paid > 0 ? [{ at: when, amount: paid, mode: d.mode, ref: d.ref, by: me().id }] : [] });
  Stock.change(r.productId, r.branch, -r.qty, 'Sale Deduction', 'Sale ' + saleId, DB.nextId('ST'));
  DB.update('sale_requests', id, (x: any) => { x.status = 'Confirmed'; x.saleId = saleId; x.customerId = cust.id; x.serial = d.serial.trim(); hist(x, 'Sale confirmed', saleId); });
  if (r.lowPriceId) DB.update('low_price_requests', r.lowPriceId, { usedBy: r.id });
  logActivity('Confirmed sale', 'Sales', saleId);
  const left = Q.stockQty(r.productId, r.branch);
  if (left <= (Q.settings().general?.lowStockLimit ?? 2)) notify('stock', 'Low Stock Alert', `${Q.productName(r.productId)} has only ${left} left at ${Q.branchName(r.branch)}.`, { ho: true }, r.productId);
  return saleId;
}
export function deleteDraft(id: string) { DB.remove('sale_requests', id); logActivity('Deleted draft', 'Sales', id); }

/* ---------- low price requests ---------- */
export function saveLowPrice(d: any) {
  const pl = Q.price(d.productId);
  const rec = DB.insert('low_price_requests', {
    branch: d.branch, customerName: d.customerName.trim(), mobile: d.mobile, productId: d.productId, currentPrice: pl.price, minPrice: pl.minPrice, requestedPrice: +d.requestedPrice,
    expectedPrice: +d.expectedPrice || 0, competitorPrice: +d.competitorPrice || 0, maxDiscount: pl.price - pl.minPrice, reason: d.reason, staffId: d.staffId, remarks: d.remarks || '',
    status: 'Pending', approvedPrice: 0, counterPrice: 0, hoRemarks: '', usedBy: '', createdBy: me().id, history: []
  }, 'LP');
  hist(rec, 'Request submitted', d.reason); DB.save('low_price_requests');
  logActivity('Created low price request', 'Low Price', rec.id);
  notify('lowprice', 'Low Price Request Received', `${rec.id} from ${Q.branchName(rec.branch)} for ${Q.productName(rec.productId)} at ${money(rec.requestedPrice)}`, { ho: true }, rec.id);
  return rec;
}
export function decideLowPrice(id: string, mode: 'approve' | 'reject' | 'counter', price: number, remarks: string) {
  const r = DB.find('low_price_requests', id);
  if (!r || r.status !== 'Pending') fail('This request is no longer pending.');
  if (!canApprove(r)) fail('You cannot approve your own request.');
  if (mode === 'reject' && !remarks.trim()) fail('Please write the reason for rejecting.');
  if (mode !== 'reject') {
    if (!(price > 0)) fail('Please enter a valid price.');
    if (price > r.currentPrice) fail('The price cannot be more than the current selling price.');
    if (mode === 'approve' && price < r.requestedPrice) fail('The approved price cannot be lower than the requested price.');
    if (mode === 'counter' && price <= r.requestedPrice) fail('The counter price must be higher than the requested price.');
  }
  DB.update('low_price_requests', id, (x: any) => {
    x.hoRemarks = remarks;
    if (mode === 'approve') { x.status = 'Approved'; x.approvedPrice = price; hist(x, 'Approved at ' + money(price), remarks); }
    if (mode === 'reject') { x.status = 'Rejected'; hist(x, 'Rejected', remarks); }
    if (mode === 'counter') { x.status = 'Counter Offered'; x.counterPrice = price; hist(x, 'Counter price suggested: ' + money(price), remarks); }
  });
  logActivity(mode === 'approve' ? 'Approved low price request' : mode === 'reject' ? 'Rejected low price request' : 'Suggested counter price', 'Approvals', id);
  const t = mode === 'approve' ? `approved at ${money(price)}` : mode === 'reject' ? 'rejected' : `answered with a counter price of ${money(price)}`;
  notify('lowprice', 'Low Price Request ' + (mode === 'counter' ? 'Counter Offer' : mode === 'approve' ? 'Approved' : 'Rejected'), `${id} for ${Q.productName(r.productId)} was ${t}.`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, id);
}
export function answerCounter(id: string, accept: boolean) {
  const r = DB.find('low_price_requests', id);
  if (!r || r.status !== 'Counter Offered') fail('There is no counter price to answer.');
  DB.update('low_price_requests', id, (x: any) => {
    if (accept) { x.status = 'Approved'; x.approvedPrice = x.counterPrice; hist(x, 'Counter price accepted: ' + money(x.counterPrice)); }
    else { x.status = 'Declined'; hist(x, 'Counter price declined by branch'); }
  });
  logActivity(accept ? 'Accepted counter price' : 'Declined counter price', 'Low Price', id);
  notify('lowprice', 'Counter Price ' + (accept ? 'Accepted' : 'Declined'), `${id} counter price was ${accept ? 'accepted' : 'declined'} by ${Q.branchName(r.branch)}.`, { ho: true }, id);
}

/* ---------- deliveries ---------- */
export function saveDelivery(d: any) {
  const sale = DB.find('sales', d.saleId);
  if (!sale) fail('Please choose a confirmed sale.');
  if (DB.all('delivery_requests').some((x: any) => x.saleId === d.saleId && !['Rejected'].includes(x.status))) fail('A delivery request already exists for this sale.');
  const c = Q.customer(sale.customerId);
  const rec = DB.insert('delivery_requests', {
    saleId: sale.id, branch: sale.branch, customerId: sale.customerId, customerName: c?.name || '', mobile: c?.mobile || '', productId: sale.productId, qty: sale.qty, serial: sale.serial,
    address: d.address.trim(), date: d.date, time: d.time, install: !!d.install, staffId: d.staffId || '', remarks: d.remarks || '', status: 'Pending', notes: '', proof: '', confirmedBy: '', signature: '', deliveredAt: '',
    createdBy: me().id, history: []
  }, 'DL');
  hist(rec, 'Delivery requested'); DB.save('delivery_requests');
  logActivity('Created delivery request', 'Delivery', rec.id);
  notify('delivery', 'Delivery Request Received', `${rec.id} for ${rec.customerName} (${Q.productName(rec.productId)}) from ${Q.branchName(rec.branch)}`, { ho: true }, rec.id);
  return rec;
}
export function decideDelivery(id: string, approve: boolean, remarks: string) {
  const r = DB.find('delivery_requests', id);
  if (!r || r.status !== 'Pending') fail('This request is no longer pending.');
  if (!canApprove(r)) fail('You cannot approve your own request.');
  if (!approve && !remarks.trim()) fail('Please write the reason for rejecting.');
  DB.update('delivery_requests', id, (x: any) => {
    x.status = approve ? 'Approved' : 'Rejected'; hist(x, approve ? 'Approved by HO' : 'Rejected by HO', remarks);
    if (approve && x.staffId) { x.status = 'Assigned'; hist(x, 'Assigned to ' + Q.userName(x.staffId)); }
  });
  logActivity(approve ? 'Approved delivery' : 'Rejected delivery', 'Approvals', id);
  notify('delivery', approve ? 'Delivery Approved' : 'Delivery Rejected', `${id} for ${r.customerName} was ${approve ? 'approved' : 'rejected'}. ${remarks}`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, id);
  if (approve && r.staffId) notify('delivery', 'Delivery Assigned', `${id}: deliver ${Q.productName(r.productId)} to ${r.customerName} on ${r.date}.`, { user: r.staffId }, id);
}
export function assignDelivery(id: string, staffId: string) {
  const r = DB.find('delivery_requests', id);
  if (!staffId) fail('Please choose a delivery staff member.');
  if (!r || !['Approved', 'Assigned'].includes(r.status)) fail('Only approved deliveries can be assigned.');
  DB.update('delivery_requests', id, (x: any) => { x.staffId = staffId; x.status = 'Assigned'; hist(x, 'Assigned to ' + Q.userName(staffId)); });
  logActivity('Assigned delivery', 'Delivery', id);
  notify('delivery', 'Delivery Assigned', `${id}: deliver ${Q.productName(r.productId)} to ${r.customerName} on ${r.date}.`, { user: staffId }, id);
}
export function startDelivery(id: string) {
  const r = DB.find('delivery_requests', id);
  if (!r || r.status !== 'Assigned' || r.staffId !== me().id) fail('This delivery is not assigned to you.');
  DB.update('delivery_requests', id, (x: any) => { x.status = 'Out for Delivery'; hist(x, 'Out for delivery'); });
  logActivity('Started delivery', 'Delivery', id);
  notify('delivery', 'Out for Delivery', `${id} for ${r.customerName} is out for delivery.`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, id);
}
export function completeDelivery(id: string, d: { notes: string; proof: string; confirmedBy: string; signature: string; confirmed: boolean }) {
  const r = DB.find('delivery_requests', id);
  if (!r || r.status !== 'Out for Delivery' || r.staffId !== me().id) fail('This delivery is not out for delivery.');
  if (!d.proof) fail('Please upload a delivery photo as proof.');
  if (!d.confirmed || !d.confirmedBy.trim()) fail('Please enter the customer name and tick the confirmation.');
  DB.update('delivery_requests', id, (x: any) => { x.status = 'Delivered'; x.notes = d.notes; x.proof = d.proof; x.confirmedBy = d.confirmedBy.trim(); x.signature = d.signature; x.deliveredAt = new Date().toISOString(); hist(x, 'Delivered', 'Customer confirmed'); });
  logActivity('Completed delivery', 'Delivery', id);
  notify('delivery', 'Delivery Completed', `${id} delivered to ${r.customerName}.`, { ho: true }, id);
  notify('delivery', 'Delivery Completed', `${id} delivered to ${r.customerName}.`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, id);
}

/* ---------- payments ---------- */
export function addPayment(id: string, d: { amount: number; mode: string; ref: string; date: string }) {
  const p = DB.find('payments', id); const amt = +d.amount;
  if (!p) fail('Payment not found.');
  if (!(amt > 0)) fail('Please enter the amount received.');
  if (amt > p.total - p.paid) fail(`Amount is more than the pending balance (${money(p.total - p.paid)}).`);
  if (d.mode !== 'Cash' && !d.ref.trim()) fail('Please enter the transaction reference.');
  DB.update('payments', id, (x: any) => { x.paid += amt; x.mode = d.mode; x.ref = d.ref || x.ref; (x.entries = x.entries || []).push({ at: d.date ? new Date(d.date + 'T12:00:00').toISOString() : new Date().toISOString(), amount: amt, mode: d.mode, ref: d.ref, by: me().id }); });
  logActivity(`Recorded payment of ${money(amt)}`, 'Payments', id);
}

/* ---------- stock & products ---------- */
export function stockTransaction(d: { type: string; productId: string; branch: string; toBranch?: string; qty: number; note: string }) {
  const qty = Math.floor(+d.qty);
  if (!d.productId) fail('Please choose a product.');
  if (d.type !== 'Stock Adjustment' && !(qty > 0)) fail('Quantity must be at least 1.');
  const have = Q.stockQty(d.productId, d.branch);
  const ref = DB.nextId('ST');
  const name = Q.productName(d.productId);
  if (d.type === 'Stock In' || d.type === 'Return') Stock.change(d.productId, d.branch, qty, d.type, d.note, ref);
  else if (d.type === 'Stock Out') { if (qty > have) fail(`Only ${have} in stock.`); Stock.change(d.productId, d.branch, -qty, d.type, d.note, ref); }
  else if (d.type === 'Branch Transfer') {
    if (!d.toBranch || d.toBranch === d.branch) fail('Please choose a different branch to send to.');
    if (qty > have) fail(`Only ${have} in stock at ${Q.branchName(d.branch)}.`);
    Stock.change(d.productId, d.branch, -qty, 'Transfer Out', 'Transfer to ' + Q.branchName(d.toBranch), ref);
    Stock.change(d.productId, d.toBranch, qty, 'Transfer In', 'Transfer from ' + Q.branchName(d.branch), ref);
    notify('stock', 'Stock Updated', `${qty} × ${name} transferred from ${Q.branchName(d.branch)} to ${Q.branchName(d.toBranch)}.`, { branch: d.toBranch }, ref);
  } else if (d.type === 'Stock Adjustment') {
    if (qty < 0 || d.qty === ('' as any)) fail('Please enter the correct count.');
    const delta = qty - have; if (delta === 0) fail('The count is the same as the current stock.');
    Stock.change(d.productId, d.branch, delta, 'Stock Adjustment', d.note || 'Count corrected', ref);
  }
  logActivity(d.type + ' - ' + name, 'Stock', ref);
  if (d.type !== 'Branch Transfer') notify('stock', 'Stock Updated', `${d.type}: ${name} at ${Q.branchName(d.branch)}.`, { branch: d.branch }, ref);
  return ref;
}
export function savePrice(productId: string, d: { mrp: number; price: number; minPrice: number; offer: string }, silent = false) {
  const { mrp, price, minPrice } = { mrp: +d.mrp, price: +d.price, minPrice: +d.minPrice };
  if (!(mrp > 0 && price > 0 && minPrice > 0)) fail('Please enter all prices.');
  if (!(minPrice <= price && price <= mrp)) fail('Prices must follow: Minimum price ≤ Sale price ≤ MRP.');
  const pl = Q.price(productId);
  const changed = pl.price !== price || pl.minPrice !== minPrice || pl.mrp !== mrp;
  DB.update('price_list', pl.id, (x: any) => {
    if (changed) (x.history = x.history || []).unshift({ at: new Date().toISOString(), by: me().id, mrp: x.mrp, price: x.price, minPrice: x.minPrice });
    Object.assign(x, { mrp, price, minPrice, offer: d.offer || '', updatedBy: me().id });
  });
  if (changed && !silent) {
    logActivity('Updated price of ' + Q.productName(productId), 'Price List', productId);
    notify('price', 'Price Updated by HO', `${Q.productName(productId)} is now ${money(price)} (minimum ${money(minPrice)}).`, { branch: 'HMT' }, productId);
    Q.branches().filter((b: any) => b.id !== 'HMT').forEach((b: any) => notify('price', 'Price Updated by HO', `${Q.productName(productId)} is now ${money(price)} (minimum ${money(minPrice)}).`, { branch: b.id }, productId));
  }
}

/* ---------- deleting (only records that nothing else depends on) ---------- */
export function deleteLowPrice(id: string) {
  const r = DB.find('low_price_requests', id);
  if (!r) fail('Request not found.');
  if (r.usedBy) fail('This approval is already used in a sale, so it cannot be deleted.');
  if (DB.all('sale_requests').some((x: any) => x.lowPriceId === id && x.status !== 'Rejected')) fail('A sale request is linked to this approval.');
  DB.remove('low_price_requests', id); logActivity('Deleted low price request', 'Low Price', id);
}
export function deleteDelivery(id: string) {
  const r = DB.find('delivery_requests', id);
  if (!r) fail('Delivery not found.');
  if (!['Pending', 'Rejected'].includes(r.status)) fail('Only pending or rejected deliveries can be deleted.');
  DB.remove('delivery_requests', id); logActivity('Deleted delivery request', 'Delivery', id);
}
export function deleteCustomer(id: string) {
  if (DB.all('sales').some((s: any) => s.customerId === id) || DB.all('sale_requests').some((s: any) => s.customerId === id)) fail('This customer has purchase records, so it cannot be deleted.');
  DB.remove('customers', id); logActivity('Deleted customer', 'Customers', id);
}
export function deleteUser(id: string) {
  const u = DB.find('users', id);
  if (!u) fail('Staff not found.'); if (u.id === me()?.id) fail('You cannot delete your own account.');
  const used = ['sales', 'sale_requests', 'low_price_requests', 'delivery_requests'].some(n => DB.all(n).some((r: any) => r.createdBy === id || r.staffId === id));
  if (used) fail('This person has work records. Please deactivate instead of deleting.');
  DB.remove('users', id); logActivity('Deleted staff ' + u.name, 'Staff', id);
}

export function deleteProduct(id: string) {
  const p = DB.find('products', id);
  if (!p) fail('Product not found.');
  if (['sales', 'sale_requests', 'low_price_requests', 'delivery_requests'].some(n => DB.all(n).some((r: any) => r.productId === id))) fail('This product has sales or request records, so it cannot be deleted.');
  DB.all('stock').filter((s: any) => s.productId === id).forEach((s: any) => DB.remove('stock', s.id));
  DB.all('price_list').filter((s: any) => s.productId === id).forEach((s: any) => DB.remove('price_list', s.id));
  DB.remove('products', id); logActivity('Deleted product ' + p.brand + ' ' + p.model, 'Products', id);
}
