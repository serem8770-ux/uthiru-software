// ============================================================
// js/payments.js — M-Pesa Simulation · Uthiru Dumboini Rentals
// ============================================================
// NOTE: To integrate with real M-Pesa Daraja API, replace
//       simulateSTK() with actual fetch() to your backend
//       /api/mpesa/stkpush endpoint. All other logic stays.
// ============================================================

const Payments = {

  // ── M-Pesa STK Push Simulation ─────────────────────────
  async simulateSTK(phone, amount, description) {
    // Simulated 2.5s delay (real STK takes ~3-10s)
    await new Promise(r => setTimeout(r, 2500));

    // 88% success rate for realistic simulation
    const success = Math.random() > 0.12;
    return success
      ? { success: true,  mpesaCode: Utils.generateMpesaCode(),
          message: `M-Pesa payment of ${Utils.formatCurrency(amount)} received from ${phone}.` }
      : { success: false, mpesaCode: null,
          message: 'M-Pesa request failed or timed out. Please check your phone and try again.' };
  },

  // ── Joining Fee ─────────────────────────────────────────
  async processJoiningFee(landlordId) {
    const landlord = DB.getLandlord(landlordId);
    if (!landlord) return { success: false, error: 'Landlord not found.' };
    if (landlord.joiningFeePaid) return { success: false, error: 'Joining fee already paid.' };

    const result = await this.simulateSTK(
      landlord.phone, CONFIG.JOINING_FEE,
      `${CONFIG.APP_NAME} - Landlord Joining Fee`
    );

    const payment = {
      id: Utils.uuid(),
      landlordId,
      landlordName: landlord.name,
      type: 'joining_fee',
      amount: CONFIG.JOINING_FEE,
      status: result.success ? 'success' : 'failed',
      mpesaCode: result.mpesaCode,
      date: new Date().toISOString(),
      description: 'One-time landlord joining fee'
    };
    DB.savePayment(payment);

    if (result.success) {
      const now = new Date().toISOString();
      DB.saveLandlord({
        ...landlord,
        joiningFeePaid: true,
        status: 'active',
        lastRetainerDate: now,
        nextRetainerDate: Utils.addMonths(now, 1)
      });
    }

    return { ...result, payment };
  },

  // ── Monthly Retainer ────────────────────────────────────
  async processRetainer(landlordId) {
    const landlord = DB.getLandlord(landlordId);
    if (!landlord) return { success: false, error: 'Landlord not found.' };
    if (!landlord.joiningFeePaid) return { success: false, error: 'Joining fee not paid yet.' };

    const result = await this.simulateSTK(
      landlord.phone, CONFIG.MONTHLY_RETAINER,
      `${CONFIG.APP_NAME} - Monthly Retainer`
    );

    const payment = {
      id: Utils.uuid(),
      landlordId,
      landlordName: landlord.name,
      type: 'retainer',
      amount: CONFIG.MONTHLY_RETAINER,
      status: result.success ? 'success' : 'failed',
      mpesaCode: result.mpesaCode,
      date: new Date().toISOString(),
      description: 'Monthly retainer payment'
    };
    DB.savePayment(payment);

    if (result.success) {
      const now = new Date().toISOString();
      DB.saveLandlord({
        ...landlord,
        status: 'active',
        lastRetainerDate: now,
        nextRetainerDate: Utils.addMonths(now, 1)
      });
    }

    return { ...result, payment };
  },

  // ── Overdue Check (Admin action) ───────────────────────
  checkOverdueRetainers() {
    const now = new Date();
    let updatedCount = 0;

    DB.getLandlords().forEach(landlord => {
      if (!landlord.joiningFeePaid) return;
      if (!landlord.nextRetainerDate) return;

      const daysPast = Utils.daysBetween(landlord.nextRetainerDate, now.toISOString());

      let newStatus = landlord.status;
      if (daysPast > CONFIG.GRACE_PERIOD_DAYS) {
        newStatus = 'suspended';
      } else if (daysPast > 0) {
        newStatus = 'overdue';
      }

      if (newStatus !== landlord.status) {
        DB.saveLandlord({ ...landlord, status: newStatus });
        updatedCount++;
      }
    });

    return updatedCount;
  },

  // ── Charge All Due Retainers (Admin bulk) ──────────────
  async chargeAllDue() {
    const now = new Date();
    const due = DB.getLandlords().filter(l =>
      l.joiningFeePaid &&
      l.status !== 'pending_payment' &&
      l.nextRetainerDate &&
      new Date(l.nextRetainerDate) <= now
    );

    const results = [];
    for (const landlord of due) {
      const result = await this.processRetainer(landlord.id);
      results.push({ landlord: landlord.name, ...result });
    }
    return results;
  },

  // ── Revenue Helpers ─────────────────────────────────────
  getRevenueByMonth() {
    const byMonth = {};
    DB.getPayments()
      .filter(p => p.status === 'success')
      .forEach(p => {
        const d = new Date(p.date);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        byMonth[key] = (byMonth[key] || 0) + p.amount;
      });
    return byMonth;
  },

  getRevenueBreakdown() {
    const pays = DB.getPayments().filter(p => p.status === 'success');
    return {
      joiningFees: pays.filter(p => p.type === 'joining_fee').reduce((s,p) => s+p.amount, 0),
      retainers:   pays.filter(p => p.type === 'retainer').reduce((s,p) => s+p.amount, 0),
      total:       pays.reduce((s,p) => s+p.amount, 0)
    };
  }
};
