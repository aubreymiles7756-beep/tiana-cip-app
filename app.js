/* Tiana Beauty Lounge — MMK VIP App Logic */

const DB_KEYS = {
  CUSTOMERS: 'tiana_pwa_customers_v1',
  ACTIVITIES: 'tiana_pwa_activities_v1',
  STAFF: 'tiana_pwa_staff_v1',
  ACTIVE_STAFF: 'tiana_pwa_active_staff_v1',
  ADMIN_PIN: 'tiana_pwa_admin_pin_v1',
  BANNER_HIDDEN: 'tiana_pwa_banner_hidden_v1'
};

const VALID_TIERS = ['Silver', 'Gold', 'VIP'];

const SEED_CUSTOMERS = [
  {
    id: 'c-101',
    memberId: 'TBL-2026-8841',
    name: 'မသီရိ (Ma Thiri)',
    phone: '09-795112233',
    tier: 'VIP',
    expiry: '2027-12-31',
    points: 1250,
    totalMmk: 1250000,
    notes: 'Signature Hydra Facial နှင့် Keratin Hair Spa ပုံမှန်လုပ်လေ့ရှိသည်။'
  },
  {
    id: 'c-102',
    memberId: 'TBL-2026-5429',
    name: 'ဒေါ်ခင်မာလာ (Daw Khin Marlar)',
    phone: '09-421009876',
    tier: 'Gold',
    expiry: '2027-09-15',
    points: 480,
    totalMmk: 480000,
    notes: 'Anti-aging facial treatment နှင့် Nail Gel Art နှစ်သက်သည်။'
  },
  {
    id: 'c-103',
    memberId: 'TBL-2026-3104',
    name: 'ဆုမြတ်နိုး (Su Myat Noe)',
    phone: '09-974556611',
    tier: 'Silver',
    expiry: '2027-06-20',
    points: 185,
    totalMmk: 185000,
    notes: 'Sensitive skin ဖြစ်၍ Organic serum သီးသန့်သုံးရန်။'
  },
  {
    id: 'c-104',
    memberId: 'TBL-2026-9912',
    name: 'Dr. နှင်းဝတ်ရည် (Hnin Wutyi)',
    phone: '09-51233445',
    tier: 'VIP',
    expiry: '2028-01-15',
    points: 2150,
    totalMmk: 2150000,
    notes: 'Weekend booking ဦးစားပေးရန်။ Rose herbal tea ကြိုက်သည်။'
  },
  {
    id: 'c-105',
    memberId: 'TBL-2026-6720',
    name: 'မေဇင်အောင် (May Zin Aung)',
    phone: '09-250887744',
    tier: 'Gold',
    expiry: '2027-11-01',
    points: 620,
    totalMmk: 620000,
    notes: 'Eyelash extension နှင့် Whitening body scrub ပုံမှန်ယူသည်။'
  }
];

const SEED_ACTIVITIES = [
  {
    id: 'act-1',
    timestamp: '2026-11-30 14:20',
    customerId: 'c-101',
    customerName: 'မသီရိ (Ma Thiri)',
    type: 'SPENDING',
    mmk: 250000,
    points: 250,
    reason: 'Luxury Gold Facial & Keratin Hair Spa',
    staffName: 'Daw Tiana (Owner)'
  },
  {
    id: 'act-2',
    timestamp: '2026-11-30 11:45',
    customerId: 'c-102',
    customerName: 'ဒေါ်ခင်မာလာ (Daw Khin Marlar)',
    type: 'POINTS_ADD',
    mmk: 0,
    points: 50,
    reason: 'Birthday Month Special Bonus Points',
    staffName: 'Ma Hsu Myat'
  },
  {
    id: 'act-3',
    timestamp: '2026-11-29 16:10',
    customerId: 'c-103',
    customerName: 'ဆုမြတ်နိုး (Su Myat Noe)',
    type: 'SPENDING',
    mmk: 85000,
    points: 85,
    reason: 'Organic Express Facial & Eyebrow Shaping',
    staffName: 'Ma Hsu Myat'
  },
  {
    id: 'act-4',
    timestamp: '2026-11-28 13:00',
    customerId: 'c-104',
    customerName: 'Dr. နှင်းဝတ်ရည် (Hnin Wutyi)',
    type: 'POINTS_DEDUCT',
    mmk: 0,
    points: -100,
    reason: 'Redeem Free Hair Treatment Voucher',
    staffName: 'Daw Tiana (Owner)'
  }
];

const SEED_STAFF = [
  { id: 'st-1', name: 'Daw Tiana (Owner)', role: 'admin' },
  { id: 'st-2', name: 'Ma Hsu Myat', role: 'staff' },
  { id: 'st-3', name: 'Ko Aung Kyaw', role: 'staff' }
];

let deferredInstallPrompt = null;

const appState = {
  customers: [],
  activities: [],
  staff: [],
  activeStaffId: 'st-1',
  adminPin: '1234',
  tierFilter: 'ALL',
  activeCardId: '',
  html5QrScanner: null,
  isScanning: false
};

// ==================== SECURITY & FORMATTING HELPERS ====================

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMMK(val) {
  return Number(val || 0).toLocaleString('en-US') + ' Ks';
}

function nowFormatted() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function generateUniqueMemberId() {
  const year = new Date().getFullYear();
  const existing = new Set(appState.customers.map((c) => c.memberId));
  let candidate = '';
  let attempts = 0;
  do {
    const rand = Math.floor(1000 + Math.random() * 9000);
    candidate = `TBL-${year}-${rand}`;
    attempts++;
  } while (existing.has(candidate) && attempts < 50);
  if (existing.has(candidate)) {
    candidate = `TBL-${year}-${Date.now().toString().slice(-5)}`;
  }
  return candidate;
}

function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const styles = {
    success: 'bg-tiana-plum text-white border-tiana-gold/50',
    error: 'bg-red-700 text-white border-red-400',
    info: 'bg-gray-800 text-white border-gray-600'
  };
  const icons = {
    success: 'fa-circle-check text-emerald-400',
    error: 'fa-circle-exclamation text-amber-300',
    info: 'fa-circle-info text-sky-400'
  };
  el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-medium transition-all duration-300 ${styles[type] || styles.info}`;
  el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-base shrink-0" aria-hidden="true"></i><span class="flex-1">${escapeHtml(msg)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// ==================== PWA & NETWORK LIFECYCLE ====================

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker registration failed silently in unsupported contexts
    });
  }
}

function updateNetworkStatus() {
  const dot = document.getElementById('network-status-dot');
  const text = document.getElementById('network-status-text');
  if (!dot || !text) return;

  if (navigator.onLine) {
    dot.className = 'inline-block w-1.5 h-1.5 rounded-full bg-emerald-400';
    text.textContent = 'MMK (Ks) VIP App • Ready';
  } else {
    dot.className = 'inline-block w-1.5 h-1.5 rounded-full bg-amber-400';
    text.textContent = 'Offline Mode • Local Data Saved';
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('native-install-box')?.classList.remove('hidden');
});

async function triggerNativeInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') {
    showToast('Tiana VIP App ကို ထည့်သွင်းပြီးပါပြီ!');
  }
  deferredInstallPrompt = null;
  document.getElementById('native-install-box')?.classList.add('hidden');
}

// ==================== STORAGE & STATE ====================

function safeParseStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function initData() {
  const savedCust = safeParseStorage(DB_KEYS.CUSTOMERS, null);
  const savedAct = safeParseStorage(DB_KEYS.ACTIVITIES, null);
  const savedStaff = safeParseStorage(DB_KEYS.STAFF, null);

  appState.customers = Array.isArray(savedCust) ? savedCust : [...SEED_CUSTOMERS];
  appState.activities = Array.isArray(savedAct) ? savedAct : [...SEED_ACTIVITIES];
  appState.staff = Array.isArray(savedStaff) && savedStaff.length > 0 ? savedStaff : [...SEED_STAFF];
  appState.activeStaffId = localStorage.getItem(DB_KEYS.ACTIVE_STAFF) || appState.staff[0].id;
  appState.adminPin = localStorage.getItem(DB_KEYS.ADMIN_PIN) || '1234';

  if (localStorage.getItem(DB_KEYS.BANNER_HIDDEN) === '1') {
    document.getElementById('pwa-install-banner')?.classList.add('hidden');
  }

  persistData();
  bindDelegatedEvents();
  updateNetworkStatus();
  registerServiceWorker();
  renderAll();
}

function persistData() {
  localStorage.setItem(DB_KEYS.CUSTOMERS, JSON.stringify(appState.customers));
  localStorage.setItem(DB_KEYS.ACTIVITIES, JSON.stringify(appState.activities));
  localStorage.setItem(DB_KEYS.STAFF, JSON.stringify(appState.staff));
  localStorage.setItem(DB_KEYS.ACTIVE_STAFF, appState.activeStaffId);
  localStorage.setItem(DB_KEYS.ADMIN_PIN, appState.adminPin);
}

function getActiveStaff() {
  return appState.staff.find((s) => s.id === appState.activeStaffId) || appState.staff[0] || { id: 'st-1', name: 'Owner', role: 'admin' };
}

function isAdminRole() {
  return getActiveStaff().role === 'admin';
}

// ==================== EVENT DELEGATION & KEYBOARD ====================

function bindDelegatedEvents() {
  // Customers grid actions
  const custContainer = document.getElementById('customers-container');
  custContainer?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'open-qr') openQrCard(id);
    if (action === 'open-tx') openTxModal(id);
    if (action === 'edit-cust') openCustomerModal(id);
  });

  custContainer?.addEventListener('change', (e) => {
    const select = e.target.closest('select[data-action="change-tier"]');
    if (!select) return;
    changeCustomerTier(select.dataset.id, select.value);
  });

  // Scan quick pills & result card actions
  document.getElementById('scan-quick-pills')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-member-id]');
    if (btn) lookupMemberByQuery(btn.dataset.memberId);
  });

  document.getElementById('scan-matched-result')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'open-qr') openQrCard(id);
    if (action === 'open-tx') openTxModal(id);
  });

  // Staff list remove action
  document.getElementById('staff-profiles-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="remove-staff"]');
    if (btn) removeStaff(btn.dataset.id);
  });

  // Role switcher action
  document.getElementById('role-switcher-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="select-staff"]');
    if (btn) selectStaffAccount(btn.dataset.id);
  });

  // Enter key submits PIN modal
  document.getElementById('verify-pin-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmAdminPinSwitch();
    }
  });

  // Backdrop click closes open modal
  document.querySelectorAll('[data-modal-backdrop]').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });

  // Escape closes topmost open modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('[data-modal-backdrop]:not(.hidden)').forEach((modal) => {
        closeModal(modal.id);
      });
    }
  });

  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);
}

// ==================== RENDER ALL VIEWS ====================

function renderAll() {
  updateHeaderAndKpis();
  renderCustomers();
  renderActivityLog();
  renderStaffAndSettings();
  renderScanQuickPills();
}

function updateHeaderAndKpis() {
  const active = getActiveStaff();
  const admin = active.role === 'admin';

  document.getElementById('header-staff-name').textContent = active.name;
  document.getElementById('header-staff-avatar').textContent = active.name.charAt(0).toUpperCase();
  document.getElementById('header-role-tag').textContent = admin ? 'OWNER / ADMIN' : 'STAFF';
  document.getElementById('header-role-tag').className = admin
    ? 'text-[9px] font-bold uppercase tracking-wider text-tiana-gold'
    : 'text-[9px] font-bold uppercase tracking-wider text-tiana-rosegold';

  const total = appState.customers.length;
  const vip = appState.customers.filter((c) => c.tier === 'VIP').length;
  const gold = appState.customers.filter((c) => c.tier === 'Gold').length;
  const silver = appState.customers.filter((c) => c.tier === 'Silver').length;
  const sumMmk = appState.customers.reduce((s, c) => s + (Number(c.totalMmk) || 0), 0);
  const sumPts = appState.customers.reduce((s, c) => s + (Number(c.points) || 0), 0);

  document.getElementById('kpi-members').textContent = total;
  document.getElementById('kpi-tiers').textContent = `VIP: ${vip} • Gold: ${gold} • Silver: ${silver}`;
  document.getElementById('kpi-mmk').textContent = formatMMK(sumMmk);
  document.getElementById('kpi-points').textContent = `${sumPts.toLocaleString()} pts`;
  document.getElementById('kpi-role').textContent = admin ? 'ADMIN' : 'STAFF';
  document.getElementById('kpi-role-note').textContent = admin ? 'Tier & Staff စီမံခွင့်ရှိသည်' : 'Points & MMK မှတ်တမ်းတင်ခွင့်';
}

// ==================== NAVIGATION TABS ====================

function switchTab(tabName) {
  if (tabName !== 'scan' && appState.isScanning) {
    stopCameraScanner();
  }

  ['customers', 'scan', 'activity', 'staff'].forEach((t) => {
    const view = document.getElementById(`view-${t}`);
    const dBtn = document.getElementById(`desk-tab-${t}`);
    const mBtn = document.getElementById(`mob-tab-${t}`);

    if (t === tabName) {
      view.classList.remove('hidden');
      if (dBtn) dBtn.className = 'desk-nav-btn py-2.5 px-4 text-xs font-bold text-tiana-gold border-b-2 border-tiana-gold flex items-center gap-2 transition';
      if (mBtn) mBtn.className = 'mob-nav-btn flex flex-col items-center justify-center gap-1 text-tiana-plum font-bold';
    } else {
      view.classList.add('hidden');
      if (dBtn) dBtn.className = 'desk-nav-btn py-2.5 px-4 text-xs font-medium text-white/75 hover:text-white border-b-2 border-transparent flex items-center gap-2 transition';
      if (mBtn) mBtn.className = 'mob-nav-btn flex flex-col items-center justify-center gap-1 text-gray-500 font-medium';
    }
  });
}

// ==================== CUSTOMER MANAGEMENT ====================

function setTierFilter(tier) {
  appState.tierFilter = tier;
  document.querySelectorAll('.filter-pill').forEach((btn) => {
    if (btn.dataset.tier === tier) {
      btn.className = 'filter-pill px-3 py-2 rounded-xl text-xs font-bold bg-tiana-plum text-white transition shrink-0';
    } else {
      btn.className = 'filter-pill px-3 py-2 rounded-xl text-xs font-semibold bg-tiana-cream text-gray-700 hover:bg-tiana-blush transition shrink-0';
    }
  });
  renderCustomers();
}

function tierBadgeHtml(tier) {
  if (tier === 'VIP') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-tiana-plum text-tiana-gold border border-tiana-gold/50"><i class="fa-solid fa-crown text-[10px]" aria-hidden="true"></i> VIP</span>`;
  }
  if (tier === 'Gold') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300"><i class="fa-solid fa-sparkles text-[10px]" aria-hidden="true"></i> Gold</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300"><i class="fa-solid fa-medal text-[10px]" aria-hidden="true"></i> Silver</span>`;
}

function renderCustomers() {
  const container = document.getElementById('customers-container');
  const q = document.getElementById('search-input').value.trim().toLowerCase();
  const admin = isAdminRole();

  const list = appState.customers.filter((c) => {
    const matchTier = appState.tierFilter === 'ALL' || c.tier === appState.tierFilter;
    const matchQuery =
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.memberId.toLowerCase().includes(q);
    return matchTier && matchQuery;
  });

  if (list.length === 0) {
    container.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-10 text-center border border-dashed border-gray-300">
        <i class="fa-regular fa-user text-3xl text-gray-300 mb-2" aria-hidden="true"></i>
        <p class="text-sm font-semibold text-gray-600">Customer မတွေ့ပါ — အသစ်ထည့်သွင်းနိုင်ပါသည်</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list
    .map((c) => {
      const safeId = escapeHtml(c.id);
      const safeName = escapeHtml(c.name);
      const safePhone = escapeHtml(c.phone);
      const safeMemberId = escapeHtml(c.memberId);
      const safeExpiry = escapeHtml(c.expiry);
      const safeNotes = escapeHtml(c.notes);

      return `
        <div class="bg-white rounded-2xl border border-tiana-rosegold/20 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden">
          <div class="p-4 sm:p-5 space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="font-bold text-base text-tiana-plum truncate">${safeName}</h3>
                <div class="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                  <span><i class="fa-solid fa-phone text-[10px] mr-1 text-tiana-rosegold" aria-hidden="true"></i>${safePhone}</span>
                  <span>•</span>
                  <span class="font-mono text-[11px] text-gray-600">${safeMemberId}</span>
                </div>
              </div>
              <div class="shrink-0">${tierBadgeHtml(c.tier)}</div>
            </div>

            ${
              admin
                ? `
              <div class="flex items-center justify-between bg-tiana-cream px-3 py-1.5 rounded-xl border border-tiana-rosegold/20">
                <span class="text-[11px] font-medium text-gray-600">Admin Tier ပြောင်းရန်:</span>
                <select data-action="change-tier" data-id="${safeId}" aria-label="Change tier for ${safeName}"
                  class="text-xs font-bold text-tiana-plum bg-transparent outline-none cursor-pointer">
                  <option value="Silver" ${c.tier === 'Silver' ? 'selected' : ''}>Silver</option>
                  <option value="Gold" ${c.tier === 'Gold' ? 'selected' : ''}>Gold</option>
                  <option value="VIP" ${c.tier === 'VIP' ? 'selected' : ''}>VIP</option>
                </select>
              </div>
            `
                : ''
            }

            <div class="grid grid-cols-2 gap-2.5">
              <div class="p-2.5 rounded-xl bg-amber-50/80 border border-amber-100">
                <div class="text-[10px] uppercase tracking-wider text-gray-600">Points လက်ကျန်</div>
                <div class="text-sm font-bold text-amber-700 mt-0.5">${(Number(c.points) || 0).toLocaleString()} pts</div>
              </div>
              <div class="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-100">
                <div class="text-[10px] uppercase tracking-wider text-gray-600">စုစုပေါင်း သုံးစွဲငွေ</div>
                <div class="text-sm font-bold text-emerald-700 mt-0.5 truncate">${formatMMK(c.totalMmk)}</div>
              </div>
            </div>

            <div class="text-xs text-gray-600 space-y-1">
              <div class="text-[11px] text-gray-500">
                <i class="fa-regular fa-calendar mr-1" aria-hidden="true"></i>Expiry: <strong class="text-gray-700">${safeExpiry}</strong>
              </div>
              ${safeNotes ? `<p class="text-[11px] text-gray-600 bg-gray-50 p-2 rounded-lg line-clamp-2 italic">"${safeNotes}"</p>` : ''}
            </div>
          </div>

          <div class="px-4 py-3 bg-tiana-cream/60 border-t border-gray-100 grid grid-cols-3 gap-2">
            <button type="button" data-action="open-qr" data-id="${safeId}"
              class="py-2 px-2 rounded-xl bg-white border border-gray-200 hover:border-tiana-plum text-tiana-plum text-xs font-bold transition flex items-center justify-center gap-1">
              <i class="fa-solid fa-qrcode" aria-hidden="true"></i>
              <span>QR Card</span>
            </button>
            <button type="button" data-action="open-tx" data-id="${safeId}"
              class="py-2 px-2 rounded-xl bg-tiana-plum hover:bg-tiana-plumLight text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm">
              <i class="fa-solid fa-coins text-tiana-gold" aria-hidden="true"></i>
              <span>MMK / Pts</span>
            </button>
            <button type="button" data-action="edit-cust" data-id="${safeId}"
              class="py-2 px-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-semibold transition flex items-center justify-center gap-1">
              <i class="fa-regular fa-pen-to-square" aria-hidden="true"></i>
              <span>Edit</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function changeCustomerTier(id, newTier) {
  if (!isAdminRole()) {
    showToast('Owner/Admin သာ Tier ပြောင်းလဲနိုင်ပါသည်', 'error');
    renderCustomers();
    return;
  }
  if (!VALID_TIERS.includes(newTier)) return;
  const c = appState.customers.find((x) => x.id === id);
  if (c) {
    c.tier = newTier;
    persistData();
    renderAll();
    showToast(`${c.name} အား ${newTier} Tier သို့ ပြောင်းလဲပြီးပါပြီ`);
  }
}

function openCustomerModal(custId = null) {
  const admin = isAdminRole();
  const tierSelect = document.getElementById('cust-tier');
  const lockMsg = document.getElementById('cust-tier-lock-msg');
  const deleteBtn = document.getElementById('delete-cust-btn');

  tierSelect.disabled = !admin;
  lockMsg.classList.toggle('hidden', admin);

  if (custId) {
    const c = appState.customers.find((x) => x.id === custId);
    if (!c) return;
    document.getElementById('cust-modal-title').textContent = 'Customer အချက်အလက် ပြင်ဆင်ရန်';
    document.getElementById('edit-cust-id').value = c.id;
    document.getElementById('cust-name').value = c.name;
    document.getElementById('cust-phone').value = c.phone;
    document.getElementById('cust-tier').value = c.tier;
    document.getElementById('cust-expiry').value = c.expiry;
    document.getElementById('cust-notes').value = c.notes || '';
    deleteBtn.classList.toggle('hidden', !admin);
  } else {
    document.getElementById('cust-modal-title').textContent = 'Customer အသစ်ထည့်သွင်းရန်';
    document.getElementById('edit-cust-id').value = '';
    document.getElementById('cust-name').value = '';
    document.getElementById('cust-phone').value = '';
    document.getElementById('cust-tier').value = 'Silver';
    const nextYr = new Date();
    nextYr.setFullYear(nextYr.getFullYear() + 1);
    document.getElementById('cust-expiry').value = nextYr.toISOString().split('T')[0];
    document.getElementById('cust-notes').value = '';
    deleteBtn.classList.add('hidden');
  }
  openModal('customer-modal');
}

function handleSaveCustomer(e) {
  e.preventDefault();
  const id = document.getElementById('edit-cust-id').value;
  const name = document.getElementById('cust-name').value.trim();
  const phone = document.getElementById('cust-phone').value.trim();
  const tier = document.getElementById('cust-tier').value;
  const expiry = document.getElementById('cust-expiry').value;
  const notes = document.getElementById('cust-notes').value.trim();

  if (!name || !phone || !expiry) return;

  if (id) {
    const idx = appState.customers.findIndex((x) => x.id === id);
    if (idx !== -1) {
      appState.customers[idx] = {
        ...appState.customers[idx],
        name,
        phone,
        tier: isAdminRole() && VALID_TIERS.includes(tier) ? tier : appState.customers[idx].tier,
        expiry,
        notes
      };
      showToast(`${name} ၏ အချက်အလက်များ ပြင်ဆင်ပြီးပါပြီ`);
    }
  } else {
    const newMember = {
      id: 'c-' + Date.now(),
      memberId: generateUniqueMemberId(),
      name,
      phone,
      tier: isAdminRole() && VALID_TIERS.includes(tier) ? tier : 'Silver',
      expiry,
      points: 0,
      totalMmk: 0,
      notes
    };
    appState.customers.unshift(newMember);
    showToast(`${name} (${newMember.memberId}) အသစ်ထည့်သွင်းပြီးပါပြီ`);
  }

  persistData();
  closeModal('customer-modal');
  renderAll();
}

function promptDeleteEditingCustomer() {
  if (!isAdminRole()) {
    showToast('Owner/Admin သာ Customer ဖျက်နိုင်ပါသည်', 'error');
    return;
  }
  const id = document.getElementById('edit-cust-id').value;
  const c = appState.customers.find((x) => x.id === id);
  if (!c) return;
  document.getElementById('delete-cust-confirm-id').value = c.id;
  document.getElementById('delete-cust-confirm-name').textContent = `${c.name} (${c.memberId})`;
  openModal('delete-cust-confirm-modal');
}

function confirmDeleteCustomer() {
  if (!isAdminRole()) return;
  const id = document.getElementById('delete-cust-confirm-id').value;
  const target = appState.customers.find((x) => x.id === id);
  appState.customers = appState.customers.filter((x) => x.id !== id);
  persistData();
  closeModal('delete-cust-confirm-modal');
  closeModal('customer-modal');
  renderAll();
  if (target) {
    showToast(`${target.name} ကို စာရင်းမှ ဖယ်ရှားပြီးပါပြီ`, 'info');
  }
}

// ==================== DIGITAL QR MEMBERSHIP CARD ====================

function openQrCard(custId) {
  const c = appState.customers.find((x) => x.id === custId);
  if (!c) return;

  appState.activeCardId = c.memberId;
  const cardEl = document.getElementById('printable-vip-card');
  cardEl.classList.remove('card-tier-VIP', 'card-tier-Gold', 'card-tier-Silver');
  cardEl.classList.add(`card-tier-${VALID_TIERS.includes(c.tier) ? c.tier : 'Silver'}`);

  document.getElementById('card-tier-heading').textContent = `${c.tier.toUpperCase()} MEMBER`;
  document.getElementById('card-member-name').textContent = c.name;
  document.getElementById('card-member-id').textContent = c.memberId;
  document.getElementById('card-member-points').textContent = `${(Number(c.points) || 0).toLocaleString()} pts`;
  document.getElementById('card-member-expiry').textContent = `Exp: ${c.expiry}`;
  document.getElementById('card-member-phone').textContent = c.phone;

  const qrTarget = document.getElementById('qr-code-target');
  qrTarget.innerHTML = '';
  if (typeof QRCode !== 'undefined') {
    new QRCode(qrTarget, {
      text: c.memberId,
      width: 96,
      height: 96,
      colorDark: '#1E1316',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H
    });
  } else {
    qrTarget.textContent = c.memberId;
  }

  openModal('qr-card-modal');
}

async function copyActiveCardId() {
  if (!appState.activeCardId) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(appState.activeCardId);
    } else {
      const tmp = document.createElement('input');
      tmp.value = appState.activeCardId;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      document.body.removeChild(tmp);
    }
    showToast(`Member ID (${appState.activeCardId}) Copy ကူးပြီးပါပြီ`);
  } catch {
    showToast('Copy ကူးမရပါ — ID ကို ကိုယ်တိုင်ရွေးကူးပါ', 'error');
  }
}

// ==================== MMK SPENDING & POINTS ENGINE ====================

function openTxModal(custId) {
  const c = appState.customers.find((x) => x.id === custId);
  if (!c) return;

  document.getElementById('tx-cust-id').value = c.id;
  document.getElementById('tx-cust-name').textContent = c.name;
  document.getElementById('tx-cust-meta').textContent = `${c.memberId} • လက်ရှိ Points: ${(Number(c.points) || 0).toLocaleString()} pts`;
  document.getElementById('tx-mmk-amount').value = '';
  document.getElementById('tx-pts-amount').value = '';
  document.getElementById('tx-reason').value = '';
  setTxMode('SPENDING');
  openModal('tx-modal');
}

function setTxMode(mode) {
  document.getElementById('tx-mode-input').value = mode;
  const spBox = document.getElementById('tx-spending-box');
  const ptBox = document.getElementById('tx-points-box');
  const spTab = document.getElementById('tx-tab-spending');
  const ptTab = document.getElementById('tx-tab-points');

  if (mode === 'SPENDING') {
    spBox.classList.remove('hidden');
    ptBox.classList.add('hidden');
    spTab.className = 'py-3 text-xs font-bold text-tiana-plum border-b-2 border-tiana-plum flex items-center justify-center gap-1.5';
    ptTab.className = 'py-3 text-xs font-semibold text-gray-500 border-b-2 border-transparent flex items-center justify-center gap-1.5';
  } else {
    spBox.classList.add('hidden');
    ptBox.classList.remove('hidden');
    ptTab.className = 'py-3 text-xs font-bold text-tiana-plum border-b-2 border-tiana-plum flex items-center justify-center gap-1.5';
    spTab.className = 'py-3 text-xs font-semibold text-gray-500 border-b-2 border-transparent flex items-center justify-center gap-1.5';
  }
}

function handleRecordTransaction(e) {
  e.preventDefault();
  const custId = document.getElementById('tx-cust-id').value;
  const mode = document.getElementById('tx-mode-input').value;
  const reason = document.getElementById('tx-reason').value.trim();
  const c = appState.customers.find((x) => x.id === custId);
  const staff = getActiveStaff();

  if (!c || !reason) return;

  if (mode === 'SPENDING') {
    const mmk = parseInt(document.getElementById('tx-mmk-amount').value, 10);
    if (!mmk || mmk <= 0) {
      showToast('MMK ပမာဏ မှန်ကန်စွာ ထည့်ပါ', 'error');
      return;
    }
    const earnedPts = document.getElementById('tx-auto-pts').checked ? Math.floor(mmk / 1000) : 0;
    c.totalMmk = (Number(c.totalMmk) || 0) + mmk;
    c.points = (Number(c.points) || 0) + earnedPts;

    appState.activities.unshift({
      id: 'act-' + Date.now(),
      timestamp: nowFormatted(),
      customerId: c.id,
      customerName: c.name,
      type: 'SPENDING',
      mmk,
      points: earnedPts,
      reason,
      staffName: staff.name
    });

    showToast(`${c.name} အတွက် ${formatMMK(mmk)} (+${earnedPts} pts) မှတ်တမ်းတင်ပြီးပါပြီ`);
  } else {
    const dir = document.querySelector('input[name="pts-direction"]:checked').value;
    const pts = parseInt(document.getElementById('tx-pts-amount').value, 10);
    if (!pts || pts <= 0) {
      showToast('Points အရေအတွက် မှန်ကန်စွာ ထည့်ပါ', 'error');
      return;
    }
    if (dir === 'DEDUCT' && (Number(c.points) || 0) < pts) {
      showToast('Customer ၏ လက်ရှိ Points မလုံလောက်ပါ', 'error');
      return;
    }

    const delta = dir === 'ADD' ? pts : -pts;
    c.points = (Number(c.points) || 0) + delta;

    appState.activities.unshift({
      id: 'act-' + Date.now(),
      timestamp: nowFormatted(),
      customerId: c.id,
      customerName: c.name,
      type: dir === 'ADD' ? 'POINTS_ADD' : 'POINTS_DEDUCT',
      mmk: 0,
      points: delta,
      reason,
      staffName: staff.name
    });

    showToast(`${c.name} အား ${delta > 0 ? '+' + delta : delta} pts မှတ်တမ်းတင်ပြီးပါပြီ`);
  }

  persistData();
  closeModal('tx-modal');
  renderAll();
}

function renderActivityLog() {
  const tbody = document.getElementById('activity-table-body');
  const filter = document.getElementById('activity-filter').value;
  const search = (document.getElementById('activity-search')?.value || '').trim().toLowerCase();

  const list = appState.activities.filter((a) => {
    const matchType = filter === 'ALL' || a.type === filter;
    const matchSearch =
      !search ||
      String(a.customerName || '').toLowerCase().includes(search) ||
      String(a.reason || '').toLowerCase().includes(search) ||
      String(a.staffName || '').toLowerCase().includes(search);
    return matchType && matchSearch;
  });

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-gray-500">မှတ်တမ်း မရှိသေးပါ</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map((a) => {
      const badge =
        a.type === 'SPENDING'
          ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">MMK Spending</span>`
          : a.type === 'POINTS_ADD'
            ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">Points (+)</span>`
            : `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700">Points (-)</span>`;

      const ptsText =
        a.points > 0
          ? `<span class="font-bold text-emerald-600">+${a.points}</span>`
          : a.points < 0
            ? `<span class="font-bold text-red-600">${a.points}</span>`
            : `<span class="text-gray-400">0</span>`;

      return `
        <tr class="hover:bg-tiana-cream/50 transition">
          <td class="py-3 px-3 text-xs text-gray-500 whitespace-nowrap">${escapeHtml(a.timestamp)}</td>
          <td class="py-3 px-3 font-bold text-tiana-plum whitespace-nowrap">${escapeHtml(a.customerName)}</td>
          <td class="py-3 px-3 whitespace-nowrap">${badge}</td>
          <td class="py-3 px-3 font-semibold text-gray-800 whitespace-nowrap">${a.mmk > 0 ? formatMMK(a.mmk) : '-'}</td>
          <td class="py-3 px-3 whitespace-nowrap">${ptsText}</td>
          <td class="py-3 px-3 text-gray-600 max-w-xs">${escapeHtml(a.reason)}</td>
          <td class="py-3 px-3 text-xs text-gray-500 whitespace-nowrap">${escapeHtml(a.staffName)}</td>
        </tr>
      `;
    })
    .join('');
}

// ==================== QR CAMERA SCANNER & LOOKUP ====================

function renderScanQuickPills() {
  const el = document.getElementById('scan-quick-pills');
  el.innerHTML = appState.customers
    .slice(0, 4)
    .map(
      (c) => `
      <button type="button" data-member-id="${escapeHtml(c.memberId)}"
        class="px-2.5 py-1 rounded-lg bg-tiana-cream hover:bg-tiana-blush text-[11px] font-mono text-tiana-plum border border-tiana-rosegold/25 transition">
        ${escapeHtml(c.memberId)}
      </button>
    `
    )
    .join('');
}

function handleManualScanLookup(e) {
  e.preventDefault();
  const val = document.getElementById('manual-scan-input').value.trim();
  lookupMemberByQuery(val);
}

function lookupMemberByQuery(query) {
  const q = query.toLowerCase();
  document.getElementById('manual-scan-input').value = query;
  const found = appState.customers.find(
    (c) =>
      c.memberId.toLowerCase() === q ||
      c.phone.toLowerCase() === q ||
      c.name.toLowerCase().includes(q)
  );

  const box = document.getElementById('scan-matched-result');
  box.classList.remove('hidden');

  if (!found) {
    box.innerHTML = `<div class="text-center text-xs font-semibold text-red-600 py-2">"${escapeHtml(query)}" နှင့် ကိုက်ညီသော Member မတွေ့ပါ</div>`;
    return;
  }

  const safeId = escapeHtml(found.id);
  box.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-sm font-bold text-tiana-plum truncate">${escapeHtml(found.name)}</div>
        <div class="text-xs font-mono text-gray-500">${escapeHtml(found.memberId)} • ${escapeHtml(found.phone)}</div>
      </div>
      ${tierBadgeHtml(found.tier)}
    </div>
    <div class="grid grid-cols-2 gap-2 text-xs">
      <div class="bg-white p-2.5 rounded-xl border border-gray-100">
        <span class="text-[10px] text-gray-500 block">Points</span>
        <strong class="text-amber-700">${(Number(found.points) || 0).toLocaleString()} pts</strong>
      </div>
      <div class="bg-white p-2.5 rounded-xl border border-gray-100">
        <span class="text-[10px] text-gray-500 block">Total Spent</span>
        <strong class="text-emerald-700">${formatMMK(found.totalMmk)}</strong>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2 pt-1">
      <button type="button" data-action="open-qr" data-id="${safeId}" class="py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-tiana-plum">
        QR Card ကြည့်ရန်
      </button>
      <button type="button" data-action="open-tx" data-id="${safeId}" class="py-2 rounded-xl bg-tiana-plum text-white text-xs font-bold">
        MMK / Points ထည့်ရန်
      </button>
    </div>
  `;
}

async function toggleCameraScanner() {
  if (appState.isScanning) {
    await stopCameraScanner();
    return;
  }

  const wrapper = document.getElementById('qr-reader-wrapper');
  const btn = document.getElementById('toggle-camera-btn');

  if (typeof Html5Qrcode === 'undefined') {
    showToast('Camera scanner library မရနိုင်ပါ — ID ရိုက်ထည့်ပြီး ရှာပါ', 'error');
    return;
  }

  try {
    wrapper.classList.remove('hidden');
    appState.html5QrScanner = new Html5Qrcode('qr-reader');
    await appState.html5QrScanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        showToast(`QR Scan ဖတ်မိပါပြီ: ${decodedText}`);
        lookupMemberByQuery(decodedText);
        stopCameraScanner();
      },
      () => {}
    );
    appState.isScanning = true;
    btn.innerHTML = `<i class="fa-solid fa-stop-circle text-red-400" aria-hidden="true"></i><span>Camera ပိတ်မည်</span>`;
  } catch {
    wrapper.classList.add('hidden');
    showToast('Camera အသုံးပြုခွင့် မရပါ (Browser permission စစ်ဆေးပါ သို့ ID ရိုက်ရှာပါ)', 'error');
  }
}

async function stopCameraScanner() {
  const wrapper = document.getElementById('qr-reader-wrapper');
  const btn = document.getElementById('toggle-camera-btn');
  if (appState.html5QrScanner && appState.isScanning) {
    try {
      await appState.html5QrScanner.stop();
      appState.html5QrScanner.clear();
    } catch {
      // ignore stop errors
    }
  }
  appState.isScanning = false;
  wrapper.classList.add('hidden');
  btn.innerHTML = `<i class="fa-solid fa-camera text-tiana-gold" aria-hidden="true"></i><span>Camera ဖွင့်ပြီး QR Scan ဖတ်မည်</span>`;
}

// ==================== STAFF PROFILES, ROLE SWITCHING & BACKUP ====================

function renderStaffAndSettings() {
  const admin = isAdminRole();
  const listEl = document.getElementById('staff-profiles-list');
  listEl.innerHTML = appState.staff
    .map((s) => {
      const isCurrent = s.id === appState.activeStaffId;
      const isAdm = s.role === 'admin';
      const safeName = escapeHtml(s.name);
      const safeId = escapeHtml(s.id);
      return `
        <div class="py-3 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-full ${isAdm ? 'bg-tiana-plum text-tiana-gold' : 'bg-tiana-blush text-tiana-plum'} flex items-center justify-center font-bold text-xs shrink-0">
              ${escapeHtml(s.name.charAt(0).toUpperCase())}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-tiana-plum truncate">${safeName} ${isCurrent ? '<span class="text-[10px] text-emerald-600">(Active)</span>' : ''}</div>
              <div class="text-[11px] uppercase font-bold ${isAdm ? 'text-amber-700' : 'text-gray-500'}">${escapeHtml(s.role)}</div>
            </div>
          </div>
          ${
            admin && s.id !== 'st-1'
              ? `<button type="button" data-action="remove-staff" data-id="${safeId}" class="text-xs text-red-600 hover:underline px-2">Remove</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const addBtn = document.getElementById('add-staff-btn');
  addBtn.disabled = !admin;
  addBtn.classList.toggle('opacity-50', !admin);
  addBtn.textContent = admin ? '+ Staff အသစ်ထည့်မည်' : 'Owner/Admin သာ Staff ထည့်နိုင်သည်';

  // Mask PIN for non-admin users
  document.getElementById('current-pin-display').textContent = admin ? `PIN: ${appState.adminPin}` : 'PIN: ••••';
  document.getElementById('admin-pin-edit-row').classList.toggle('hidden', !admin);
  document.getElementById('admin-pin-locked-hint').classList.toggle('hidden', admin);

  const clearBtn = document.getElementById('clear-data-btn');
  clearBtn.classList.toggle('opacity-50', !admin);

  const switcherList = document.getElementById('role-switcher-list');
  switcherList.innerHTML = appState.staff
    .map((s) => {
      const isCurrent = s.id === appState.activeStaffId;
      return `
        <button type="button" data-action="select-staff" data-id="${escapeHtml(s.id)}"
          class="w-full p-3 rounded-2xl border ${isCurrent ? 'border-tiana-plum bg-tiana-cream' : 'border-gray-200 hover:bg-gray-50'} flex items-center justify-between text-left transition">
          <div>
            <div class="text-xs font-bold text-tiana-plum">${escapeHtml(s.name)}</div>
            <div class="text-[10px] uppercase font-bold ${s.role === 'admin' ? 'text-amber-700' : 'text-gray-500'}">${escapeHtml(s.role)}</div>
          </div>
          ${isCurrent ? '<i class="fa-solid fa-circle-check text-emerald-600" aria-hidden="true"></i>' : '<i class="fa-solid fa-chevron-right text-xs text-gray-400" aria-hidden="true"></i>'}
        </button>
      `;
    })
    .join('');
}

function selectStaffAccount(staffId) {
  const target = appState.staff.find((s) => s.id === staffId);
  if (!target) return;

  if (target.role === 'admin' && !isAdminRole()) {
    document.getElementById('pending-admin-staff-id').value = staffId;
    document.getElementById('verify-pin-input').value = '';
    document.getElementById('admin-pin-prompt').classList.remove('hidden');
    document.getElementById('verify-pin-input').focus();
    return;
  }

  appState.activeStaffId = staffId;
  document.getElementById('admin-pin-prompt').classList.add('hidden');
  persistData();
  closeModal('role-modal');
  renderAll();
  showToast(`${target.name} (${target.role.toUpperCase()}) သို့ ပြောင်းလဲပြီးပါပြီ`);
}

function confirmAdminPinSwitch() {
  const entered = document.getElementById('verify-pin-input').value.trim();
  const targetId = document.getElementById('pending-admin-staff-id').value;
  if (entered !== appState.adminPin) {
    showToast('PIN မှားယွင်းနေပါသည် (Default: 1234)', 'error');
    return;
  }
  appState.activeStaffId = targetId;
  document.getElementById('admin-pin-prompt').classList.add('hidden');
  persistData();
  closeModal('role-modal');
  renderAll();
  showToast('Owner/Admin အဖြစ် အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ');
}

function handleAddStaff(e) {
  e.preventDefault();
  if (!isAdminRole()) {
    showToast('Owner/Admin သာ Staff ထည့်သွင်းနိုင်ပါသည်', 'error');
    return;
  }
  const name = document.getElementById('new-staff-name').value.trim();
  const role = document.getElementById('new-staff-role').value === 'admin' ? 'admin' : 'staff';
  if (!name) return;

  appState.staff.push({
    id: 'st-' + Date.now(),
    name,
    role
  });
  document.getElementById('new-staff-name').value = '';
  persistData();
  renderAll();
  showToast(`ဝန်ထမ်းအသစ် ${name} ထည့်သွင်းပြီးပါပြီ`);
}

function removeStaff(id) {
  if (!isAdminRole() || id === 'st-1') return;
  appState.staff = appState.staff.filter((s) => s.id !== id);
  if (appState.activeStaffId === id) {
    appState.activeStaffId = appState.staff[0]?.id || 'st-1';
  }
  persistData();
  renderAll();
  showToast('Staff စာရင်းမှ ဖယ်ရှားပြီးပါပြီ', 'info');
}

function updateAdminPin() {
  if (!isAdminRole()) {
    showToast('Admin သာ PIN ပြောင်းလဲနိုင်ပါသည်', 'error');
    return;
  }
  const val = document.getElementById('new-admin-pin').value.trim();
  if (val.length < 4) {
    showToast('PIN အနည်းဆုံး 4 လုံး ထည့်ပါ', 'error');
    return;
  }
  appState.adminPin = val;
  document.getElementById('new-admin-pin').value = '';
  persistData();
  renderStaffAndSettings();
  showToast('Admin PIN အသစ် ပြောင်းလဲပြီးပါပြီ');
}

// ==================== BACKUP & RESET ====================

function exportBackupJson() {
  const payload = {
    app: 'Tiana Beauty Lounge MMK VIP App',
    exportedAt: nowFormatted(),
    customers: appState.customers,
    activities: appState.activities,
    staff: appState.staff
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Tiana_VIP_Backup_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Backup JSON ဖိုင်ကို ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ');
}

function sanitizeCustomerRecord(raw, idx) {
  return {
    id: String(raw.id || `c-imp-${Date.now()}-${idx}`),
    memberId: String(raw.memberId || generateUniqueMemberId()),
    name: String(raw.name || 'Unnamed Member'),
    phone: String(raw.phone || ''),
    tier: VALID_TIERS.includes(raw.tier) ? raw.tier : 'Silver',
    expiry: String(raw.expiry || ''),
    points: Math.max(0, Number(raw.points) || 0),
    totalMmk: Math.max(0, Number(raw.totalMmk) || 0),
    notes: String(raw.notes || '')
  };
}

function sanitizeActivityRecord(raw, idx) {
  const validTypes = ['SPENDING', 'POINTS_ADD', 'POINTS_DEDUCT'];
  return {
    id: String(raw.id || `act-imp-${Date.now()}-${idx}`),
    timestamp: String(raw.timestamp || nowFormatted()),
    customerId: String(raw.customerId || ''),
    customerName: String(raw.customerName || ''),
    type: validTypes.includes(raw.type) ? raw.type : 'SPENDING',
    mmk: Math.max(0, Number(raw.mmk) || 0),
    points: Number(raw.points) || 0,
    reason: String(raw.reason || ''),
    staffName: String(raw.staffName || '')
  };
}

function importBackupJson(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const data = JSON.parse(evt.target.result);
      if (Array.isArray(data.customers)) {
        appState.customers = data.customers.map(sanitizeCustomerRecord);
        appState.activities = Array.isArray(data.activities)
          ? data.activities.map(sanitizeActivityRecord)
          : [];
        if (Array.isArray(data.staff) && data.staff.length > 0) {
          appState.staff = data.staff.map((s, idx) => ({
            id: String(s.id || `st-imp-${idx}`),
            name: String(s.name || 'Staff'),
            role: s.role === 'admin' ? 'admin' : 'staff'
          }));
          if (!appState.staff.some((s) => s.id === appState.activeStaffId)) {
            appState.activeStaffId = appState.staff[0].id;
          }
        }
        persistData();
        renderAll();
        showToast('Backup ဒေတာများကို အောင်မြင်စွာ ပြန်သွင်းပြီးပါပြီ!');
      } else {
        showToast('Backup ဖိုင်ပုံစံ မှားယွင်းနေပါသည်', 'error');
      }
    } catch {
      showToast('JSON ဖိုင် ဖတ်မရပါ', 'error');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function requestClearAllData() {
  if (!isAdminRole()) {
    showToast('Owner/Admin သာ ဒေတာအားလုံး ဖျက်နိုင်ပါသည်', 'error');
    return;
  }
  openModal('reset-confirm-modal');
}

function clearAllDataStartFresh() {
  if (!isAdminRole()) return;
  appState.customers = [];
  appState.activities = [];
  persistData();
  closeModal('reset-confirm-modal');
  renderAll();
  showToast('Sample Data များ ရှင်းလင်းပြီးပါပြီ — အသစ်စတင်နိုင်ပါပြီ', 'info');
}

function dismissInstallBanner() {
  document.getElementById('pwa-install-banner')?.classList.add('hidden');
  localStorage.setItem(DB_KEYS.BANNER_HIDDEN, '1');
}

// ==================== MODAL HELPERS ====================

function openModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

window.addEventListener('DOMContentLoaded', initData);
