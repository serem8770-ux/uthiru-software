// ============================================================
// js/crm.js — CRM & Leads · Uthiru Dumboini Rentals
// ============================================================

const CRM = {
  STATUSES: {
    'new':       { label: 'New',               color: '#3B82F6', emoji: '🔵' },
    'contacted': { label: 'Contacted',          color: '#F59E0B', emoji: '🟡' },
    'viewing':   { label: 'Viewing Scheduled',  color: '#8B5CF6', emoji: '🟣' },
    'closed':    { label: 'Closed — Rented',    color: '#10B981', emoji: '🟢' },
    'lost':      { label: 'Lost — No Interest', color: '#EF4444', emoji: '🔴' }
  },

  // ── Submit Inquiry (from public listing page) ───────────
  submitInquiry({ name, phone, propertyId, message }) {
    if (!name?.trim()) return { success: false, error: 'Please enter your name.' };
    if (!phone?.trim()) return { success: false, error: 'Please enter your phone number.' };
    if (!propertyId) return { success: false, error: 'Property reference missing.' };

    const property = DB.getProperty(propertyId);
    const lead = {
      id: Utils.uuid(),
      name:          name.trim(),
      phone:         phone.trim(),
      propertyId,
      propertyTitle: property?.title || 'Unknown Property',
      message:       (message || '').trim(),
      status:        'new',
      date:          new Date().toISOString(),
      notes:         ''
    };

    DB.saveLead(lead);
    return { success: true, lead };
  },

  // ── Update Lead ─────────────────────────────────────────
  updateStatus(leadId, status, notes) {
    const lead = DB.getLeads().find(l => l.id === leadId);
    if (!lead) return { success: false, error: 'Lead not found.' };
    DB.saveLead({ ...lead, status, notes: notes ?? lead.notes });
    return { success: true };
  },

  updateNotes(leadId, notes) {
    const lead = DB.getLeads().find(l => l.id === leadId);
    if (!lead) return { success: false, error: 'Lead not found.' };
    DB.saveLead({ ...lead, notes });
    return { success: true };
  },

  deleteLead(leadId) {
    DB.deleteLead(leadId);
    return { success: true };
  },

  // ── Render Helpers ──────────────────────────────────────
  renderLeadRow(lead) {
    const st = this.STATUSES[lead.status] || this.STATUSES['new'];
    const statusOpts = Object.entries(this.STATUSES)
      .map(([k,v]) => `<option value="${k}" ${k===lead.status?'selected':''}>${v.label}</option>`)
      .join('');

    return `
      <tr data-lead-id="${lead.id}">
        <td>
          <div class="lead-name">${Utils.sanitize(lead.name)}</div>
          <div class="lead-phone"><a href="tel:${lead.phone}">${Utils.sanitize(lead.phone)}</a></div>
        </td>
        <td class="lead-property">${Utils.sanitize(lead.propertyTitle)}</td>
        <td class="lead-msg">${Utils.sanitize(lead.message || '—')}</td>
        <td>
          <select class="status-select" style="border-color:${st.color}"
            onchange="crmChangeStatus('${lead.id}', this.value)">
            ${statusOpts}
          </select>
        </td>
        <td>
          <input class="notes-input" type="text" value="${Utils.sanitize(lead.notes)}"
            placeholder="Add notes…" onblur="crmSaveNotes('${lead.id}', this.value)">
        </td>
        <td class="lead-date">${Utils.timeAgo(lead.date)}</td>
        <td>
          <button class="btn-icon btn-delete" onclick="crmDeleteLead('${lead.id}')" title="Delete Lead">🗑</button>
        </td>
      </tr>`;
  },

  renderLandlordRow(landlord) {
    const statusMeta = {
      'active':          { label: 'Active',    cls: 'status-active' },
      'overdue':         { label: 'Overdue',   cls: 'status-overdue' },
      'suspended':       { label: 'Suspended', cls: 'status-suspended' },
      'pending_payment': { label: 'Pending',   cls: 'status-pending' }
    };
    const sm = statusMeta[landlord.status] || statusMeta['pending_payment'];
    const propCount = DB.getPropertiesByLandlord(landlord.id).length;
    const daysUntil = landlord.nextRetainerDate
      ? Utils.daysBetween(new Date().toISOString(), landlord.nextRetainerDate)
      : null;
    const nextLabel = daysUntil === null ? '—'
      : daysUntil < 0 ? `<span style="color:#EF4444">${Math.abs(daysUntil)}d overdue</span>`
      : `${daysUntil}d`;

    return `
      <tr>
        <td>
          <div class="ll-name">${Utils.sanitize(landlord.name)}</div>
          <div class="ll-phone">${Utils.sanitize(landlord.phone)}</div>
        </td>
        <td>${Utils.sanitize(landlord.email || '—')}</td>
        <td><span class="status-badge ${sm.cls}">${sm.label}</span></td>
        <td>${propCount}</td>
        <td>${Utils.formatDate(landlord.nextRetainerDate)}<br><small>${nextLabel}</small></td>
        <td>
          <div class="action-btns">
            <button class="btn-icon btn-green" onclick="adminChargeRetainer('${landlord.id}')" title="Charge Retainer">💳</button>
            <button class="btn-icon btn-edit"  onclick="adminEditLandlord('${landlord.id}')"  title="Edit">✏</button>
            <button class="btn-icon btn-delete" onclick="adminDeleteLandlord('${landlord.id}')" title="Delete">🗑</button>
          </div>
        </td>
      </tr>`;
  },

  renderPaymentRow(payment) {
    const typeColors = { joining_fee: '#F7C948', retainer: '#00A651' };
    const typeLabels = { joining_fee: 'Joining Fee', retainer: 'Retainer' };
    const color = typeColors[payment.type] || '#8B9AB1';
    const statusEl = payment.status === 'success'
      ? `<span class="pay-status pay-ok">✓ Success</span>`
      : `<span class="pay-status pay-fail">✗ Failed</span>`;

    return `
      <tr>
        <td>${Utils.sanitize(payment.landlordName)}</td>
        <td><span class="badge-sm" style="background:${color}20;color:${color}">${typeLabels[payment.type]||payment.type}</span></td>
        <td>${Utils.formatCurrency(payment.amount)}</td>
        <td>${statusEl}</td>
        <td class="mpesa-code">${payment.mpesaCode || '—'}</td>
        <td>${Utils.formatDateTime(payment.date)}</td>
      </tr>`;
  }
};
