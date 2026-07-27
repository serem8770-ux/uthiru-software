# 🏘 Uthiru Dumboini Rentals

> **The #1 rental agent portal for Uthiru Dumboini, Nairobi** — manage vacant listings, onboard landlords, collect M-Pesa payments, and track CRM leads from one dashboard.

🌐 **Live Site:** [serem8770-ux.github.io/uthiru-software](https://serem8770-ux.github.io/uthiru-software/)

---

## 📸 Pages

| Page | Description | Access |
|---|---|---|
| [`index.html`](index.html) | Public vacancy listings for tenants | Open |
| [`landlord.html`](landlord.html) | Landlord registration & dashboard | Phone + Password |
| [`admin.html`](admin.html) | Agent CRM dashboard | admin / admin123 |

---

## ✨ Features

- 🏠 **Vacancy Listings** — filterable by type (Bedsitter, 1BR, 2BR, 3BR, Shop), price, furnished status
- 💬 **Tenant Inquiries** — lead capture form that feeds directly into the CRM
- 💳 **M-Pesa Payments** — KSh 2,000 joining fee + KSh 500/month retainer via STK Push simulation
- 📅 **Auto Retainer Billing** — tracks due dates, marks overdue, suspends non-payers after grace period
- 👥 **Landlord Management** — full CRUD, status management, individual & bulk retainer charging
- 📊 **CRM Dashboard** — leads pipeline (New → Contacted → Viewing → Closed), revenue chart, payment log
- 🌙 **Kenya-inspired Design** — dark theme, Kenyan green & gold palette, glassmorphism cards

---

## 🔑 Demo Credentials

### Landlord Portal
| Field | Value |
|---|---|
| Phone | `0712345678` |
| Password | `pass1234` |

### Agent CRM (Admin)
| Field | Value |
|---|---|
| Username | `admin` |
| Password | `admin123` |

---

## 💰 Pricing Model

| Fee | Amount | When |
|---|---|---|
| Joining fee | **KSh 2,000** (once) | On landlord registration |
| Monthly retainer | **KSh 500/month** | Auto-charged monthly |
| Grace period | 7 days | Before overdue status |
| Suspension | After grace expires | Listings hidden from public |

---

## 🗂 Project Structure

```
uthiru-software/
├── index.html          # Public tenant listings
├── landlord.html       # Landlord portal
├── admin.html          # Agent CRM dashboard
├── .nojekyll           # GitHub Pages config
├── css/
│   ├── main.css        # Global design system
│   ├── landing.css     # Landing page styles
│   └── dashboard.css   # Dashboard styles
└── js/
    ├── app.js          # Data layer (localStorage)
    ├── auth.js         # Authentication
    ├── payments.js     # M-Pesa simulation
    ├── listings.js     # Property CRUD
    └── crm.js          # CRM lead management
```

---

## 🔧 Tech Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Storage:** Browser localStorage (no backend required)
- **Fonts:** Google Fonts (Outfit + Inter)
- **Deployment:** GitHub Pages
- **Payments:** M-Pesa Daraja API ready (currently simulated)

---

## 🚀 Upgrading to Real M-Pesa

In `js/payments.js`, replace `simulateSTK()`:

```javascript
async simulateSTK(phone, amount, description) {
  const resp = await fetch('/api/mpesa/stkpush', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, amount, description })
  });
  return resp.json(); // { success, mpesaCode, message }
}
```

---

## 📞 Contact

**Uthiru Dumboini Rentals Agent**
- 📱 0712 345 678
- ✉️ info@dumboinirentals.co.ke
- 📍 Uthiru Dumboini, Nairobi, Kenya

---

*© 2026 Uthiru Dumboini Rentals. All rights reserved.*
