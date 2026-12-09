
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const ASSET = window.__ASSETS__ || {};
const img = (k) => ASSET[k] || `assets/cards/${k}.webp`;

const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const RKEYS = ['bronze', 'silver', 'gold', 'holo'];
const STORE = 'ruqi-qiyu-s01';

/* ---------------- 存档 ---------------- */

const DEFAULT = {
  packs: 2,
  owned: {},
  seen: {},
  tickets: [],
  opened: 0,
  goldPity: 0,
  holoPity: 0,
  tasks: { sign: '', rate: false, invite: 0 },
};

function load() {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return structuredClone(DEFAULT);
    const s = JSON.parse(raw);
    return { ...structuredClone(DEFAULT), ...s, tasks: { ...DEFAULT.tasks, ...(s.tasks || {}) } };
  } catch { return structuredClone(DEFAULT); }
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }

let state = load();

// 静态渲染开关：去掉全部动效，方便截图与低端机排查
if (new URLSearchParams(location.search).get('static') === '1') {
  document.documentElement.classList.add('static');
}

const totalCards = () => Object.values(state.owned).reduce((a, b) => a + b, 0);
const collected = () => CARDS.filter((c) => state.seen[c.id]).length;
const countOf = (r) => POOL[r].reduce((a, c) => a + (state.owned[c.id] || 0), 0);

/* ---------------- 小工具 ---------------- */

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}

function haptic(pattern = 8) {
  try { navigator.vibrate && navigator.vibrate(pattern); } catch {}
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}`;
}

/* ---------------- 卡片渲染 ---------------- */

function faceMarkup(rig) {
  if (!rig) return '';
  const eye = `<svg viewBox="0 0 24 28" aria-hidden="true">
    <ellipse cx="12" cy="14" rx="9.6" ry="11.6" fill="#15100F"/>
    <circle cx="8.4" cy="9.4" r="3.4" fill="#fff"/>
    <circle cx="15.6" cy="18.4" r="1.4" fill="#fff" fill-opacity=".85"/>
  </svg>`;
  const mouth = `<svg viewBox="0 0 28 14" aria-hidden="true">
    <path d="M4 4.5 Q14 13 24 4.5" fill="none" stroke="#15100F" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`;
  return `<i class="face">
    <i class="eye" style="left:${rig.eyeL[0]}%;top:${rig.eyeL[1]}%;width:${rig.eyeL[2]}%">${eye}</i>
    <i class="eye" style="left:${rig.eyeR[0]}%;top:${rig.eyeR[1]}%;width:${rig.eyeR[2]}%">${eye}</i>
    <i class="mo" style="left:${rig.mouth[0]}%;top:${rig.mouth[1]}%;width:${rig.mouth[2]}%">${mouth}</i>
  </i>`;
}

function cardMarkup(def, { isNew = false } = {}) {
  const r = RARITY[def.rarity];
  return `<div class="card" data-r="${def.rarity}" data-id="${def.id}">
    <div class="card-flip">
      <div class="card-front">
        ${isNew ? '<span class="new-badge">NEW</span>' : ''}
        <div class="card-window">
          <img class="char" src="${img(def.img)}" alt="${def.name}" draggable="false">
          ${faceMarkup(def.rig)}
          <i class="floor"></i><i class="vignette"></i>
        </div>
        <div class="card-plaque">
          <div class="pl-top"><b>${def.name}</b><span class="chip">${r.label}</span></div>
          <p class="pl-trait">${def.tag} · ${def.trait}</p>
          <div class="pl-bot"><span>NO.${def.no}/12</span><span class="gem">${r.gems}</span></div>
        </div>
        <i class="holo"></i><i class="gloss"></i>
      </div>
      <div class="card-back">
        <svg class="bk-guilloche" viewBox="0 0 100 140" aria-hidden="true">
          <circle cx="50" cy="66" r="34" fill="none" stroke="currentColor" stroke-opacity=".23" stroke-width=".6"/>
          <circle cx="50" cy="66" r="27" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width=".5" stroke-dasharray="1.5 3"/>
          <ellipse cx="50" cy="66" rx="33" ry="13" transform="rotate(-32 50 66)" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width=".5"/>
          <ellipse cx="50" cy="66" rx="33" ry="13" transform="rotate(32 50 66)" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width=".5"/>
        </svg>
        <i class="bk-frame"></i>
        <span class="bk-crest">祺</span>
        <span class="bk-line"></span>
        <span class="bk-txt">${BRAND.campaign}</span>
        <span class="bk-txt" style="opacity:.55">${BRAND.series}</span>
      </div>
    </div>
  </div>`;
}

/* ---------------- 视图 ---------------- */

const views = ['home', 'pack', 'album', 'exchange'];
let currentView = 'home';

function go(name) {
  if (packActive && name !== 'pack') packActive = null;
  currentView = name;
  views.forEach((v) => {
    $('#view-' + v).classList.toggle('is-active', v === name);
  });
  $('.tabbar').style.display = name === 'pack' ? 'none' : '';
  $$('.tab').forEach((t) => t.classList.toggle('on', t.dataset.go === name));
  window.scrollTo(0, 0);
  if (name === 'home') renderHome();
  if (name === 'album') renderAlbum();
  if (name === 'exchange') renderExchange();
  if (name === 'pack') renderPackView();
}

/* ---------------- 首页 ---------------- */

function renderHero() {
  const box = $('#heroPack');
  if (!box || box.dataset.filled) return;
  box.innerHTML = ['ripple', 'helios', 'saturn']
    .map((id) => `<div class="hc">${cardMarkup(byId[id])}</div>`)
    .join('');
  box.dataset.filled = '1';
}

function renderHome() {
  renderHero();
  $('#homePacks').textContent = state.packs;
  const c = collected();
  $('#homeCollectNum').textContent = `${c}/12`;
  $('#homeCollectFill').style.width = `${(c / 12) * 100}%`;
  $$('#homeDots i').forEach((el, i) => {
    el.classList.toggle('on', !!state.seen[CARDS[i].id]);
    el.classList.toggle('holo', CARDS[i].rarity === 'holo');
  });
  const startBtn = $('#startPackBtn');
  startBtn.disabled = state.packs <= 0;
  startBtn.textContent = state.packs > 0 ? `立即拆包 · ${state.packs}` : '暂无卡包';

  // 任务
  $$('.task').forEach((row) => {
    const k = row.dataset.task;
    const btn = $('.task-btn', row);
    if (!btn) return;
    if (k === 'sign') {
      const done = state.tasks.sign === todayKey();
      btn.textContent = done ? '已领取' : '领取';
      btn.disabled = done;
      btn.classList.toggle('ghost', done);
    }
    if (k === 'rate') {
      const done = state.tasks.rate;
      btn.textContent = done ? '已完成' : '去评价';
      btn.disabled = done;
      btn.classList.add('ghost');
    }
    if (k === 'invite') {
      const done = state.tasks.invite > 0;
      btn.textContent = done ? '已邀请' : '去邀请';
      btn.disabled = done;
      btn.classList.add('ghost');
    }
  });
}

/* ---------------- 抽卡算法 ---------------- */

function pickRarity() {
  const r = Math.random() * 100;
  if (r < DROP.holo) return 'holo';
  if (r < DROP.holo + DROP.gold) return 'gold';
  if (r < DROP.holo + DROP.gold + DROP.silver) return 'silver';
  return 'bronze';
}

function pickCard(rarity) {
  const pool = POOL[rarity];
  return pool[Math.floor(Math.random() * pool.length)];
}

function rollRarities() {
  const list = [];
  for (let i = 0; i < 5; i++) list.push(pickRarity());

  // 每包保底 1 张银卡及以上，避免「五张全铜」的挫败感
  if (!list.some((r) => r !== 'bronze')) list[Math.floor(Math.random() * 5)] = 'silver';

  const forceHolo = state.holoPity >= 49;
  const forceGold = !forceHolo && state.goldPity >= 9;
  if (forceHolo) {
    list[Math.floor(Math.random() * 5)] = 'holo';
  } else if (forceGold) {
    const idx = list.indexOf('bronze');
    list[idx >= 0 ? idx : Math.floor(Math.random() * 5)] = 'gold';
  }
  return list;
}

function rollPack() {
  const rarities = rollRarities();
  const used = { bronze: new Set(), silver: new Set(), gold: new Set(), holo: new Set() };

  // 同一个卡包里不重复出同一张卡（同档位抽完才允许重复）
  const list = rarities.map((r) => {
    const pool = POOL[r];
    const avail = pool.filter((c) => !used[r].has(c.id));
    const pick = (avail.length ? avail : pool)[Math.floor(Math.random() * (avail.length || pool.length))];
    used[r].add(pick.id);
    return pick;
  });

  const hasGold = list.some((c) => c.rarity === 'gold' || c.rarity === 'holo');
  const hasHolo = list.some((c) => c.rarity === 'holo');
  state.goldPity = hasGold ? 0 : state.goldPity + 1;
  state.holoPity = hasHolo ? 0 : state.holoPity + 1;

  return list;
}

/* ---------------- 开包 ---------------- */

let packActive = null; // { cards, revealed, isNewSet }

function renderPackView() {
  $('#openIndex').textContent = `第 ${state.opened + 1} 包`;
  $('#packStage').style.display = '';
  $('#packStage').innerHTML = packMarkup();
  $('#fan').classList.remove('is-open');
  $('#fan').innerHTML = '';
  $('#gestureHint').textContent = BRAND.tearHint;
  $('#packActions').style.display = 'none';
  $('#packResult').hidden = true;
  bindTear();
  updatePityLabel();
}

function packMarkup() {
  return `<div class="pack" id="pack">
    <i class="pack-aura" id="packAura"></i>
    <div class="pack-inner"></div>
    <div class="pack-face">
      <div class="seal-gap" id="sealGap"></div>
      <div class="pack-head">
        <b class="logo">${BRAND.campaign}</b>
        <span class="series">${BRAND.season}<br>${BRAND.series}</span>
      </div>
      <div class="pack-art"><img src="${img('mascot')}" alt="" draggable="false"></div>
      <div class="pack-foot"><span>${BRAND.packFoot}</span><b>${BRAND.packSpec}</b></div>
      <div class="seal" id="seal"><span>${BRAND.tearHint}</span><i></i></div>
    </div>
  </div>`;
}

function updatePityLabel() {
  const left = Math.max(1, 10 - state.goldPity);
  $('#pityText').textContent = `距必出金卡 ${left} 包`;
}

function bindTear() {
  const seal = $('#seal');
  const pack = $('#pack');
  let startX = 0, dragging = false, progress = 0, moved = false;
  const W = () => pack.offsetWidth;

  const setProgress = (p) => {
    progress = Math.max(0, Math.min(1, p));
    seal.style.transform = `translateX(${progress * W() * 0.86}px) rotate(${progress * 5}deg)`;
    seal.style.opacity = String(1 - Math.max(0, (progress - 0.55) / 0.45) * 0.7);
    $('#sealGap').style.opacity = String(progress * 0.9);
    if (progress > 0.18 && progress < 0.2) haptic(6);
  };

  const finish = () => {
    if (progress >= 0.82) return detach();
    setProgress(0);
    seal.style.transition = 'transform .3s cubic-bezier(.22,1,.36,1), opacity .3s';
    setTimeout(() => { seal.style.transition = ''; }, 320);
  };

  seal.addEventListener('pointerdown', (e) => {
    if ($('#pack').classList.contains('opened')) return;
    dragging = true; moved = false;
    startX = e.clientX;
    seal.setPointerCapture?.(e.pointerId);
    haptic(10);
  });

  seal.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = Math.max(0, e.clientX - startX);
    if (dx > 6) moved = true;
    setProgress(dx / (W() * 0.72));
  });

  const up = (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) { detach(); return; } // 轻点也能开
    finish();
  };
  seal.addEventListener('pointerup', up);
  seal.addEventListener('pointercancel', up);
  seal.addEventListener('click', (e) => {
    if (moved) { moved = false; return; }
    if (!$('#pack').classList.contains('opened')) detach();
  });
}

// 撕开封口 → 拆包
function detach() {
  const pack = $('#pack');
  if (!pack || pack.classList.contains('opened')) return;
  pack.classList.add('opened');
  const seal = $('#seal');
  seal.style.transition = 'transform .5s cubic-bezier(.4,0,.2,1), opacity .5s';
  seal.style.transform = `translateX(${pack.offsetWidth * 1.15}px) rotate(18deg)`;
  seal.style.opacity = '0';
  $('#sealGap').style.opacity = '1';
  haptic([18, 42, 26]);

  // 包体被撕开：上盖掀起 → 整体缩小消失
  pack.style.transition = 'transform .55s cubic-bezier(.3,0,.2,1), opacity .5s .1s';
  setTimeout(() => {
    pack.style.transform = 'translateY(-26px) scale(.92) rotateX(14deg)';
    pack.style.opacity = '0';
  }, 260);

  state.packs = Math.max(0, state.packs - 1);
  state.opened += 1;
  save();

  const roll = rollPack();
  packActive = { cards: roll, revealed: new Set() };
  roll.forEach((c) => {
    if (!state.owned[c.id]) packActive.isNew = packActive.isNew || {};
  });

  setTimeout(() => ejectCards(), 620);
}

function slotPos(i) {
  const map = [
    [-73, -88, -7],
    [73, -88, 7],
    [0, 0, 0],
    [-73, 88, 6],
    [73, 88, -6],
  ];
  return map[i];
}

function ejectCards() {
  const fan = $('#fan');
  const list = packActive.cards;
  $('#packStage').style.display = 'none';
  $('#packStage').innerHTML = '';
  fan.classList.add('is-open');
  fan.innerHTML = '';
  $('#gestureHint').textContent = '点击卡片翻开 · 金卡彩卡有惊喜';

  list.forEach((def, i) => {
    const [x, y, rz] = slotPos(i);
    const wrap = document.createElement('div');
    wrap.className = 'card-wrap';
    wrap.dataset.i = i;
    const isNew = !state.owned[def.id];
    wrap.innerHTML = cardMarkup(def, { isNew });
    wrap.style.zIndex = i === 2 ? 9 : 1;
    wrap.style.transform = 'translate(-50%,-50%) scale(.36) rotate(-12deg)';
    fan.appendChild(wrap);
    setTimeout(() => {
      wrap.classList.add('in');
      wrap.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${rz}deg)`;
      haptic(4);
    }, 90 + i * 95);
    wrap.addEventListener('click', () => flipCard(wrap, def));
  });

  setTimeout(() => {
    $('#packActions').style.display = 'flex';
    updatePityLabel();
    // 金卡保底提示
    const top = list.reduce((a, b) => (RARITY[b.rarity].rank > RARITY[a.rarity].rank ? b : a), list[0]);
    if (RARITY[top.rarity].rank >= 3) spawnBurst(top.rarity);
  }, 700 + 5 * 95);
}

function flipCard(wrap, def) {
  if (wrap.classList.contains('flipped')) return;
  wrap.classList.add('flipped');
  const r = RARITY[def.rarity];
  haptic(r.rank >= 3 ? [10, 40, 18] : 8);
  if (r.rank >= 3) {
    const card = $('.card', wrap);
    if (card) {
      card.classList.add('burst');
      setTimeout(() => card.classList.remove('burst'), 760);
    }
    spawnBurst(def.rarity);
    toast(`${r.word} · ${def.name}`);
  }

  // 记录
  state.owned[def.id] = (state.owned[def.id] || 0) + 1;
  state.seen[def.id] = true;
  save();

  // 移除「点击翻开」提示
  setTimeout(maybeFinish, 500);
}

function maybeFinish() {
  if (!packActive) return;
  const flipped = $$('#fan .card-wrap.flipped').length;
  if (flipped >= 5) showResult();
}

function showResult() {
  const list = packActive.cards;
  const counts = RKEYS.map((r) => ({ r, n: list.filter((c) => c.rarity === r).length })).filter((x) => x.n);
  const newCount = list.filter((c) => (state.owned[c.id] || 0) === 1).length;

  $('#packResult').hidden = false;
  $('#resultChips').innerHTML = counts
    .map(({ r, n }) => `<span class="r-chip"><i class="dot" data-r="${r}">${RARITY[r].label}</i>${RARITY[r].word}<b>×${n}</b></span>`)
    .join('');
  $('#resultNew').textContent = newCount > 0 ? `新收录 ${newCount} 位伙伴` : '全部是重复卡，可去兑换或赠送给好友';

  const again = $('#againBtn');
  again.disabled = state.packs <= 0;
  again.textContent = state.packs > 0 ? `再来一包 · ${state.packs}` : '卡包用完了';

  $('#packActions').style.display = 'none';
  renderHome();
}

function spawnBurst(rarity) {
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr; canvas.height = h * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const palette = rarity === 'holo'
    ? ['#FFC02E', '#FF8FD8', '#6EE7FF', '#A78BFA', '#FFFFFF']
    : rarity === 'gold'
      ? ['#FFC02E', '#FFE39A', '#FFF7DF', '#E29A12']
      : ['#D6DFEA', '#FFFFFF', '#A9BDD4'];

  const cx = w / 2, cy = h * 0.4;
  const parts = Array.from({ length: rarity === 'holo' ? 64 : 42 }, () => ({
    x: cx + (Math.random() - 0.5) * 60,
    y: cy + (Math.random() - 0.5) * 40,
    vx: (Math.random() - 0.5) * 6,
    vy: -Math.random() * 4.5 - 1,
    s: 2 + Math.random() * 4,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.4,
    c: palette[Math.floor(Math.random() * palette.length)],
    life: 1,
  }));

  let t0 = 0;
  function frame(ts) {
    if (!t0) t0 = ts;
    const dt = Math.min(32, ts - t0) / 16;
    t0 = ts;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    parts.forEach((p) => {
      p.vy += 0.32 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      p.life -= 0.016 * dt;
      if (p.life <= 0) return;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 1.7);
      ctx.restore();
    });
    if (alive > 0) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(frame);
}

/* ---------------- 卡册 ---------------- */

function renderAlbum() {
  const c = collected();
  $('#albumCount').textContent = c;
  $('#albumTotal').textContent = totalCards();
  const grid = $('#albumGrid');
  grid.innerHTML = CARDS.map((def) => {
    const have = state.owned[def.id] || 0;
    const got = !!state.seen[def.id];
    return `<div class="album-slot ${got ? '' : 'locked'}" data-id="${def.id}">
      ${have > 1 ? `<span class="dup">×${have}</span>` : ''}
      ${cardMarkup(def)}
    </div>`;
  }).join('');
  $$('#albumGrid .album-slot').forEach((el) => {
    el.addEventListener('click', () => openDetail(el.dataset.id));
  });
}

/* ---------------- 兑换 ---------------- */

function renderExchange() {
  $('#exRows').innerHTML = EXCHANGE.map((ex, i) => {
    const have = countOf(ex.rarity);
    const ok = have >= ex.need;
    const pct = Math.min(100, (have / ex.need) * 100);
    const r = RARITY[ex.rarity];
    return `<div class="ex-row" data-i="${i}">
      <div class="ex-rk" data-r="${ex.rarity}"><b>${r.label}</b><span>${ex.rarity === 'holo' ? 'SECRET' : ex.rarity.toUpperCase()}</span></div>
      <div class="ex-main">
        <b>${ex.title}</b>
        <div class="need">${ex.cond} · 需 <em>${ex.need}</em> 张${r.word}（持有 ${have}）</div>
        <div class="mini-bar"><i style="width:${pct}%"></i></div>
      </div>
      <button class="ex-btn" data-i="${i}" ${ok ? '' : 'disabled'}>${ok ? '兑换' : '不足'}</button>
    </div>`;
  }).join('');

  $$('#exRows .ex-btn').forEach((btn) => {
    btn.addEventListener('click', () => doExchange(+btn.dataset.i));
  });

  renderTickets();
}

function renderTickets() {
  const wrap = $('#tickets');
  const cnt = $('#ticketCount');
  if (cnt) cnt.textContent = state.tickets.length ? `${state.tickets.length} 张可用` : '';
  if (!state.tickets.length) {
    wrap.innerHTML = '<div class="empty">还没有券，集够卡数就能换第一张</div>';
    return;
  }
  wrap.innerHTML = state.tickets.slice().reverse().map((t) => `
    <div class="ticket">
      <div class="amt">¥${t.amount}<small>${t.cond}</small></div>
      <div class="info"><b>${t.title}</b><span>${t.expire} 前有效 · 仅限本账号</span></div>
      <span class="use">去使用</span>
    </div>`).join('');
}

function doExchange(i) {
  const ex = EXCHANGE[i];
  const r = RARITY[ex.rarity];
  if (countOf(ex.rarity) < ex.need) { toast(`还差 ${ex.need - countOf(ex.rarity)} 张${r.word}`); return; }

  let left = ex.need;
  for (const def of POOL[ex.rarity]) {
    if (left <= 0) break;
    const have = state.owned[def.id] || 0;
    if (have <= 0) continue;
    const use = Math.min(have, left);
    state.owned[def.id] = have - use;
    if (state.owned[def.id] === 0) delete state.owned[def.id];
    left -= use;
  }

  const d = new Date();
  d.setDate(d.getDate() + ex.days);
  const expire = `${d.getMonth() + 1}月${d.getDate()}日`;
  state.tickets.push({
    title: ex.title,
    amount: ex.title.match(/\d+/)?.[0] || '0',
    cond: ex.cond,
    expire,
  });
  save();
  haptic([8, 30, 12]);
  toast(`兑换成功 · ${ex.title}`);
  renderExchange();
  renderHome();
}

/* ---------------- 详情 ---------------- */

function openDetail(id) {
  const def = byId[id];
  const have = state.owned[id] || 0;
  const got = !!state.seen[id];
  const r = RARITY[def.rarity];
  $('#detailBody').innerHTML = `
    <div class="detail-wrap">
      <div class="detail-card">${cardMarkup(def)}</div>
      <div class="detail-info">
        <h3>${def.name}</h3>
        <span class="tag">${r.word} · NO.${def.no}/12</span>
        <dl>
          <div><dt>所属</dt><dd>${def.tag}</dd></div>
          <div><dt>卡片语</dt><dd>${def.trait}</dd></div>
          <div><dt>稀有度</dt><dd>${r.gems} ${r.label}</dd></div>
          <div><dt>获取方式</dt><dd>行程卡包随机掉落</dd></div>
        </dl>
        <p class="owned">${got ? `已持有 <b>${have}</b> 张` : '还没有这张，继续拆包试试'}</p>
      </div>
    </div>`;
  openSheet('detail');
}

/* ---------------- 弹层 ---------------- */

let openName = null;
function openSheet(name) {
  openName = name;
  $('#sheetMask').classList.add('on');
  $$('.sheet').forEach((s) => s.classList.toggle('on', s.dataset.sheet === name));
}
function closeSheet() {
  openName = null;
  $('#sheetMask').classList.remove('on');
  $$('.sheet').forEach((s) => s.classList.remove('on'));
}

/* ---------------- 事件绑定 ---------------- */

function bindGlobal() {
  $$('.tab').forEach((t) => t.addEventListener('click', () => go(t.dataset.go)));
  $('#startPackBtn').addEventListener('click', () => {
    if (state.packs <= 0) { toast('卡包用完了，先做任务领一包'); return; }
    go('pack');
  });
  $('#backHome').addEventListener('click', () => go('home'));
  $('#freshPackBtn').addEventListener('click', () => {
    if (state.packs <= 0) { toast('没有卡包了'); return; }
    renderPackView();
  });
  $('#flipAllBtn').addEventListener('click', () => {
    $$('#fan .card-wrap').forEach((wrap, i) => {
      if (wrap.classList.contains('flipped')) return;
      setTimeout(() => flipCard(wrap, packActive.cards[i]), i * 140);
    });
  });
  $('#againBtn').addEventListener('click', () => {
    if (state.packs <= 0) { go('home'); return; }
    renderPackView();
  });
  $('#toAlbumBtn').addEventListener('click', () => go('album'));

  $('#ruleBtn').addEventListener('click', () => openSheet('rule'));
  $('#sheetMask').addEventListener('click', closeSheet);
  $$('.sheet-close').forEach((b) => b.addEventListener('click', closeSheet));

  // 任务
  $$('.task').forEach((row) => {
    const btn = $('.task-btn', row);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const k = row.dataset.task;
      if (k === 'sign') {
        if (state.tasks.sign === todayKey()) return;
        state.tasks.sign = todayKey();
        state.packs += 1;
        save(); renderHome();
        toast('签到成功 · 卡包 +1');
        haptic(10);
      }
      if (k === 'rate') {
        if (state.tasks.rate) return;
        state.tasks.rate = true;
        state.packs += 1;
        save(); renderHome();
        toast('评价完成 · 卡包 +1');
        haptic(10);
      }
      if (k === 'invite') {
        if (state.tasks.invite > 0) return;
        state.tasks.invite = 1;
        state.packs += 2;
        save(); renderHome();
        toast('邀请链接已生成 · 卡包 +2');
        haptic(10);
      }
      if (k === 'ride') {
        state.packs += 2;
        save(); renderHome();
        toast('连击达成 · 卡包 +2');
        haptic(10);
      }
    });
  });

  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('清空本地存档，重新体验一遍活动？')) return;
    state = structuredClone(DEFAULT);
    save(); closeSheet(); go('home');
    toast('已重置');
  });
}

/* ---------------- 启动 ---------------- */

bindGlobal();
go('home');
updatePityLabel();
