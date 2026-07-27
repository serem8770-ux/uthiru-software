// ============================================================
// js/auth.js — Authentication · Uthiru Dumboini Rentals
// ============================================================

const Auth = {
  SK: 'udr_session',

  // ── Landlord Registration ───────────────────────────────
  registerLandlord({ name, phone, email, password, confirmPassword }) {
    if (!name?.trim() || !phone?.trim() || !password) {
      return { success: false, error: 'Please fill all required fields.' };
    }
    if (password !== confirmPassword) {
      return { success: false, error: 'Passwords do not match.' };
    }
    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }
    const phoneClean = phone.replace(/\s+/g, '');
    if (DB.getLandlordByPhone(phoneClean)) {
      return { success: false, error: 'An account with this phone number already exists.' };
    }

    const landlord = {
      id: Utils.uuid(),
      name: name.trim(),
      phone: phoneClean,
      email: (email || '').trim(),
      password: btoa(password),
      status: 'pending_payment',
      joinDate: new Date().toISOString(),
      lastRetainerDate: null,
      nextRetainerDate: null,
      joiningFeePaid: false,
      notes: ''
    };

    DB.saveLandlord(landlord);
    return { success: true, landlord };
  },

  // ── Landlord Login ──────────────────────────────────────
  loginLandlord(phone, password) {
    const phoneClean = (phone || '').replace(/\s+/g, '');
    const landlord = DB.getLandlordByPhone(phoneClean);
    if (!landlord) {
      return { success: false, error: 'No account found with this phone number.' };
    }
    if (landlord.password !== btoa(password)) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Check if joining fee is still pending
    if (!landlord.joiningFeePaid || landlord.status === 'pending_payment') {
      return { success: true, landlord, requiresPayment: true };
    }

    this._setSession({ type: 'landlord', id: landlord.id });
    return { success: true, landlord, requiresPayment: false };
  },

  // ── Admin Login ─────────────────────────────────────────
  loginAdmin(username, password) {
    if (username === CONFIG.ADMIN_USER && password === CONFIG.ADMIN_PASS) {
      this._setSession({ type: 'admin', id: 'admin' });
      return { success: true };
    }
    return { success: false, error: 'Invalid credentials. Try admin / admin123' };
  },

  // ── Session Helpers ─────────────────────────────────────
  _setSession(data) {
    sessionStorage.setItem(this.SK, JSON.stringify(data));
  },

  getSession() {
    try { return JSON.parse(sessionStorage.getItem(this.SK)); } catch { return null; }
  },

  getCurrentLandlord() {
    const s = this.getSession();
    if (!s || s.type !== 'landlord') return null;
    return DB.getLandlord(s.id);
  },

  isAdminLoggedIn()    { const s = this.getSession(); return !!(s && s.type === 'admin'); },
  isLandlordLoggedIn() { const s = this.getSession(); return !!(s && s.type === 'landlord'); },

  logout(redirect = 'index.html') {
    sessionStorage.removeItem(this.SK);
    window.location.href = redirect;
  },

  requireAdmin() {
    if (!this.isAdminLoggedIn()) {
      window.location.href = 'admin.html';
      return false;
    }
    return true;
  },

  requireLandlord() {
    if (!this.isLandlordLoggedIn()) {
      window.location.href = 'landlord.html';
      return false;
    }
    return true;
  },

  // Update landlord password
  changePassword(landlordId, currentPass, newPass, confirmPass) {
    const landlord = DB.getLandlord(landlordId);
    if (!landlord) return { success: false, error: 'Account not found.' };
    if (landlord.password !== btoa(currentPass)) return { success: false, error: 'Current password is incorrect.' };
    if (newPass !== confirmPass) return { success: false, error: 'New passwords do not match.' };
    if (newPass.length < 6) return { success: false, error: 'Password must be at least 6 characters.' };
    DB.saveLandlord({ ...landlord, password: btoa(newPass) });
    return { success: true };
  }
};
