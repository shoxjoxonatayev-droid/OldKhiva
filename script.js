

const ADMIN_TG = '7777';

const ACCOUNTS = [
  { id: 'restaurant', label: 'Restoran',    icon: '🍽️', pin: '1111', colorClass: 'green-card' },
  { id: 'hotel',      label: 'Mehmonxona',  icon: '🏨', pin: '2222', colorClass: 'blue-card'  },
  { id: 'personal',   label: 'Shaxsiy',     icon: '👤', pin: '3333', colorClass: 'pink-card'  },
];

const INC_CATS = ['Savdo', 'Xizmat', 'Ijara', 'Bonus', 'Boshqa'];
const EXP_CATS = ['Mahsulot', 'Maosh', 'Ijara', 'Kommunal', 'Soliq', 'Reklama', 'Boshqa'];
const MONTHS   = ['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Nov','Dek'];


let S = {
  screen: 'home',  
  acc: null,
  isAdmin: false,
  pin: '', pinErr: '',
  tgVal: '', tgErr: '',
  tab: 'tx',
  formType: 'income', formDesc: '', formAmount: '', formCat: '', formAcc: 'restaurant',
  txs: { restaurant: [], hotel: [], personal: [] },
};

function storageKey(id) { return 'kc_v1_' + id; }

function saveAcc(id) {
  try { localStorage.setItem(storageKey(id), JSON.stringify(S.txs[id])); } catch(e) {}
}

function loadAll() {
  for (const a of ACCOUNTS) {
    try {
      const raw = localStorage.getItem(storageKey(a.id));
      if (raw) S.txs[a.id] = JSON.parse(raw);
    } catch(e) {}
  }
}

const fmt = n => Math.round(n).toLocaleString();
const today = () => new Date().toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short' });

function totals(txs) {
  return txs.reduce((acc, t) => {
    if (t.type === 'income')  acc.inc += t.amount;
    else                      acc.exp += t.amount;
    return acc;
  }, { inc: 0, exp: 0 });
}

function render() {
  const root = document.getElementById('root');
  let html = '';
  if      (S.screen === 'home')       html = renderHome();
  else if (S.screen === 'pin')        html = renderPin();
  else if (S.screen === 'admin-login')html = renderAdminLogin();
  else if (S.screen === 'dash')       html = renderDash();
  else if (S.screen === 'admin-dash') html = renderAdminDash();
  root.innerHTML = html;
  root.querySelector('.fade-in, .app > *')?.classList?.add('fade-in');
  bind();
}

function renderHome() {
  return `
  <div class="home fade-in">
    <div class="home-logo">💰</div>
    <h1 class="home-title">Kirim-Chiqim Hisobi</h1>
    <p class="home-sub">Hisobingizni tanlang va PIN bilan kiring</p>
    <div class="acc-grid">
      ${ACCOUNTS.map(a => `
        <div class="acc-card ${a.colorClass}" data-acc="${a.id}">
          <div class="icon">${a.icon}</div>
          <div class="name">${a.label}</div>
          <div class="type">PIN bilan</div>
        </div>`).join('')}
    </div>
    <button class="admin-btn" id="adminOpenBtn">🔐 Admin kirish</button>
  </div>`;
}

function renderPin() {
  const a = ACCOUNTS.find(x => x.id === S.acc);
  const dots = [0,1,2,3].map(i =>
    `<div class="pin-dot${i < S.pin.length ? ' on' : ''}"></div>`).join('');
  return `
  <div class="pin-screen fade-in">
    <div class="pin-avatar">${a.icon}</div>
    <p class="pin-title">${a.label}</p>
    <p class="pin-sub">PIN kodingizni kiriting</p>
    <div class="pin-wrap">
      <div class="pin-dots">${dots}</div>
      <div class="pin-error">${S.pinErr}</div>
      <div class="pin-grid">
        ${[1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k =>
          `<button class="pk" data-k="${k}">${k}</button>`).join('')}
      </div>
      <button class="back-link" id="backBtn">← Orqaga</button>
    </div>
  </div>`;
}


function renderAdminLogin() {
  return `
  <div class="admin-login fade-in">
    <div class="admin-icon">🔐</div>
    <h2 class="pin-title">Admin Panel</h2>
    <p class="home-sub">Telegram ID raqamingizni kiriting</p>
    <div class="input-group">
      <label>Telegram ID</label>
      <input id="tgInput" type="number" placeholder="Masalan: 7579886970" value="${S.tgVal}" autocomplete="off">
    </div>
    <div class="pin-error">${S.tgErr}</div>
    <button class="primary-btn" id="tgLoginBtn">Kirish →</button>
    <button class="back-link" id="backBtn">← Orqaga</button>
  </div>`;
}

function renderDash() {
  const a  = ACCOUNTS.find(x => x.id === S.acc);
  const tx = S.txs[S.acc];
  const { inc, exp } = totals(tx);
  const bal = inc - exp;

  return `
  <div class="dash fade-in">
    <div class="dash-header">
      <div class="dash-header-left">
        <div class="dash-avatar">${a.icon}</div>
        <div>
          <div class="dash-title">${a.label}</div>
          <div class="dash-sub">Mening hisobim</div>
        </div>
      </div>
      <button class="logout-btn" id="logoutBtn">Chiqish</button>
    </div>

    <div class="summary">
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
      </div>
    </div>

    <div class="tabs">
      <button class="tab${S.tab==='tx'?' on':''}" data-tab="tx">📋 Tranzaksiyalar</button>
      <button class="tab${S.tab==='add'?' on':''}" data-tab="add">+ Qo'shish</button>
      <button class="tab${S.tab==='stats'?' on':''}" data-tab="stats">📊 Statistika</button>
    </div>

    ${S.tab === 'add'   ? renderAddForm(false) :
      S.tab === 'stats' ? renderStats(tx)      :
      renderTxList(tx, S.acc)}
  </div>`;
}

function renderAdminDash() {
  const allTx = [
    ...S.txs.restaurant.map(t => ({...t, _src:'restaurant'})),
    ...S.txs.hotel.map(t => ({...t, _src:'hotel'})),
    ...S.txs.personal.map(t => ({...t, _src:'personal'})),
  ];
  const { inc: tInc, exp: tExp } = totals(allTx);
  const tBal = tInc - tExp;

  const tabContent = () => {
    if (S.tab === 'overview') return renderAdminOverview();
    if (S.tab === 'add')      return renderAddForm(true);
    if (S.tab === 'all')      return renderTxList(allTx, 'all');
    const found = ACCOUNTS.find(a => a.id === S.tab);
    if (found) return renderTxList(S.txs[S.tab], S.tab);
    return '';
  };

  return `
  <div class="dash fade-in">
    <div class="dash-header">
      <div class="dash-header-left">
        <div class="dash-avatar">👑</div>
        <div>
          <div class="dash-title">Admin Panel</div>
          <div class="dash-sub"><span class="badge">🔐 ID: ${ADMIN_TG}</span></div>
        </div>
      </div>
      <button class="logout-btn" id="logoutBtn">Chiqish</button>
    </div>

    <div class="summary">
      <div class="sum-card green-c">
        <div class="sum-label">↑ Jami kirim</div>
        <div class="sum-val g">${fmt(tInc)}</div>
        <div class="sum-currency">so'm</div>
      </div>
      <div class="sum-card red-c">
        <div class="sum-label">↓ Jami chiqim</div>
        <div class="sum-val r">${fmt(tExp)}</div>
        <div class="sum-currency">so'm</div>
      </div>
      <div class="sum-card blue-c">
        <div class="sum-label">= Jami balans</div>
        <div class="sum-val ${tBal >= 0 ? 'b' : 'r'}">${fmt(tBal)}</div>
        <div class="sum-currency">so'm</div>
      </div>
    </div>

    <div class="tabs">
      <button class="tab${S.tab==='overview'?' on':''}" data-tab="overview">📊 Ko'rinish</button>
      <button class="tab${S.tab==='add'?' on':''}" data-tab="add">+ Qo'shish</button>
      <button class="tab${S.tab==='all'?' on':''}" data-tab="all">📋 Barchasi</button>
      ${ACCOUNTS.map(a =>
        `<button class="tab${S.tab===a.id?' on':''}" data-tab="${a.id}">${a.icon} ${a.label}</button>`
      ).join('')}
    </div>

    ${tabContent()}
  </div>`;
}

function renderAdminOverview() {
  return ACCOUNTS.map(a => {
    const tx = S.txs[a.id];
    const { inc, exp } = totals(tx);
    const bal = inc - exp;
    return `
    <div class="acc-section">
      <div class="acc-head">
        <span class="acc-head-icon">${a.icon}</span>
        <span class="acc-head-name">${a.label}</span>
        <span class="acc-head-bal ${bal >= 0 ? '' : 'r'}" style="color:${bal>=0?'var(--green)':'var(--red)'}">${fmt(bal)} so'm</span>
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
          <div class="acc-stat-val" style="color:var(--blue)">${tx.length} ta</div>
        </div>
      </div>
    </div>`;
  }).join('');
}

function renderAddForm(isAdmin) {
  const cats = S.formType === 'income' ? INC_CATS : EXP_CATS;
  return `
  <div class="add-form">
    ${isAdmin ? `
    <div class="form-row two">
      <select id="fAcc">
        ${ACCOUNTS.map(a => `<option value="${a.id}"${S.formAcc===a.id?' selected':''}>${a.icon} ${a.label}</option>`).join('')}
      </select>
      <select id="fType">
        <option value="income"${S.formType==='income'?' selected':''}>↑ Kirim</option>
        <option value="expense"${S.formType==='expense'?' selected':''}>↓ Chiqim</option>
      </select>
    </div>` : `
    <div class="form-row two">
      <select id="fType">
        <option value="income"${S.formType==='income'?' selected':''}>↑ Kirim</option>
        <option value="expense"${S.formType==='expense'?' selected':''}>↓ Chiqim</option>
      </select>
      <select id="fCat">
        ${cats.map(c => `<option${S.formCat===c?' selected':''}>${c}</option>`).join('')}
      </select>
    </div>`}
    ${isAdmin ? `
    <div class="form-row two">
      <select id="fCat">
        ${cats.map(c => `<option${S.formCat===c?' selected':''}>${c}</option>`).join('')}
      </select>
      <input id="fAmount" type="number" placeholder="Summa (so'm)" value="${S.formAmount}" min="0">
    </div>` : `
    <div class="form-row two">
      <input id="fDesc" placeholder="Izoh (masalan: nonushta)" value="${S.formDesc}">
      <input id="fAmount" type="number" placeholder="Summa (so'm)" value="${S.formAmount}" min="0">
    </div>`}
    ${isAdmin ? `
    <div class="form-row">
      <input id="fDesc" placeholder="Izoh (ixtiyoriy)" value="${S.formDesc}">
    </div>` : ''}
    <button class="submit-btn" id="addBtn">✓ Qo'shish</button>
  </div>`;
}

function renderTxList(txs, src) {
  if (!txs.length) return `
    <div class="empty">
      <div class="empty-icon">📭</div>
      <div>Hali tranzaksiya yo'q</div>
      <div style="font-size:12px;margin-top:6px;color:var(--text3)">"+ Qo'shish" tugmasini bosing</div>
    </div>`;

  const sorted = [...txs].sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return `<div class="tx-list">
    ${sorted.map(t => {
      const accInfo = ACCOUNTS.find(a => a.id === (t._src || src));
      return `
      <div class="tx-item">
        <div class="tx-ico ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '↑' : '↓'}</div>
        <div class="tx-info">
          <div class="tx-name">${t.desc || t.cat}${t._src ? ` <span style="opacity:.5;font-weight:400">${accInfo?.icon}</span>` : ''}</div>
          <div class="tx-meta">
            <span class="tx-meta-tag">${t.cat}</span>
            ${t._src ? `<span class="tx-meta-tag">${accInfo?.label}</span>` : ''}
            ${t.date}
          </div>
        </div>
        <div class="tx-amount ${t.type === 'income' ? 'in' : 'out'}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
        <button class="del-btn" data-id="${t.id}" data-src="${t._src || src}">×</button>
      </div>`;
    }).join('')}
  </div>`;
}

function renderStats(txs) {
  if (!txs.length) return `<div class="empty"><div class="empty-icon">📊</div>Statistika uchun ma'lumot yo'q</div>`;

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
        <div class="bar-lbl">${MONTHS[m]}</div>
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
        <div class="bar-sub">${((val/maxC)*100).toFixed(0)}%</div>
      </div>
      <div class="bar-val">${fmt(val)}</div>
    </div>`).join('')}
  </div>` : ''}`;
}


function bind() {

  document.querySelectorAll('[data-acc]').forEach(el =>
    el.addEventListener('click', () => {
      S.acc = el.dataset.acc; S.pin = ''; S.pinErr = ''; S.screen = 'pin'; render();
    })
  );
  const adminOpen = document.getElementById('adminOpenBtn');
  if (adminOpen) adminOpen.addEventListener('click', () => { S.screen = 'admin-login'; S.tgVal = ''; S.tgErr = ''; render(); });

  const backBtn = document.getElementById('backBtn');
  if (backBtn) backBtn.addEventListener('click', () => { S.screen = 'home'; S.pin = ''; S.pinErr = ''; render(); });

  document.querySelectorAll('.pk').forEach(btn =>
    btn.addEventListener('click', () => {
      const k = btn.dataset.k;
      if (k === '⌫') { S.pin = S.pin.slice(0, -1); S.pinErr = ''; }
      else if (k === '✓') { checkPin(); return; }
      else if (S.pin.length < 4) { S.pin += k; }
      if (S.pin.length === 4) { checkPin(); return; }
      render();
    })
  );

  const tgInput = document.getElementById('tgInput');
  if (tgInput) {
    tgInput.addEventListener('input', e => { S.tgVal = e.target.value; S.tgErr = ''; });
    tgInput.addEventListener('keydown', e => { if (e.key === 'Enter') tgLogin(); });
  }
  const tgBtn = document.getElementById('tgLoginBtn');
  if (tgBtn) tgBtn.addEventListener('click', tgLogin);

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', () => { S.screen = 'home'; S.isAdmin = false; S.acc = null; render(); });

  document.querySelectorAll('[data-tab]').forEach(t =>
    t.addEventListener('click', () => { S.tab = t.dataset.tab; render(); })
  );

  const fType = document.getElementById('fType');
  if (fType) fType.addEventListener('change', () => { S.formType = fType.value; S.formCat = ''; render(); });
  const fAcc = document.getElementById('fAcc');
  if (fAcc) fAcc.addEventListener('change', () => { S.formAcc = fAcc.value; });
  const fDesc = document.getElementById('fDesc');
  if (fDesc) fDesc.addEventListener('input', e => { S.formDesc = e.target.value; });
  const fAmount = document.getElementById('fAmount');
  if (fAmount) fAmount.addEventListener('input', e => { S.formAmount = e.target.value; });
  const fCat = document.getElementById('fCat');
  if (fCat) fCat.addEventListener('change', e => { S.formCat = e.target.value; });
  const addBtn = document.getElementById('addBtn');
  if (addBtn) addBtn.addEventListener('click', addTx);

  
  document.querySelectorAll('.del-btn').forEach(btn =>
    btn.addEventListener('click', () => delTx(btn.dataset.id, btn.dataset.src))
  );
}


function checkPin() {
  const a = ACCOUNTS.find(x => x.id === S.acc);
  if (S.pin === a.pin) {
    S.screen = 'dash'; S.tab = 'tx'; S.pinErr = ''; render();
  } else {
    S.pinErr = 'Noto\'g\'ri PIN! Qaytadan urinib ko\'ring.';
    S.pin = ''; render();
  }
}

function tgLogin() {
  const val = (document.getElementById('tgInput')?.value || S.tgVal).trim();
  if (val === ADMIN_TG) {
    S.isAdmin = true; S.screen = 'admin-dash'; S.tab = 'overview'; render();
  } else {
    S.tgErr = 'Noto\'g\'ri Telegram ID. Ruxsat yo\'q!';
    S.tgVal = val; render();
  }
}

function addTx() {
  const fAcc   = document.getElementById('fAcc');
  const fType  = document.getElementById('fType');
  const fDesc  = document.getElementById('fDesc');
  const fAmount= document.getElementById('fAmount');
  const fCat   = document.getElementById('fCat');

  const amount = parseFloat(fAmount?.value);
  if (!amount || amount <= 0) {
    if (fAmount) { fAmount.classList.add('shake'); setTimeout(() => fAmount.classList.remove('shake'), 400); fAmount.style.borderColor = 'var(--red)'; setTimeout(() => fAmount.style.borderColor = '', 1500); }
    return;
  }

  const targetAcc = fAcc ? fAcc.value : S.acc;
  const tx = {
    id:     Date.now() + Math.random().toString(36).slice(2),
    type:   fType  ? fType.value   : 'income',
    desc:   fDesc  ? fDesc.value.trim() : '',
    amount: amount,
    cat:    fCat   ? fCat.value    : 'Boshqa',
    date:   today(),
    ts:     Date.now(),
  };

  S.txs[targetAcc].push(tx);
  saveAcc(targetAcc);
  S.formDesc = ''; S.formAmount = '';
  S.tab = S.isAdmin ? 'overview' : 'tx';
  render();
}

function delTx(id, src) {
  if (!src || src === 'all') {
    for (const a of ACCOUNTS) {
      const before = S.txs[a.id].length;
      S.txs[a.id] = S.txs[a.id].filter(t => t.id !== id);
      if (S.txs[a.id].length !== before) saveAcc(a.id);
    }
  } else {
    S.txs[src] = S.txs[src].filter(t => t.id !== id);
    saveAcc(src);
  }
  render();
}


loadAll();
render();
