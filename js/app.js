// ============================================================
// js/app.js — Core Data Layer · Uthiru Dumboini Rentals
// ============================================================

const CONFIG = {
  JOINING_FEE: 2000,
  MONTHLY_RETAINER: 500,
  APP_NAME: 'Dumboini Rentals',
  APP_TAGLINE: 'Find Your Perfect Home in Uthiru Dumboini',
  GRACE_PERIOD_DAYS: 7,
  CURRENCY: 'KSh',
  AGENT_PHONE: '0712 345 678',
  AGENT_EMAIL: 'info@dumboinirentals.co.ke',
  AGENT_NAME: 'Dumboini Rentals',
  ADMIN_USER: 'admin',
  ADMIN_PASS: 'admin123'
};

// ── Utilities ──────────────────────────────────────────────
const Utils = {
  uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  },

  formatCurrency(amount) {
    return `${CONFIG.CURRENCY} ${Number(amount).toLocaleString('en-KE')}`;
  },

  formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-KE', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  },

  formatDateTime(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-KE', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  },

  addMonths(dateStr, months) {
    const d = new Date(dateStr);
    d.setMonth(d.getMonth() + months);
    return d.toISOString();
  },

  daysBetween(from, to) {
    return Math.ceil((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24));
  },

  generateMpesaCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 10; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  },

  showToast(message, type = 'success') {
    document.querySelectorAll('.toast-notification').forEach(t => t.remove());
    const icons = { success: '✓', error: '✗', info: 'ℹ', warning: '⚠' };
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ'}</span><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 350); }, 4000);
  },

  sanitize(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  },

  timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return Utils.formatDate(dateStr);
  }
};

// ── Database Layer ──────────────────────────────────────────
const DB = {
  P: 'udr_',

  _get(k) {
    try { return JSON.parse(localStorage.getItem(this.P + k)); } catch { return null; }
  },

  _set(k, v) {
    try { localStorage.setItem(this.P + k, JSON.stringify(v)); } catch (e) { console.error(e); }
  },

  // LANDLORDS
  getLandlords()          { return this._get('landlords') || []; },
  getLandlord(id)         { return this.getLandlords().find(l => l.id === id) || null; },
  getLandlordByPhone(ph)  { return this.getLandlords().find(l => l.phone === ph) || null; },

  saveLandlord(landlord) {
    const list = this.getLandlords();
    const i = list.findIndex(l => l.id === landlord.id);
    if (i >= 0) list[i] = { ...list[i], ...landlord }; else list.push(landlord);
    this._set('landlords', list);
    return landlord;
  },

  deleteLandlord(id) {
    this._set('landlords', this.getLandlords().filter(l => l.id !== id));
    this._set('properties', this.getProperties().filter(p => p.landlordId !== id));
  },

  // PROPERTIES
  getProperties()              { return this._get('properties') || []; },
  getProperty(id)              { return this.getProperties().find(p => p.id === id) || null; },
  getPropertiesByLandlord(lid) { return this.getProperties().filter(p => p.landlordId === lid); },

  getVacantProperties() {
    const activeIds = new Set(this.getLandlords().filter(l => l.status !== 'suspended').map(l => l.id));
    return this.getProperties().filter(p => p.status === 'vacant' && activeIds.has(p.landlordId));
  },

  saveProperty(property) {
    const list = this.getProperties();
    const i = list.findIndex(p => p.id === property.id);
    if (i >= 0) list[i] = { ...list[i], ...property }; else list.push(property);
    this._set('properties', list);
    return property;
  },

  deleteProperty(id) { this._set('properties', this.getProperties().filter(p => p.id !== id)); },

  // PAYMENTS
  getPayments()               { return this._get('payments') || []; },
  getPaymentsByLandlord(lid)  { return this.getPayments().filter(p => p.landlordId === lid); },

  savePayment(payment) {
    const list = this.getPayments();
    list.unshift(payment);
    this._set('payments', list);
    return payment;
  },

  // LEADS
  getLeads() { return this._get('leads') || []; },

  saveLead(lead) {
    const list = this.getLeads();
    const i = list.findIndex(l => l.id === lead.id);
    if (i >= 0) list[i] = { ...list[i], ...lead }; else list.unshift(lead);
    this._set('leads', list);
    return lead;
  },

  deleteLead(id) { this._set('leads', this.getLeads().filter(l => l.id !== id)); },

  // INIT
  isReady() { return this._get('initialized') === true; },

  init() {
    if (!this.isReady()) { this._seed(); this._set('initialized', true); }
  },

  resetAll() {
    ['landlords','properties','payments','leads','initialized'].forEach(k => localStorage.removeItem(this.P + k));
    location.reload();
  },

  _seed() {
    const now = new Date();
    const mo = (m) => new Date(now.getFullYear(), now.getMonth() + m, now.getDate()).toISOString();

    const landlords = [
      { id:'l1', name:'James Mwangi', phone:'0712345678', email:'james.mwangi@gmail.com',
        password: btoa('pass1234'), status:'active', joinDate: mo(-3),
        lastRetainerDate: mo(-1), nextRetainerDate: mo(0),
        joiningFeePaid: true, notes:'Has 3 units in Phase 2. Reliable payer.' },
      { id:'l2', name:'Mary Njeri', phone:'0798765432', email:'mary.njeri@gmail.com',
        password: btoa('pass1234'), status:'active', joinDate: mo(-2),
        lastRetainerDate: mo(-1), nextRetainerDate: mo(0),
        joiningFeePaid: true, notes:'Has 2 bedsitters near the market.' },
      { id:'l3', name:'Peter Kamau', phone:'0722111222', email:'peter.kamau@gmail.com',
        password: btoa('pass1234'), status:'overdue', joinDate: mo(-5),
        lastRetainerDate: mo(-2), nextRetainerDate: mo(-1),
        joiningFeePaid: true, notes:'Retainer overdue — follow up required.' }
    ];

    const properties = [
      { id:'p1', landlordId:'l1', landlordName:'James Mwangi',
        title:'Spacious 2 Bedroom Apartment', type:'2br', price:12000, deposit:24000,
        location:'Dumboini Phase 2, Near Market', floor:'1st Floor',
        description:'Well-maintained 2BR apartment with large windows, good ventilation, and convenient location near Uthiru market and matatu stage.',
        amenities:['Running Water','Security Guard','Parking','Balcony'],
        status:'vacant', furnished:false, contact:'0712345678',
        dateAdded: mo(-2), bedrooms:2, bathrooms:1, sqft:650, icon:'🏠' },

      { id:'p2', landlordId:'l1', landlordName:'James Mwangi',
        title:'Cozy 1 Bedroom Unit', type:'1br', price:8500, deposit:17000,
        location:'Dumboini Phase 2, Block B', floor:'Ground Floor',
        description:'Neat 1BR unit on ground floor with direct access to compound. Ideal for a couple or single professional.',
        amenities:['Running Water','Security Guard','Parking'],
        status:'occupied', furnished:false, contact:'0712345678',
        dateAdded: mo(-3), bedrooms:1, bathrooms:1, sqft:450, icon:'🏡' },

      { id:'p3', landlordId:'l1', landlordName:'James Mwangi',
        title:'Large 3 Bedroom Family House', type:'3br', price:18000, deposit:36000,
        location:'Dumboini Phase 1, Cul-de-sac', floor:'Ground Floor',
        description:'Spacious 3BR house perfect for a family. Large kitchen, private yard, and borehole water. Very quiet neighbourhood.',
        amenities:['Running Water','Borehole','Private Compound','Parking','DSTV Ready'],
        status:'vacant', furnished:false, contact:'0712345678',
        dateAdded: mo(-1), bedrooms:3, bathrooms:2, sqft:950, icon:'🏘' },

      { id:'p4', landlordId:'l2', landlordName:'Mary Njeri',
        title:'Affordable Bedsitter — Near Stage', type:'bedsitter', price:4500, deposit:9000,
        location:'Dumboini, Near Matatu Stage', floor:'2nd Floor',
        description:'Clean and affordable bedsitter near the matatu stage. Perfect for a single professional commuting to Nairobi CBD.',
        amenities:['Running Water','Common Security'],
        status:'vacant', furnished:false, contact:'0798765432',
        dateAdded: mo(-1), bedrooms:0, bathrooms:1, sqft:200, icon:'🛏' },

      { id:'p5', landlordId:'l2', landlordName:'Mary Njeri',
        title:'Furnished Studio Bedsitter', type:'bedsitter', price:6000, deposit:12000,
        location:'Dumboini Market Area', floor:'1st Floor',
        description:'Compact studio-style bedsitter with its own bathroom and kitchenette. Available furnished with basic furniture.',
        amenities:['Running Water','Security','Kitchenette','WiFi Ready'],
        status:'vacant', furnished:true, contact:'0798765432',
        dateAdded: mo(0), bedrooms:0, bathrooms:1, sqft:240, icon:'🛋' },

      { id:'p6', landlordId:'l3', landlordName:'Peter Kamau',
        title:'Prime Shop Space — Main Road', type:'shop', price:15000, deposit:30000,
        location:'Dumboini Main Road, Ground Level', floor:'Ground Floor',
        description:'Prime commercial space on the main road with very high foot traffic. Ideal for retail, salon, pharmacy, or food business.',
        amenities:['Electricity','Water','Frontage Parking','High Foot Traffic'],
        status:'vacant', furnished:false, contact:'0722111222',
        dateAdded: mo(-1), bedrooms:0, bathrooms:0, sqft:300, icon:'🏪' }
    ];

    const mkPay = (lid, name, type, amount, status, code, daysAgo, desc) => ({
      id: Utils.uuid(), landlordId: lid, landlordName: name, type, amount, status,
      mpesaCode: code,
      date: new Date(now.getTime() - daysAgo * 86400000).toISOString(),
      description: desc
    });

    const payments = [
      mkPay('l1','James Mwangi','joining_fee', 2000,'success','QJK2B0D123', 90, 'One-time landlord joining fee'),
      mkPay('l1','James Mwangi','retainer',     500,'success','RMK5C1E456', 60, 'Monthly retainer – Month 1'),
      mkPay('l1','James Mwangi','retainer',     500,'success','TNL8D3F789', 30, 'Monthly retainer – Month 2'),
      mkPay('l2','Mary Njeri',  'joining_fee', 2000,'success','UPM1G4H012', 60, 'One-time landlord joining fee'),
      mkPay('l2','Mary Njeri',  'retainer',     500,'success','VQN2H5J345', 30, 'Monthly retainer – Month 1'),
      mkPay('l3','Peter Kamau', 'joining_fee', 2000,'success','WRO3I6K678',150, 'One-time landlord joining fee'),
      mkPay('l3','Peter Kamau', 'retainer',     500,'success','XSP4J7L901', 90, 'Monthly retainer – Month 1'),
      mkPay('l3','Peter Kamau', 'retainer',     500,'success','YTQ5K8M234', 60, 'Monthly retainer – Month 2'),
      mkPay('l3','Peter Kamau', 'retainer',     500,'failed',  null,         30, 'Monthly retainer – Month 3 (FAILED)')
    ];

    const leads = [
      { id: Utils.uuid(), name:'Alice Wambui', phone:'0700111222',
        propertyId:'p1', propertyTitle:'Spacious 2 Bedroom Apartment',
        message:'I am interested in the 2BR apartment. When can I view it?',
        status:'new', date: new Date(now.getTime() - 2*86400000).toISOString(), notes:'' },
      { id: Utils.uuid(), name:'David Ochieng', phone:'0733444555',
        propertyId:'p4', propertyTitle:'Affordable Bedsitter — Near Stage',
        message:'Is the bedsitter still available? I need by 1st of next month.',
        status:'contacted', date: new Date(now.getTime() - 5*86400000).toISOString(),
        notes:'Called back. Interested. Viewing scheduled for Saturday.' }
    ];

    this._set('landlords', landlords);
    this._set('properties', properties);
    this._set('payments', payments);
    this._set('leads', leads);
  }
};

// ── Statistics ──────────────────────────────────────────────
const Stats = {
  getSummary() {
    const landlords  = DB.getLandlords();
    const properties = DB.getProperties();
    const payments   = DB.getPayments();
    const leads      = DB.getLeads();
    const now        = new Date();

    const successPay  = payments.filter(p => p.status === 'success');
    const totalRev    = successPay.reduce((s, p) => s + p.amount, 0);
    const monthlyRev  = successPay
      .filter(p => { const d = new Date(p.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })
      .reduce((s, p) => s + p.amount, 0);

    return {
      totalLandlords:    landlords.length,
      activeLandlords:   landlords.filter(l => l.status === 'active').length,
      overdueLandlords:  landlords.filter(l => l.status === 'overdue').length,
      suspendedLandlords:landlords.filter(l => l.status === 'suspended').length,
      totalProperties:   properties.length,
      vacantProperties:  properties.filter(p => p.status === 'vacant').length,
      occupiedProperties:properties.filter(p => p.status === 'occupied').length,
      newLeads:          leads.filter(l => l.status === 'new').length,
      totalLeads:        leads.length,
      totalRevenue:      totalRev,
      monthlyRevenue:    monthlyRev,
      totalPayments:     payments.length
    };
  }
};

// Initialize DB on load
DB.init();
