// ============================================================
// js/listings.js — Property Listings · Uthiru Dumboini Rentals
// ============================================================

const Listings = {
  TYPES: {
    'bedsitter': { label: 'Bedsitter',       icon: '🛏', color: '#8B5CF6' },
    '1br':       { label: '1 Bedroom',        icon: '🛋', color: '#3B82F6' },
    '2br':       { label: '2 Bedroom',        icon: '🏠', color: '#10B981' },
    '3br':       { label: '3 Bedroom',        icon: '🏘', color: '#F59E0B' },
    'shop':      { label: 'Shop/Commercial',  icon: '🏪', color: '#EF4444' }
  },

  FLOORS: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', 'Penthouse'],

  AMENITIES: [
    'Running Water', 'Borehole', 'Security Guard', 'CCTV',
    'Parking', 'Balcony', 'Private Compound', 'Electricity',
    'DSTV Ready', 'WiFi Ready', 'Kitchenette', 'Storage Room',
    'High Foot Traffic', 'Frontage Parking', 'Generator Backup'
  ],

  // ── CRUD ────────────────────────────────────────────────
  create(landlordId, data) {
    const landlord = DB.getLandlord(landlordId);
    if (!landlord) return { success: false, error: 'Landlord not found.' };
    if (!data.title?.trim()) return { success: false, error: 'Property title is required.' };
    if (!data.type) return { success: false, error: 'Property type is required.' };
    if (!data.price || isNaN(data.price)) return { success: false, error: 'Valid price is required.' };
    if (!data.location?.trim()) return { success: false, error: 'Location is required.' };

    const property = {
      id: Utils.uuid(),
      landlordId,
      landlordName: landlord.name,
      title:       data.title.trim(),
      type:        data.type,
      price:       parseInt(data.price),
      deposit:     parseInt(data.deposit) || parseInt(data.price) * 2,
      location:    data.location.trim(),
      description: (data.description || '').trim(),
      amenities:   Array.isArray(data.amenities) ? data.amenities : [],
      status:      'vacant',
      floor:       data.floor || 'Ground Floor',
      furnished:   data.furnished === true || data.furnished === 'true',
      contact:     data.contact || landlord.phone,
      dateAdded:   new Date().toISOString(),
      bedrooms:    parseInt(data.bedrooms) || 0,
      bathrooms:   parseInt(data.bathrooms) || 1,
      sqft:        parseInt(data.sqft) || 0,
      icon:        this.TYPES[data.type]?.icon || '🏠'
    };

    DB.saveProperty(property);
    return { success: true, property };
  },

  update(propertyId, data) {
    const prop = DB.getProperty(propertyId);
    if (!prop) return { success: false, error: 'Property not found.' };

    const type = data.type || prop.type;
    const updated = {
      ...prop,
      title:       (data.title || prop.title).trim(),
      type,
      price:       parseInt(data.price)    || prop.price,
      deposit:     parseInt(data.deposit)  || prop.deposit,
      location:    (data.location || prop.location).trim(),
      description: (data.description !== undefined ? data.description : prop.description).trim(),
      amenities:   Array.isArray(data.amenities) ? data.amenities : prop.amenities,
      status:      data.status || prop.status,
      floor:       data.floor  || prop.floor,
      furnished:   data.furnished === true || data.furnished === 'true',
      contact:     data.contact || prop.contact,
      bedrooms:    parseInt(data.bedrooms) ?? prop.bedrooms,
      bathrooms:   parseInt(data.bathrooms) ?? prop.bathrooms,
      sqft:        parseInt(data.sqft) || prop.sqft,
      icon:        this.TYPES[type]?.icon || prop.icon
    };

    DB.saveProperty(updated);
    return { success: true, property: updated };
  },

  delete(propertyId) {
    DB.deleteProperty(propertyId);
    return { success: true };
  },

  toggleStatus(propertyId) {
    const prop = DB.getProperty(propertyId);
    if (!prop) return { success: false, error: 'Property not found.' };
    const updated = { ...prop, status: prop.status === 'vacant' ? 'occupied' : 'vacant' };
    DB.saveProperty(updated);
    return { success: true, property: updated };
  },

  // ── Filter & Sort ───────────────────────────────────────
  filter(properties, filters = {}) {
    let list = [...properties];

    if (filters.type && filters.type !== 'all')
      list = list.filter(p => p.type === filters.type);

    if (filters.minPrice)
      list = list.filter(p => p.price >= parseInt(filters.minPrice));

    if (filters.maxPrice)
      list = list.filter(p => p.price <= parseInt(filters.maxPrice));

    if (filters.furnished !== undefined && filters.furnished !== 'all')
      list = list.filter(p => p.furnished === (filters.furnished === 'true'));

    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    const sort = filters.sort || 'newest';
    if (sort === 'price_asc')  list.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));

    return list;
  },

  // ── Render Helpers ──────────────────────────────────────
  renderPublicCard(property) {
    const type = this.TYPES[property.type] || { label: property.type, icon: '🏠', color: '#10B981' };
    const chips = (property.amenities || []).slice(0, 3)
      .map(a => `<span class="amenity-chip">${Utils.sanitize(a)}</span>`).join('');

    return `
      <div class="property-card" data-id="${property.id}">
        <div class="card-header" style="--type-color: ${type.color}">
          <div class="card-icon-wrap"><span class="card-icon">${property.icon || type.icon}</span></div>
          <div class="card-badges">
            <span class="badge-type" style="background:${type.color}">${type.label}</span>
            ${property.furnished ? '<span class="badge-furnished">✨ Furnished</span>' : ''}
          </div>
        </div>
        <div class="card-body">
          <h3 class="prop-title">${Utils.sanitize(property.title)}</h3>
          <p class="prop-location"><span class="loc-icon">📍</span>${Utils.sanitize(property.location)}</p>
          <div class="prop-price-row">
            <span class="prop-price">${Utils.formatCurrency(property.price)}<span class="price-mo">/mo</span></span>
            <span class="prop-deposit">Dep: ${Utils.formatCurrency(property.deposit)}</span>
          </div>
          <div class="prop-meta">
            ${property.bedrooms > 0 ? `<span>🛏 ${property.bedrooms} Bed</span>` : ''}
            ${property.bathrooms  ? `<span>🚿 ${property.bathrooms} Bath</span>` : ''}
            ${property.floor      ? `<span>🏢 ${property.floor}</span>` : ''}
            ${property.sqft       ? `<span>📐 ${property.sqft} sqft</span>` : ''}
          </div>
          <div class="prop-amenities">${chips}</div>
        </div>
        <div class="card-footer">
          <button class="btn-inquire" onclick="openInquiry('${property.id}')">
            💬 Inquire
          </button>
          <a href="tel:${property.contact}" class="btn-call">📞 Call</a>
        </div>
      </div>`;
  },

  renderAdminRow(property) {
    const type = this.TYPES[property.type] || { label: property.type, color: '#10B981' };
    const statusClass = property.status === 'vacant' ? 'status-vacant' : 'status-occupied';
    const statusLabel = property.status === 'vacant' ? '🟢 Vacant' : '🔴 Occupied';

    return `
      <tr>
        <td><span class="prop-icon-sm">${property.icon || '🏠'}</span> ${Utils.sanitize(property.title)}</td>
        <td><span class="badge-sm" style="background:${type.color}20;color:${type.color}">${type.label}</span></td>
        <td>${Utils.sanitize(property.location)}</td>
        <td>${Utils.formatCurrency(property.price)}</td>
        <td><span class="${statusClass}">${statusLabel}</span></td>
        <td>${Utils.sanitize(property.landlordName)}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon btn-toggle" onclick="adminToggleProp('${property.id}')" title="Toggle Status">⇄</button>
            <button class="btn-icon btn-edit"   onclick="adminEditProp('${property.id}')"   title="Edit">✏</button>
            <button class="btn-icon btn-delete" onclick="adminDeleteProp('${property.id}')" title="Delete">🗑</button>
          </div>
        </td>
      </tr>`;
  },

  renderLandlordRow(property) {
    const type = this.TYPES[property.type] || { label: property.type, color: '#10B981' };
    const statusClass = property.status === 'vacant' ? 'status-vacant' : 'status-occupied';
    const statusLabel = property.status === 'vacant' ? 'Vacant' : 'Occupied';

    return `
      <tr>
        <td>${property.icon || '🏠'} ${Utils.sanitize(property.title)}</td>
        <td><span class="badge-sm" style="background:${type.color}20;color:${type.color}">${type.label}</span></td>
        <td>${Utils.formatCurrency(property.price)}/mo</td>
        <td><span class="${statusClass}">${statusLabel}</span></td>
        <td>${Utils.formatDate(property.dateAdded)}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon btn-toggle" onclick="llToggleProp('${property.id}')" title="Toggle Status">⇄</button>
            <button class="btn-icon btn-edit"   onclick="llEditProp('${property.id}')"   title="Edit">✏</button>
            <button class="btn-icon btn-delete" onclick="llDeleteProp('${property.id}')" title="Delete">🗑</button>
          </div>
        </td>
      </tr>`;
  }
};
