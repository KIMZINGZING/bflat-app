'use strict';
/* ===== 손글씨 쓰기 모드 (휴대폰·태블릿) =====
 * 쓰기 모드를 켜면 화면이 고정되고 악보(음표·화음·셈여림…)는 잠겨요 → 펜·손가락으로 애드리브·메모를 적어요
 * 두 손가락으로 밀면 화면을 옮기고, 벌리거나 오므리면 확대·축소 (위 막대의 − / ＋ 도 돼요)
 * 저장: 곡마다 s.ink = [{ t: 펜, c: 색, w: 굵기(악보 단위), a: 진하기(0~1), m: 마디 id, pg, ox, oy, p: [x, y, f, …] }]
 *   점은 그 마디(첫 오선 왼쪽 위)에서 잰 자리라 줄 나눔·크기가 바뀌어도 그 마디를 따라가요 (마디가 지워지면 처음 자리 pg·ox·oy)
 *   f = 0~100: 펜 누르는 힘 (붓은 손가락이면 빠르기 — 천천히 = 굵게) */
const INK_PENS = [['pen', '펜', 'Pen', 'ペン'], ['fountain', '만년필', 'Fountain pen', '万年筆'], ['pencil', '색연필', 'Colored pencil', '色鉛筆'],
  ['high', '형광펜', 'Highlighter', '蛍光ペン'], ['brush', '붓', 'Brush', '筆'], ['marker', '마커', 'Marker', 'マーカー']];
const INK_PALETTE = ['#222222', '#e53935', '#fb8c00', '#ffd400', '#43a047', '#26c6da', '#1e88e5', '#3949ab', '#8e24aa', '#ec407a', '#795548', '#9e9e9e'];
const INK_DEF = {
  pen: { size: 3, color: '#222222', alpha: 100 }, fountain: { size: 4, color: '#1a237e', alpha: 100 }, pencil: { size: 4, color: '#e53935', alpha: 90 },
  high: { size: 5, color: '#ffd400', alpha: 40 }, brush: { size: 5, color: '#222222', alpha: 100 }, marker: { size: 4, color: '#1e88e5', alpha: 95 }
};
const INK_QUICK_SIZES = [2, 5, 8];

const Ink = {
  cfg: null, cur: null, touches: new Map(), pan: null, penDown: false, penUp: 0, raf: 0,

  /* ---------- 설정 (이 기기에 기억) ---------- */
  load() {
    let c = {}; try { c = JSON.parse(localStorage.getItem('bflat.ink') || '{}'); } catch (e) { }
    const pens = {}; INK_PENS.forEach(([k]) => { pens[k] = Object.assign({}, INK_DEF[k], (c.pens || {})[k] || {}); });
    pens.staff = Object.assign({ size: 2, color: '#222222', alpha: 100 }, (c.pens || {}).staff || {});   // 손그림 오선 도장
    this.cfg = { tool: c.tool || 'pen', pens, recent: Array.isArray(c.recent) && c.recent.length ? c.recent.slice(0, 4) : ['#222222', '#e53935', '#1e88e5', '#ffd400'],
      custom: Array.isArray(c.custom) ? c.custom.slice(0, 12) : [],   // 팔레트로 직접 만든 색
      fit: !!c.fit, straight: !!c.straight, shape: c.shape !== false, circleFix: !!c.circleFix, circleSize: +c.circleSize || 3, show: c.show !== false, eraser: c.eraser || 2 };
  },
  save() { try { localStorage.setItem('bflat.ink', JSON.stringify(this.cfg)); } catch (e) { } },
  pen() { return this.cfg.pens[this.cfg.tool] || this.cfg.pens.pen; },
  penName(k) {
    if (k === 'staff') return LG('손그림 오선', 'Hand-drawn staff', '手描き五線');
    const p = INK_PENS.find(x => x[0] === k); return p ? LG(p[1], p[2], p[3]) : LG('지우개', 'Eraser', '消しゴム');
  },
  /** 굵기 1~10 → 악보 단위 */
  width(tool, size) {
    const z = size || 3;
    return tool === 'high' ? 4 + z * 2.6 : tool === 'brush' ? 1.5 + z * 1.2 : tool === 'marker' ? 2 + z * 0.9 : tool === 'fountain' ? 1.2 + z * 0.7 : tool === 'pencil' ? 1 + z * 0.5 : 0.8 + z * 0.5;
  },

  /* ---------- 켜기 · 끄기 ---------- */
  toggle(on) {
    App.ink = on === undefined ? !App.ink : !!on;
    if (App.ink) {
      closeEditors(); closePop();
      App.sel = []; App.selMeasures = []; App.selSlur = null; App.selHp = null; App.selOtt = null; App.selClef = null; App.clefPick = null; App.selDyn = null; App.selVolta = null; App.head = null; App.dynPick = null; App.tmpPick = null; App.selTxt = null;
      if (!this.cfg.show) { this.cfg.show = true; this.save(); }
      if (isTouchUI()) toast(LG('쓰기 모드 켬 — 악보는 잠기고 펜·손가락으로 글씨가 써져요 · 두 손가락 = 화면 옮기기 · 벌리기/오므리기 = 확대/축소 · 선·동그라미 긋고 꾹 = 반듯하게',
        'Write mode on — the score is locked; write with a pen or finger · two fingers = move · pinch = zoom · draw a line/circle and hold = snap straight',
        '書き込みモード オン — 楽譜はロックされ、ペン・指で書けます · 2本指 = 移動 · ピンチ = 拡大/縮小 · 線・円を描いて長押し = きれいに'), 4200);
      else toast(LG('손그림 켬 — 악보는 잠기고 마우스로 끌면 그려져요 · 지우개 = 닿은 획 지우기 · 선·동그라미 긋고 잠깐 멈춤 = 반듯하게 · Ctrl+Z = 되돌리기 · Esc = 끄기 · 저장하면 그림도 함께 저장돼요',
        'Drawing on — the score is locked; drag the mouse to draw · eraser = remove strokes · draw a line/circle and pause = snap straight · Ctrl+Z = undo · Esc = off · drawings are saved with the score',
        '手描き オン — 楽譜はロックされ、マウスでドラッグして描けます · 消しゴム = 線を消す · 線・円を描いて止める = きれいに · Ctrl+Z = 元に戻す · Esc = オフ · 楽譜と一緒に保存されます'), 5000);
    } else {
      this.closePop(); this.closePicker(); this.cur = null; this.pan = null; this.touches.clear();
      const pgs = $('#pages'); if (pgs) { pgs.style.transform = ''; pgs.style.transformOrigin = ''; pgs.style.willChange = ''; }
      toast(isTouchUI() ? LG('쓰기 모드 끔 — 악보를 다시 고칠 수 있어요', 'Write mode off — you can edit the score again', '書き込みモード オフ — 楽譜を編集できます')
        : LG('손그림 끔 — 악보를 다시 고칠 수 있어요 · 그림은 그대로 있어요', 'Drawing off — you can edit the score again · your drawings stay', '手描き オフ — 楽譜を編集できます · 描いたものはそのまま'));
    }
    document.body.classList.toggle('inking', App.ink);
    this.buildBar();
    render();
  },

  /* ---------- 그리기 (SVG) ---------- */
  /** 악보 단위 점들 → 한 획 SVG (ox·oy = 기준 자리 · fid = 색연필 결 필터 id) */
  strokeSvg(st, ox, oy, fid) {
    const P = [];
    for (let k = 0; k + 1 < st.p.length; k += 3) P.push({ x: st.p[k] + ox, y: st.p[k + 1] + oy, f: (st.p[k + 2] === undefined ? 50 : st.p[k + 2]) / 100 });
    if (!P.length) return '';
    const c = st.c || '#222', a = st.a === undefined ? 1 : st.a, w = st.w || 1.5, t = st.t || 'pen';
    if (t === 'fountain' || t === 'brush') {
      const d = this.outline(P, w, t);
      return `<path d="${d}" fill="${c}" fill-opacity="${a}"/>`;
    }
    const d = this.smooth(P);
    if (t === 'high') return `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${a}" stroke-width="${f1(w)}" stroke-linecap="butt" stroke-linejoin="round" style="mix-blend-mode:multiply"/>`;
    if (t === 'pencil') return `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${a}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${fid})"/>`;
    return `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${a}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  },
  /** 점들을 부드러운 곡선으로 (가운데 점 이어 그리기) */
  smooth(P) {
    const q = v => Math.round(v * 10) / 10;
    if (P.length === 1) return `M${q(P[0].x)} ${q(P[0].y)}l0.01 0`;
    let d = `M${q(P[0].x)} ${q(P[0].y)}`;
    for (let i = 1; i < P.length - 1; i++) d += `Q${q(P[i].x)} ${q(P[i].y)} ${q((P[i].x + P[i + 1].x) / 2)} ${q((P[i].y + P[i + 1].y) / 2)}`;
    const L = P[P.length - 1]; return d + `L${q(L.x)} ${q(L.y)}`;
  },
  /** 굵기가 바뀌는 획 (만년필 = 쓰는 방향 · 붓 = 누르는 힘·빠르기 + 끝을 가늘게) → 채운 테두리 */
  outline(P, w, t) {
    const n = P.length, q = v => Math.round(v * 10) / 10;
    if (n === 1) { const r = w * (t === 'brush' ? .4 : .3); return `M${q(P[0].x - r)} ${q(P[0].y)}a${q(r)} ${q(r)} 0 1 0 ${q(2 * r)} 0a${q(r)} ${q(r)} 0 1 0 ${q(-2 * r)} 0Z`; }
    const ws = [], nib = -Math.PI / 4;
    let prev = null;
    for (let i = 0; i < n; i++) {
      const A = P[Math.max(0, i - 1)], B = P[Math.min(n - 1, i + 1)];
      const th = Math.atan2(B.y - A.y, B.x - A.x);
      let v = t === 'fountain' ? w * (0.22 + 0.78 * Math.abs(Math.sin(th - nib))) * (0.75 + 0.5 * P[i].f)
        : w * (0.2 + 0.8 * P[i].f);
      if (t === 'brush' && n > 6) { const a = Math.min(1, (i + 1) / 5), b = Math.min(1, (n - i) / 7); v *= Math.min(a, b); }
      prev = prev === null ? v : prev * 0.55 + v * 0.45;
      ws.push(Math.max(0.25, prev));
    }
    const Lp = [], Rp = [];
    for (let i = 0; i < n; i++) {
      const A = P[Math.max(0, i - 1)], B = P[Math.min(n - 1, i + 1)];
      let tx = B.x - A.x, ty = B.y - A.y; const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const h = ws[i] / 2;
      Lp.push({ x: P[i].x - ty * h, y: P[i].y + tx * h }); Rp.push({ x: P[i].x + ty * h, y: P[i].y - tx * h });
    }
    const side = arr => { let d = ''; for (let i = 1; i < arr.length - 1; i++) d += `Q${q(arr[i].x)} ${q(arr[i].y)} ${q((arr[i].x + arr[i + 1].x) / 2)} ${q((arr[i].y + arr[i + 1].y) / 2)}`; const L = arr[arr.length - 1]; return d + `L${q(L.x)} ${q(L.y)}`; };
    const R = Rp.reverse();
    // 끝은 둥글게 (반원)
    const re = ws[n - 1] / 2, rs = ws[0] / 2;
    return `M${q(Lp[0].x)} ${q(Lp[0].y)}${side(Lp)}A${q(re)} ${q(re)} 0 0 0 ${q(R[0].x)} ${q(R[0].y)}${side(R)}A${q(rs)} ${q(rs)} 0 0 0 ${q(Lp[0].x)} ${q(Lp[0].y)}Z`;
  },
  grainDefs(fid) {
    return `<defs><filter id="${fid}" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 0 0 0 1.55" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>`;
  },
  /** 마디 id → 지금 화면에서의 자리 */
  idMap(s) { const mp = new Map(); s.measures.forEach((m, i) => mp.set(m.id, i)); return mp; },
  place(st, lay, mp) {
    const mi = st.m !== undefined && st.m !== null ? mp.get(st.m) : undefined, g = mi !== undefined && lay && lay.meas[mi];
    if (g) return { page: g.page, ox: g.x, oy: g.staffTop };
    return { page: st.pg || 0, ox: st.ox || 0, oy: st.oy || 0 };
  },
  /** 한 쪽의 손글씨 그룹 (지금 고치는 곡의 쪽은 비어 있어도 그려 둬요 — 바로 쓸 수 있게) */
  svg(s, lay, page, key) {
    const fid = 'ig' + key + '_' + page;
    return `<g class="ink" data-ipg="${page}" data-ifid="${fid}">${this.inner(s, lay, page, fid)}</g>`;
  },
  inner(s, lay, page, fid) {
    if (!this.cfg.show || !s || !s.ink || !s.ink.length || !lay) return '';
    const mp = this.idMap(s);
    let out = '', grain = false;
    s.ink.forEach(st => {
      const pl = this.place(st, lay, mp); if (pl.page !== page) return;
      if (st.t === 'pencil') grain = true;
      out += this.strokeSvg(st, pl.ox, pl.oy, fid);
    });
    return (grain ? this.grainDefs(fid) : '') + out;
  },
  /** 지금 곡 쪽들의 손글씨만 다시 그려요 (악보 전체를 다시 그리지 않고) */
  paint() {
    $$('#pages .page[data-page] g.ink').forEach(g => { g.innerHTML = this.inner(S(), App.lay, +g.dataset.ipg, g.dataset.ifid); });
  },

  /* ---------- 펜 · 손가락 ---------- */
  init() {
    this.load();
    const sc = $('#scroller');
    // 쓰기 모드: 악보 편집(음표·이음줄·마디 메뉴·두 번 탭…)으로 가는 마우스·터치를 여기서 막아요 · 악보집 다른 곡 머리·쪽 누르기는 그대로
    const block = e => {
      if (!App.ink) return;
      if (e.target.closest && e.target.closest('.bpage, .bhead')) return;
      e.stopImmediatePropagation();
      if (e.type === 'contextmenu' || e.type === 'dblclick') e.preventDefault();
    };
    // 두 손가락 확대·축소·옮기기: 터치 이벤트로 받아요 (아이패드·안드로이드 앱 모두 확실하게) — block 보다 먼저 달아야 해요
    sc.addEventListener('touchstart', e => this.tStart(e), { capture: true, passive: false });
    sc.addEventListener('touchmove', e => this.tMove(e), { capture: true, passive: false });
    sc.addEventListener('touchend', e => this.tEnd(e), { capture: true, passive: true });
    sc.addEventListener('touchcancel', e => this.tEnd(e), { capture: true, passive: true });
    // 아이패드 사파리: 브라우저 자체 확대(화면 전체 · 단추·상자까지)는 막고 악보만 확대해요 (쓰기 모드 · 휴대폰·태블릿 모두)
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => { if (App.ink || isTouchUI()) e.preventDefault(); }, { passive: false }));
    // 터치는 passive (평소 스크롤이 느려지지 않게) — 쓰기 모드의 화면 고정은 CSS touch-action: none 이 해요
    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach(t => sc.addEventListener(t, block, { capture: true }));
    ['touchstart', 'touchend', 'touchmove'].forEach(t => sc.addEventListener(t, block, { capture: true, passive: true }));
    sc.addEventListener('pointerdown', e => this.down(e), { capture: true });
    window.addEventListener('pointermove', e => this.move(e), { passive: false });
    window.addEventListener('pointerup', e => this.up(e));
    window.addEventListener('pointercancel', e => this.up(e, true));
    const bar = $('#inkBar');
    bar.addEventListener('click', e => this.barClick(e));
    document.addEventListener('pointerdown', e => {
      const pp = $('#inkPop'); if (pp && !e.target.closest('#inkPop') && !e.target.closest('#inkBar, #vwInk') && !e.target.closest('#inkPick')) this.closePop();
    }, true);
  },
  /* 어느 악보에 쓰는지 — 편집 화면은 지금 고치는 곡 · 악보 보기(viewer.js 의 VInk)는 지금 보는 쪽의 곡으로 바꿔 끼워요 */
  score() { return S(); },
  layNow() { return App.lay; },
  before() { History.push(App.s); },                     // 고치기 바로 전 (되돌리기 기억)
  after() { changed(true); updateStatus(); },            // 고친 뒤 (자동 저장)
  pt(c, ev) { return { x: (ev.clientX - c.r.left) / c.z, y: (ev.clientY - c.r.top) / c.z }; },
  down(e) {
    if (!App.ink) return;
    if (e.target.closest('.bpage, .bhead')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'touch') {
      // 첫 손가락(isPrimary) = 새 손동작 → 혹시 남은 확대 상태는 정리 (뗌 신호를 놓쳐도 글씨가 막히지 않게)
      if (e.isPrimary && this.pan) { if (!this.pan.done) this.pinchEnd(); this.pan = null; this.touches.clear(); }
      if (this.pan) return;   // 두 손가락 확대 중 (또는 그중 한 손가락이 남아 있으면) 쓰지 않아요
      if (this.penDown || Date.now() - this.penUp < 500) return;   // 펜으로 쓰는 중 손바닥 닿음 = 무시
    }
    if (this.cur) return;
    const pg = e.target.closest('.page[data-page]'); if (!pg) return;
    this.begin(e, pg, +pg.dataset.page, UZ());
  },
  /** 획 시작 (pg = 쪽 요소 · z = 화면 px ÷ 악보 단위) */
  begin(e, pg, page, z) {
    e.preventDefault();
    if (e.pointerType === 'pen') this.penDown = true;
    const r = pg.getBoundingClientRect();
    const g = pg.querySelector('g.ink'); if (!g) return;
    let live = g.querySelector('g.ink-live');
    if (!live) { live = document.createElementNS('http://www.w3.org/2000/svg', 'g'); live.setAttribute('class', 'ink-live'); g.appendChild(live); }
    const tool = this.cfg.tool;
    this.cur = { id: e.pointerId, touch: e.pointerType === 'touch', page, z, r, g, live, tool, pts: [], fid: g.dataset.ifid, last: null };
    if (tool === 'eraser') { this.cur.eraser = true; this.eraseAt(e); return; }
    if (tool === 'staff') {   // 손그림 오선: 톡 = 기본 길이 · 옆으로 끌기 = 그 길이
      const pn = this.pen(), p = this.pt(this.cur, e);
      let w = this.width('pen', pn.size); if (this.cfg.fit) w = w / z;
      this.cur.st = { t: 'pen', c: pn.color, w: Math.round(w * 100) / 100, a: Math.round(pn.alpha) / 100 };
      this.cur.staff = { x: p.x, y: p.y, x2: p.x, seed: 1 + Math.floor(Math.random() * 2e9) };
      this.draw(); return;
    }
    const pn = this.pen();
    let w = this.width(tool, pn.size); if (this.cfg.fit) w = w / z;
    this.cur.st = { t: tool, c: pn.color, w: Math.round(w * 100) / 100, a: Math.round(pn.alpha) / 100 };
    this.add(e);
    this.still(e);
    this.draw();
  },
  /* ---------- 두 손가락: 옮기기 + 확대·축소 ----------
   * 움직이는 동안은 화면만 늘리고(CSS transform · 부드럽게), 손을 떼면 그 배율로 악보를 다시 그리고
   * 손가락 가운데에 있던 악보 자리가 그대로 손가락 아래에 오게 스크롤을 맞춰요 */
  /** 손가락 터치만 (애플 펜슬 = stylus 는 빼요) */
  fingers(e) { return [...e.touches].filter(t => t.touchType !== 'stylus'); },
  /* 쓰기 모드가 아니어도 휴대폰·태블릿이면 두 손가락 = 악보만 확대·축소 (위 막대·상자는 그대로) */
  tStart(e) {
    if (!App.ink && !isTouchUI()) return;
    if (App.ink && e.target.closest && e.target.closest('.bpage, .bhead')) return;
    const f = this.fingers(e);
    if (f.length < 2) return;
    if (App.ink && this.penDown) return;   // 펜으로 쓰는 중 손바닥 닿음 = 무시
    if (e.cancelable) e.preventDefault();
    if (this.cur && this.cur.touch) this.cancel();   // 한 손가락으로 쓰던 획은 취소
    this.touches.clear(); f.slice(0, 2).forEach(t => this.touches.set(t.identifier, { x: t.clientX, y: t.clientY }));
    if (!this.pan || this.pan.done) this.pinchStart();
    else if (this.pan.hold) {   // 한 손가락을 뗐다가 다시 댐 = 이어서 확대 (배율·자리 그대로)
      const P = this.pan, { c, d } = this.two();
      P.c0 = { x: c.x - (P.c.x - P.c0.x), y: c.y - (P.c.y - P.c0.y) }; P.d0 = d / P.k; P.c = c; P.hold = false;
    }
  },
  tMove(e) {
    if (!this.pan || (!App.ink && !isTouchUI())) return;
    if (e.cancelable) e.preventDefault();
    if (this.pan.done || this.pan.hold) return;
    [...e.touches].forEach(t => { if (this.touches.has(t.identifier)) this.touches.set(t.identifier, { x: t.clientX, y: t.clientY }); });
    if (this.touches.size >= 2) this.pinchMove();
  },
  /* 손가락을 다 뗀 뒤에야 악보를 다시 그려요 — 손가락이 남아 있을 때 다시 그리면 그 손가락의 "뗌" 신호가 사라진 요소로 가서 못 받아요 */
  tEnd(e) {
    if (!this.pan) return;
    const n = this.fingers(e).length;
    if (n < 2 && !this.pan.done) this.pan.hold = true;
    if (!n) { if (!this.pan.done) this.pinchEnd(); this.pan = null; this.touches.clear(); }
  },
  two() { const a = [...this.touches.values()].slice(0, 2); return { c: { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }, d: Math.max(1, Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y)) }; },
  pinchStart() {
    const { c, d } = this.two(), pages = $('#pages'), pr = pages.getBoundingClientRect();
    const list = $$('#pages > .page'); let pi = 0, bd = Infinity;
    list.forEach((p, k) => { const r = p.getBoundingClientRect(); const dd = (c.y < r.top ? r.top - c.y : c.y > r.bottom ? c.y - r.bottom : 0) + (c.x < r.left ? r.left - c.x : c.x > r.right ? c.x - r.right : 0); if (dd < bd) { bd = dd; pi = k; } });
    const r = list[pi] ? list[pi].getBoundingClientRect() : pr;
    this.pan = { o: c, c0: c, c, d0: d, z0: App.zoom, k: 1, ox: c.x - pr.left, oy: c.y - pr.top, pi, fx: (c.x - r.left) / (r.width || 1), fy: (c.y - r.top) / (r.height || 1) };
    pages.style.transformOrigin = `${this.pan.ox}px ${this.pan.oy}px`;
    pages.style.willChange = 'transform';
  },
  pinchMove() {
    const P = this.pan, { c, d } = this.two();
    const z = Math.max(0.3, Math.min(2.5, P.z0 * d / P.d0));
    P.k = z / P.z0; P.c = c;
    $('#pages').style.transform = `translate(${c.x - P.c0.x}px, ${c.y - P.c0.y}px) scale(${P.k})`;
  },
  pinchEnd() {
    const P = this.pan, pages = $('#pages'), sc = $('#scroller');
    pages.style.transform = ''; pages.style.transformOrigin = ''; pages.style.willChange = '';
    const nz = Math.round(P.z0 * P.k * 100) / 100;
    if (Math.abs(nz - P.z0) >= 0.02) {
      App.zoom = nz; try { localStorage.setItem('bflat.zoom', App.zoom); } catch (e) { }
      render();
    }
    const pg = $$('#pages > .page')[P.pi];
    // 처음 손가락 가운데에 있던 악보 자리 → 손을 뗄 때 화면에 보이던 자리 (o + 옮긴 만큼)
    const tx = P.o.x + P.c.x - P.c0.x, ty = P.o.y + P.c.y - P.c0.y;
    if (pg) { const r = pg.getBoundingClientRect(); sc.scrollLeft += r.left + P.fx * r.width - tx; sc.scrollTop += r.top + P.fy * r.height - ty; }
    this.pan = { done: true };
  },
  center() { let x = 0, y = 0; this.touches.forEach(t => { x += t.x; y += t.y; }); const n = this.touches.size || 1; return { x: x / n, y: y / n }; },
  move(e) {
    if (!App.ink) return;
    if (e.pointerType === 'touch' && this.pan) { if (e.cancelable) e.preventDefault(); return; }
    this.strokeMove(e);
  },
  strokeMove(e) {
    const c = this.cur; if (!c || e.pointerId !== c.id) return;
    if (e.cancelable) e.preventDefault();
    if (c.eraser) { this.eraseAt(e); return; }
    if (c.staff) { c.staff.x2 = this.pt(c, e).x; }
    else if (c.shape) { this.reshape(c, this.pt(c, e)); }
    else {
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      (evs.length ? evs : [e]).forEach(ev => this.add(ev));
      this.still(e);
    }
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  },
  up(e, cancelled) {
    if (e.pointerType === 'touch' && this.pan) return;
    this.strokeUp(e, cancelled);
  },
  strokeUp(e, cancelled) {
    if (e.pointerType === 'pen') { this.penDown = false; this.penUp = Date.now(); }
    const c = this.cur; if (!c || e.pointerId !== c.id) return;
    if (cancelled && !c.eraser) return this.cancel();
    this.finish();
  },
  /** 점 하나 더 (화면에서 1.5px 넘게 움직였을 때만) */
  add(ev) {
    const c = this.cur, p = this.pt(c, ev), L = c.last;
    if (L && Math.hypot(p.x - L.x, p.y - L.y) * c.z < 1.5) return;
    let f = 0.5;
    if (ev.pointerType === 'pen' && ev.pressure > 0) f = ev.pressure;
    else if (c.tool === 'brush' && L) {
      const dt = Math.max(1, ev.timeStamp - L.ts), v = Math.hypot(p.x - L.x, p.y - L.y) * c.z / dt;   // 화면 px/ms
      const tgt = Math.max(0.25, Math.min(1, 1.1 - v * 0.45));
      f = L.f * 0.7 + tgt * 0.3;
    } else if (c.tool === 'brush') f = 0.6;
    const pt = { x: p.x, y: p.y, f, ts: ev.timeStamp };
    c.pts.push(pt); c.last = pt;
  },
  /** 쓰는 중인 획 그리기 */
  draw() {
    const c = this.cur; if (!c || c.eraser) return;
    if (c.staff) { c.live.innerHTML = this.staffLines(c.staff, c.z).map(pts => this.strokeSvg(Object.assign({}, c.st, { p: this.flat(pts, 0, 0) }), 0, 0, c.fid)).join(''); return; }
    const st = Object.assign({}, c.st, { p: this.flat(c.shape ? c.spts : c.pts, 0, 0) });
    c.live.innerHTML = (c.tool === 'pencil' && !c.g.querySelector('filter') ? this.grainDefs(c.fid) : '') + this.strokeSvg(st, 0, 0, c.fid);
  },
  flat(pts, ox, oy) { const o = []; pts.forEach(p => o.push(Math.round((p.x - ox) * 10) / 10, Math.round((p.y - oy) * 10) / 10, Math.round(p.f * 100))); return o; },
  cancel() { const c = this.cur; if (c) clearTimeout(c.timer); if (c && c.live) c.live.remove(); this.cur = null; },
  finish() {
    const c = this.cur; this.cur = null;
    if (!c) return;
    clearTimeout(c.timer);
    if (c.eraser) { if (c.live) c.live.remove(); if (c.pushed) this.after(); return; }
    if (c.staff) return this.finishStaff(c);
    let pts = c.shape ? c.spts : c.pts; if (!pts.length) { c.live.remove(); return; }
    if (!c.shape && this.cfg.straight) pts = this.straighten(pts);
    // 기준 자리: 획을 시작한 곳에서 가장 가까운 마디
    const an = this.anchor(c.page, pts[0].x, pts[0].y);
    const st = Object.assign({}, c.st, { m: an.m, pg: c.page, ox: Math.round(an.ox * 10) / 10, oy: Math.round(an.oy * 10) / 10 });
    st.p = this.flat(pts, st.ox, st.oy);
    this.before();
    const s = this.score(); s.ink = s.ink || []; s.ink.push(st);
    c.live.remove();
    // 지금 쪽만 다시 그려요 (색연필 결 필터도 다시)
    c.g.innerHTML = this.inner(s, this.layNow(), c.page, c.fid);
    this.after();
  },
  /** 거의 곧은 획 = 곧은 선으로 (직선 자동 보정) */
  straighten(pts) {
    if (pts.length < 3) return pts;
    const A = pts[0], B = pts[pts.length - 1], len = Math.hypot(B.x - A.x, B.y - A.y);
    if (len < 10) return pts;
    let dev = 0; pts.forEach(p => { dev = Math.max(dev, Math.abs((B.x - A.x) * (A.y - p.y) - (A.x - p.x) * (B.y - A.y)) / len); });
    if (dev > Math.max(2, len * 0.06)) return pts;
    const fa = pts.reduce((a, p) => a + p.f, 0) / pts.length, out = [];
    for (let k = 0; k <= 12; k++) out.push({ x: A.x + (B.x - A.x) * k / 12, y: A.y + (B.y - A.y) * k / 12, f: fa });
    return out;
  },

  /* ---------- 손그림 오선 (깔끔 손그림) ----------
   * 누른 자리 = 가운데 줄 · 줄 간격 = 악보 오선과 같아요 · 다섯 줄 + 양쪽 세로줄이 한 묶음(g) → 지우개는 묶음째 지워요
   * 자 없이 그은 듯: 다 같이 살짝 기울고, 줄마다 아주 조금 휘어요 (seed 로 끄는 동안 모양이 안 바뀌어요)
   * 다섯 줄은 양쪽 세로줄에서 딱 맞게 시작하고 끝나요 (옆으로 삐져나오지 않게) */
  STAFF_LEN: 300,
  staffLines(sf, z) {
    const SP = L.SP;
    let x0 = sf.x, x1 = sf.x2;
    if (Math.abs(x1 - x0) * z < 12) x1 = x0 + this.STAFF_LEN;          // 톡 = 기본 길이
    else if (Math.abs(x1 - x0) < 40) x1 = x0 + (x1 < x0 ? -40 : 40);
    if (x1 < x0) { const t = x0; x0 = x1; x1 = t; }
    let n = sf.seed; const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647 - 0.5; };
    const len = x1 - x0, tilt = r() * Math.min(2.4, len * 0.01), bow = r() * Math.min(1.6, len * 0.006), top = sf.y - 2 * SP, out = [];
    // 세로줄 자리 (위 → 아래로 살짝 기울어요) · 줄마다 그 세로줄 위의 점에서 시작하고 끝나요
    const lx = x0 + 0.6 + r() * 0.6, leanL = r() * 0.8, rx = x1 + r() * 1.6, leanR = r() * 0.8;
    const L0 = [], R0 = [];
    for (let i = 0; i < 5; i++) {
      const y = top + i * SP + r() * 0.5, a = lx + leanL * i / 4, b = rx + leanR * i / 4;
      const tl = tilt + r() * 0.5, bw = bow + r() * 0.5, pts = [];
      for (let k = 0; k <= 14; k++) {   // 2차 곡선 (가운데가 bw 만큼 휘어요) · 양 끝은 흔들지 않아요 (세로줄에 딱)
        const t = k / 14, x = a + (b - a) * t;
        pts.push({ x, y: y + tl * t + bw * 4 * t * (1 - t) + (k && k < 14 ? r() * 0.12 : 0), f: 0.5 });
      }
      out.push(pts);
      L0.push(Object.assign({}, pts[0])); R0.push(Object.assign({}, pts[14]));
    }
    out.push(L0, R0);   // 왼쪽 · 오른쪽 세로줄 = 첫째 줄 끝 ~ 다섯째 줄 끝
    return out;
  },
  finishStaff(c) {
    const lines = this.staffLines(c.staff, c.z), first = lines[0][0];
    const an = this.anchor(c.page, first.x, first.y + 2 * L.SP);
    const ox = Math.round(an.ox * 10) / 10, oy = Math.round(an.oy * 10) / 10, g = 's' + Date.now().toString(36) + (c.staff.seed % 1296).toString(36);
    this.before();
    const s = this.score(); s.ink = s.ink || [];
    lines.forEach(pts => s.ink.push(Object.assign({}, c.st, { g, m: an.m, pg: c.page, ox, oy, p: this.flat(pts, ox, oy) })));
    c.live.remove();
    c.g.innerHTML = this.inner(s, this.layNow(), c.page, c.fid);
    this.after();
  },

  /* ---------- 꾹 누르면 반듯하게 (선 · 동그라미) ----------
   * 긋고 나서 떼지 않고 잠깐(0.55초) 멈추면 → 곧은 선 / 동그라미(또는 타원)로 바뀌어요
   * 바뀐 뒤에도 떼기 전까지 움직이면: 선 = 끝점이 따라와요 · 동그라미 = 크기(타원은 돌리기도)가 바뀌어요 */
  SNAP_MS: 550,
  /** 멈춤 지켜보기: 화면에서 5px 넘게 움직이면 시계를 다시 맞춰요 */
  still(ev) {
    const c = this.cur; if (!c || c.eraser || c.staff || c.shape || !this.cfg.shape) return;
    const p = this.pt(c, ev);
    if (c.stillPt && Math.hypot(p.x - c.stillPt.x, p.y - c.stillPt.y) * c.z <= 5) return;
    c.stillPt = p;
    clearTimeout(c.timer);
    c.timer = setTimeout(() => this.snap(c), this.SNAP_MS);
  },
  snap(c) {
    if (this.cur !== c || c.shape) return;
    const sh = this.shapeOf(c.pts, c.z); if (!sh) return;
    sh.hold = c.stillPt || c.pts[c.pts.length - 1];
    // 동그라미 크기 고정: 그린 크기와 상관없이 늘 정한 크기의 동그라미로 (그린 자리 가운데에)
    if (sh.k !== 'line' && this.cfg.circleFix) {
      const r = this.cfg.circleSize * L.SP / 2, A = c.pts[0];
      Object.assign(sh, { k: 'circle', a: r, b: r, ang: 0, rot: 0, s: 1, t0: Math.atan2(A.y - sh.cy, A.x - sh.cx), fixed: true });
    }
    c.shape = sh; c.spts = this.shapePts(sh);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { }
    this.draw();
  },
  /** 바뀐 도형을 손가락·펜 자리에 맞춰 늘이기 · 돌리기 */
  reshape(c, p) {
    const sh = c.shape;
    if (sh.k === 'line') { sh.b = this.hv(sh.a, p, c.z); }
    else if (sh.fixed) return;   // 크기 고정 동그라미는 끌어도 크기가 그대로예요
    else {
      const h = sh.hold, d0 = Math.hypot(h.x - sh.cx, h.y - sh.cy), d1 = Math.hypot(p.x - sh.cx, p.y - sh.cy);
      if (d0 * c.z < 8) return;
      sh.s = Math.max(0.1, d1 / d0);
      if (sh.k === 'ellipse') sh.rot = Math.atan2(p.y - sh.cy, p.x - sh.cx) - Math.atan2(h.y - sh.cy, h.x - sh.cx);
    }
    c.spts = this.shapePts(sh);
  },
  /** 거의 가로·세로(4° 안)면 딱 가로·세로로 */
  hv(a, b, z) {
    const dx = b.x - a.x, dy = b.y - a.y, ang = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI;
    if (Math.hypot(dx, dy) * z < 20) return { x: b.x, y: b.y };
    if (ang < 4 || ang > 176) return { x: b.x, y: a.y };
    if (Math.abs(ang - 90) < 4) return { x: a.x, y: b.y };
    return { x: b.x, y: b.y };
  },
  /** 길이를 고르게 나눈 점 n개 */
  resample(P, n) {
    const d = [0];
    for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
    const T = d[d.length - 1], out = []; let j = 0;
    for (let k = 0; k < n; k++) {
      const t = T * k / (n - 1);
      while (j < P.length - 2 && d[j + 1] < t) j++;
      const seg = (d[j + 1] - d[j]) || 1, u = Math.max(0, Math.min(1, (t - d[j]) / seg));
      out.push({ x: P[j].x + (P[j + 1].x - P[j].x) * u, y: P[j].y + (P[j + 1].y - P[j].y) * u });
    }
    return out;
  },
  /** 그은 획이 선인지 동그라미인지 알아보기 (아니면 null = 그대로 둬요) */
  shapeOf(pts, z) {
    if (pts.length < 4) return null;
    let len = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, fs = 0;
    pts.forEach((p, i) => {
      if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); fs += p.f;
    });
    if (len * z < 30) return null;
    const f = fs / pts.length, A = pts[0], B = pts[pts.length - 1], gap = Math.hypot(B.x - A.x, B.y - A.y), size = Math.max(x1 - x0, y1 - y0);
    // 곧은 선: 처음–끝을 이은 줄에서 많이 벗어나지 않고, 왔다갔다 하지 않았으면
    if (gap * z >= 20 && len <= gap * 1.25) {
      let dev = 0; pts.forEach(p => { dev = Math.max(dev, Math.abs((B.x - A.x) * (A.y - p.y) - (A.x - p.x) * (B.y - A.y)) / gap); });
      if (dev <= Math.max(4 / z, gap * 0.1)) return { k: 'line', a: { x: A.x, y: A.y }, b: this.hv(A, B, z), f };
    }
    // 동그라미: 처음과 끝이 가깝고(닫힘) 한 바퀴쯤 돌았으면
    if (size * z < 16 || gap > size * 0.4 || len < size * 2.2) return null;
    const R = this.resample(pts, 64), n = R.length;
    let cx = 0, cy = 0; R.forEach(p => { cx += p.x; cy += p.y; }); cx /= n; cy /= n;
    // 모서리(갑자기 꺾임)가 있으면 네모·세모라서 동그라미가 아니에요
    let corners = 0;
    for (let i = 3; i < n - 3; i++) {
      const a1 = Math.atan2(R[i].y - R[i - 3].y, R[i].x - R[i - 3].x), a2 = Math.atan2(R[i + 3].y - R[i].y, R[i + 3].x - R[i].x);
      let da = Math.abs(a2 - a1); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da > 1.05) { corners++; i += 3; }
    }
    if (corners >= 2) return null;
    // 도는 방향 · 돈 각도
    let sweep = 0;
    for (let i = 1; i < n; i++) {
      let da = Math.atan2(R[i].y - cy, R[i].x - cx) - Math.atan2(R[i - 1].y - cy, R[i - 1].x - cx);
      if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; sweep += da;
    }
    if (Math.abs(sweep) < Math.PI * 1.6) return null;
    const dir = sweep > 0 ? 1 : -1;
    // 퍼진 모양(주성분) → 긴 축 · 짧은 축 · 기울기
    let sxx = 0, syy = 0, sxy = 0; R.forEach(p => { const u = p.x - cx, v = p.y - cy; sxx += u * u; syy += v * v; sxy += u * v; }); sxx /= n; syy /= n; sxy /= n;
    const tr = (sxx + syy) / 2, q = Math.sqrt((sxx - syy) * (sxx - syy) / 4 + sxy * sxy);
    let a = Math.sqrt(2 * (tr + q)), b = Math.sqrt(2 * Math.max(0, tr - q)); const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    if (!(a > 0) || !(b > 0)) return null;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    if (b / a > 0.8) {   // 거의 둥글면 → 딱 동그라미
      const ds = R.map(p => Math.hypot(p.x - cx, p.y - cy)), r = ds.reduce((s, v) => s + v, 0) / n;
      const err = ds.reduce((s, v) => s + Math.abs(v / r - 1), 0) / n;
      if (err > 0.16) return null;
      return { k: 'circle', cx, cy, a: r, b: r, ang: 0, t0: Math.atan2(A.y - cy, A.x - cx), dir, s: 1, rot: 0, f };
    }
    // 길쭉하면 → 타원 (기울기 그대로)
    const rho = R.map(p => { const u = (p.x - cx) * ca + (p.y - cy) * sa, v = -(p.x - cx) * sa + (p.y - cy) * ca; return Math.hypot(u / a, v / b); });
    const m = rho.reduce((s, v) => s + v, 0) / n, err = rho.reduce((s, v) => s + Math.abs(v / m - 1), 0) / n;
    if (err > 0.16) return null;
    a *= m; b *= m;
    const u0 = (A.x - cx) * ca + (A.y - cy) * sa, v0 = -(A.x - cx) * sa + (A.y - cy) * ca;
    return { k: 'ellipse', cx, cy, a, b, ang, t0: Math.atan2(v0 / b, u0 / a), dir, s: 1, rot: 0, f };
  },
  /** 도형 → 획 점들 */
  shapePts(sh) {
    const f = sh.f;
    if (sh.k === 'line') {
      const o = []; for (let k = 0; k <= 16; k++) o.push({ x: sh.a.x + (sh.b.x - sh.a.x) * k / 16, y: sh.a.y + (sh.b.y - sh.a.y) * k / 16, f });
      return o;
    }
    const N = 72, a = sh.a * sh.s, b = sh.b * sh.s, ang = sh.ang + sh.rot, ca = Math.cos(ang), sa = Math.sin(ang), o = [];
    for (let k = 0; k <= N; k++) {
      const t = sh.t0 + sh.dir * 2 * Math.PI * k / N, u = a * Math.cos(t), v = b * Math.sin(t);
      o.push({ x: sh.cx + u * ca - v * sa, y: sh.cy + u * sa + v * ca, f });
    }
    return o;
  },
  anchor(page, x, y) {
    const lay = this.layNow(), sys = lay.systems.filter(q => q.page === page);
    if (!sys.length) return { m: null, ox: 0, oy: 0 };
    let best = sys.find(q => y >= q.top && y < q.bottom);
    if (!best) { let bd = Infinity; sys.forEach(q => { const d = Math.min(Math.abs(y - q.top), Math.abs(y - q.bottom)); if (d < bd) { bd = d; best = q; } }); }
    let mi = best.idxs[0], bd = Infinity;
    best.idxs.forEach(i => { const g = lay.meas[i]; if (!g) return; const d = x < g.x ? g.x - x : x > g.x + g.w ? x - g.x - g.w : 0; if (d < bd) { bd = d; mi = i; } });
    const g = lay.meas[mi];
    return { m: this.score().measures[mi].id, ox: g.x, oy: g.staffTop };
  },
  /** 지우개: 닿은 획을 통째로 지워요 */
  eraseAt(ev) {
    const c = this.cur, p = this.pt(c, ev), s = this.score();
    const rad = (6 + this.cfg.eraser * 5) / c.z;
    c.live.innerHTML = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(rad)}" fill="rgba(120,120,120,.12)" stroke="#888" stroke-width="${f1(1 / c.z)}"/>`;
    if (!s.ink || !s.ink.length) return;
    const mp = this.idMap(s), kill = new Set();
    s.ink.forEach((st, k) => {
      const pl = this.place(st, this.layNow(), mp); if (pl.page !== c.page) return;
      const lim = rad + (st.w || 1) / 2, a = st.p;
      for (let i = 0; i + 2 < a.length; i += 3) {
        const x1 = a[i] + pl.ox, y1 = a[i + 1] + pl.oy;
        const x2 = i + 5 < a.length ? a[i + 3] + pl.ox : x1, y2 = i + 5 < a.length ? a[i + 4] + pl.oy : y1;
        if (segDist(p.x, p.y, x1, y1, x2, y2) <= lim) { kill.add(k); break; }
      }
    });
    if (!kill.size) return;
    // 묶음(손그림 오선 등)은 한 줄만 닿아도 통째로
    const gs = new Set(); kill.forEach(k => { if (s.ink[k].g) gs.add(s.ink[k].g); });
    if (gs.size) s.ink.forEach((st, k) => { if (st.g && gs.has(st.g)) kill.add(k); });
    if (!c.pushed) { this.before(); c.pushed = true; }
    s.ink = s.ink.filter((_, k) => !kill.has(k));
    const live = c.live; live.remove();
    c.g.innerHTML = this.inner(s, this.layNow(), c.page, c.fid);
    c.g.appendChild(live);
  },
  clearAll() {
    const s = S(); if (!s.ink || !s.ink.length) { toast(LG('지울 손글씨가 없어요', 'No handwriting to clear', '消す手書きがありません')); return; }
    commit(() => { s.ink = []; });
    toast(LG('이 곡 손글씨를 모두 지웠어요 · 되돌리기(↶)로 살릴 수 있어요', 'Cleared all handwriting in this song · undo (↶) brings it back', 'この曲の手書きをすべて消しました · 元に戻す(↶)で復元'));
  },

  /* ---------- 위 막대 (B안: 펜 6종 · 지우개 / 자주 쓰는 색 4 · 굵기 3단 · ⚙) ---------- */
  penIcon(k, color, w, h) {
    const c = color || '#555', body = '#ececf0';
    const tips = {
      pen: `<rect x="5" y="20" width="10" height="40" rx="2" fill="${body}"/><rect x="5" y="38" width="10" height="7" fill="${c}"/><polygon points="5,20 15,20 11,7 9,7" fill="${body}"/><polygon points="9,7 11,7 10,2" fill="${c}"/>`,
      fountain: `<rect x="5" y="24" width="10" height="36" rx="2" fill="#333"/><path d="M5 24 Q4 14 10 2 Q16 14 15 24 Z" fill="#dcdce2"/><line x1="10" y1="4" x2="10" y2="17" stroke="#333" stroke-width="1.2"/><rect x="5" y="44" width="10" height="4" fill="${c}"/>`,
      pencil: `<rect x="5" y="20" width="10" height="40" fill="${c}"/><rect x="8" y="20" width="4" height="40" fill="#fff" opacity=".3"/><polygon points="5,20 15,20 10,4" fill="#e8cfa9"/><polygon points="8.3,9.5 11.7,9.5 10,4" fill="${c}"/>`,
      high: `<rect x="4" y="22" width="12" height="38" rx="2" fill="${c}" opacity=".6"/><rect x="5" y="14" width="10" height="9" fill="#555"/><polygon points="6,14 14,14 14,6 6,10" fill="${c}"/>`,
      brush: `<rect x="6" y="26" width="8" height="34" rx="3" fill="#8d6e63"/><path d="M6 26 Q4 14 10 2 Q16 14 14 26 Z" fill="${c}"/>`,
      marker: `<rect x="4" y="20" width="12" height="40" rx="3" fill="${body}"/><rect x="4" y="40" width="12" height="6" fill="${c}"/><rect x="6" y="12" width="8" height="9" fill="#555"/><rect x="7.5" y="4" width="5" height="9" rx="2.5" fill="${c}"/>`
    };
    return `<svg width="${w || 13}" height="${h || 32}" viewBox="0 0 20 60" aria-hidden="true">${tips[k] || ''}</svg>`;
  },
  staffIcon() {
    const l = [3, 6.2, 9.4, 12.6, 15.8].map((y, i) => `<path d="M3.2 ${y + i * .05} Q14 ${y + .5 - i * .1} 25 ${y + .35}"/>`).join('');
    return `<svg width="28" height="19" viewBox="0 0 28 19" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round">${l}<path d="M3.4 2.8 L3.6 16"/></g></svg>`;
  },
  paletteIcon() {
    return '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4c0-4.5-4-8.2-9-8.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7.5" cy="11.5" r="1.5" fill="#e53935"/><circle cx="10" cy="7.3" r="1.5" fill="#ffd400"/><circle cx="14.6" cy="7.3" r="1.5" fill="#43a047"/><circle cx="17.3" cy="11" r="1.5" fill="#1e88e5"/></svg>';
  },
  eraserIcon() { return '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 20H8.5l-4.2-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4L13 19"/><path d="M17.5 13.5l-7-7"/></svg>'; },
  buildBar() {
    const bar = $('#inkBar'); if (!bar) return;
    bar.hidden = !App.ink;
    if (!App.ink) { bar.innerHTML = ''; return; }
    const cf = this.cfg, tool = cf.tool, er = tool === 'eraser', pn = er ? null : this.pen();
    const near = pn ? INK_QUICK_SIZES.reduce((a, b) => Math.abs(b - pn.size) < Math.abs(a - pn.size) ? b : a) : 0;
    bar.innerHTML = `<div class="ink-row">
      <button class="btn on ink-onoff" data-ink="off" title="${esc(LG('쓰기 모드 끄기 (악보 다시 고치기) · Esc', 'Turn write mode off (edit the score again) · Esc', '書き込みモードをオフ · Esc'))}">✎ ${isTouchUI() ? LG('쓰기 켬', 'Writing', '書き込み中') : LG('손그림 켬', 'Drawing', '手描き中')}</button>
      <div class="ink-pens">${INK_PENS.map(([k]) => `<button class="ink-pen${tool === k ? ' on' : ''}" data-ink-tool="${k}" title="${esc(this.penName(k))}" aria-label="${esc(this.penName(k))}">${this.penIcon(k, cf.pens[k].color)}</button>`).join('')}</div>
      <button class="btn icon ink-er${er ? ' on' : ''}" data-ink-tool="eraser" title="${esc(LG('지우개 — 닿은 획을 지워요', 'Eraser — removes strokes it touches', '消しゴム — 触れた線を消す'))}" aria-label="${esc(LG('지우개', 'Eraser', '消しゴム'))}">${this.eraserIcon()}</button>
    </div><div class="ink-row">
      <div class="ink-colors">${cf.recent.map(c => `<button class="ink-dot${pn && pn.color.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-ink-color="${c}" style="background:${c}" aria-label="${c}"${er ? ' disabled' : ''}></button>`).join('')}
        <button class="ink-box ink-addc" data-ink="pick" title="${esc(LG('색 추가 — 팔레트에서 원하는 색 만들기', 'Add a color — make any color on the palette', '色を追加 — パレットで好きな色を作る'))}" aria-label="${esc(LG('색 추가', 'Add a color', '色を追加'))}">${this.paletteIcon()}</button>
        <button class="ink-box ink-staff${tool === 'staff' ? ' on' : ''}" data-ink-tool="staff" title="${esc(LG('손그림 오선 — 빈 곳을 톡 = 오선 한 줄 · 옆으로 끌기 = 그 길이만큼', 'Hand-drawn staff — tap an empty spot = one staff · drag sideways = that length', '手描き五線 — タップ = 五線1段 · 横にドラッグ = その長さ'))}" aria-label="${esc(this.penName('staff'))}">${this.staffIcon()}</button></div>
      <span class="ink-gap"></span>
      <div class="ink-sizes">${er ? [1, 2, 3].map(z => `<button class="ink-size${cf.eraser === z ? ' on' : ''}" data-ink-esize="${z}" title="${esc(LG('지우개 크기', 'Eraser size', '消しゴムの大きさ'))} ${z}"><i style="width:${4 + z * 4}px;height:${4 + z * 4}px;background:transparent;border:1.5px solid currentColor"></i></button>`).join('')
        : INK_QUICK_SIZES.map(z => `<button class="ink-size${near === z ? ' on' : ''}" data-ink-size="${z}" title="${esc(LG('굵기', 'Thickness', '太さ'))} ${z}"><i style="width:${3 + z * 1.4}px;height:${3 + z * 1.4}px;background:${pn.color}"></i></button>`).join('')}</div>
      <button class="btn icon ink-more" data-ink="more" title="${esc(LG('펜 설정 — 굵기 · 진하기 · 색 · 보정', 'Pen settings — thickness, opacity, color', 'ペン設定 — 太さ・濃さ・色'))}" aria-label="${esc(LG('펜 설정', 'Pen settings', 'ペン設定'))}">⚙</button>
    </div>`;
  },
  barClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const cf = this.cfg;
    if (b.dataset.ink === 'off') return this.toggle(false);
    if (b.dataset.ink === 'more') { if ($('#inkPop')) return this.closePop(); return this.openPop(); }
    if (b.dataset.ink === 'pick') return this.openPicker();
    if (b.dataset.inkTool) {
      const k = b.dataset.inkTool;
      if (cf.tool === k) { if ($('#inkPop')) this.closePop(); else this.openPop(); return; }   // 고른 펜을 한 번 더 = 설정 창
      cf.tool = k; this.save(); this.buildBar(); if ($('#inkPop')) this.openPop(); return;
    }
    if (b.dataset.inkColor) { this.setColor(b.dataset.inkColor); return; }
    if (b.dataset.inkSize) { this.pen().size = +b.dataset.inkSize; this.save(); this.buildBar(); if ($('#inkPop')) this.openPop(); return; }
    if (b.dataset.inkEsize) { cf.eraser = +b.dataset.inkEsize; this.save(); this.buildBar(); return; }
  },
  setColor(c, keepPop) {
    const cf = this.cfg; if (cf.tool === 'eraser') cf.tool = 'pen';
    this.pen().color = c;
    const i = cf.recent.findIndex(x => x.toLowerCase() === c.toLowerCase());
    if (i < 0) { cf.recent.unshift(c); cf.recent = cf.recent.slice(0, 4); }
    this.save(); this.buildBar();
    if ($('#inkPop') || keepPop) this.openPop();
  },
  /* ---------- 색 추가 팔레트 (스펙트럼) ----------
   * 무지개 판: 가로 = 색깔 · 위 = 흰빛 → 아래 = 진하게 · 아래 막대 = 밝기 · 색 코드 / 빨강·녹색·파랑 숫자로도 · 완료 = 펜 색 + 최근 색에 저장 */
  openPicker() {
    this.closePicker();
    const cf = this.cfg, start = (cf.tool === 'eraser' ? cf.pens.pen : this.pen()).color;
    const hsv = rgb2hsv(hex2rgb(start));
    const st = { h: hsv[0], s: hsv[1], v: hsv[2] };
    const T = (ko, en, ja) => esc(LG(ko, en, ja));
    const el = document.createElement('div'); el.id = 'inkPick';
    const slots = cf.custom.slice(0, 12); while (slots.length < 6) slots.push('');
    el.innerHTML = `<div class="ipk-card" role="dialog" aria-label="${T('색 추가', 'Add a color', '色を追加')}">
      <div class="ipk-head"><b>${T('색 추가', 'Add a color', '色を追加')}</b></div>
      <div class="ipk-spec"><canvas width="320" height="200"></canvas><i class="ipk-knob"></i></div>
      <div class="ipk-vrow"><input type="range" class="ipk-v" min="0" max="100" step="1" aria-label="${T('밝기', 'Brightness', '明るさ')}"><output class="ipk-vo"></output></div>
      <div class="ipk-info">
        <div class="ipk-sw"><i style="background:${start}" title="${T('지금 색', 'Current', '現在の色')}"></i><i class="ipk-new"></i></div>
        <label class="ipk-hex"><span>${T('색상 코드', 'Color code', 'カラーコード')}</span><input type="text" maxlength="7" spellcheck="false" autocomplete="off"></label>
        <label><span>${T('빨간색', 'Red', '赤')}</span><input type="number" min="0" max="255" data-c="0" inputmode="numeric"></label>
        <label><span>${T('녹색', 'Green', '緑')}</span><input type="number" min="0" max="255" data-c="1" inputmode="numeric"></label>
        <label><span>${T('파란색', 'Blue', '青')}</span><input type="number" min="0" max="255" data-c="2" inputmode="numeric"></label>
      </div>
      <div class="ipk-rech">${T('최근에 만든 색', 'Recently made colors', '最近作った色')}</div>
      <div class="ipk-rec">${slots.map(c => c ? `<button data-pc="${c}" style="background:${c}" aria-label="${c}"></button>` : '<i></i>').join('')}</div>
      <div class="ipk-btns"><button data-pk="cancel">${T('취소', 'Cancel', 'キャンセル')}</button><span></span><button data-pk="ok">${T('완료', 'Done', '完了')}</button></div>
    </div>`;
    document.body.appendChild(el);
    const cv = $('canvas', el), knob = $('.ipk-knob', el), vr = $('.ipk-v', el), hexIn = $('.ipk-hex input', el), nums = $$('input[data-c]', el);
    // 무지개 판 그리기 (색깔 가로 + 위쪽 흰빛)
    const x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const gh = x.createLinearGradient(0, 0, W, 0);
    [0, 60, 120, 180, 240, 300, 360].forEach(h => gh.addColorStop(h / 360, `hsl(${h},100%,50%)`));
    x.fillStyle = gh; x.fillRect(0, 0, W, H);
    const gw = x.createLinearGradient(0, 0, 0, H); gw.addColorStop(0, 'rgba(255,255,255,1)'); gw.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gw; x.fillRect(0, 0, W, H);
    const cur = () => rgb2hex(hsv2rgb(st.h, st.s, st.v));
    const show = skip => {
      const c = cur(), full = rgb2hex(hsv2rgb(st.h, st.s, 1)), rgb = hsv2rgb(st.h, st.s, st.v);
      knob.style.left = (st.h / 360 * 100) + '%'; knob.style.top = (st.s * 100) + '%'; knob.style.background = full;
      vr.value = Math.round(st.v * 100); vr.style.background = `linear-gradient(90deg, #000, ${full})`;
      $('.ipk-vo', el).textContent = Math.round(st.v * 100) + '%';
      $('.ipk-new', el).style.background = c;
      if (skip !== 'hex') hexIn.value = c.toUpperCase();
      if (skip !== 'rgb') nums.forEach(n => { n.value = rgb[+n.dataset.c]; });
    };
    const fromRgb = (rgb, skip) => { const v = rgb2hsv(rgb); if (v[1] > 0 && v[2] > 0) st.h = v[0]; if (v[2] > 0) st.s = v[1]; st.v = v[2]; show(skip); };
    const spec = $('.ipk-spec', el);
    const at = e => { const r = spec.getBoundingClientRect(); st.h = Math.max(0, Math.min(359.9, (e.clientX - r.left) / r.width * 360)); st.s = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); if (st.v < 0.35) st.v = 1; show(); };   // 검정에서 시작해도 무지개를 누르면 색이 보이게
    spec.addEventListener('pointerdown', e => { e.preventDefault(); spec.setPointerCapture(e.pointerId); at(e); spec._drag = true; });
    spec.addEventListener('pointermove', e => { if (spec._drag) at(e); });
    ['pointerup', 'pointercancel'].forEach(t => spec.addEventListener(t, () => { spec._drag = false; }));
    vr.addEventListener('input', () => { st.v = vr.value / 100; show(); });
    hexIn.addEventListener('input', () => { const m = hexIn.value.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{6}$/i.test(m)) fromRgb(hex2rgb(m), 'hex'); });
    nums.forEach(n => n.addEventListener('input', () => { fromRgb(nums.map(q => Math.max(0, Math.min(255, Math.round(+q.value || 0)))), 'rgb'); }));
    el.addEventListener('click', e => {
      if (e.target === el) return this.closePicker();   // 바깥 = 취소
      const pc = e.target.closest('[data-pc]'); if (pc) { fromRgb(hex2rgb(pc.dataset.pc)); return; }
      const b = e.target.closest('[data-pk]'); if (!b) return;
      if (b.dataset.pk === 'cancel') return this.closePicker();
      const c = cur().toLowerCase();
      cf.custom = [c].concat(cf.custom.filter(q => q.toLowerCase() !== c)).slice(0, 12);
      this.closePicker();
      this.setColor(c);
    });
    show();
  },
  closePicker() { const p = $('#inkPick'); if (p) p.remove(); },
  /* ---------- 펜 설정 창 (⚙) ---------- */
  closePop() { const p = $('#inkPop'); if (p) p.remove(); },
  preview() {
    const tool = this.cfg.tool; if (tool === 'eraser') return '';
    const pn = this.pen(), pts = [];
    if (tool === 'staff') {
      const st = { t: 'pen', c: pn.color, w: this.width('pen', pn.size), a: pn.alpha / 100 };
      return `<svg viewBox="0 0 280 60" width="100%" height="60">${this.staffLines({ x: 24, x2: 256, y: 30, seed: 7 }, 1).map(p => this.strokeSvg(Object.assign({}, st, { p: this.flat(p, 0, 0) }), 0, 0, 'igPrev')).join('')}</svg>`;
    }
    for (let k = 0; k <= 40; k++) { const x = 14 + k * 6.2, y = 30 + Math.sin(k / 40 * Math.PI * 2.2) * 13; pts.push(x, y, Math.round(100 * (tool === 'brush' ? 0.35 + 0.6 * Math.sin(k / 40 * Math.PI) : 0.55))); }
    const st = { t: tool, c: pn.color, w: this.width(tool, pn.size) * 1.1, a: pn.alpha / 100, p: pts };
    return `<svg viewBox="0 0 280 60" width="100%" height="60">${tool === 'pencil' ? this.grainDefs('igPrev') : ''}${this.strokeSvg(st, 0, 0, 'igPrev')}</svg>`;
  },
  /** 동그라미 크기 미리 보기: 오선 위 음표에 그 크기의 동그라미 (악보와 같은 비율) */
  circlePreview() {
    const sp = 6, d = this.cfg.circleSize * sp, cy = 30, top = cy - 2 * sp;
    const lines = [0, 1, 2, 3, 4].map(i => `<line x1="10" x2="270" y1="${top + i * sp}" y2="${top + i * sp}" stroke="#999" stroke-width="1"/>`).join('');
    const note = `<ellipse cx="140" cy="${cy}" rx="3.6" ry="2.8" transform="rotate(-20 140 ${cy})" fill="#555"/><line x1="143.3" x2="143.3" y1="${cy - 1}" y2="${cy - 21}" stroke="#555" stroke-width="1"/>`;
    const pn = this.pen();
    return `<svg viewBox="0 0 280 60" width="100%" height="60">${lines}${note}<circle cx="140" cy="${cy}" r="${(d / 2).toFixed(1)}" fill="none" stroke="${esc(pn.color)}" stroke-opacity="${pn.alpha / 100}" stroke-width="1.6"/></svg>`;
  },
  openPop() {
    this.closePop();
    const cf = this.cfg, tool = cf.tool, er = tool === 'eraser', pn = er ? null : this.pen();
    const bar = $('#inkBar').getBoundingClientRect();
    const el = document.createElement('div'); el.id = 'inkPop';
    el.style.top = Math.round(bar.bottom + 6) + 'px';
    const tg = (id, on, label, sub) => `<label class="ink-tg"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}"${on ? ' checked' : ''}><i></i></label>`;
    el.innerHTML = `<div class="ink-pop-head"><b>${esc(this.penName(tool))}</b><button class="ink-x" data-ip="close" aria-label="${esc(LG('닫기', 'Close', '閉じる'))}">✕</button></div>
      ${er ? `<div class="ink-row2"><span>${LG('지우개 크기', 'Eraser size', '消しゴムの大きさ')}</span><input type="range" id="ipEr" min="1" max="3" step="1" value="${cf.eraser}"></div>
        <p class="ink-note">${LG('지우개가 닿은 획을 통째로 지워요.', 'The eraser removes each stroke it touches.', '消しゴムが触れた線を丸ごと消します。')}</p>`
        : `<div class="ink-prev">${this.preview()}</div>
      <div class="ink-row2"><span>${LG('굵기', 'Thickness', '太さ')}</span><button class="ink-pm" data-ip="sz-">−</button><input type="range" id="ipSize" min="1" max="10" step="1" value="${pn.size}"><button class="ink-pm" data-ip="sz+">＋</button><output id="ipSizeV">${pn.size}</output></div>
      <div class="ink-row2"><span>${LG('진하기', 'Opacity', '濃さ')}</span><button class="ink-pm" data-ip="al-">−</button><input type="range" id="ipAlpha" min="10" max="100" step="5" value="${pn.alpha}"><button class="ink-pm" data-ip="al+">＋</button><output id="ipAlphaV">${pn.alpha}</output></div>
      <div class="ink-pal">${INK_PALETTE.concat(cf.custom.filter(c => !INK_PALETTE.includes(c.toLowerCase()))).map(c => `<button class="ink-dot${pn.color.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-ip-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<button class="ink-dot ink-any" data-ip="pick" title="${esc(LG('색 추가 — 팔레트', 'Add a color — palette', '色を追加 — パレット'))}" aria-label="${esc(LG('색 추가', 'Add a color', '色を追加'))}">＋</button></div>`}
      ${tg('ipFit', cf.fit, LG('글자 크기에 맞춰 두께 조절', 'Match thickness to zoom', '文字サイズに合わせて太さ調整'), LG('켜면 화면을 크게 키울수록 가늘게 써져요 (작은 글씨용)', 'When on, lines get thinner as you zoom in (for small writing)', 'オンにすると拡大するほど細く書けます'))}
      ${tg('ipShape', cf.shape, LG('꾹 누르면 반듯하게', 'Hold to snap shapes', '長押しできれいな図形に'), LG('선·동그라미를 그리고 떼지 말고 잠깐 멈추면 곧은 선·동그라미로 바뀌어요', 'Draw a line or circle and pause without lifting — it snaps to a straight line or perfect circle', '線や円を描いて離さずに少し止めると、まっすぐな線・きれいな円になります'))}
      ${tg('ipCircFix', cf.circleFix, LG('동그라미 크기 고정', 'Fixed circle size', '円の大きさを固定'), LG('꾹 눌러 반듯하게 만든 동그라미가 늘 아래 크기로 돼요 (음표 여러 개에 똑같은 동그라미)', 'Snapped circles always get the size below (same circle on many notes)', 'きれいにした円がいつも下の大きさになります'))}
      <div class="ink-row2 ink-circ"${cf.circleFix ? '' : ' hidden'}><span>${LG('동그라미 크기', 'Circle size', '円の大きさ')}</span><button class="ink-pm" data-ip="cs-">−</button><input type="range" id="ipCirc" min="1" max="10" step="0.5" value="${cf.circleSize}"><button class="ink-pm" data-ip="cs+">＋</button><output id="ipCircV">${cf.circleSize}</output></div>
      <div class="ink-circ-prev"${cf.circleFix ? '' : ' hidden'}>${this.circlePreview()}</div>
      ${tg('ipStraight', cf.straight, LG('직선 자동 보정', 'Auto-straighten lines', '直線の自動補正'), LG('거의 곧게 그은 선을 곧은 선으로', 'Nearly straight strokes become straight lines', 'ほぼまっすぐな線を直線に'))}
      ${tg('ipShow', cf.show, LG('손글씨 보이기', 'Show handwriting', '手書きを表示'), LG('끄면 화면·인쇄에서 손글씨를 숨겨요 (지우지는 않아요)', 'When off, handwriting is hidden on screen and in print (not deleted)', 'オフで画面・印刷から隠します (消えません)'))}
      <button class="btn ink-clear" data-ip="clear">${LG('이 곡 손글씨 모두 지우기', 'Clear all handwriting in this song', 'この曲の手書きをすべて消す')}</button>`;
    document.body.appendChild(el);
    const upd = () => { const pv = $('.ink-prev', el); if (pv) pv.innerHTML = this.preview(); };
    const rng = (id, key, outId) => { const r = $('#' + id, el); if (!r) return; r.addEventListener('input', () => { this.pen()[key] = +r.value; $('#' + outId, el).textContent = r.value; this.save(); upd(); this.buildBar(); }); };
    rng('ipSize', 'size', 'ipSizeV'); rng('ipAlpha', 'alpha', 'ipAlphaV');
    const ipEr = $('#ipEr', el); if (ipEr) ipEr.addEventListener('input', () => { cf.eraser = +ipEr.value; this.save(); this.buildBar(); });
    $('#ipFit', el).addEventListener('change', e => { cf.fit = e.target.checked; this.save(); });
    $('#ipStraight', el).addEventListener('change', e => { cf.straight = e.target.checked; this.save(); });
    $('#ipShape', el).addEventListener('change', e => { cf.shape = e.target.checked; this.save(); });
    const circUpd = () => { $('#ipCircV', el).textContent = cf.circleSize; $('#ipCirc', el).value = cf.circleSize; $('.ink-circ-prev', el).innerHTML = this.circlePreview(); };
    $('#ipCircFix', el).addEventListener('change', e => {
      cf.circleFix = e.target.checked;
      if (cf.circleFix && !cf.shape) { cf.shape = true; $('#ipShape', el).checked = true; }   // 고정은 "꾹 누르면 반듯하게"가 켜져 있어야 돼요
      $$('.ink-circ, .ink-circ-prev', el).forEach(x => { x.hidden = !cf.circleFix; });
      this.save();
    });
    $('#ipCirc', el).addEventListener('input', e => { cf.circleSize = +e.target.value; this.save(); circUpd(); });
    $('#ipShow', el).addEventListener('change', e => { cf.show = e.target.checked; this.save(); this.paint(); });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ip], [data-ip-color]'); if (!b) return;
      if (b.dataset.ipColor) return this.setColor(b.dataset.ipColor, true);
      const a = b.dataset.ip, pn2 = this.pen();
      if (a === 'close') return this.closePop();
      if (a === 'pick') return this.openPicker();
      if (a === 'clear') { this.clearAll(); return; }
      if (a === 'cs-' || a === 'cs+') {
        this.cfg.circleSize = Math.max(1, Math.min(10, this.cfg.circleSize + (a === 'cs+' ? 0.5 : -0.5))); this.save();
        $('#ipCircV', el).textContent = this.cfg.circleSize; $('#ipCirc', el).value = this.cfg.circleSize; $('.ink-circ-prev', el).innerHTML = this.circlePreview();
        return;
      }
      if (a === 'sz-' || a === 'sz+') { pn2.size = Math.max(1, Math.min(10, pn2.size + (a === 'sz+' ? 1 : -1))); }
      if (a === 'al-' || a === 'al+') { pn2.alpha = Math.max(10, Math.min(100, pn2.alpha + (a === 'al+' ? 5 : -5))); }
      this.save(); this.buildBar(); this.openPop();
    });
  }
};
/* 색 바꾸기 (팔레트): hex ↔ [r,g,b] ↔ [h(0~360), s(0~1), v(0~1)] */
function hex2rgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgb2hex(c) { return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }
function hsv2rgb(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return [f(5), f(3), f(1)]; }
function rgb2hsv(c) {
  const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360; return [h, mx ? d / mx : 0, mx];
}
/** 점(px,py)과 선분 사이 거리 */
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
  let t = L2 ? ((px - x1) * dx + (py - y1) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
}
