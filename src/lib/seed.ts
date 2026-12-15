// @ts-nocheck
/* Builds the initial business records. Used only when LocalStorage has no data. */
export const Seed = {
  build(): any {
    let s = 20260615;
    const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
    const pick = a => a[Math.floor(rnd() * a.length)];
    const counters: Record<string, number> = {};
    const nid = (p, pad) => { counters[p] = (counters[p] || 1000) + 1; return p + '-' + (pad ? String(counters[p]).padStart(pad, '0') : counters[p]); };
    const now = new Date();
    const at = (d, h, m) => { const x = new Date(now); x.setDate(x.getDate() - d); x.setHours(h == null ? R(10, 19) : h, m == null ? R(0, 59) : m, 0, 0); return x.toISOString(); };
    const hist = (arr) => arr.map(([i, by, action, note]) => ({ at: i, by, action, note: note || '' }));

    /* ---------- branches ---------- */
    const branches = [
      { id: 'HMT', name: 'HIMATNAGAR', type: 'Head Office', address: 'Station Road, Near Clock Tower, Himatnagar, Gujarat 383001', phone: '02772 245118', active: true, createdAt: at(400) },
      { id: 'RNS', name: 'RANASAN', type: 'Branch', address: 'Main Bazaar, Opp. Bus Stand, Ranasan, Gujarat 383307', phone: '02774 232450', active: true, createdAt: at(300) }
    ];

    /* ---------- users ---------- */
    const U = (name, role, branch, uname, pw, mobile, email) => ({ id: nid('USR', 3), empId: 'EMP-' + String(counters.USR - 1000).padStart(3, '0'), name, role, branch, username: uname, password: pw, mobile, email, status: 'Active', createdAt: at(380) });
    const users = [
      U('Rajesh Patel', 'ho_admin', 'HMT', 'admin', 'admin123', '9825012345', 'rajesh.patel@shreeelectronics.in'),
      U('Kiran Shah', 'branch_manager', 'HMT', 'manager.hmt', 'manager123', '9825023456', 'kiran.shah@shreeelectronics.in'),
      U('Mahesh Desai', 'branch_manager', 'RNS', 'manager.rns', 'manager123', '9825034567', 'mahesh.desai@shreeelectronics.in'),
      U('Pooja Joshi', 'branch_staff', 'HMT', 'staff.hmt', 'staff123', '9879045678', 'pooja.joshi@shreeelectronics.in'),
      U('Amit Prajapati', 'branch_staff', 'HMT', 'amit.p', 'staff123', '9879056789', 'amit.prajapati@shreeelectronics.in'),
      U('Nisha Rathod', 'branch_staff', 'HMT', 'nisha.r', 'staff123', '9879067890', 'nisha.rathod@shreeelectronics.in'),
      U('Vishal Chaudhary', 'branch_staff', 'RNS', 'staff.rns', 'staff123', '9879078901', 'vishal.chaudhary@shreeelectronics.in'),
      U('Hetal Modi', 'branch_staff', 'RNS', 'hetal.m', 'staff123', '9879089012', 'hetal.modi@shreeelectronics.in'),
      U('Ramesh Thakor', 'delivery_staff', 'HMT', 'delivery.hmt', 'delivery123', '9825190123', 'ramesh.thakor@shreeelectronics.in'),
      U('Sanjay Vaghela', 'delivery_staff', 'HMT', 'sanjay.v', 'delivery123', '9825101234', 'sanjay.vaghela@shreeelectronics.in'),
      U('Bharat Solanki', 'delivery_staff', 'RNS', 'delivery.rns', 'delivery123', '9825112345', 'bharat.solanki@shreeelectronics.in')
    ];
    const staffOf = (b) => users.filter(u => u.branch === b && (u.role === 'branch_staff' || u.role === 'branch_manager'));
    const driversOf = (b) => users.filter(u => u.branch === b && u.role === 'delivery_staff');
    const mgr: any = { HMT: users[1], RNS: users[2] };
    const admin = users[0];

    /* ---------- catalogue ---------- */
    // [category, brand, model, size, mrp, price, min, nlc, offer, name]
    const cat = [
      ['Refrigerator', 'Samsung', 'RT28C3053S8', '253 L', 31990, 27990, 26500, 0, 'Free stabilizer', 'Double Door Frost Free Refrigerator'],
      ['Refrigerator', 'LG', 'GL-S292RDSX', '260 L', 33490, 28990, 27500, 0, '', 'Double Door Smart Inverter Refrigerator'],
      ['Refrigerator', 'Whirlpool', 'IF INV CNV 278', '265 L', 29500, 25490, 24200, 0, '', 'Double Door Convertible Refrigerator'],
      ['Refrigerator', 'Haier', 'HRF-3664PKS', '346 L', 52990, 44990, 42500, 1, 'Extended 2 year warranty', 'Side Mount Convertible Refrigerator'],
      ['Refrigerator', 'Godrej', 'RT EONVIBE 223', '223 L', 24990, 21490, 20400, 0, '', 'Double Door Refrigerator'],
      ['Washing Machine', 'LG', 'FHM1207ZDL', '7 kg', 36990, 31990, 30400, 0, 'Free installation', 'Front Load Fully Automatic'],
      ['Washing Machine', 'Samsung', 'WA65A4002VS', '6.5 kg', 24990, 21490, 20500, 1, '', 'Top Load Fully Automatic'],
      ['Washing Machine', 'IFB', 'Senator Aqua SX', '8 kg', 41990, 35990, 34200, 0, 'Free stand', 'Front Load Fully Automatic'],
      ['Washing Machine', 'Bosch', 'WAJ2846SIN', '7 kg', 38990, 33490, 31900, 0, '', 'Front Load Fully Automatic'],
      ['Washing Machine', 'Whirlpool', 'Magic Clean 7.0', '7 kg', 21990, 18990, 18000, 0, 'Free detergent pack', 'Top Load Fully Automatic'],
      ['Air Conditioner', 'Daikin', 'FTKM35 Inverter', '1.0 Ton 3 Star', 52990, 38990, 37200, 0, 'Free copper pipe kit', 'Split Inverter AC'],
      ['Air Conditioner', 'Voltas', '185V CZT', '1.5 Ton 3 Star', 54990, 36490, 34900, 0, '', 'Split Inverter AC'],
      ['Air Conditioner', 'LG', 'PS-Q19YNZE', '1.5 Ton 5 Star', 68990, 49990, 47500, 1, 'Free installation', 'Dual Inverter AI Split AC'],
      ['Air Conditioner', 'Panasonic', 'CS-CU-NU18ZKY', '1.5 Ton 5 Star', 66400, 47990, 45500, 0, '', 'Smart Inverter Split AC'],
      ['Air Conditioner', 'Samsung', 'AR18CYLAAWK', '1.5 Ton 3 Star', 57990, 39990, 38000, 0, '', 'Digital Inverter Split AC'],
      ['LED TV', 'Sony', 'KD-43X74L', '43 inch', 62900, 42990, 41000, 0, 'Free wall mount', '4K Ultra HD Google TV'],
      ['LED TV', 'Samsung', 'UA55CUE60', '55 inch', 66900, 47990, 45900, 0, '', 'Crystal 4K Smart TV'],
      ['LED TV', 'LG', '43UR7550', '43 inch', 49990, 32990, 31500, 1, 'Soundbar at special price', '4K Smart UHD TV'],
      ['LED TV', 'Haier', 'H50K800UX', '50 inch', 54990, 31990, 30400, 0, '', '4K Google TV'],
      ['LED TV', 'Panasonic', 'TH-43LS6DX', '43 inch', 36990, 26990, 25800, 0, '', 'Full HD Smart TV'],
      ['Water Purifier', 'LG', 'WAS33', '8 L RO+UV', 19990, 15990, 15200, 0, 'Free installation', 'RO + UV Water Purifier'],
      ['Water Purifier', 'Whirlpool', 'Mineral Pure', '8 L RO', 11990, 8990, 8500, 0, '', 'RO Water Purifier'],
      ['Water Purifier', 'Panasonic', 'TK-AS75', '7 L RO+UV', 15990, 12490, 11900, 1, '', 'RO + UV Water Purifier'],
      ['Microwave', 'IFB', '25SC4', '25 L', 17990, 14990, 14200, 0, '', 'Convection Microwave Oven'],
      ['Microwave', 'Samsung', 'MC28A5013AK', '28 L', 17490, 14490, 13800, 0, 'Free cookware set', 'Convection Microwave Oven'],
      ['Microwave', 'LG', 'MC2846BG', '28 L', 20990, 16990, 16200, 1, '', 'Charcoal Convection Microwave'],
      ['Dishwasher', 'Bosch', 'SMS6ITI00I', '12 Place Settings', 69990, 57990, 55500, 0, 'Free installation', 'Free Standing Dishwasher'],
      ['Dishwasher', 'IFB', 'Neptune VX', '12 Place Settings', 54990, 43990, 42000, 0, '', 'Free Standing Dishwasher'],
      ['Small Appliances', 'Panasonic', 'MX-AC555', '750 W', 5990, 4290, 4000, 0, '', 'Mixer Grinder 3 Jars'],
      ['Small Appliances', 'Bosch', 'MCM3501M', '800 W', 9990, 7490, 7000, 0, '', 'Food Processor'],
      ['Small Appliances', 'Godrej', 'Aeroblend 1600', '1600 W', 7490, 5290, 4950, 1, '', 'Air Fryer 4.2 L']
    ];
    const catCode = { 'Refrigerator': 'RF', 'Washing Machine': 'WM', 'Air Conditioner': 'AC', 'LED TV': 'TV', 'Water Purifier': 'WP', 'Microwave': 'MW', 'Dishwasher': 'DW', 'Small Appliances': 'SA' };
    const products: any[] = [], price_list: any[] = [], stock: any[] = [];
    cat.forEach((c, i) => {
      const id = nid('PRD', 3);
      products.push({ id, category: c[0], brand: c[1], model: c[2], name: c[9], size: c[3], sku: (c[1].slice(0, 3) + '-' + catCode[c[0]] + '-' + String(i + 1).padStart(3, '0')).toUpperCase(), nlc: !!c[7], image: '', remarks: '', createdAt: at(200) });
      price_list.push({ id: nid('PL', 3), productId: id, mrp: c[4], price: c[5], minPrice: c[6], offer: c[8], updatedAt: at(5), updatedBy: admin.id, history: [] });
      branches.forEach(b => {
        let q = b.id === 'HMT' ? R(1, 8) : R(0, 5);
        if (i % 11 === 3 && b.id === 'RNS') q = 0;
        if (i % 9 === 4) q = Math.min(q, 1);
        stock.push({ id: nid('STK', 3), productId: id, branch: b.id, qty: q, createdAt: at(200) });
      });
    });
    const P = id => products.find(p => p.id === id);
    const PL = id => price_list.find(p => p.productId === id);

    /* ---------- customers ---------- */
    const custSrc = [
      ['Jayesh Patel', 'HMT'], ['Hiren Bhatt', 'HMT'], ['Meena Parmar', 'HMT'], ['Dilip Chaudhary', 'RNS'], ['Kalpesh Soni', 'HMT'],
      ['Sunita Rathod', 'RNS'], ['Mukesh Prajapati', 'HMT'], ['Bhavna Trivedi', 'HMT'], ['Nilesh Thakkar', 'RNS'], ['Rekha Joshi', 'HMT'],
      ['Ashok Vyas', 'HMT'], ['Priyanka Dave', 'RNS'], ['Haresh Desai', 'HMT'], ['Jigna Mehta', 'HMT'], ['Ketan Panchal', 'RNS'],
      ['Smita Shah', 'HMT'], ['Vipul Raval', 'RNS'], ['Manisha Brahmbhatt', 'HMT'], ['Bipin Makwana', 'RNS'], ['Dhaval Gajjar', 'HMT'],
      ['Ritu Agrawal', 'HMT'], ['Harsh Modi', 'RNS']
    ];
    const streets = ['Shreeji Society', 'Krishna Park', 'Gayatri Nagar', 'Ambika Society', 'Radhe Residency', 'Sardar Colony', 'Laxmi Nagar', 'Narayan Park'];
    const used = new Set<string>();
    const customers = custSrc.map(([name, b], i) => {
      let m; do { m = pick(['98', '97', '99', '63', '90']) + String(R(10000000, 99999999)); } while (used.has(m)); used.add(m);
      const place = b === 'HMT' ? 'Himatnagar' : 'Ranasan';
      return { id: nid('CUS', 3), name, mobile: m, altMobile: rnd() > .6 ? '9' + String(R(100000000, 999999999)) : '', address: `${R(1, 80)}, ${pick(streets)}, ${place}, Gujarat`, branch: b, branches: [b], remarks: '', createdAt: at(R(60, 150)) };
    });

    /* ---------- sales history ---------- */
    const payModes = ['Cash', 'UPI', 'UPI', 'Card', 'Bank Transfer', 'Finance', 'Cash'];
    const specs = [];
    for (let i = 0; i < 78; i++) {
      let d = Math.floor(Math.pow(rnd(), 1.5) * 58);
      if (i < 4) d = 0; else if (i < 8) d = 1; else if (i < 10) d = 2;
      specs.push(d);
    }
    specs.sort((a, b) => b - a);
    const sale_requests: any[] = [], sales: any[] = [], payments: any[] = [], delivery_requests: any[] = [], stock_moves: any[] = [], low_price_requests: any[] = [];
    const soldQty: Record<string, number> = {};
    const deliveryStates = ['Pending', 'Approved', 'Assigned', 'Assigned', 'Out for Delivery', 'Delivered'];
    let dIdx = 0;
    specs.forEach((d, i) => {
      const cust = pick(customers);
      const branch = rnd() > .12 ? cust.branch : (cust.branch === 'HMT' ? 'RNS' : 'HMT');
      if (!cust.branches.includes(branch)) cust.branches.push(branch);
      const prod = pick(products); const pl = PL(prod.id);
      const qty = rnd() > .9 ? 2 : 1;
      let unit = Math.round(pl.price * (1 - R(0, 40) / 1000) / 10) * 10; unit = Math.max(unit, pl.minPrice);
      const staff = pick(staffOf(branch));
      const when = at(d); const total = unit * qty; const disc = (pl.price - unit) * qty;
      const serial = (prod.brand.slice(0, 2) + R(10000000, 99999999)).toUpperCase();
      const mode = pick(payModes);
      const srId = nid('SR'), slId = nid('SL'), payId = nid('PAY');
      const r = rnd(); let paid = total;
      if (d > 2 && r > .85) paid = Math.round(total * (R(40, 80) / 100) / 100) * 100; else if (d <= 2 && r > .8) paid = Math.round(total * .5 / 100) * 100;
      if (d <= 1 && r > .93) paid = 0;
      const approver = admin;
      sale_requests.push({
        id: srId, branch, customerId: cust.id, customerName: cust.name, mobile: cust.mobile, altMobile: cust.altMobile, address: cust.address,
        productId: prod.id, qty, serial, mrp: pl.mrp, listPrice: pl.price, minPrice: pl.minPrice, requestedPrice: unit,
        discountAmt: disc, discountPct: pl.price ? +(disc / (pl.price * qty) * 100).toFixed(1) : 0, total,
        payMode: mode, exchange: false, exchangeDetails: '', staffId: staff.id, remarks: '', status: 'Confirmed', hoRemarks: i % 4 === 0 ? 'Approved' : '',
        lowPriceId: '', saleId: slId, createdBy: staff.id, createdAt: when, approvedAt: when, approvedBy: approver.id,
        history: hist([[when, staff.id, 'Submitted for HO approval'], [when, approver.id, 'Approved by HO'], [when, mgr[branch].id, 'Sale confirmed', slId]])
      });
      sales.push({ id: slId, requestId: srId, branch, customerId: cust.id, productId: prod.id, qty, serial, unitPrice: unit, mrp: pl.mrp, listPrice: pl.price, total, discount: disc, staffId: staff.id, date: when, status: 'Completed', paymentId: payId, createdBy: staff.id, createdAt: when });
      payments.push({ id: payId, saleId: slId, customerId: cust.id, branch, total, paid, mode, ref: mode === 'Cash' ? '' : (mode === 'UPI' ? 'UPI' + R(100000000000, 999999999999) : 'TXN' + R(1000000, 9999999)), date: when, createdAt: when, entries: paid > 0 ? [{ at: when, amount: paid, mode, ref: '', by: staff.id }] : [] });
      soldQty[prod.id + branch] = (soldQty[prod.id + branch] || 0) + qty;
      stock_moves.push({ id: nid('MOV'), ref: nid('ST'), type: 'Sale Deduction', productId: prod.id, branch, qty: -qty, after: 0, note: 'Sale ' + slId, by: staff.id, date: when, createdAt: when });
      // delivery for most sales
      if (rnd() > .18) {
        const drv = pick(driversOf(branch));
        let st = d >= 4 ? 'Delivered' : deliveryStates[dIdx++ % deliveryStates.length];
        if (d < 4 && st === 'Delivered' && d === 0) st = 'Assigned';
        const dd = new Date(when); dd.setDate(dd.getDate() + 1);
        const ymd = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0');
        const dlId = nid('DL');
        const H = [[when, staff.id, 'Delivery requested']];
        if (st !== 'Pending') H.push([when, admin.id, 'Approved by HO']);
        if (['Assigned', 'Out for Delivery', 'Delivered'].includes(st)) H.push([when, admin.id, 'Assigned to ' + drv.name]);
        if (['Out for Delivery', 'Delivered'].includes(st)) H.push([when, drv.id, 'Out for delivery']);
        const dRec: any = {
          id: dlId, saleId: slId, branch, customerId: cust.id, customerName: cust.name, mobile: cust.mobile, productId: prod.id, qty, serial, address: cust.address,
          date: ymd, time: pick(['10:00 AM - 12:00 PM', '12:00 PM - 03:00 PM', '03:00 PM - 06:00 PM']), install: ['Air Conditioner', 'Washing Machine', 'LED TV', 'Dishwasher', 'Water Purifier'].includes(prod.category),
          staffId: ['Assigned', 'Out for Delivery', 'Delivered'].includes(st) ? drv.id : '', remarks: '', status: st, notes: '', proof: '', confirmedBy: '', signature: '', deliveredAt: '',
          createdBy: staff.id, createdAt: when, history: []
        };
        if (st === 'Delivered') { const del = new Date(dd); del.setHours(R(11, 18), R(0, 59)); dRec.deliveredAt = del.toISOString(); dRec.confirmedBy = cust.name; dRec.notes = prod.category === 'Air Conditioner' ? 'Installed and demo given' : 'Delivered in good condition'; H.push([dRec.deliveredAt, drv.id, 'Delivered', 'Customer confirmed']); }
        dRec.history = hist(H);
        delivery_requests.push(dRec);
      }
    });

    /* ---------- open requests (pending / approved / rejected / draft) ---------- */
    const mkReq = (o) => {
      const prod = P(o.pid), pl = PL(o.pid); const cust = customers.find(c => c.name === o.cust);
      const staff = users.find(u => u.username === o.staff);
      const total = o.price * (o.qty || 1), disc = (pl.price - o.price) * (o.qty || 1);
      const created = at(o.days, o.h || 12, R(0, 59));
      const rec: any = {
        id: nid('SR'), branch: o.branch, customerId: cust ? cust.id : '', customerName: o.cust, mobile: cust ? cust.mobile : o.mobile, altMobile: '', address: cust ? cust.address : o.address,
        productId: o.pid, qty: o.qty || 1, serial: '', mrp: pl.mrp, listPrice: pl.price, minPrice: pl.minPrice, requestedPrice: o.price, discountAmt: disc, discountPct: +(disc / (pl.price * (o.qty || 1)) * 100).toFixed(1), total,
        payMode: o.mode || 'UPI', exchange: !!o.exch, exchangeDetails: o.exch || '', staffId: staff.id, remarks: o.remarks || '', status: o.status, hoRemarks: o.hoRemarks || '', lowPriceId: o.lp || '', saleId: '',
        createdBy: staff.id, createdAt: created, history: hist([[created, staff.id, o.status === 'Draft' ? 'Saved as draft' : 'Submitted for HO approval']])
      };
      if (o.status === 'Approved') { rec.approvedAt = created; rec.approvedBy = admin.id; rec.history.push({ at: created, by: admin.id, action: 'Approved by HO', note: o.hoRemarks || '' }); }
      if (o.status === 'Rejected') { rec.history.push({ at: created, by: admin.id, action: 'Rejected by HO', note: o.hoRemarks || '' }); }
      sale_requests.push(rec); return rec;
    };
    const pid = (brand, model) => products.find(p => p.brand === brand && p.model === model).id;
    const mkLP = (o) => {
      const pl = PL(o.pid), staff = users.find(u => u.username === o.staff);
      const created = at(o.days, o.h || 15, R(0, 59));
      const rec: any = {
        id: nid('LP'), branch: o.branch, customerName: o.cust, mobile: o.mobile, productId: o.pid, currentPrice: pl.price, minPrice: pl.minPrice, requestedPrice: o.req, expectedPrice: o.exp, competitorPrice: o.comp || 0,
        maxDiscount: pl.price - pl.minPrice, reason: o.reason, staffId: staff.id, remarks: o.remarks || '', status: o.status, approvedPrice: o.approved || 0, counterPrice: o.counter || 0, hoRemarks: o.hoRemarks || '', usedBy: '',
        createdBy: staff.id, createdAt: created, history: hist([[created, staff.id, 'Request submitted']])
      };
      if (o.status === 'Approved') rec.history.push({ at: created, by: admin.id, action: 'Approved at ' + o.approved, note: o.hoRemarks || '' });
      if (o.status === 'Rejected') rec.history.push({ at: created, by: admin.id, action: 'Rejected', note: o.hoRemarks || '' });
      if (o.status === 'Counter Offered') rec.history.push({ at: created, by: admin.id, action: 'Counter price suggested: ' + o.counter, note: o.hoRemarks || '' });
      low_price_requests.push(rec); return rec;
    };
    const lpA = mkLP({ branch: 'HMT', cust: 'Hiren Bhatt', mobile: customers[1].mobile, pid: pid('Sony', 'KD-43X74L'), req: 40500, exp: 40000, comp: 40990, reason: 'Competitor is offering a lower price', staff: 'staff.hmt', status: 'Approved', approved: 40500, days: 1, hoRemarks: 'Approved, repeat customer' });
    mkLP({ branch: 'RNS', cust: 'Dilip Chaudhary', mobile: customers[3].mobile, pid: pid('Voltas', '185V CZT'), req: 34200, exp: 33500, comp: 34500, reason: 'Customer buying two units', staff: 'staff.rns', status: 'Pending', days: 0, h: 10 });
    mkLP({ branch: 'HMT', cust: 'Kalpesh Soni', mobile: customers[4].mobile, pid: pid('LG', 'FHM1207ZDL'), req: 29800, exp: 29000, comp: 30500, reason: 'Festival season offer expected', staff: 'amit.p', status: 'Pending', days: 0, h: 11 });
    mkLP({ branch: 'RNS', cust: 'Priyanka Dave', mobile: customers[11].mobile, pid: pid('Bosch', 'SMS6ITI00I'), req: 52000, exp: 50000, comp: 53500, reason: 'Customer comparing with online price', staff: 'hetal.m', status: 'Counter Offered', counter: 55000, days: 1, hoRemarks: 'Best possible price is 55,000' });
    mkLP({ branch: 'HMT', cust: 'Ashok Vyas', mobile: customers[10].mobile, pid: pid('Haier', 'H50K800UX'), req: 28500, exp: 28000, comp: 29900, reason: 'Competitor is offering a lower price', staff: 'nisha.r', status: 'Rejected', days: 3, hoRemarks: 'Price too low for this model' });
    mkLP({ branch: 'HMT', cust: 'Jigna Mehta', mobile: customers[13].mobile, pid: pid('Daikin', 'FTKM35 Inverter'), req: 36800, exp: 36000, comp: 37500, reason: 'Bulk purchase / multiple items', staff: 'staff.hmt', status: 'Approved', approved: 36900, days: 4, hoRemarks: 'Approved at 36,900', });
    lpA.usedBy = '';
    mkReq({ branch: 'HMT', cust: 'Hiren Bhatt', pid: pid('Sony', 'KD-43X74L'), price: 40500, staff: 'staff.hmt', status: 'Pending HO Approval', days: 0, h: 12, lp: lpA.id, mode: 'Finance', remarks: 'Customer wants delivery this week' });
    mkReq({ branch: 'HMT', cust: 'Smita Shah', pid: pid('Samsung', 'RT28C3053S8'), price: 27500, staff: 'amit.p', status: 'Pending HO Approval', days: 0, h: 13, exch: 'Old Godrej 190 L refrigerator, 6 years old', mode: 'UPI' });
    mkReq({ branch: 'RNS', cust: 'Bipin Makwana', pid: pid('IFB', 'Senator Aqua SX'), price: 35500, staff: 'staff.rns', status: 'Pending HO Approval', days: 0, h: 11, mode: 'Card' });
    mkReq({ branch: 'RNS', cust: 'Ketan Panchal', pid: pid('Panasonic', 'CS-CU-NU18ZKY'), price: 47990, staff: 'hetal.m', status: 'Pending HO Approval', days: 1, h: 17, mode: 'Cash' });
    mkReq({ branch: 'HMT', cust: 'Ritu Agrawal', pid: pid('Samsung', 'MC28A5013AK'), price: 14490, staff: 'nisha.r', status: 'Approved', days: 1, h: 16, hoRemarks: 'Approved', mode: 'UPI' });
    mkReq({ branch: 'RNS', cust: 'Harsh Modi', pid: pid('LG', 'WAS33'), price: 15700, staff: 'staff.rns', status: 'Approved', days: 0, h: 10, hoRemarks: 'OK to proceed', mode: 'Cash' });
    mkReq({ branch: 'HMT', cust: 'Dhaval Gajjar', pid: pid('Whirlpool', 'Magic Clean 7.0'), price: 17500, staff: 'amit.p', status: 'Rejected', days: 2, h: 14, hoRemarks: 'Price is below the minimum price. Please raise a low price request first.' });
    mkReq({ branch: 'HMT', cust: 'Manisha Brahmbhatt', pid: pid('LG', 'GL-S292RDSX'), price: 28990, staff: 'staff.hmt', status: 'Draft', days: 0, h: 9, mode: 'Cash' });
    const lpUsed = low_price_requests.find(l => l.id === lpA.id); lpUsed.usedBy = '';

    /* ---------- stock movement history ---------- */
    stock.forEach(st => {
      const sold = soldQty[st.productId + st.branch] || 0;
      const extra = (st.branch === 'HMT' && (st.productId === products[10].id || st.productId === products[3].id)) ? 1 : 0;
      stock_moves.push({ id: nid('MOV'), ref: nid('ST'), type: 'Stock In', productId: st.productId, branch: st.branch, qty: st.qty + sold + extra, after: 0, note: 'Opening purchase stock', by: admin.id, date: at(75, 11, 0), createdAt: at(75, 11, 0) });
    });
    // two transfers + adjustment for realism
    const t1 = nid('ST');
    stock_moves.push({ id: nid('MOV'), ref: t1, type: 'Transfer Out', productId: products[10].id, branch: 'HMT', qty: -1, after: 0, note: 'Transfer to RANASAN', by: admin.id, date: at(12, 12, 0), createdAt: at(12, 12, 0) });
    stock_moves.push({ id: nid('MOV'), ref: t1, type: 'Transfer In', productId: products[10].id, branch: 'RNS', qty: 1, after: 0, note: 'Transfer from HIMATNAGAR', by: admin.id, date: at(12, 12, 0), createdAt: at(12, 12, 0) });
    stock_moves.push({ id: nid('MOV'), ref: nid('ST'), type: 'Stock Adjustment', productId: products[3].id, branch: 'HMT', qty: -1, after: 0, note: 'Display piece damaged during shifting', by: admin.id, date: at(9, 15, 0), createdAt: at(9, 15, 0) });
    stock_moves.sort((a, b) => a.date.localeCompare(b.date));
    // fill the running balance
    const bal: Record<string, number> = {};
    stock_moves.forEach(m => { const k = m.productId + m.branch; bal[k] = (bal[k] || 0) + m.qty; m.after = Math.max(0, bal[k]); });
    // keep the live stock exactly in line with the history
    stock.forEach(st => { const b = bal[st.productId + st.branch]; if (b != null) st.qty = Math.max(0, b); });

    /* ---------- notifications & activity ---------- */
    const notifications: any[] = [], activity_logs: any[] = [];
    const N = (kind, title, message, to, ref, days, h) => notifications.push({ id: nid('NTF'), kind, title, message, to, ref, readBy: [], createdAt: at(days, h || 12, R(0, 59)) });
    sale_requests.filter(r => r.status === 'Pending HO Approval').forEach(r => N('sale', 'New Sale Request Received', `${r.id} from ${Q_branch(r.branch)} for ${r.customerName}`, { ho: true }, r.id, 0, 12));
    low_price_requests.filter(r => r.status === 'Pending').forEach(r => N('lowprice', 'Low Price Request Received', `${r.id} from ${Q_branch(r.branch)} for ${P(r.productId).brand} ${P(r.productId).model}`, { ho: true }, r.id, 0, 11));
    sale_requests.filter(r => r.status === 'Approved').forEach(r => N('sale', 'Sale Request Approved', `${r.id} for ${r.customerName} is approved. You can confirm the sale now.`, { branch: r.branch, roles: ['branch_manager', 'branch_staff'] }, r.id, 0, 14));
    sale_requests.filter(r => r.status === 'Rejected').forEach(r => N('sale', 'Sale Request Rejected', `${r.id} for ${r.customerName} was rejected.`, { branch: r.branch }, r.id, 2, 15));
    delivery_requests.filter(d => d.status === 'Assigned').slice(0, 3).forEach(d => N('delivery', 'Delivery Assigned', `${d.id} for ${d.customerName} is assigned to you.`, { user: d.staffId }, d.id, 0, 10));
    delivery_requests.filter(d => d.status === 'Delivered').slice(-3).forEach(d => N('delivery', 'Delivery Completed', `${d.id} delivered to ${d.customerName}.`, { ho: true }, d.id, 1, 17));
    N('price', 'Price Updated by HO', 'Selling prices of Air Conditioners have been updated.', { branch: 'HMT' }, '', 5, 10);
    N('price', 'Price Updated by HO', 'Selling prices of Air Conditioners have been updated.', { branch: 'RNS' }, '', 5, 10);
    N('stock', 'Stock Updated', 'Transfer of 1 Daikin FTKM35 Inverter to RANASAN is complete.', { branch: 'RNS' }, t1, 12, 12);
    notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    sales.slice(-25).forEach(sl => activity_logs.push({ id: nid('LOG'), userId: mgr[sl.branch].id, userName: mgr[sl.branch].name, role: 'branch_manager', branch: sl.branch, action: 'Confirmed sale ' + sl.id, module: 'Sales', ref: sl.id, at: sl.date, createdAt: sl.date }));
    sale_requests.filter(r => ['Pending HO Approval', 'Approved', 'Rejected'].includes(r.status)).forEach(r => activity_logs.push({ id: nid('LOG'), userId: r.createdBy, userName: Q_user(r.createdBy), role: 'branch_staff', branch: r.branch, action: 'Created sale request ' + r.id, module: 'Sales', ref: r.id, at: r.createdAt, createdAt: r.createdAt }));
    low_price_requests.forEach(r => activity_logs.push({ id: nid('LOG'), userId: r.createdBy, userName: Q_user(r.createdBy), role: 'branch_staff', branch: r.branch, action: 'Created low price request ' + r.id, module: 'Low Price', ref: r.id, at: r.createdAt, createdAt: r.createdAt }));
    activity_logs.push({ id: nid('LOG'), userId: admin.id, userName: admin.name, role: 'ho_admin', branch: 'HMT', action: 'Updated price list for Air Conditioners', module: 'Price List', ref: '', at: at(5, 10, 0), createdAt: at(5, 10, 0) });
    activity_logs.push({ id: nid('LOG'), userId: admin.id, userName: admin.name, role: 'ho_admin', branch: 'HMT', action: 'Transferred stock to RANASAN', module: 'Stock', ref: t1, at: at(12, 12, 0), createdAt: at(12, 12, 0) });
    function Q_branch(id) { return (branches.find(b => b.id === id) || {}).name; }
    function Q_user(id) { return (users.find(u => u.id === id) || {}).name; }
    activity_logs.sort((a, b) => b.at.localeCompare(a.at));

    const settings = {
      company: { name: 'Shree Electronics', tagline: 'Home Appliances & Electronics Showroom', address: 'Station Road, Himatnagar, Gujarat 383001', phone: '02772 245118', email: 'care@shreeelectronics.in', gst: '24AABCS1234F1Z5', logo: '' },
      categories: ['Refrigerator', 'Washing Machine', 'Air Conditioner', 'LED TV', 'Water Purifier', 'Microwave', 'Dishwasher', 'Small Appliances'],
      brands: ['Samsung', 'LG', 'Whirlpool', 'Haier', 'Godrej', 'IFB', 'Voltas', 'Daikin', 'Panasonic', 'Sony', 'Bosch'],
      paymentModes: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Finance', 'Other'],
      notify: { sale: true, lowprice: true, delivery: true, stock: true, price: true },
      general: { lowStockLimit: 2, timeSlots: ['10:00 AM - 12:00 PM', '12:00 PM - 03:00 PM', '03:00 PM - 06:00 PM', '06:00 PM - 08:00 PM'] },
      permissions: {}
    };
    return {
      users, branches, products, stock, stock_moves, price_list, customers, sales, sale_requests, low_price_requests, delivery_requests, payments, notifications, activity_logs, settings, counters
    };
  }
};
