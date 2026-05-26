const ADMIN_TG_ID  = '7777';
const BOT_TOKEN    = '8690932794:AAFHVbvoN7l1VC_BxPu1yBRbhvN2A3dsm5g';

const ACCOUNTS = [
  { id: 'restaurant', label: 'Restoran',   icon: '🍽️', pin: '1111' },
  { id: 'hotel',      label: 'Mehmonxona', icon: '🏨', pin: '2222' },
  { id: 'personal',   label: 'Shaxsiy',    icon: '👤', pin: '3333' },
];

const INC_CATS = ['Savdo', 'Xizmat', 'Ijara', 'Bonus', 'Boshqa'];
const EXP_CATS = ['Mahsulot', 'Maosh', 'Ijara', 'Kommunal', 'Soliq', 'Reklama', 'Boshqa'];
const MONTHS   = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
const MONTHS_S = ['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Nov','Dek'];

/* ─── STATE ─── */
let state = {
  currentAcc:  null,
  isAdmin:     false,
  pin:         '',
  userTab:     'tx',
  adminTab:    'overview',
  formType:    'income',
  formAcc:     'restaurant',
  txs: { restaurant: [], hotel: [], personal: [] },

};

function saveAll() {
  for (const a of ACCOUNTS) {
    localStorage.setItem('kc_' + a.id, JSON.stringify(state.txs[a.id]));
  }
}

function loadAll() {
  for (const a of ACCOUNTS) {
    const raw = localStorage.getItem('kc_' + a.id);
    if (raw) {
      try { state.txs[a.id] = JSON.parse(raw); } catch(e) {}
    }
  }
}

const fmt     = n => Math.round(n).toLocaleString();
const today   = () => new Date().toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric' });
const escHtml = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function totals(txs) {
  return txs.reduce((acc, t) => {
    t.type === 'income' ? (acc.inc += t.amount) : (acc.exp += t.amount);
    return acc;
  }, { inc: 0, exp: 0 });
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) { el.classList.remove('hidden'); }
}

let toastTimer = null;

function showToast(msg, type = 'success') {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.className = `toast ${type}`;
  toast.innerHTML = (type === 'success' ? '✅ ' : type === 'error' ? '❌ ' : 'ℹ️ ') + msg;
  requestAnimationFrame(() => toast.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

async function tgSend(text) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id:    ADMIN_TG_ID,
        text:       text,
        parse_mode: 'HTML',
      }),
    });
    const data = await res.json();
    return data.ok === true;
  } catch(e) {
    return false;
  }
}

async function sendReport() {
  const now  = new Date();
  const date = now.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'long', year: 'numeric' });
  const time = now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

  let allInc = 0, allExp = 0;
  let text = `📊 <b>KUNLIK HISOBOT</b>\n`;
  text += `📅 ${date} — ${time}\n\n`;

  for (const a of ACCOUNTS) {
    const { inc, exp } = totals(state.txs[a.id]);
    const bal = inc - exp;
    allInc += inc;
    allExp += exp;
    text += `${a.icon} <b>${a.label}</b>\n`;
    text += `  ↑ Kirim:  <b>${fmt(inc)} so'm</b>\n`;
    text += `  ↓ Chiqim: <b>${fmt(exp)} so'm</b>\n`;
    text += `  = Balans: <b>${bal >= 0 ? '+' : ''}${fmt(bal)} so'm</b>\n\n`;
  }

  const totalBal = allInc - allExp;
  text += `─────────────────\n`;
  text += `💰 <b>JAMI</b>\n`;
  text += `  ↑ Kirim:  <b>${fmt(allInc)} so'm</b>\n`;
  text += `  ↓ Chiqim: <b>${fmt(allExp)} so'm</b>\n`;
  text += `  = Balans: <b>${totalBal >= 0 ? '+' : ''}${fmt(totalBal)} so'm</b>`;

  showToast('Hisobot yuborilmoqda...', 'info');
  const ok = await tgSend(text);
  showToast(ok ? 'Hisobot Telegramga yuborildi! ✅' : 'Yuborib bo\'lmadi ❌', ok ? 'success' : 'error');
}

async function notifyAdmin(accId, tx) {
  const a   = ACCOUNTS.find(x => x.id === accId);
  const dir = tx.type === 'income' ? '↑ KIRIM' : '↓ CHIQIM';
  const ico = tx.type === 'income' ? '💚'       : '❤️';

  const text =
    `${ico} <b>${dir}</b>\n\n` +
    `🏢 Hisob:   <b>${a.icon} ${a.label}</b>\n` +
    `💰 Summa:   <b>${fmt(tx.amount)} so'm</b>\n` +
    `🗂 Toifa:   <b>${tx.cat}</b>\n` +
    (tx.desc ? `📝 Izoh:    <b>${tx.desc}</b>\n` : '') +
    `📅 Sana:    ${tx.date}`;

  await tgSend(text);
}

function openPinScreen(accId) {
  const a = ACCOUNTS.find(x => x.id === accId);
  state.currentAcc = accId;
  state.pin        = '';

  document.getElementById('pinAvatar').textContent = a.icon;
  document.getElementById('pinTitle').textContent  = a.label;
  document.getElementById('pinError').textContent  = '';
  updatePinDots();
  showScreen('screen-pin');
}

function updatePinDots() {
  const dots = document.querySelectorAll('#pinDots .pin-dot');
  dots.forEach((d, i) => {
    d.classList.toggle('on', i < state.pin.length);
  });
}

function handlePinKey(k) {
  if (k === '⌫') {
    state.pin = state.pin.slice(0, -1);
    document.getElementById('pinError').textContent = '';
    updatePinDots();
  } else if (k === '✓' || state.pin.length === 4) {
    checkPin();
  } else if (state.pin.length < 4) {
    state.pin += k;
    updatePinDots();
    if (state.pin.length === 4) setTimeout(checkPin, 120);
  }
}

function checkPin() {
  const a = ACCOUNTS.find(x => x.id === state.currentAcc);
  if (state.pin === a.pin) {
    state.userTab = 'tx';
    openUserDash();
  } else {
    document.getElementById('pinError').textContent = 'Noto\'g\'ri PIN! Qaytadan kiriting.';
    state.pin = '';
    updatePinDots();
  }
}

function handleAdminLogin() {
  const val = document.getElementById('tgIdInput').value.trim();
  if (val === ADMIN_TG_ID) {
    state.isAdmin  = true;
    state.adminTab = 'overview';
    openAdminDash();
  } else {
    document.getElementById('tgError').textContent = 'Noto\'g\'ri Telegram ID. Ruxsat yo\'q!';
  }
}

function openUserDash() {
  const a = ACCOUNTS.find(x => x.id === state.currentAcc);
  document.getElementById('dashAvatar').textContent = a.icon;
  document.getElementById('dashTitle').textContent  = a.label;
  renderUserSummary();
  renderUserTabs();
  renderUserTabContent();
  showScreen('screen-dash');
}

function renderUserSummary() {
  const tx = state.txs[state.currentAcc];
  const { inc, exp } = totals(tx);
  const bal = inc - exp;
  document.getElementById('userSummary').innerHTML = `
    <div class="sum-card green-c">
      <div class="sum-label">↑ Kirim</div>
      <div class="sum-val g">${fmt(inc)}</div>
      <div class="sum-currency">so'm</div>
    </div>
    <div class="sum-card red-c">
      <div class="sum-label">↓ Chiqim</div>
      <div class="sum-val r">${fmt(exp)}</div>
      <div class="sum-currency">so'm</div>
    </div>
    <div class="sum-card blue-c">
      <div class="sum-label">= Balans</div>
      <div class="sum-val ${bal >= 0 ? 'b' : 'r'}">${fmt(bal)}</div>
      <div class="sum-currency">so'm</div>
    </div>`;
}

function renderUserTabs() {
  document.querySelectorAll('#screen-dash .tab').forEach(t => {
    t.classList.toggle('on', t.dataset.tab === state.userTab);
  });
}

function renderUserTabContent() {
  const el = document.getElementById('userTabContent');
  if (state.userTab === 'tx')    el.innerHTML = buildTxList(state.txs[state.currentAcc], state.currentAcc);
  if (state.userTab === 'add')   el.innerHTML = buildAddForm(false);
  if (state.userTab === 'stats') el.innerHTML = buildStats(state.txs[state.currentAcc]);
  bindFormEvents();
  bindTxDeleteEvents();
}

function openAdminDash() {
  document.getElementById('adminBadge').textContent = '🔐 ID: ' + ADMIN_TG_ID;
  renderAdminSummary();
  renderAdminTabs();
  renderAdminTabContent();
  showScreen('screen-admin-dash');
}

function renderAdminSummary() {
  const allTx = getAllTx();
  const { inc, exp } = totals(allTx);
  const bal = inc - exp;
  document.getElementById('adminSummary').innerHTML = `
    <div class="sum-card green-c">
      <div class="sum-label">↑ Jami kirim</div>
      <div class="sum-val g">${fmt(inc)}</div>
      <div class="sum-currency">so'm</div>
    </div>
    <div class="sum-card red-c">
      <div class="sum-label">↓ Jami chiqim</div>
      <div class="sum-val r">${fmt(exp)}</div>
      <div class="sum-currency">so'm</div>
    </div>
    <div class="sum-card blue-c">
      <div class="sum-label">= Jami balans</div>
      <div class="sum-val ${bal >= 0 ? 'b' : 'r'}">${fmt(bal)}</div>
      <div class="sum-currency">so'm</div>
    </div>`;
}

function renderAdminTabs() {
  document.querySelectorAll('#adminTabs .tab').forEach(t => {
    t.classList.toggle('on', t.dataset.atab === state.adminTab);
  });
}

function renderAdminTabContent() {
  const el = document.getElementById('adminTabContent');
  switch(state.adminTab) {
    case 'overview':   el.innerHTML = buildAdminOverview();   break;
    case 'add':        el.innerHTML = buildAddForm(true);     break;
    case 'all':        el.innerHTML = buildTxList(getAllTx(), 'all'); break;
    case 'restaurant': el.innerHTML = buildTxList(state.txs.restaurant, 'restaurant'); break;
    case 'hotel':      el.innerHTML = buildTxList(state.txs.hotel,      'hotel');      break;
    case 'personal':   el.innerHTML = buildTxList(state.txs.personal,   'personal');   break;
    case 'report':     el.innerHTML = buildReportPanel();     break;
  }
  bindFormEvents();
  bindTxDeleteEvents();
  bindSettingsEvents();
}

function getAllTx() {
  return [
    ...state.txs.restaurant.map(t => ({...t, _src: 'restaurant'})),
    ...state.txs.hotel.map(t      => ({...t, _src: 'hotel'})),
    ...state.txs.personal.map(t   => ({...t, _src: 'personal'})),
  ].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

function buildAdminOverview() {
  return ACCOUNTS.map(a => {
    const { inc, exp } = totals(state.txs[a.id]);
    const bal = inc - exp;
    return `
    <div class="acc-section">
      <div class="acc-head">
        <span class="acc-head-icon">${a.icon}</span>
        <span class="acc-head-name">${a.label}</span>
        <span class="acc-head-bal" style="color:${bal >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(bal)} so'm</span>
      </div>
      <div class="acc-body">
        <div class="acc-stat">
          <div class="acc-stat-label">↑ Kirim</div>
          <div class="acc-stat-val" style="color:var(--green)">${fmt(inc)}</div>
        </div>
        <div class="acc-stat">
          <div class="acc-stat-label">↓ Chiqim</div>
          <div class="acc-stat-val" style="color:var(--red)">${fmt(exp)}</div>
        </div>
        <div class="acc-stat">
          <div class="acc-stat-label">Tranzaksiya</div>
          <div class="acc-stat-val" style="color:var(--blue)">${state.txs[a.id].length} ta</div>
        </div>
      </div>
    </div>`;
  }).join('');
}

function buildAddForm(isAdmin) {
  const cats = state.formType === 'income' ? INC_CATS : EXP_CATS;
  return `
  <div class="add-form">
    ${isAdmin ? `
    <div class="form-row two">
      <select id="fAcc">
        ${ACCOUNTS.map(a => `<option value="${a.id}"${state.formAcc===a.id?' selected':''}>${a.icon} ${a.label}</option>`).join('')}
      </select>
      <select id="fType">
        <option value="income"${state.formType==='income'?' selected':''}>↑ Kirim</option>
        <option value="expense"${state.formType==='expense'?' selected':''}>↓ Chiqim</option>
      </select>
    </div>` : `
    <div class="form-row two">
      <select id="fType">
        <option value="income"${state.formType==='income'?' selected':''}>↑ Kirim</option>
        <option value="expense"${state.formType==='expense'?' selected':''}>↓ Chiqim</option>
      </select>
      <select id="fCat">
        ${cats.map(c => `<option>${c}</option>`).join('')}
      </select>
    </div>`}
    ${isAdmin ? `
    <div class="form-row two">
      <select id="fCat">
        ${cats.map(c => `<option>${c}</option>`).join('')}
      </select>
      <input id="fAmount" type="number" placeholder="Summa (so'm)" min="0">
    </div>
    <div class="form-row one">
      <input id="fDesc" placeholder="Izoh (ixtiyoriy)">
    </div>` : `
    <div class="form-row two">
      <input id="fDesc" placeholder="Izoh (masalan: nonushta)">
      <input id="fAmount" type="number" placeholder="Summa (so'm)" min="0">
    </div>`}
    <button class="submit-btn" id="addTxBtn">✓ Qo'shish</button>
  </div>`;
}

function buildTxList(txs, src) {
  if (!txs.length) return `
    <div class="empty">
      <div class="empty-icon">📭</div>
      Hali tranzaksiya yo'q
      <div class="empty-hint">"+ Qo'shish" tugmasini bosing</div>
    </div>`;

  const sorted = [...txs].sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return `<div class="tx-list">
    ${sorted.map(t => {
      const accInfo = ACCOUNTS.find(a => a.id === (t._src || src));
      return `
      <div class="tx-item">
        <div class="tx-ico ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '↑' : '↓'}</div>
        <div class="tx-info">
          <div class="tx-name">${escHtml(t.desc || t.cat)}${t._src ? ` <span style="opacity:.4;font-weight:400;font-size:11px">${accInfo?.icon}</span>` : ''}</div>
          <div class="tx-meta">
            <span class="tx-tag">${escHtml(t.cat)}</span>
            ${t._src ? `<span class="tx-tag">${accInfo?.label}</span>` : ''}
            ${t.date}
          </div>
        </div>
        <div class="tx-amount ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
        <button class="del-btn" data-id="${t.id}" data-src="${t._src || src}">×</button>
      </div>`;
    }).join('')}
  </div>`;
}

function buildStats(txs) {
  if (!txs.length) return `
    <div class="empty">
      <div class="empty-icon">📊</div>
      Statistika uchun ma'lumot yo'q
    </div>`;

  const byMonth = {};
  txs.forEach(t => {
    const m = new Date(t.ts || Date.now()).getMonth();
    if (!byMonth[m]) byMonth[m] = { inc: 0, exp: 0 };
    byMonth[m][t.type === 'income' ? 'inc' : 'exp'] += t.amount;
  });

  const maxM = Math.max(...Object.values(byMonth).flatMap(v => [v.inc, v.exp]), 1);

  const byCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
  });
  const sortedCat = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const maxC = sortedCat[0]?.[1] || 1;

  return `
  <div class="stat-card">
    <div class="stat-title">Oylar bo'yicha kirim / chiqim</div>
    ${Object.entries(byMonth).map(([m, v]) => {
      const bal = v.inc - v.exp;
      return `
      <div class="bar-row">
        <div class="bar-lbl">${MONTHS_S[m]}</div>
        <div class="bar-wrap">
          <div class="bar-track"><div class="bar-fill" style="width:${(v.inc/maxM*100).toFixed(1)}%;background:var(--green)"></div></div>
          <div class="bar-track"><div class="bar-fill" style="width:${(v.exp/maxM*100).toFixed(1)}%;background:var(--red)"></div></div>
        </div>
        <div class="bar-val ${bal >= 0 ? 'pos' : 'neg'}">${bal>=0?'+':''}${fmt(bal)}</div>
      </div>`;
    }).join('')}
    <div class="legend">
      <div class="leg"><div class="leg-dot" style="background:var(--green)"></div>Kirim</div>
      <div class="leg"><div class="leg-dot" style="background:var(--red)"></div>Chiqim</div>
    </div>
  </div>

  ${sortedCat.length ? `
  <div class="stat-card">
    <div class="stat-title">Chiqim kategoriyalar</div>
    ${sortedCat.map(([cat, val]) => `
    <div class="bar-row">
      <div class="bar-lbl">${cat}</div>
      <div class="bar-wrap">
        <div class="bar-track"><div class="bar-fill" style="width:${(val/maxC*100).toFixed(1)}%;background:var(--blue)"></div></div>
      </div>
      <div class="bar-val">${fmt(val)}</div>
    </div>`).join('')}
  </div>` : ''}`;
}

function buildReportPanel() {
  const now  = new Date();
  const date = now.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'long', year: 'numeric' });

  let rows = '';
  let allInc = 0, allExp = 0;
  for (const a of ACCOUNTS) {
    const { inc, exp } = totals(state.txs[a.id]);
    const bal = inc - exp;
    allInc += inc; allExp += exp;
    rows += `
    <div class="acc-section">
      <div class="acc-head">
        <span class="acc-head-icon">${a.icon}</span>
        <span class="acc-head-name">${a.label}</span>
        <span class="acc-head-bal" style="color:${bal>=0?'var(--green)':'var(--red)'}">${fmt(bal)} so'm</span>
      </div>
      <div class="acc-body">
        <div class="acc-stat"><div class="acc-stat-label">↑ Kirim</div><div class="acc-stat-val" style="color:var(--green)">${fmt(inc)}</div></div>
        <div class="acc-stat"><div class="acc-stat-label">↓ Chiqim</div><div class="acc-stat-val" style="color:var(--red)">${fmt(exp)}</div></div>
        <div class="acc-stat"><div class="acc-stat-label">Tranzaksiya</div><div class="acc-stat-val" style="color:var(--blue)">${state.txs[a.id].length} ta</div></div>
      </div>
    </div>`;
  }

  const totalBal = allInc - allExp;
  return `

  ${rows}
  <div class="settings-card" style="margin-top:12px">
    <div class="sum-label" style="margin-bottom:8px">Umumiy balans</div>
    <div style="font-size:28px;font-weight:700;color:${totalBal>=0?'var(--green)':'var(--red)'}">
      ${totalBal>=0?'+':''}${fmt(totalBal)} so'm
    </div>
  </div>`;
}

function bindFormEvents() {
  const fType = document.getElementById('fType');
  if (fType) {
    fType.addEventListener('change', () => {
      state.formType = fType.value;
      if (state.isAdmin) renderAdminTabContent();
      else renderUserTabContent();
    });
  }

  const fAcc = document.getElementById('fAcc');
  if (fAcc) fAcc.addEventListener('change', () => { state.formAcc = fAcc.value; });

  const addBtn = document.getElementById('addTxBtn');
  if (addBtn) addBtn.addEventListener('click', handleAddTx);
}

function bindTxDeleteEvents() {
  document.querySelectorAll('.del-btn').forEach(btn => {
    btn.addEventListener('click', () => handleDeleteTx(btn.dataset.id, btn.dataset.src));
  });
}

function bindSettingsEvents() {
  const reportBtn = document.getElementById('sendReportBtn');
  if (reportBtn) reportBtn.addEventListener('click', sendReport);
}

async function handleAddTx() {
  const fAcc    = document.getElementById('fAcc');
  const fType   = document.getElementById('fType');
  const fDesc   = document.getElementById('fDesc');
  const fAmount = document.getElementById('fAmount');
  const fCat    = document.getElementById('fCat');

  const amount = parseFloat(fAmount?.value);
  if (!amount || amount <= 0) {
    if (fAmount) {
      fAmount.classList.add('error');
      fAmount.style.borderColor = 'var(--red)';
      setTimeout(() => {
        fAmount.classList.remove('error');
        fAmount.style.borderColor = '';
      }, 600);
    }
    showToast('Summa kiritilmadi!', 'error');
    return;
  }

  const targetAcc = fAcc ? fAcc.value : state.currentAcc;

  const tx = {
    id:     Date.now() + Math.random().toString(36).slice(2),
    type:   fType  ? fType.value          : 'income',
    desc:   fDesc  ? fDesc.value.trim()   : '',
    amount: amount,
    cat:    fCat   ? fCat.value           : 'Boshqa',
    date:   today(),
    ts:     Date.now(),
  };

  state.txs[targetAcc].push(tx);
  saveAll();

  const accInfo = ACCOUNTS.find(a => a.id === targetAcc);
  showToast(`${accInfo.icon} ${tx.type === 'income' ? '+' : '-'}${fmt(tx.amount)} so'm qo'shildi`);

  /* Telegram xabari */
  notifyAdmin(targetAcc, tx);

  /* Reset */
  state.formType = 'income';
  if (state.isAdmin) {
    state.adminTab = 'overview';
    renderAdminSummary();
    renderAdminTabs();
    renderAdminTabContent();
  } else {
    state.userTab = 'tx';
    renderUserSummary();
    renderUserTabs();
    renderUserTabContent();
  }
}

function handleDeleteTx(id, src) {
  if (src === 'all') {
    for (const a of ACCOUNTS) {
      const before = state.txs[a.id].length;
      state.txs[a.id] = state.txs[a.id].filter(t => t.id !== id);
      if (state.txs[a.id].length !== before) break;
    }
  } else {
    state.txs[src] = state.txs[src].filter(t => t.id !== id);
  }
  saveAll();

  if (state.isAdmin) {
    renderAdminSummary();
    renderAdminTabContent();
  } else {
    renderUserSummary();
    renderUserTabContent();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadAll();


  document.querySelectorAll('[data-acc]').forEach(card => {
    card.addEventListener('click', () => openPinScreen(card.dataset.acc));
  });


  document.getElementById('adminOpenBtn').addEventListener('click', () => {
    document.getElementById('tgIdInput').value = '';
    document.getElementById('tgError').textContent = '';
    showScreen('screen-admin-login');
  });


  document.getElementById('tgLoginBtn').addEventListener('click', handleAdminLogin);
  document.getElementById('tgIdInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleAdminLogin();
  });


  document.getElementById('adminBackBtn').addEventListener('click', () => showScreen('screen-home'));


  document.getElementById('pinBackBtn').addEventListener('click', () => {
    state.pin = '';
    showScreen('screen-home');
  });

  document.querySelectorAll('.pk').forEach(btn => {
    btn.addEventListener('click', () => handlePinKey(btn.dataset.k));
  });


  document.getElementById('logoutBtn').addEventListener('click', () => {
    state.currentAcc = null;
    state.pin        = '';
    showScreen('screen-home');
  });


  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    state.isAdmin = false;
    showScreen('screen-home');
  });

  document.querySelectorAll('#screen-dash .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.userTab = tab.dataset.tab;
      renderUserTabs();
      renderUserTabContent();
    });
  });

  document.querySelectorAll('#adminTabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.adminTab = tab.dataset.atab;
      renderAdminTabs();
      renderAdminTabContent();
    });
  });

  showScreen('screen-home');
});
