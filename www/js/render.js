'use strict';
/* ===== BFlat Studio — 악보 그리기 (SVG) ===== */
const L = { PW: 1008, ML: 54, MR: 54, SP: 9, MAXH: 1426, TOPM: 44, BOTM: 44, MPAD_L: 16, MPAD_R: 12, PAD_MIN: 0.3 };
const MUSIC_FONT = "'Segoe UI Symbol','Noto Music','Bravura Text',serif";
const MARK_LABEL = { segno: '𝄋', coda: '𝄌', ds: 'D.S.', dsalcoda: 'D.S. al Coda', dsalfine: 'D.S. al Fine', dc: 'D.C.', dcalcoda: 'D.C. al Coda', dcalfine: 'D.C. al Fine', fine: 'Fine', tocoda: 'To Coda 𝄌' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = v => Math.round(v * 10) / 10;

/* 음자리표: 'treble' · 'bass' · 가온음자리표 'c1'~'c5' (숫자 = 가온 다(C4)가 놓이는 줄, 아래에서부터 · c3 = 알토) */
function isCClef(clef) { return /^c[1-5]$/.test(clef || ''); }
function cLineOf(clef) { return isCClef(clef) ? +clef[1] : 3; }
function bottomD(clef) { if (isCClef(clef)) return 28 - 2 * (cLineOf(clef) - 1); return clef === 'bass' ? 18 : 30; }
function clefMidD(clef) { return bottomD(clef) + 4; }       // 가운데 줄의 음
function posOf(p, clef) { return p.d - bottomD(clef); }
function yOf(staffTop, pos) { return staffTop + (8 - pos) * L.SP / 2; }
function clefKeyPos(clef, trebleList) {
  if (clef === 'bass') return trebleList.map(x => x - 2);
  if (!isCClef(clef)) return trebleList;
  // 가온음자리표: 높은음자리표 자리에서 한 옥타브 아래 음으로, 오선 밖으로 너무 나가면 옥타브 조정
  return trebleList.map(p => { let q = (p + 30 - 7) - bottomD(clef); while (q > 9) q -= 7; while (q < 0) q += 7; return q; });
}
function sharpPositions(clef) { return clefKeyPos(clef, [8, 5, 9, 6, 3, 7, 4]); }
function flatPositions(clef) { return clefKeyPos(clef, [4, 7, 3, 6, 2, 5, 1]); }
function clefWide(clef) { return clef && clef !== 'treble'; }
/** 한 마디·한 오선: 음표 → 그 음표 자리의 음자리표 (마디 중간에 바뀌면 박에 따라 달라요) · c = computeContexts 의 마디 정보 */
function clefFn(m, si, c, fallback) {
  if (!c || !c.clefs) return () => fallback;
  const k0 = c.clefs[si] || fallback;
  if (!c.clefEv || !c.clefEv[si]) return () => k0;
  const map = new Map(); let t = 0;
  SNr(m, si).forEach(n => { map.set(n, clefAt(c, si, t)); t += noteTicks(n, c.cap); });
  OVr(m, si).forEach(n => map.set(n, clefAt(c, si, n.t || 0)));
  return n => map.get(n) || k0;
}
/* 곡 중간 음자리표 (작은 음자리표 = 처음 것의 0.7배) */
const CLEF_S = 0.7;
/** svgClef(x = 0) 로 그렸을 때 잉크의 왼쪽·오른쪽 끝 */
function clefInk(clef) { return isCClef(clef) ? [4.5, 29.7] : clef === 'bass' ? [0.4, 33.9] : [2.4, 26.4]; }
function clefSW(clef) { const k = clefInk(clef); return (k[1] - k[0]) * CLEF_S; }
/** 작은 음자리표 (x = 잉크 왼쪽 끝) */
function svgClefSmall(clef, x, staffTop) {
  const ry = yOf(staffTop, isCClef(clef) ? 2 * (cLineOf(clef) - 1) : clef === 'bass' ? 6 : 2);
  return `<g class="clefS" transform="translate(${f1(x - clefInk(clef)[0] * CLEF_S)},${f1(ry)}) scale(${CLEF_S})">${svgClef(clef, 0, staffTop - ry)}</g>`;
}
/* 8va 줄 높이: 음표 위 끝에서 글자 위 끝까지 19 */
const OTT_H = 19;
/** 이 줄의 8va 구간 중 그 마디·그 오선 "위"에 그리는 것이 있는지 */
function ottOver(list, si, i) { return !!list && list.some(r => r.k > 0 && r.si === si && i >= r.i1 && i <= r.i2); }
function isCompound(c) { return c.den === 8 && c.num % 3 === 0 && c.num > 3; }

/* ---------- 글자 폭 (실제 글꼴로 재요) ----------
 * 가사·계이름·코드 이름이 서로 겹치지 않게 간격을 정할 때, 글자 수로 어림하지 않고
 * 악보에 쓰는 글꼴 그대로 캔버스에서 폭을 재요. (글꼴이 늦게 올라오면 다시 재요) */
// 악보 글꼴 목록 — 설정 창에서 고르는 순서 그대로. css 이름은 style.css 의 @font-face 와 같아야 해요
// 글꼴마다 기본 보정값 (2026-12-10 · 6개 글꼴 × 내 악보함 59곡 측정 · 보고서_전체폭자동_글꼴.txt)
//  wk  = 글자 폭 여유 배율: 캔버스로 잰 폭보다 실제 그려지는 폭이 넓은 글꼴(박다현체 최대 +11.6%)은 그만큼 띄워요
//  (세로 보정은 넣지 않아요: 2px만 더 띄워도 꽉 찬 쪽(사랑의 왕 3줄)이 넘쳐서 쪽이 늘어나요 · 보고서 참고)
const SCORE_FONTS = [
  { id: 'main', name: '그리운 예은체', css: "'Yeeun'", wk: 1 },
  { id: 'dahyun', name: '온글잎 박다현체', css: "'BF ParkDaHyun'", wk: 1.06 },
  { id: 'hakgyo', name: '학교안심 그림일기', css: "'BF Geurimilgi'", wk: 1 },
  { id: 'netmarble', name: '넷마블체', css: "'BF Netmarble'", wk: 1 },
  { id: 'nanum', name: '나눔고딕', css: "'BF NanumGothic'", wk: 1 },
  { id: 'basic', name: '기본 고딕', css: '', wk: 1 },
];
/** 지금 악보 글꼴의 보정값 */
function fontCal() {
  const id = typeof App !== 'undefined' && App.settings ? App.settings.scoreFont : 'main';
  return SCORE_FONTS.find(x => x.id === id) || SCORE_FONTS[0];
}
function scoreFontCss(id) {
  const f = SCORE_FONTS.find(x => x.id === id) || SCORE_FONTS[0];
  return (f.css ? f.css + ',' : '') + "'Malgun Gothic','Noto Sans KR',sans-serif";
}
function scoreFontFamily() {
  return scoreFontCss(typeof App !== 'undefined' && App.settings ? App.settings.scoreFont : 'main');
}
const _tw = { cache: new Map(), ctx: null, gen: 0 };
if (typeof document !== 'undefined' && document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { _tw.cache.clear(); _tw.gen++; });
/** 가사 한 음절의 어림 폭 (14px 글자 기준): 한글이 있으면 글자마다 13 · 가나·한자도 13 · 로마자 7.5 */
const WIDE_CH = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uff60]/;
function sylWide(sy) { return HANGUL.test(sy) ? sy.length * 13 : [...sy].reduce((a, c) => a + (WIDE_CH.test(c) ? 13 : 7.5), 0); }
function textW(str, size, bold, family) {
  str = String(str);
  family = family || scoreFontFamily();
  const key = (bold ? 'b' : '') + size + '|' + family + '|' + str;
  let w = _tw.cache.get(key);
  if (w !== undefined) return w;
  try {
    if (!_tw.ctx) _tw.ctx = document.createElement('canvas').getContext('2d');
    _tw.ctx.font = `${bold ? '700 ' : ''}${size}px ${family}`;
    w = _tw.ctx.measureText(str).width;
  } catch (e) { w = 0; }
  // 캔버스를 못 쓰거나 이상하면 어림값 (한글은 넓게)
  const guess = [...str].reduce((a, ch) => a + (HANGUL.test(ch) || WIDE_CH.test(ch) ? 0.95 : /[A-Zmw♭♯#]/.test(ch) ? 0.68 : 0.55), 0) * size;
  if (!(w > 0)) w = guess;
  // 악보 글꼴로 잰 글자면 글꼴별 폭 여유 (실제 그려지는 폭이 더 넓은 글꼴)
  if (family === scoreFontFamily()) w *= fontCal().wk || 1;
  _tw.cache.set(key, w);
  return w;
}

/** 가사 row번째 줄(절)의 글자 밑줄 y (첫 오선 아래) */
function lyrRowY(sys, row) { return sys.staffTop + 4 * L.SP + (sys.lyrB || 25) + row * (sys.lyrRH || 21) + Math.max(0, sys.lyrShift || 0); }
/** 가사 줄 간격: 가장 큰 가사 글자에 맞춰요 (기본 14px → 21 · 첫 줄은 글자가 클수록 오선에서 조금 더 아래) */
function lyrRowsOf(s) { const z = lyrMaxZ(s); return { rh: Math.max(21, Math.round(z * 1.5)), b: 25 + Math.max(0, Math.round((z - 14) * 0.9)) }; }
function lyrBlockH(lr, n) { return n ? n * lr.rh + (lr.b - 25) : 0; }
/** 아래 성부(오선 si ≥ 1) 가사 줄의 글자 밑줄 y — 그 오선 아래 (계이름이 있으면 그 아래) */
function slyrRowY(sys, si) { return sys.staffTops[si] + 4 * L.SP + (sys.lyrB || 25) + Math.max(0, ((sys.ext && sys.ext[si]) ? sys.ext[si].below : 0) + ((sys.solH && sys.solH[si]) || 0)); }


/* ===== 마디 폭 (줄과 줄 사이 위·아래 간격) =====
 * s.vspace = { on, kind, g: [null, 칸, 칸 …] (오선 si 위쪽 간격), sys: 칸 (큰보표 ↔ 큰보표), top: 칸 (쪽 맨 위 첫 줄 위),
 *              lyrN: 기본값에 이미 들어 있는 가사 절 수, fill: 쪽 아래 끝까지 채우기, ln: { 줄 첫 마디 id: { g: {si: 칸}, sys: 칸 } } }
 * 단위 1칸 = 오선 한 칸 (L.SP) · 간격 = 위 오선 맨 아랫줄 ~ 아래 오선 맨 윗줄
 * on 이면 모든 쪽이 같은 간격 (가사·셈여림·덧줄이 다 들어간다고 보고 자리를 미리 비워 둬요) · 내용이 자리를 넘으면 벌리지 않고 빨간 표시만
 * 없거나 꺼져 있으면 예전처럼 내용 따라 자동 */
const VS_TPL = {
  single:     { lyrN: 1, sys: 17, top: 10 },
  grand:      { pp: 7.5, sys: 14.5, top: 10 },
  voicePiano: { lyr: 11.5, pp: 7.5, oo: 8, lyrN: 1, sys: 14, top: 10 },
  instPiano:  { oo: 8, pp: 7.5, sys: 14, top: 10 },
  hymn:       { lyr: 18.5, pp: 7.5, oo: 8, lyrN: 4, sys: 13.5, sys1: 24, top: 10 },
  ensemble:   { oo: 7.5, pp: 7.5, sys: 14.5, top: 10 }
};
const VS_MIN = 2, VS_MAX = 40;
function vsKind(s) { return s.preset === 'hymn' ? 'hymn' : (VS_TPL[s.type] ? s.type : 'single'); }
/** 오선 si 위쪽 간격의 종류: 'lyr' 가사 줄 (첫 줄 아래) · 'pp' 같은 큰보표 (피아노 오른손 ↔ 왼손) · 'oo' 그 밖 */
function vsPairKind(s, si, kind) {
  const tp = VS_TPL[kind || vsKind(s)] || VS_TPL.single;
  if (si === 1 && tp.lyrN) return 'lyr';
  const a = (s.staves || [])[si - 1], b = (s.staves || [])[si];
  return a && b && a.grp && a.grp === b.grp ? 'pp' : 'oo';
}
/** 템플릿 기본값 (kind 를 주면 그 템플릿 · user = 사용자가 저장한 '내 기본값') */
function vsTemplate(s, kind, user) {
  kind = kind || vsKind(s);
  const tp = Object.assign({}, VS_TPL[kind] || VS_TPL.single, user || {});
  const n = staffCount(s), g = [null];
  for (let si = 1; si < n; si++) { const pk = vsPairKind(s, si, kind); g.push(+(tp[pk] || tp.oo || 8)); }
  const sys = n === 1 && tp.sys1 ? tp.sys1 : tp.sys;
  return { on: true, kind, g, sys: +sys, top: +tp.top, lyrN: tp.lyrN || 0, fill: false, ln: {} };
}
/** 악보에 맞게 다듬기 (오선 수가 바뀌었으면 그 칸만 템플릿 값으로) */
function vsNorm(s) {
  const v = s.vspace; if (!v) return null;
  const n = staffCount(s);
  if (!Array.isArray(v.g) || v.g.length !== n) {
    const t = vsTemplate(s, v.kind);
    v.g = t.g.map((x, si) => (Array.isArray(v.g) && si && si < v.g.length && v.g[si] != null && vsPairKind(s, si, v.kind) === vsPairKind(s, si, t.kind)) ? v.g[si] : x);
    v.ln = {}; v.lnA = {};
  }
  if (!(v.sys > 0)) v.sys = vsTemplate(s, v.kind).sys;
  if (!(v.top > 0)) v.top = vsTemplate(s, v.kind).top;
  if (!v.ln) v.ln = {};
  if (v.lyrN === undefined) v.lyrN = (VS_TPL[v.kind] || {}).lyrN || 0;
  return v;
}
/** 악보 전체에서 계이름이 가장 많이 쌓이는 줄 수 (오선 si) */
function solRowsAll(s, ctxs, si) {
  let rows = 1;
  s.measures.forEach((m, i) => {
    const cap = (ctxs[i] || {}).cap || 0, byT = {};
    let t = 0;
    SNr(m, si).forEach(n => { byT[t] = (byT[t] || 0) + notePitches(n).length; t += noteTicks(n, cap); });
    OVr(m, si).forEach(n => { const k = n.t || 0; byT[k] = (byT[k] || 0) + notePitches(n).length; });
    Object.values(byT).forEach(v => rows = Math.max(rows, v));
  });
  return Math.min(6, rows);
}
/** 고정 간격 준비: 오선마다 아래에 더 비워 둘 자리(xb, px) — 가사 절 수 · 아래 성부 가사 · 계이름 (악보 전체에서 한 번 → 모든 쪽 같게) */
function vsResolve(s, ctxs, opt, LR) {
  const v = s.vspace && s.vspace.on ? vsNorm(s) : null;
  if (!v) return null;
  const n = staffCount(s), xb = new Array(n).fill(0);
  const blk = k => k > 0 ? lyrBlockH(LR, k) + 14 : 0;
  let used = 0;
  for (let q = 0; q < (s.lyricLines || 1); q++) if (s.measures.some(m => (m.lyrics[q] || '').trim())) used = q + 1;
  let nv = used;
  if (v.lyrN || (opt && opt.lyrAll)) nv = Math.max(nv, s.lyricLines || 1);
  xb[0] += blk(nv) - blk(v.lyrN || 0);
  for (let si = 1; si < n; si++) if (s.measures.some(m => slyrOf(m, si).trim()) || (opt && opt.slyrAll === si)) xb[si] += blk(1);
  for (let si = 0; si < n; si++) if (solfaOn(s, si)) xb[si] += solRowsAll(s, ctxs, si) * 14 + 10;
  return { g: v.g, sys: v.sys, top: v.top, ln: v.ln || {}, lnA: v.lnA || {}, fill: !!v.fill, xb, nv };
}
/** 줄(시스템) 하나를 d 만큼 아래로 (쪽 채우기) */
function vsShift(lay, sy, d) {
  sy.top += d; sy.staffTop += d; sy.staffBottom += d; sy.bottom += d;
  for (let k = 0; k < sy.staffTops.length; k++) sy.staffTops[k] += d;
  lay.meas.forEach(g => { if (g && g.sys === sy) g.staffTop = sy.staffTop; });
}

/** 줄의 실제 아래 끝 (오선 아래 내용까지 · 고정 간격에서 아래 자리를 내용보다 적게 잡았어도) */
function sysInkBottom(sy) { return Math.max(sy.bottom, sy.staffBottom + ((sy.vneedC && sy.vneedC.below) || 0) + 6); }
/* ---------- 레이아웃 ---------- */
function computeLayout(s, ctxs, opt) {
  const lay = { pages: [], systems: [], meas: [], notes: {}, lyr: [], slurs: [], voltas: [], startY: 0 };
  const nSt = staffCount(s);
  const clefs = Array.from({ length: nSt }, (_, si) => staffClef(s, si));
  const names = (s.staves || []).map(x => x.name || '');
  // 피아노(큰보표) 악보는 앞에 이름을 안 써요
  const pianoOnly = s.type === 'grand' || (s.type !== 'ensemble' && nSt === 2 && clefs[1] === 'bass');
  const hasNames = nSt > 1 && !pianoOnly && names.some(Boolean);
  // 악기 이름 자리: 첫 줄은 긴 이름, 둘째 줄부터는 짧은 이름(앙상블)
  const nameW = hasNames ? Math.max(...names.map(n => textW(n, 14))) : 0;
  const shorts = (s.staves || []).map(x => (s.type === 'ensemble' ? (x.short || shortInstName(x.name)) : ''));
  const shortW = hasNames && shorts.some(Boolean) ? Math.max(...shorts.map(n => textW(n, 13))) : 0;
  const indent1 = hasNames ? Math.min(170, Math.max(62, nameW + 18)) : 0, indentN = shortW ? Math.min(90, shortW + 16) : 0;
  lay.shorts = shorts;
  // 쉬는 마디가 2마디 이상 이어지면 한 마디에 숫자로 (마디 편집 모드에서는 다 펼쳐요)
  const runs = opt && opt.noMr ? new Map() : restRuns(s, ctxs);
  const DL = displayLines(s, runs);
  // 쪽마다 줄 수 고정 (전체 폭 자동 설정: pp = 쪽마다 줄 수 · pt = 그때 고른 빈칸 줄이기)
  //  · 줄 수가 바뀌었으면(마디 추가·줄 나눔) 안 써요
  const ppV = s.vspace && Array.isArray(s.vspace.pp) ? s.vspace.pp : null;
  const PIN = ppV && ppV.every(k => k > 0) && ppV.reduce((a, k) => a + k, 0) === DL.filter(dl => dl.idxs.length).length ? ppV : null;
  lay.pin = !!PIN;
  // 줄 간격 줄이기 (0~1): 마지막 쪽에 한두 줄만 넘어갈 때 빈칸을 줄여 한 쪽 덜 쓰게 (fitLayout)
  const tight = Math.max(0, Math.min(1, Math.max((opt && opt.tight) || 0, PIN ? +s.vspace.pt || 0 : 0)));
  const TOPM = L.TOPM - 16 * tight, BOTM = L.BOTM - 16 * tight;
  // 전체 크기 (찬송가처럼 작게 · 0.75~1): 종이(A4)는 그대로, 악보 단위로 본 쪽을 1/scale 만큼 크게 잡아요
  const scale = Math.max(0.5, Math.min(1, (opt && opt.scale) || 1));
  const PW = L.PW / scale, MAXH = L.MAXH / scale;
  lay.tight = tight; lay.topm = TOPM; lay.scale = scale; lay.pw = PW; lay.ph = MAXH;
  let headH = 34 - 10 * tight;
  if (s.title) headH += 52;
  const credN = creditLines(s).length;
  if (credN) headH += 14 + (credN - 1) * 16;
  lay.headH = headH;
  let y = TOPM + headH, page = { index: 0, systems: [], h: MAXH };
  lay.pages.push(page);
  const tied = tieSets(s);
  const LR = lyrRowsOf(s);
  const VSo = vsResolve(s, ctxs, opt, LR);   // 마디 폭 고정 (없으면 예전처럼 자동)
  lay.vs = VSo;
  const OTT = ottSpans(s);                   // 8va · 8vb 구간
  let prevSys = null;
  DL.forEach(dl => {
    const idxs = dl.idxs, li = dl.li;
    if (!idxs.length) return;
    const first = idxs[0], c0 = ctxs[first];
    const clefs = c0.clefs;                  // 이 줄 첫머리의 음자리표 (곡 중간에 바뀌었으면 바뀐 것)
    const keyN = Math.max(...clefs.map((_, si) => Math.abs(ctxKey(c0, si))));   // 줄마다 조표가 다를 수 있어요 (조옮김 악기) → 가장 긴 것
    const showTime = first === 0 || c0.timeChanged;
    const clefW = clefs.some(clefWide) ? 38 : 32;
    const headerW = 6 + clefW + (keyN ? keyN * 9 + 6 : 0) + (showTime ? 24 : 0) + 2;
    const indent = li === 0 ? indent1 : indentN;            // 첫 줄: 악기 이름 자리 (앙상블은 둘째 줄부터 짧은 이름)
    const x0 = L.ML + indent;
    const prefix = idxs.map((i, k) => {
      if (k === 0) return s.measures[i].start === 'repeatStart' ? 12 : 0;
      const c = ctxs[i];
      let w = 0;
      if (c.keyChanged) w += Math.max(...clefs.map((_, si) => keyChangeW(c, si))) + 10;
      if (c.timeChanged) w += 26;
      if (s.measures[i].start === 'repeatStart') w += 12;
      return w;
    });
    const avail = PW - x0 - L.MR - headerW;
    const verses = [];
    // 가사 모드에서는 모든 절의 칸을 줄마다 펼쳐요 (빈 절도 눌러서 쓸 수 있게) · 다른 모드·인쇄는 쓴 절만
    for (let v = 0; v < (s.lyricLines || 1); v++) if (idxs.some(i => (s.measures[i].lyrics[v] || '').trim()) || (opt && opt.lyrAll && verseInLine(s, v, idxs))) verses.push(v);
    // 마디마다 음표 간격(구간) 먼저 계산 → 음표가 많은 마디는 넓게 (마디 폭을 똑같이 나누면 빽빽한 마디에서 음표가 겹쳐요)
    const segsOf = tk => idxs.map(i => measureSegs(s, ctxs[i], s.measures[i], nSt, tied, verses, tk));
    let pre = segsOf(1);
    const PAD = L.MPAD_L + L.MPAD_R;
    let padS = 1;          // 마디 앞뒤 여백 비율 (줄이 빠듯하면 여백부터 줄여요 · 음표·글자 간격은 그대로)
    const isMr = idxs.map(i => runs.has(i));
    const sumOf = a => a.reduce((x, y) => x + y, 0);
    // 마디 앞 자리(lead)·뒤 자리: 여백 비율 ps 에서 마디선에 임시표·꼬리·덧줄·글자가 닿지 않게 모자란 만큼 (measureSegs accL·tailR)
    const leadAt = (p, ps) => Math.max(p.lead, p.accL - L.MPAD_L * ps), tailAt = (p, ps) => Math.max(0, p.tailR - L.MPAD_R * ps);
    const edgeX = (p, ps) => leadAt(p, ps) + tailAt(p, ps) - leadAt(p, 1) - tailAt(p, 1);   // 여백 100%일 때보다 더 필요한 폭
    const needOf = P => P.map((p, k) => Math.max(isMr[k] ? 96 : 0, prefix[k] + PAD + leadAt(p, 1) + tailAt(p, 1) + p.segs.reduce((a, sg) => a + sg.min, 0)));
    const needAtP = (P, NF, ps) => NF.map((w, k) => w - PAD * (1 - ps) + edgeX(P[k], ps));
    // 줄 나누기 기준은 예전 그대로 (여백 30%까지 · 잉크 자리 빼고) — 마디선 자리 때문에 줄·쪽 수가 늘지 않게
    const needOldOf = P => P.map((p, k) => Math.max(isMr[k] ? 96 : 0, prefix[k] + PAD + p.lead + p.segs.reduce((a, sg) => a + sg.min, 0)) - PAD * (1 - L.PAD_MIN));
    let needOld = needOldOf(pre);
    // 사용자 줄 나눔(한 줄 마디 수)은 웬만하면 그대로: 글꼴이 조금 넓어서 넘치면 줄을 나누기 전에 글자(가사·계이름·코드) 사이 틈부터 줄여요
    //  (틈 7px → 1.75px까지 · 글자끼리는 닿지 않아요) — 그래도 안 들어갈 때만 줄을 나눠요
    //  예전에는 나눔고딕·넷마블·기본 고딕에서 5마디 줄이 1% 모자라 3+2마디로 나뉘었어요
    let tk0 = 1;
    if (sumOf(needOld) > avail + 0.5) {
      for (const tk of [0.7, 0.45, 0.25]) {
        const P = segsOf(tk), NO = needOldOf(P);
        pre = P; needOld = NO; tk0 = tk;
        if (sumOf(NO) <= avail + 0.5) break;
      }
    }
    // 그래도 1.5% 이내로 모자라면 나누지 않고 같은 비율로 아주 조금 좁혀 그려요 (글자 사이 틈이 1px 넘게 남아요)
    const oldOver = sumOf(needOld) > avail * 1.015 + 0.5;
    const needMin = needOld;
    let needFull = needOf(pre);
    // 그 안에서 마디선 자리가 모자라면: 여백을 30%보다 더 줄이고(잉크가 닿지 않는 데까지) → 그래도 모자라면 글자 사이 틈을 줄여요
    if (!oldOver && sumOf(needAtP(pre, needFull, 0)) > avail + 0.5) {
      for (const tk of [0.7, 0.45, 0.25].filter(x => x < tk0)) {
        const P = segsOf(tk), NF = needOf(P);
        pre = P; needFull = NF;
        if (sumOf(needAtP(P, NF, 0)) <= avail + 0.5) break;
      }
    }
    let need = needFull.slice();
    const needAt = ps => needAtP(pre, needFull, ps);
    // 줄 합이 avail 에 들어가는 가장 큰 여백 비율 (need 는 ps 가 클수록 커요 — 여백 줄인 만큼보다 잉크 자리가 더 늘지는 않아요)
    const fitPad = () => {
      const sum = ps => needAt(ps).reduce((a, b) => a + b, 0);
      if (sum(1) <= avail) return 1;
      if (sum(0) > avail) return 0;
      let lo = 0, hi = 1;
      for (let q = 0; q < 30; q++) { const mid = (lo + hi) / 2; if (sum(mid) <= avail) lo = mid; else hi = mid; }
      return lo;
    };
    const nat = pre.map((p, k) => Math.max(isMr[k] ? 130 : 0, prefix[k] + PAD + leadAt(p, 1) + tailAt(p, 1) + p.segs.reduce((a, sg) => a + Math.max(sg.min, sg.f * 46), 0)));
    // 여러 마디 쉼표는 이 줄의 보통 마디 폭만큼 (악보마다 자동 폭)
    const plain = nat.filter((w, k) => !isMr[k]);
    if (plain.length && isMr.some(Boolean)) { const avgW = plain.reduce((a, b) => a + b, 0) / plain.length; isMr.forEach((mr, k) => { if (mr) nat[k] = Math.max(nat[k], avgW); }); }
    let ws = idxs.map(i => s.measures[i].width || 0);
    const fixed = ws.filter(w => w > 0), autoN = ws.length - fixed.length;
    let overflow = false;
    if (fixed.length) {
      // 사용자가 폭을 정한 줄: 예전처럼 비율대로
      const sumFixed = fixed.reduce((a, b) => a + b, 0);
      if (autoN) { const aw = Math.max(40, (avail - sumFixed) / autoN); ws = ws.map(w => w || aw); }
      const tot = ws.reduce((a, b) => a + b, 0);
      ws = ws.map(w => w * avail / tot);
      // 정해 둔 폭이 내용보다 좁으면 (조옮김으로 임시표가 늘었을 때 등) 그 마디는 최소 폭까지 넓히고 나머지 마디에서 덜어요
      let sumNeedF = need.reduce((a, b) => a + b, 0);
      if (sumNeedF > avail) {
        // 자동 폭 줄과 같이: 마디 앞뒤 여백을 (30%까지) 줄여서 맞춰 봐요
        padS = fitPad();
        need = needAt(padS);
        sumNeedF = need.reduce((a, b) => a + b, 0);
      }
      // 그래도 다 안 들어가면 → 줄을 나눠요 (refitLines · 자동 폭 줄과 같은 규칙)
      if (oldOver) overflow = true;
      // 마디선 자리까지 다 넣으면 조금 모자란 줄(예전 기준으로는 들어가는 줄): 최소 폭을 같은 비율로 줄여서 나눠요
      if (!oldOver && sumNeedF > avail + 0.5) { need = need.map(w => w * avail / sumNeedF); sumNeedF = avail; }
      if (sumNeedF > avail + 0.5) { /* 줄을 나눌 때까지 그대로 */ }
      else if (ws.some((w, k) => w < need[k] - 0.5)) {
        const base = ws.slice(), fix = new Set();
        for (let pass = 0; pass < 8; pass++) {
          const free = avail - [...fix].reduce((a, k) => a + need[k], 0);
          const sb = base.reduce((a, w, k) => a + (fix.has(k) ? 0 : w), 0);
          const sc = sb > 0 ? free / sb : 1;
          ws = base.map((w, k) => fix.has(k) ? need[k] : w * sc);
          let ch = false;
          ws.forEach((w, k) => { if (!fix.has(k) && w < need[k] - 0.5) { fix.add(k); ch = true; } });
          if (!ch) break;
        }
      }
    } else {
      let sumNeed = need.reduce((a, b) => a + b, 0);
      if (sumNeed > avail) {
        // 1) 마디 앞뒤 여백을 (30%까지) 줄여서 맞춰 봐요
        padS = fitPad();
        need = needAt(padS);
        sumNeed = need.reduce((a, b) => a + b, 0);
      }
      // 2) 그래도 넘치면 → 줄을 나눠야 해요 (refitLines) · 나누기 전까지는 같은 비율로 좁혀서 그려요
      if (oldOver) overflow = true;
      if (sumNeed > avail + 0.5) ws = need.map(w => w * avail / sumNeed);
      else if (padS < 1) ws = need.map(w => w + (avail - sumNeed) / need.length);
      else {
        // 자연 폭 비율로 나누되, 모자란 마디는 최소 폭을 지켜요
        const fix = new Set();
        let scale = 1;
        for (let pass = 0; pass < 8; pass++) {
          const free = avail - [...fix].reduce((a, k) => a + need[k], 0);
          const sn = nat.reduce((a, w, k) => a + (fix.has(k) ? 0 : w), 0);
          scale = sn > 0 ? free / sn : 1;
          let ch = false;
          nat.forEach((w, k) => { if (!fix.has(k) && w * scale < need[k]) { fix.add(k); ch = true; } });
          if (!ch) break;
        }
        ws = nat.map((w, k) => fix.has(k) ? need[k] : w * scale);
      }
    }
    // 마디 가로 자리(음표 x)를 먼저 정해요 → 오선 위 빠르기·셈여림 글자가 서로 겹치는지 보고 줄 수를 정하려고
    const gs = [];
    {
      let x = x0 + headerW;
      idxs.forEach((i, k) => {
        const c = ctxs[i];
        const denom = Math.max(c.cap, c.sum) || c.cap;
        const g = { mi: i, x, w: ws[k], prefixW: prefix[k] };
        const { evs, segs, startsSt } = pre[k];
        const lead = leadAt(pre[k], padS), tail = tailAt(pre[k], padS);
        g.cx = x + prefix[k] + L.MPAD_L * padS;
        g.cw = Math.max(10, ws[k] - prefix[k] - (L.MPAD_L + L.MPAD_R) * padS - tail);
        g.denom = denom;
        g.startsSt = startsSt;
        g.starts = g.startsSt[0];
        g.clefPos = pre[k].clefPos;            // 마디 중간 음자리표 자리
        g.need = need[k]; g.needFull = needFull[k]; g.needMin = needMin[k];
        // 마디가 최소 폭보다 좁으면 최소 폭을 같은 비율로 줄여요 (음표가 다음 마디로 넘어가지 않게)
        const sumMin = lead + segs.reduce((a, sg) => a + sg.min, 0);
        if (sumMin > g.cw && sumMin > 0) { const r = g.cw / sumMin; segs.forEach(sg => { sg.min *= r; }); }
        let fixedSet = new Set(), unit = 0;
        for (let pass = 0; pass < 5; pass++) {
          const free = g.cw - lead - [...fixedSet].reduce((a, q) => a + segs[q].min, 0);
          const fsum = segs.reduce((a, sg, q) => a + (fixedSet.has(q) ? 0 : sg.f), 0);
          unit = fsum > 0 ? Math.max(0, free) / fsum : 0;
          let changed = false;
          segs.forEach((sg, q) => { if (!fixedSet.has(q) && unit * sg.f < sg.min) { fixedSet.add(q); changed = true; } });
          if (!changed) break;
        }
        const anchors = [[0, g.cx + lead]];
        let xx = g.cx + lead;
        segs.forEach((sg, q) => { xx += fixedSet.has(q) ? sg.min : unit * sg.f; anchors.push([sg.tb, xx]); });
        if (!evs.length) anchors.splice(1, anchors.length, [c.cap, g.cx + g.cw]);
        g.anchors = anchors;
        gs.push(g);
        x += ws[k];
      });
    }
    const hasForm = idxs.some(i => s.measures[i].form);
    const hpSt = hpStaves(s, idxs);   // 이 줄에 걸친 크레셴도·데크레셴도 (오선 번호 → true)
    // 셈여림을 오선 아래에 쓰는 오선 (기악 · 피아노 위 보표) — 표기법
    const dB = clefs.map((_, si) => dynBelowSt(s, si));
    const expR = expRowsOf(s, idxs, gs, dB[0]);   // 맨 윗줄 위 빠르기·셈여림 글자: 겹치면 한 줄 더 위로 (줄 수 · 음표마다 몇째 줄)
    const hasChords = m0HasChords(s, idxs), hasVolta = idxs.some(i => s.measures[i].volta);
    const expRows = Math.max(expR.rows, hpSt[0] && !dB[0] ? 1 : 0);
    const hasRow2 = (!!hpSt[0] && !dB[0]) || idxs.some(i => { const m = s.measures[i]; return m.volta || (m.marks && m.marks.length) || m.notes.some(n => (n.dyn && !dB[0]) || n.text); });
    // 이 줄에서 오선 아래에 셈여림·크레셴도를 쓰는 오선 (줄 높이는 ext·계이름을 안 뒤에 정해요)
    const dynHas = clefs.map((_, si) => dB[si] && !!(hpSt[si] || idxs.some(i => SNr(s.measures[i], si).concat(OVr(s.measures[i], si)).some(n => n.dyn))));
    // 이 줄에 걸친 8va · 8vb (줄이 바뀌면 줄마다 잘라서)
    const iLast = idxs[idxs.length - 1], iEnd = runs.has(iLast) ? runs.get(iLast) : iLast;
    const ott = OTT.filter(r => r.ia <= iEnd && r.ib >= first).map(r => ({ o: r.o, si: r.si, k: r.k, i1: Math.max(first, r.ia), i2: Math.min(iEnd, r.ib), from: r.ia < first, to: r.ib > iEnd, ta: r.ta, tb: r.tb }));
    const ottUp = si => ott.some(r => r.si === si && r.k > 0), ottDn = si => ott.some(r => r.si === si && r.k < 0);
    const ext = clefs.map((clef, si) => {
      let lo = 0, hi = 8;
      idxs.forEach(i => { const cf = clefFn(s.measures[i], si, ctxs[i], clef); SNr(s.measures[i], si).forEach(n => notePitches(n).forEach(p => {
        const q = posOf(p, cf(n)); lo = Math.min(lo, q); hi = Math.max(hi, q);
        // ♯·♮ 은 머리보다 아래로 더 내려와요 (아래 계이름·가사에 닿지 않게)
        if (!n.rest && p.a >= 0 && p.a !== keyAlter(ctxKey(ctxs[i], si), mod(p.d, 7))) lo = Math.min(lo, q - 1.75);
      })); });
      // 아래 성부(아래 기둥)의 기둥 끝까지 아래 공간 확보 · 화음 성부가 위 성부면 멜로디 기둥이 아래로
      idxs.forEach(i => {
        const m = s.measures[i], VL = voiceLayout(m, si, clef, ctxs[i]), cf = clefFn(m, si, ctxs[i], clef);
        (VL.two && VL.ovUp ? SNr(m, si) : OVr(m, si)).forEach(n => { if (n.rest || !n.p || n.dur === 'w') return; const q = Math.min(...notePitches(n).map(p => posOf(p, cf(n)))); lo = Math.min(lo, q - 7); });
      });
      let above = Math.max(0, (hi - 11) * L.SP / 2), dynLift = 0;
      if (si > 0) {
        // 둘째 줄부터: 위로 뻗은 기둥·빔·머리 위 꾸밈(스타카토 등)까지 — 윗줄 가사·계이름과 겹치지 않게
        let tp = 8;
        idxs.forEach(i => { tp = Math.max(tp, staffTopPos(s.measures[i], si, clef, ctxs[i])); });
        const ou = ottUp(si) ? OTT_H : 0;      // 8va 글자·점선 자리
        above = Math.max(above, (tp - 8) * L.SP / 2 - 6 + ou);
        // 오선 위 셈여림(글자 아래 끝 = 오선 위 21)이 위로 뻗은 기둥·빔 끝에 닿으면 그만큼 올려요
        dynLift = Math.max(0, (tp - 8) * L.SP / 2 - 19 + ou);
        // 이 줄 음표에 붙은 셈여림·글자(오선 위에 써요)
        //  (윗줄 아래 기둥·빔 끝은 below 보다 9 더 내려와요 → 그만큼 더 띄워서 셈여림이 윗줄 빔에 닿지 않게)
        if ((hpSt[si] && !dB[si]) || idxs.some(i => SNr(s.measures[i], si).some(n => (n.dyn && !dB[si]) || n.text))) {
          // 셈여림 위 끝(오선 위 38) ≥ 윗줄 기둥·빔 아래 끝 + 2 가 되게: 윗줄 기둥이 오선 밑으로 내려간 만큼(9까지는 below 에 안 잡혀요)
          const depth = Math.max(0, -stemLowPos(s, idxs, si - 1, clefs[si - 1], ctxs) * L.SP / 2);
          above = Math.max(above, 24 + dynLift + (depth > 0 ? Math.min(depth, 9) + 2 : 0));
        }
      }
      // 아래 덧줄 음: 머리 아래 끝까지 (가사·계이름이 머리에 닿지 않게)
      // 아래로 내린 기둥·빔 끝도 (높은 음이 많으면 기둥이 아래로 가요 — 조옮김으로 음이 올라갔을 때)
      const lowPos = stemLowPos(s, idxs, si, clef, ctxs);
      const below = Math.max(0, (-lo - 1) * L.SP / 2, -lowPos * L.SP / 2 - 9);
      // 8vb: 음표(계이름) 아래 · 셈여림·가사 위 한 줄
      if (ottDn(si)) { const b0 = Math.max(below, -lowPos * L.SP / 2); return { above, below: b0 + OTT_H, ottB: b0, lowPos, dynLift }; }
      return { above, below, lowPos, dynLift };
    });
    // 위로 뻗은 기둥 끝이 코드 이름과 겹치지 않게: 첫 줄에서 가장 높이 올라가는 기둥
    // (음표 머리·위로 뻗은 기둥·빔·머리 위 꾸밈까지 — 그리는 규칙과 똑같이 기둥 방향을 정해서)
    let stemHi = 8;
    idxs.forEach(i => { stemHi = Math.max(stemHi, staffTopPos(s.measures[i], 0, clefs[0], ctxs[i])); });
    const chordDy = ((m0HasChords(s, idxs) || hasRow2 || ottUp(0)) ? Math.max(0, (stemHi - 9) * L.SP / 2) : 0) + (ottUp(0) ? 10 : 0);   // 8va 는 코드 이름 아래
    // 맨 윗줄 위 (아래부터): 코드 → 빠르기·셈여림 (겹치면 여러 줄) → 1·2번 괄호
    const above0 = 40 - 12 * tight + (hasRow2 ? 20 : 0) + (hasForm ? 24 : 0) + Math.max(ext[0].above, chordDy)
      + (expRows > 1 ? 16 * (expRows - 1) : 0) + (hasVolta && expRows && hasChords ? 14 : 0);
    // 계이름: 켠 줄마다, 이 줄(시스템)에서 화음이 가장 많이 쌓인 만큼 줄 수
    const solH = clefs.map((_, si) => {
      if (!solfaOn(s, si)) return 0;
      let rows = 1;
      idxs.forEach(i => {
        const m = s.measures[i], cap = ctxs[i].cap, byT = {};
        let t = 0;
        SNr(m, si).forEach(n => { byT[t] = (byT[t] || 0) + notePitches(n).length; t += noteTicks(n, cap); });
        OVr(m, si).forEach(n => { const k = n.t || 0; byT[k] = (byT[k] || 0) + notePitches(n).length; });
        Object.values(byT).forEach(v => rows = Math.max(rows, v));
      });
      // 아래로 내린 기둥·빔 끝이 오선 밑으로 얼마나 내려가는지 (계이름을 그 아래에 쓰니까 자리 확보)
      const stemExtra = Math.max(0, -ext[si].lowPos * L.SP / 2 - ext[si].below);
      return Math.min(6, rows) * 14 + 10 + stemExtra;
    });
    // 오선 아래 셈여림 줄: 오선 밑 내용(머리·아래 기둥·빔 끝 · 계이름) 아래 · 줄 높이 26
    //  dynOff = 오선 아래 끝에서 셈여림 글자 밑줄(baseline)까지 · dynRowH = 그 때문에 더 필요한 높이
    const dynOff = clefs.map((_, si) => {
      const e = ext[si], content = solH[si] ? e.below + solH[si] : Math.max(e.below, -e.lowPos * L.SP / 2);
      return content + 17;
    });
    const dynRowH = clefs.map((_, si) => dynHas[si] ? dynOff[si] - 17 - ext[si].below - solH[si] + 26 : 0);
    // 아래 성부 가사 줄 (합창 주고받기): 이 줄(시스템)에 쓴 마디가 있는 오선만 · 가사 모드에서 그 오선을 고르면 모든 줄에 칸
    const slyrOn = clefs.map((_, si) => si > 0 && (idxs.some(i => slyrOf(s.measures[i], si).trim()) || !!(opt && opt.slyrAll === si)));
    // 자동(내용 따라) 간격 — 고정이 아니면 이걸로 그리고, 고정이면 '넘침' 검사 · '내용에 딱 맞게'에 써요
    const autoGap = [0], needGap = [0];
    for (let si = 1; si < nSt; si++) {
      const prevBelow = ext[si - 1].below + solH[si - 1] + (si === 1 ? lyrBlockH(LR, verses.length) : 0) + (slyrOn[si - 1] ? lyrBlockH(LR, 1) : 0) + dynRowH[si - 1];
      const sameGrp = s.staves[si].grp && s.staves[si].grp === s.staves[si - 1].grp;
      const need = 18 + prevBelow + ext[si].above + ((si === 1 && verses.length) || slyrOn[si - 1] ? 14 : 0);
      autoGap.push(Math.max((sameGrp ? 46 : 40) - 6 * tight, need - 6 * tight));
      needGap.push(Math.max(sameGrp ? 46 : 40, need));
    }
    const belowAuto = 30 - 14 * tight + ext[nSt - 1].below + solH[nSt - 1] + (nSt === 1 ? lyrBlockH(LR, verses.length) : 0) + (slyrOn[nSt - 1] ? lyrBlockH(LR, 1) : 0) + dynRowH[nSt - 1];
    // 줄마다 값: 손으로 정한 '그 줄만'(ln) → '내용에 딱 맞게'가 줄마다 정한 값(lnA) → 모든 쪽 같은 값
    const vmid = s.measures[first].id, vov = VSo && VSo.ln[vmid], vau = VSo && VSo.lnA[vmid];
    const gaps = autoGap.slice(), vwarn = [];
    // 보표 사이 실제 내용 높이 (여유 빼고: 윗보표 아래 내용 + 아랫보표 위 내용) — 넘침(빨간 !)과 같은 기준
    const gC = [0];
    let aboveUse = above0, belowLast = belowAuto, vsysPx = 0;
    if (VSo) {
      aboveUse = VSo.top * L.SP;
      for (let si = 1; si < nSt; si++) {
        const v = vov && vov.g && vov.g[si] != null ? vov.g[si] : vau && vau.g && vau.g[si] != null ? vau.g[si] : VSo.g[si];
        gaps[si] = v * L.SP + VSo.xb[si - 1];
      }
      vsysPx = (vov && vov.sys != null ? vov.sys : vau && vau.sys != null ? vau.sys : VSo.sys) * L.SP + VSo.xb[nSt - 1];
      belowLast = vsysPx - aboveUse;
      // 간격을 고정해서 오선 아래 셈여림 줄이 들어갈 자리가 모자라면:
      //  피아노(큰보표) 두 보표 사이 → 그 줄만 두 보표 사이를 모자란 만큼 벌려서 사이에 써요
      //  그 밖 → 예전처럼 오선 위에 써요 (겹치지 않게)
      //  벌린 만큼은 줄 아래 남는 빈칸(다음 줄과의 사이)에서 덜어서, 줄 전체 높이·쪽 나눔은 그대로예요
      let widen = 0;
      for (let si = 0; si < nSt; si++) {
        if (!dynHas[si]) continue;
        const room = si < nSt - 1 ? gaps[si + 1] - (needGap[si + 1] - dynRowH[si]) : belowLast - (belowAuto - dynRowH[si]);
        if (room >= dynRowH[si] - 4) continue;
        const st = s.staves[si], nx = s.staves[si + 1];
        if (nx && st.grp && st.grp !== 'ens' && nx.grp === st.grp) {
          // 셈여림 글자(f 꼬리가 밑줄 아래로 4) + 띄움 5 ~ 아래 보표 위쪽 내용 사이만 겹치지 않으면 돼요 → 모자란 만큼만 벌려요
          const w = Math.max(0, dynOff[si] + 9 + Math.max(0, ext[si + 1].above) - gaps[si + 1]);
          gaps[si + 1] += w; widen += w;
        }
        else { dB[si] = false; dynHas[si] = false; dynRowH[si] = 0; }
      }
      // 가사 줄 바로 밑 오선의 위 셈여림·글자·크레셴도: 높은 음표(기둥·빔·덧줄 머리)를 피해 올릴 자리가
      //  가사 밑까지 모자라면, 그 줄만 가사와 그 오선 사이를 모자란 만큼 벌려요 (아래 빈칸에서 덜어요)
      for (let si = 1; si < nSt; si++) {
        const off = lyrAboveOff(si, verses, slyrOn, ext, solH, LR.b, LR.rh);
        if (off == null || dB[si]) continue;
        let need = hpSt[si] ? ext[si].dynLift : 0;
        idxs.forEach(i => { const m = s.measures[i]; if (SNr(m, si).some(n => n.dyn || n.text)) need = Math.max(need, (staffTopPos(m, si, clefs[si], ctxs[i]) - 8) * L.SP / 2 - 19 + (ottOver(ott, si, i) ? OTT_H : 0)); });
        const w = need - (gaps[si] - off - 45);
        if (need > 0 && w > 0) { gaps[si] += w; widen += w; }
      }
      const take = Math.min(widen, Math.max(0, belowLast - (belowAuto - 14)));
      belowLast -= take; vsysPx -= take;
      // 넘침(빨간 !): 여유(18 · 가사 14)는 빼고 실제 내용(윗보표 아래 내용 + 아랫보표 위 내용)이 사이보다 클 때만 = 정말 겹칠 때만
      for (let si = 1; si < nSt; si++) {
        const c = ext[si - 1].below + solH[si - 1] + (si === 1 ? lyrBlockH(LR, verses.length) : 0) + (slyrOn[si - 1] ? lyrBlockH(LR, 1) : 0) + dynRowH[si - 1] + ext[si].above;
        gC[si] = c;
        if (c > gaps[si] + 0.5) vwarn.push('g' + si);
      }
    }
    const staffTops = [];
    let cy = y + aboveUse;
    for (let si = 0; si < nSt; si++) {
      if (si > 0) cy += 4 * L.SP + gaps[si];
      staffTops.push(cy);
    }
    const h = (staffTops[nSt - 1] - y) + 4 * L.SP + belowLast;
    // 쪽 넘김 검사: 고정이면 마지막 줄 아래 내용이 들어갈 자리로 봐요
    const hFit = VSo ? (staffTops[nSt - 1] - y) + 4 * L.SP + Math.max(belowLast, belowAuto - 14) : h;
    if (page.systems.length && (PIN ? page.systems.length >= PIN[page.index] : y + hFit > MAXH - BOTM)) {
      // 모든 쪽은 A4 크기 그대로 (PW:MAXH = 210:297)
      page = { index: lay.pages.length, systems: [], h: MAXH };
      lay.pages.push(page);
      const dy = TOPM - y; y = TOPM;
      for (let si = 0; si < nSt; si++) staffTops[si] += dy;
    }
    const aboveNeed = above0 + 12 * tight, belowNeed = belowAuto + 14 * tight;
    // 실제 내용 높이 (여유 빼고): 아래 = 여유 30 뺀 것 · 위 = 여유 40 뺀 것 + 코드 이름(오선 위 31)·빠르기·셈여림 글자 줄(54 / 코드 없으면 36)
    const belowC = belowNeed - 30, aboveC = aboveNeed - 40 + (expRows ? (hasChords ? 54 : 36) : hasChords ? 31 : ottUp(0) ? 14 : 0);
    // 넘침(빨간 !) 맨 위: 실제 내용이 쪽 맨 위(제목 아래) 자리보다 클 때만 · 큰보표 사이는 쪽 채우기 뒤에 봐요
    if (VSo && !(prevSys && prevSys.page === page.index) && aboveC > aboveUse + 0.5) vwarn.push('top');
    // 8va 점선 높이: 그 구간 마디들의 음표·기둥·꾸밈 위 끝에서 띄워요
    ott.forEach(r => {
      if (r.k < 0) return;
      let tp = 8; idxs.forEach(i => { if (i >= r.i1 && i <= r.i2) tp = Math.max(tp, staffTopPos(s.measures[i], r.si, clefs[r.si], ctxs[i])); });
      r.lift = Math.max(3, (tp - 8) * L.SP / 2) + 5;
    });
    const sys = { li, packed: dl.packed, page: page.index, top: y, staffTop: staffTops[0], staffTops, clefs, h, headerW, idxs, verses, hasForm, hasRow2, showTime, x0, x1: PW - L.MR, above: above0, indent, chordDy, lyrShift: ext[0].below + solH[0], lyrRH: LR.rh, lyrB: LR.b, solH, ext, slyrOn, overflow, dynBelow: dB, dynRowH, dynOff, ott, hasChords, expRows, expRow: expR.row,
      vmid, vgap: gaps, vsysPx, vwarn, vneed: { g: needGap, below: belowNeed, above: aboveNeed }, vneedC: { below: belowC, above: aboveC, g: gC } };
    sys.staffBottom = staffTops[nSt - 1] + 4 * L.SP;
    idxs.forEach((i, k) => {
      const g = Object.assign(gs[k], { sys, page: page.index, staffTop: staffTops[0], staffTops });
      lay.meas[i] = g;
      if (runs.has(i)) {
        // 여러 마디 쉼: 첫 마디에 그리고, 나머지 마디는 같은 자리(숨김)를 가리켜요
        g.mrEnd = runs.get(i); g.mr = g.mrEnd - i + 1;
        for (let j = i + 1; j <= g.mrEnd; j++) lay.meas[j] = Object.assign({}, g, { mi: j, hidden: true, mrFirst: i, mr: 0 });
      }
    });
    sys.bottom = y + h;
    page.systems.push(sys); lay.systems.push(sys);
    prevSys = sys;
    y += h;
  });
  // 쪽 아래 끝까지 채우기 (고정 간격): 쪽마다 맨 위 ~ 맨 아래 빈 곳 없이, 남는 높이를 큰보표 사이에 똑같이 나눠요
  //  · 마지막 쪽은 줄이 하나 더 들어갈 만큼 비었으면 그대로 (두세 줄을 쪽 가득 벌리지 않게)
  //  · '그 줄만' 직접 정한 큰보표 사이는 그 값 그대로 두고, 나머지 사이에서 나눠요
  //  · 간격 고정이 꺼져 있어도(자동 간격) 지금 그려진 모양 그대로 두고 남는 높이만 나눠요 (쪽마다 줄 수는 그대로)
  const fillOn = VSo ? VSo.fill : !!(s.vspace && s.vspace.fill);
  //  · 쪽 아래 끝은 마지막 줄의 '실제 내용'(아래 덧줄 음표·가사·셈여림)까지 봐요 — 고정 간격에서 아래 자리를 적게 잡아도 음표가 종이 끝에 닿지 않게
  //  · 마지막 쪽(줄이 적은 쪽)은 앞쪽들보다 더 벌리지 않아요 → 가운데가 뻥 뚫리지 않고 남는 곳은 아래에
  const gRef = [];
  if (fillOn) lay.pages.forEach((pg, pi) => {
    const ss = pg.systems;
    if (ss.length < 2) return;
    const left = (MAXH - BOTM) - sysInkBottom(ss[ss.length - 1]);
    const flex = ss.slice(0, -1).map(sy => !(VSo && VSo.ln[sy.vmid] && VSo.ln[sy.vmid].sys != null));
    const b = ss.slice(0, -1).map((sy, k) => ss[k + 1].staffTop - sy.staffBottom), fb = b.filter((_, k) => flex[k]).sort((p, q) => p - q);
    // 쪽마다 줄 수 고정인데 쪽 아래로 넘치면: 큰보표 사이를 넓은 곳부터 줄여요 (내용이 겹치지 않는 만큼까지)
    if (PIN && left < -0.5) {
      const mins = ss.slice(0, -1).map((sy, k) => Math.max(18, sy.vneed.below + ss[k + 1].vneed.above - 26));
      const cut = G => b.reduce((a, x, k) => a + (flex[k] ? Math.max(0, x - Math.max(G, mins[k])) : 0), 0);
      let lo = 0, hi = Math.max(...b);
      for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (cut(mid) > -left) lo = mid; else hi = mid; }
      let acc = 0;
      ss.forEach((sy, k) => {
        if (!k) return;
        const x = b[k - 1], add = flex[k - 1] ? Math.min(0, Math.max(hi, mins[k - 1]) - x) : 0;
        acc += add; ss[k - 1].vext = add;
        vsShift(lay, sy, acc); ss[k - 1].bottom = sy.top;
      });
      return;
    }
    const lastPg = pi === lay.pages.length - 1;
    if (!(left > 1)) { if (!lastPg && fb.length) gRef.push(fb[fb.length - 1]); return; }
    if (lastPg && !gRef.length && left > (ss[ss.length - 1].bottom - ss[0].top) / ss.length * 0.9) return;
    if (!fb.length) return;
    // 보이는 간격이 되도록 똑같게: 간격 = max(원래 간격, G) · 늘어난 합 = 남는 높이 (좁은 사이부터 채워요)
    let G = fb[0] + left, sum = 0;
    for (let i = 0; i < fb.length; i++) {
      sum += fb[i];
      const g = (left + sum) / (i + 1);
      if (i + 1 === fb.length || g <= fb[i + 1]) { G = g; break; }
    }
    if (lastPg && gRef.length) G = Math.min(G, Math.max(...gRef));
    else gRef.push(G);
    let acc = 0;
    ss.forEach((sy, k) => {
      if (!k) return;
      const add = flex[k - 1] ? Math.max(0, G - b[k - 1]) : 0;
      acc += add; ss[k - 1].vext = add;
      vsShift(lay, sy, acc); ss[k - 1].bottom = sy.top;
    });
  });
  // 넘침(빨간 !) 큰보표 사이: 쪽 채우기까지 끝난 실제 사이에 윗줄 아래 내용 + 아랫줄 위 내용이 안 들어갈 때만 (정말 겹칠 때)
  if (VSo) lay.systems.forEach((sy, k) => {
    const nx = lay.systems[k + 1];
    if (nx && nx.page === sy.page && sy.vneedC.below + nx.vneedC.above > nx.staffTop - sy.staffBottom + 0.5) sy.vwarn.push('sys');
  });
  page.h = Math.max(MAXH, y + BOTM);
  lay.tied = tied;
  return lay;
}
/**
 * 한 마디의 음표 간격 구간: 모든 줄의 박을 모아 구간마다 무게(f)와 최소 폭(min)
 * (마디 폭과 상관없이 계산 → 줄 안에서 마디 폭을 나눌 때도 써요)
 */
function measureSegs(s, c, m, nSt, tied, verses, tk) {
  tk = tk === undefined ? 1 : tk;   // 글자 사이 틈 비율 (빠듯한 줄에서 마디선 자리를 만들려고 줄여요)
  const startsSt = [];
  const evs = [];   // 모든 줄의 음표: {t, d, min, ph}
  const flagCons = [];   // 위 기둥 꼬리 달린 음표 {si, t} → 같은 오선 다음 음표까지 거리
  const flagSet = new Set();   // 빔 없이 위 기둥 꼬리가 달린 음표 (마디 끝 마디선까지 거리)
  for (let si = 0; si < nSt; si++) {
    const arr = SNr(m, si), st = [];
    let t = 0;
    // 임시표 개수: 그릴 때와 똑같이 — 마디 안에서 앞 음의 임시표를 기억해요
    //  (앞에 ♭이 나온 뒤의 제자리표 ♮ 처럼 조표와 같아도 붙는 임시표 자리까지)
    //  (두 성부를 시간 순서로 · 친절 임시표 · 줄 첫머리 붙임줄 음까지 — accPlan, 줄 첫머리 여부는 아직 몰라서 자리는 잡아 둬요)
    const mi0 = s.measures.indexOf(m);
    const plan = mi0 >= 0 ? accPlan(s, mi0, si, c, tied, true) : new Map();
    const accCount = n => (plan.get(n.id) || []).filter(Boolean).length;
    // 겹내림표(♭♭)는 ♭ 둘이라 4 더 넓고, 겹올림표(𝄪)는 1 더 넓어요
    const accWide = n => (plan.get(n.id) || []).filter(Boolean).reduce((a, x) => a + (x.acc <= -2 ? 4 : x.acc >= 2 ? 1 : 0), 0);
    // 빔 없이 꼬리(깃발)가 달린 위 기둥 8·16분음표: 꼬리가 기둥 오른쪽으로 약 10 뻗어요
    //  → 같은 오선의 다음 음표(머리·아래 기둥·임시표)가 꼬리 밑으로 파고들지 않게 그 사이 거리를 확보 (flagCons)
    const cf = clefFn(m, si, c, staffClef(s, si)), VL = voiceLayout(m, si, staffClef(s, si), c);
    const flagUp = (list, ts, isOv) => {
      const beamed = new Set();
      beamGroupsOf(list.map((n, k) => ({ n, t: ts[k] })), c).forEach(gr => gr.forEach(it => beamed.add(it.n)));
      list.forEach((n, k) => {
        if (n.rest || !n.p || n.ph || !flagN(n) || beamed.has(n)) return;
        const ps = notePitches(n).map(p => posOf(p, cf(n)));
        const up = VL.two ? (isOv ? VL.ovUp : !VL.ovUp) : stemUpFor(ps);
        // 꼬리 높이: 기둥 끝(가장 높은 머리 + 3.5칸, 가운데 줄까지는 늘림)에서 아래로 8분 18px(4칸 단위) · 16분은 7px 더
        const fhi = Math.max(Math.max(...ps) + stemP(n), 4), flo = fhi - (n.dur === 't' ? 7.2 : n.dur === 's' ? 5.6 : 4);
        if (up) { flagCons.push({ si, t: ts[k], flo, fhi }); flagSet.add(n); }
      });
    };
    const ts0 = []; { let tt = 0; arr.forEach(n => { ts0.push(tt); tt += noteTicks(n, c.cap); }); }
    flagUp(arr, ts0, false);
    const ovArr = OVr(m, si).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
    flagUp(ovArr, ovArr.map(n => n.t || 0), true);
    arr.forEach((n, ni) => {
      st.push(t); const d = noteTicks(n, c.cap);
      // 임시표 자리 (대략): 붙는 임시표 개수만큼 왼쪽에 공간
      const nAcc = accCount(n);
      // 꼬리 달린 8·16분음표 바로 뒤가 쉼표면 꼬리가 쉼표에 닿지 않게 조금 더
      const flagGap = !n.rest && n.p && !n.ph && flagN(n) && arr[ni + 1] && arr[ni + 1].rest ? (arr[ni + 1].dur === 't' ? 10 : 5) : 0;   // 32분쉼표는 왼쪽으로 더 넓어요
      // 점·2도 화음(옆으로 비킨 머리)도 자리를 차지해요
      const ps = notePitches(n).map(p => p.d).sort((a, b) => a - b);
      const second = ps.some((d0, q) => q && d0 - ps[q - 1] === 1);
      // 2도 화음: 기둥이 아래면 비킨 머리가 왼쪽으로 가요 → 앞 구간에서 자리 확보 (임시표처럼)
      // 꾸밈음도 앞쪽에 자리를 차지해요 (작은 음 하나에 9 · 임시표가 붙으면 7 더)
      const grW = (n.gr && n.gr.length && !n.rest) ? 6 + n.gr.length * 9 + n.gr.filter(p => p.a !== keyAlter(ctxKey(c, si), mod(p.d, 7))).length * 7 : 0;
      evs.push({ t, d, min: 14 + ((n.ps && n.ps.length) ? 4 : 0) + (n.dots ? 6 : 0) + (second ? 10 : 0) + flagGap, nAcc, accW: (nAcc ? 4 + nAcc * 11 + accWide(n) : 0) + (second ? 11 : 0) + grW, ph: n.ph, si, n }); t += d;
    });
    startsSt.push(st);
    // 둘째 성부 (길이가 다른 화음 음)
    OVr(m, si).forEach(n => {
      const d = noteTicks(n, c.cap);
      const nAcc = accCount(n);
      evs.push({ t: n.t || 0, d, min: 14 + (n.dots ? 6 : 0), nAcc, accW: nAcc ? 4 + nAcc * 11 + accWide(n) : 0, si, n, ov: true });
    });
  }
  // 그 박의 임시표 자리: 같은 줄 두 성부가 같은 박에 임시표를 달면 옆으로 나란히 (그릴 때처럼)
  const accAt0 = (tb, si) => { const at = evs.filter(e => e.t === tb && (si === undefined || e.si === si)); return Math.max(0, ...at.map(e => e.accW + 11 * at.filter(o => o !== e && o.si === e.si && o.ov !== e.ov).reduce((a, o) => a + (o.nAcc || 0), 0))); };
  // 같은 때(박)끼리 x를 맞추기: 모든 줄의 시작 박을 모아 구간마다 폭 나누기
  // 마디 중간에 바뀌는 음자리표: 그 박 음표(임시표·꾸밈음까지) 왼쪽에 작은 음자리표 자리
  const clefPos = [];
  if (c.clefEv) for (let si = 0; si < nSt; si++) (c.clefEv[si] || []).forEach(e => clefPos.push({ si, t: e.t, clef: e.clef, off: accAt0(e.t, si), w: clefSW(e.clef) }));
  const clefNeed = (tb, si) => Math.max(0, ...clefPos.filter(q => q.t === tb && (si === undefined || q.si === si)).map(q => q.off + q.w + 5));
  const accAt = tb => clefPos.length ? Math.max(accAt0(tb), clefNeed(tb)) : accAt0(tb);
  const ticks = [...new Set(evs.map(e => e.t).concat(evs.map(e => e.t + e.d)).concat([0]).concat(clefPos.map(q => q.t).filter(t => t < c.cap)))].sort((a, b) => a - b);
  const endT = ticks[ticks.length - 1] || 0;
  if (endT < c.cap) ticks.push(c.cap);
  const allPh = evs.length && evs.every(e => e.ph);
  const segs = [];
  for (let q = 0; q < ticks.length - 1; q++) {
    const ta = ticks[q], tb = ticks[q + 1], dt = tb - ta;
    const starting = evs.filter(e => e.t === ta);
    const inGap = ta >= endT;
    // 같은 박의 둘째 성부 음이 여럿이면 옆으로 비켜 놓을 자리
    const ovN = Math.max(0, ...[...new Set(starting.map(e => e.si))].map(s0 => starting.filter(e => e.ov && e.si === s0).length));
    const min = starting.length ? Math.max(...starting.map(e => e.min)) + Math.max(0, ovN - 1) * 15 + (ovN ? 11 : 0) : 0;
    // 구간 무게: 그 박에서 시작하는 가장 짧은 음표 기준
    const shortest = starting.length ? Math.min(...starting.map(e => e.d)) : dt;
    let f;
    if (inGap) f = dt / 48;
    else if (allPh) f = starting.length ? 1 : 0.2;
    else if (starting.some(e => e.ph)) f = 0.8 * dt / Math.max(dt, shortest);
    else f = Math.pow(shortest / 48, 0.62) * (dt / shortest);
    // 다음 박 음표의 임시표가 들어갈 자리도 이 구간에서 확보
    const nextAcc = accAt(tb);
    segs.push({ ta, tb, f, min: (starting.length ? min : 6) + nextAcc });
  }
  // 첫 박 음표에 임시표가 여럿이면 마디 앞쪽을 조금 비워요
  let lead = Math.max(0, accAt(0) - 10);
  // ── 글자끼리 겹치지 않게 (가사 · 계이름 · 코드 이름) ──
  // 글자 줄마다 이웃한 두 글자의 실제 폭으로 "이 박에서 저 박까지 최소 얼마나 떨어져야 하는지" 정하고,
  // 그 사이 구간들이 모자라면 늘려요. (음표 x = 박 위치 + 4, 가사·계이름은 가운데 맞춤, 코드는 왼쪽 맞춤 x−3)
  const capT = Math.max(c.cap, endT);
  const padMinL = L.MPAD_L * L.PAD_MIN, padMinR = L.MPAD_R * L.PAD_MIN;
  const cons = [];                    // [ta, tb, 필요한 거리]
  const leadNeed = [];                // [t, 마디 앞에서 그 박까지 필요한 거리]
  const rowCons = (row, gap) => {     // row: [{t, l, r}] (l/r = 음표 x에서 왼쪽·오른쪽으로 차지하는 폭)
    row = row.filter(it => it.l + it.r > 0).sort((a, b) => a.t - b.t);
    for (let q = 1; q < row.length; q++) if (row[q].t > row[q - 1].t) cons.push([row[q - 1].t, row[q].t, row[q - 1].r + row[q].l + gap * tk]);
    if (!row.length) return;
    // 마디 끝(다음 마디 첫 글자) · 마디 앞(앞 마디 끝 글자)도 넘지 않게 — 마디선에서 2px씩 띄워요
    const last = row[row.length - 1], first = row[0];
    if (last.t < capT) cons.push([last.t, capT, last.r + 4 + 2 - padMinR]);
    leadNeed.push([first.t, first.l + 2 - 4 - padMinL]);
    // 여백이 30%보다 더 줄어도 마디선에서 2px (아래 accL·tailR)
    txtEdge.push([first.t, first.l + 2 - 4, last.t, last.r + 4 + 2]);
  };
  const txtEdge = [];                 // [첫 박, 앞에 필요한 거리(여백 빼고), 끝 박, 뒤에 필요한 거리(여백 빼고)]
  // 가사 (첫 줄 음표 · 절마다 한 줄)
  const lyrTargets = evs.filter(e => e.si === 0 && !e.ov && lyrSlot(e.n, tied.noSyl));   // 쉼표도 한 자리
  verses.forEach(v => {
    const row = [];
    parseLyrics(m.lyrics[v]).forEach((sy, k) => { const e = lyrTargets[k]; if (!e || !sy || sy === '_') return; const ls = lyrStyleOf(s, m, v, k); const w = textW(sy, ls.z, ls.w >= 600); row.push({ t: e.t, l: w / 2, r: w / 2 }); });
    rowCons(row, 7);
  });
  // 아래 성부 가사 (그 오선 음표·쉼표마다 한 음절 · 곡 전체 가사 모양)
  if (m.slyr) for (let si = 1; si < nSt; si++) {
    const txt = slyrOf(m, si); if (!txt.trim()) continue;
    const tg = evs.filter(e => e.si === si && !e.ov && lyrSlot(e.n)), ls = lyrStyleOf(s, null, 0, -1), row = [];
    parseLyrics(txt).forEach((sy, k) => { const e = tg[k]; if (!e || !sy || sy === '_') return; const w = textW(sy, ls.z, ls.w >= 600); row.push({ t: e.t, l: w / 2, r: w / 2 }); });
    rowCons(row, 7);
  }
  // 계이름 (켠 줄마다 · 화음이면 가장 넓은 글자)
  if (s.solfa && s.solfa.staves) {
    const style = s.solfa.style || 'ko';
    for (let si = 0; si < nSt; si++) {
      if (!solfaOn(s, si)) continue;
      const byT = new Map(), grL = new Map();
      evs.filter(e => e.si === si && !e.n.rest && e.n.p).forEach(e => {
        const w = Math.max(...notePitches(e.n).map(p => textW(solfaName(p, style), 12.5)));
        byT.set(e.t, Math.max(byT.get(e.t) || 0, w));
        // 꾸밈음 계이름은 큰 계이름 왼쪽에 붙어서 그만큼 왼쪽 폭을 더 차지해요
        if (!e.ov && e.n.gr && e.n.gr.length) grL.set(e.t, Math.max(grL.get(e.t) || 0, textW(graceSolfa(e.n, style), SOL_GR_SIZE) + 1.5));
      });
      rowCons([...byT.entries()].map(([t, w]) => ({ t, l: w / 2 + (grL.get(t) || 0), r: w / 2 })), 4);
    }
  }
  // 코드 이름 (맨 윗줄 위 · 왼쪽 맞춤)
  // 글자는 음표 x보다 3 왼쪽에서 시작해요 (앞 마디 끝 코드와 닿지 않게 왼쪽도 3)
  const chRow = (m.chords || []).map(ch => ({ t: ch.t, l: 3, r: textW(prettyChord(ch.name), 16, true) - 3 }));
  rowCons(chRow, 8);
  // 꼬리(위 기둥 깃발) ↔ 같은 오선 다음 음표: 꼬리 오른쪽 끝(머리 x + 15) + 틈 2 + 다음 머리 왼쪽(5.6) + 그 음의 임시표 자리
  //  다음 음표가 꼬리 높이까지 올라올 때만 (머리·임시표 · 아래 기둥이면 기둥까지) — 낮은 음이면 꼬리 밑으로 지나가서 괜찮아요
  flagCons.forEach(({ si, t, flo, fhi }) => {
    const nexts = evs.filter(e => e.si === si && e.t > t);
    if (!nexts.length) return;
    const tn = Math.min(...nexts.map(e => e.t));
    const cf = clefFn(m, si, c, staffClef(s, si)), VLn = voiceLayout(m, si, staffClef(s, si), c), cw = clefNeed(tn, si);
    const hit = cw > 0 || nexts.filter(e => e.t === tn && !e.n.rest && e.n.p).some(e => {
      const ps = notePitches(e.n).map(p => posOf(p, cf(e.n))), lo = Math.min(...ps), hi = Math.max(...ps);
      const down = VLn.two ? (e.ov ? !VLn.ovUp : VLn.ovUp) : !stemUpFor(ps);
      // 머리 높이 ±1 (반 칸 = 4.5px · 머리 반 높이 3.9) · 임시표가 붙으면 위로 더(♭은 머리보다 높이 올라가요)
      return (down && e.n.dur !== 'w' ? lo - stemP(e.n) : lo - 1) < fhi && hi + (e.accW ? 2.5 : 1) > flo;
    });
    if (hit) cons.push([t, tn, 15.1 + 2 + 5.6 + Math.max(0, cw, ...nexts.filter(e => e.t === tn).map(e => e.accW || 0))]);
  });
  cons.forEach(([a, b, need]) => {
    const inSp = segs.filter(sg => sg.ta >= a && sg.tb <= b);
    if (!inSp.length) {
      // 음표가 없는 박에 붙은 글자(예: 8분 뒤 코드): 그 박이 들어 있는 구간을 비율만큼 넓혀요
      const ov = segs.filter(sg => sg.ta < b && sg.tb > a);
      const have = ov.reduce((x, sg) => x + sg.min * (Math.min(b, sg.tb) - Math.max(a, sg.ta)) / (sg.tb - sg.ta), 0);
      if (have > 0 && have < need) ov.forEach(sg => { sg.min *= need / have; });
      return;
    }
    const have = inSp.reduce((x, sg) => x + sg.min, 0);
    if (have >= need) return;
    // 모자란 만큼 구간 길이(박) 비율로 나눠서 늘려요
    const span = inSp.reduce((x, sg) => x + (sg.tb - sg.ta), 0) || 1;
    inSp.forEach(sg => { sg.min += (need - have) * (sg.tb - sg.ta) / span; });
  });
  leadNeed.forEach(([t, need]) => {
    const before = segs.filter(sg => sg.tb <= t).reduce((x, sg) => x + sg.min, 0);
    lead = Math.max(lead, need - before);
  });
  // ── 마디선과 닿지 않게 (마디 앞뒤 여백이 빠듯한 줄에서 줄어들어도) ──
  //  accL  = 첫 박 음표 자리(박 x)에서 왼쪽으로 마디선까지 있어야 할 거리: 머리·임시표·비킨 머리·꾸밈음 · 덧줄 · 첫 글자 (+ 틈 2)
  //  tailR = 마지막 구간들(최소 폭) 너머로 오른쪽 마디선까지 더 있어야 할 거리: 꼬리·점·덧줄·비킨 머리 · 끝 글자 (+ 틈 2)
  //  → 레이아웃이 그 줄의 여백 비율(padS)을 정한 뒤, 여백으로 모자란 만큼만 더해요 (여유 있는 줄은 그대로)
  //    여백은 잉크가 닿지 않는 데까지 30%보다 더 줄일 수 있어요 → 빠듯한 줄도 줄 수가 늘지 않아요
  const before = t => segs.reduce((x, sg) => x + (sg.tb <= t ? sg.min : 0), 0);
  const cfs = Array.from({ length: nSt }, (_, si) => clefFn(m, si, c, staffClef(s, si)));
  const ledgerOf = e => { if (e.n.rest || !e.n.p) return false; const clef = cfs[e.si](e.n), ps = notePitches(e.n).map(p => posOf(p, clef)); return Math.min(...ps) <= -2 || Math.max(...ps) >= 10; };
  const secondOf = e => { if (e.n.rest || !e.n.p) return false; const ds = notePitches(e.n).map(p => p.d).sort((a, b) => a - b); return ds.some((d0, q) => q && d0 - ds[q - 1] === 1); };
  // 도돌이 시작(굵은 줄·점)은 prefix 12 너머 2 더 · 끝세로줄·도돌이 끝·겹세로줄은 마디 끝에서 그 폭만큼 더
  const startW = m.start === 'repeatStart' ? 2 : 0, endW = { double: 4.6, final: 7.6, repeatEnd: 14 }[m.end] || 0;
  const accL = startW + Math.max(2.6 + Math.max(1.8, accAt(0), ...evs.filter(e => e.t === 0 && ledgerOf(e)).map(e => 6.1 + (secondOf(e) ? 10.6 : 0))),
    ...txtEdge.map(([t, need]) => need - before(t)));
  const inkR = e => {
    const n = e.n;
    if (n.rest || !n.p) return n.dots ? 10.7 : 6.5;
    const sec = secondOf(e) ? 10.6 : 0;
    let r = (n.dur === 'w' ? 7.5 : 5.8) + sec;
    if (ledgerOf(e)) r = Math.max(r, 9.6 + sec);
    if (n.dots && !n.ph) r = Math.max(r, 11.7 + sec);
    if (flagSet.has(n)) r = Math.max(r, 15.6);
    return r;
  };
  const minFrom = t => segs.reduce((x, sg) => x + (sg.ta >= t ? sg.min : 0), 0);
  // 다음 마디부터 바뀌는 음자리표는 이 마디 끝(마디선 앞)에 작게 → 그 오선의 마지막 음표와 마디선 사이에 자리
  const tailW = si => c.clefTail && c.clefTail[si] ? clefSW(c.clefTail[si]) + 6 : 0;
  const tailR = Math.max(0, ...evs.map(e => 4 + inkR(e) + 2 + endW + tailW(e.si) - minFrom(e.t)), ...txtEdge.map(([, , t, need]) => need + endW - minFrom(t)));
  return { evs, segs, lead, startsSt, accL, tailR, clefPos };
}
/** 한 줄(시스템)·한 오선에서 가장 아래로 내려가는 자리(오선 위치 단위, 0 = 맨 아랫줄): 아래 기둥·빔 끝 · 머리 아래 꾸밈 */
function stemLowPos(s, idxs, si, clef, ctxs) {
  let lowPos = 0;
  idxs.forEach(i => {
    const m = s.measures[i];
    // 두 성부 판단 (박자 정보가 없으면 예전처럼: 화음 성부 = 아래)
    const VL = ctxs && ctxs[i] ? voiceLayout(m, si, clef, ctxs[i]) : { two: OVr(m, si).length > 0, ovUp: false };
    if (ctxs && ctxs[i]) lowPos = Math.min(lowPos, staffExtPos(m, si, clef, ctxs[i]).low);   // 빔 묶음 (아래 기둥)
    const cf = clefFn(m, si, ctxs && ctxs[i], clef);
    const look = (n, isOv) => {
      if (n.rest || !n.p || n.dur === 'w' || n.ph) return;
      const ps = notePitches(n).map(p => posOf(p, cf(n))), lo = Math.min(...ps);
      const down = VL.two ? (isOv ? !VL.ovUp : VL.ovUp) : !stemUpFor(ps);
      // 머리 아래(또는 아래 성부 기둥 끝 너머)에 붙는 꾸밈 → 그 밑까지 자리 확보 (그릴 때와 같은 artPlace)
      const below = artPlace(artMarks(n), lo, Math.max(...ps), !down, !!VL.two).filter(q => q.p < lo);
      const artPos = below.length ? Math.min(...below.map(q => q.p)) - 1 : 0;
      lowPos = Math.min(lowPos, down ? lo - stemP(n) - (flagN(n) > 1 ? 2 : 0) : lo - 1, artPos);
    };
    SNr(m, si).forEach(n => look(n, false));
    OVr(m, si).forEach(n => look(n, true));
  });
  return lowPos;
}
/**
 * 기둥 방향 (표기법): 가운데 줄(pos 4)에서 가장 멀리 떨어진 음이 정해요
 *  · 아래 끝 음이 더 멀면 위 기둥 · 위 끝 음이 더 멀면 아래 기둥
 *  · 거리가 같으면 다수결 (가운데 줄 위 음이 많으면 아래, 아래 음이 많으면 위) · 그래도 같으면 아래 (가운데 줄 음 = 아래)
 *  화음 한 개(머리 여러 개)와 빔 묶음 전체(묶음의 모든 머리)에 똑같이 써요
 */
function stemUpFor(posList) {
  if (!posList.length) return false;
  const hi = Math.max(...posList), lo = Math.min(...posList);
  const dUp = hi - 4, dDn = 4 - lo;
  if (dDn !== dUp) return dDn > dUp;
  const above = posList.filter(p => p > 4).length, below = posList.filter(p => p < 4).length;
  return below > above;
}
/** 기둥 길이 (오선 위치 단위 · 3.5칸 = 7): 32분음표는 꼬리·빔이 셋이라 0.75칸 더 길게 */
function stemP(n) { return n.dur === 't' ? 8.5 : 7; }
function grpStemP(gr) { return Math.max(...gr.map(x => stemP(x.n))); }
/** 빔 묶음의 박 단위 (틱): 홑박자 4분 · 겹박자 점4분 · 2/2·3/2 = 2분 · 3/8 = 마디 전체 */
function beamUnit(c) {
  if (isCompound(c)) return 72;
  if (c.den === 2) return 96;
  if (c.den === 8 && c.num === 3) return 72;
  return 48;
}
/**
 * 빔 묶음 (표기법 · 한 성부): list = [{n, t}] 시간 순 → 묶음 배열 [[item…]…] (2개 이상만)
 *  · 박 단위로 묶고, 쉼표·긴 음·빈칸(이어지지 않음)·박이 바뀌면 끊어요 · 마디선은 넘지 않아요
 *  · 8분음표 두 개로 꽉 찬 박은 더 크게 묶어요: 4/4 = 반 마디씩(1·2박 / 3·4박 — 2·3박은 안 묶음)
 *    2/4 = 마디 전체(8분 4개) · 3/4 = 8분 6개면 마디 전체 · 16분이 든 박은 옆 박과 안 묶어요
 */
function beamGroupsOf(list, c) {
  const unit = beamUnit(c), groups = [];
  let cur = [];
  const flush = () => { if (cur.length >= 2) groups.push(cur); cur = []; };
  list.forEach(it => {
    const n = it.n;
    const beamable = !n.rest && n.p && !n.ph && flagN(n) > 0 && !n.full;
    const last = cur[cur.length - 1];
    const contiguous = last && last.t + noteTicks(last.n, c.cap) === it.t;
    if (beamable) { if (cur.length && Math.floor(cur[0].t / unit) === Math.floor(it.t / unit) && contiguous) cur.push(it); else { flush(); cur.push(it); } }
    else flush();
  });
  flush();
  if (c.den === 4 && unit === 48 && c.num >= 2 && c.num <= 4) {
    const span = c.num === 4 ? 96 : c.num * 48, need = span / 48;
    const pair = g => g.length === 2 && g[0].t % 48 === 0 && g.every(x => x.n.dur === 'e' && !x.n.dots && !x.n.tri);
    const out = [];
    let k = 0;
    while (k < groups.length) {
      const b = Math.floor(groups[k][0].t / span);
      const run = [];
      while (k + run.length < groups.length && Math.floor(groups[k + run.length][0].t / span) === b) run.push(groups[k + run.length]);
      if (run.length === need && run.every(pair)) out.push([].concat(...run)); else out.push(...run);
      k += run.length;
    }
    return out;
  }
  return groups;
}
/**
 * 한 마디·한 오선의 두 성부(멜로디 + 화음 성부) 배치 (표기법: 성부 방향이 음높이 규칙보다 먼저)
 *  · merged = 화음 성부가 멜로디와 같은 박·같은 길이(머리가 붙지 않음) → 한 기둥 화음으로 합쳐 그려요
 *  · two    = 두 성부를 따로 그려요 → 위 성부 기둥은 모두 위 · 아래 성부 기둥은 모두 아래 (가운데는 비워요)
 *  · ovUp   = 화음 성부가 음높이로 위 성부 (멜로디보다 높게 얹힌 화음) → 화음 성부 기둥 위 · 멜로디 기둥 아래
 *  (drawStaffNotes · staffExtPos · stemLowPos 가 같은 판단을 써요)
 */
function voiceLayout(m, si, clef, c) {
  const ov = OVr(m, si);
  if (!ov.length) return { two: false, merged: false, ovUp: false };
  const mel = []; let t = 0;
  SNr(m, si).forEach(n => { const d = noteTicks(n, c.cap); mel.push({ n, t, d }); t += d; });
  const ovs = ov.map(n => ({ n, t: n.t || 0, d: noteTicks(n, c.cap) }));
  const cf = clefFn(m, si, c, clef);
  const pos = it => notePitches(it.n).map(p => posOf(p, cf(it.n)));
  const sounding = it => !it.n.rest && !!it.n.p;
  const mateOf = o => mel.find(q => sounding(q) && q.t === o.t && q.d === o.d && !q.n.ph && !o.n.ph);
  const near = (a, b) => pos(a).some(x => pos(b).some(y => Math.abs(x - y) <= 1));
  const merged = ovs.every(o => { if (!sounding(o)) return false; const mg = mateOf(o); return !!mg && !near(o, mg); });
  if (merged) return { two: false, merged: true, ovUp: false };
  // 같은 때 울리는 음끼리 높이를 견줘요 (겹치는 음이 없으면 마디 전체 평균)
  const mid = it => { const ps = pos(it); return (Math.min(...ps) + Math.max(...ps)) / 2; };
  let score = 0, cnt = 0;
  ovs.forEach(o => {
    if (!sounding(o)) return;
    mel.forEach(q => { if (!sounding(q) || q.t >= o.t + o.d || q.t + q.d <= o.t) return; score += mid(o) - mid(q); cnt++; });
  });
  if (!cnt) {
    const a = ovs.filter(sounding), b = mel.filter(sounding);
    if (a.length && b.length) score = a.reduce((x, o) => x + mid(o), 0) / a.length - b.reduce((x, q) => x + mid(q), 0) / b.length;
  }
  return { two: true, merged: false, ovUp: score > 0 };
}
/**
 * 임시표 (표기법) — 한 마디·한 오선의 음표마다 [머리(notePitches 순서)별 {acc, court} | null]
 *  · 임시표는 붙은 음부터 그 마디 끝까지, 같은 자리(같은 옥타브)에만 → 두 성부를 시간 순서대로 함께 봐요
 *  · 붙임줄로 이어진 음은 다시 안 붙여요 — 단 줄이 바뀐 첫머리(sysStart)면 다시 적어요
 *  · 친절 임시표(court): 앞 마디에서 임시표가 붙었던 음이 이 마디에 다시 나올 때 ·
 *    붙임줄로 마디를 넘어온 임시표 뒤에 같은 음이 그 마디에 다시 나올 때
 *  (그릴 때와 간격 계산이 같은 판단을 써요)
 */
function accPlan(s, i, si, c, tied, sysStart) {
  const into = tied && tied.into;
  const run = (m, key, withCourt, prevAlt) => {
    const items = []; let t = 0;
    SNr(m, si).forEach(n => { items.push({ n, t, ov: 0 }); t += noteTicks(n, c.cap); });
    OVr(m, si).forEach(n => items.push({ n, t: n.t || 0, ov: 1 }));
    items.sort((a, b) => a.t - b.t || a.ov - b.ov);
    const st = {}, tieAlt = {}, plan = new Map();
    items.forEach(({ n, t }) => {
      if (n.rest || !n.p) return;
      const tiedIn = into && into.has(n.id);
      plan.set(n.id, notePitches(n).map(p => {
        const kAlt = keyAlter(key, mod(p.d, 7));
        const expect = (p.d in st) ? st[p.d] : kAlt;
        if (tiedIn) {
          if (p.a !== kAlt && !(p.d in st)) tieAlt[p.d] = p.a;
          if (sysStart && t === 0 && p.a !== expect) { st[p.d] = p.a; return { acc: p.a }; }
          return null;
        }
        if (p.a !== expect) { st[p.d] = p.a; return { acc: p.a }; }
        if (withCourt && !(p.d in st)) {
          const was = tieAlt[p.d] !== undefined ? tieAlt[p.d] : (prevAlt ? prevAlt[p.d] : undefined);
          if (was !== undefined && was !== p.a) { st[p.d] = p.a; return { acc: p.a, court: true }; }
        }
        return null;
      }));
    });
    return { plan, st };
  };
  const key = ctxKey(c, si);
  let prevAlt = null;
  if (i > 0 && s.measures[i - 1]) {
    const pk = c.prevKeys ? c.prevKeys[si] : (c.prevKey !== undefined ? c.prevKey : key);
    const r = run(s.measures[i - 1], pk, false, null);
    prevAlt = {};
    Object.keys(r.st).forEach(d => { if (r.st[d] !== keyAlter(pk, mod(+d, 7))) prevAlt[d] = r.st[d]; });
  }
  return run(s.measures[i], key, true, prevAlt).plan;
}
/**
 * 꾸밈(아티큘레이션) 자리 (표기법) → [{a, p}] (p = 오선 위치, 0 = 맨 아랫줄)
 *  · 머리 쪽(기둥 반대쪽)에 · 스타카토·테누토가 머리에 가장 가깝게, 오선 안이면 줄을 피해 칸 가운데
 *  · 악센트 등 나머지는 오선 밖 · 마르카토는 한 성부면 기둥 방향과 상관없이 오선 위
 *  · 두 성부면 성부 쪽(위 성부 = 위 · 아래 성부 = 아래 · 기둥 끝 너머) · 페르마타는 따로(위)
 */
function artPlace(marks, minPos, maxPos, stemUp, twoV) {
  const out = [];
  const list = marks.filter(a => a !== 'fermata');
  const inner = list.filter(a => a === 'staccato' || a === 'tenuto');
  const outer = list.filter(a => !(a === 'staccato' || a === 'tenuto') && !(a === 'marcato' && !twoV));
  const below = twoV ? !stemUp : stemUp;
  const dir = below ? -1 : 1;
  // 두 성부면 기둥 끝 너머(기둥 3.5칸 = 7)에서 시작
  let cur = twoV ? (below ? minPos - 7 : maxPos + 7) : (below ? minPos : maxPos);
  let first = true;
  inner.concat(outer).forEach(a => {
    let p = cur + dir * (first ? 2 : 1.9);
    if (inner.includes(a)) {
      if (p > -1 && p < 9 && Math.abs(p - 2 * Math.round(p / 2)) < 0.6) p = 2 * Math.round(p / 2) + dir;   // 줄 위 → 바깥 칸으로
    } else p = below ? Math.min(p, -2) : Math.max(p, 10);
    out.push({ a, p }); cur = p; first = false;
  });
  // 마르카토 (한 성부): 오선 위 · 위로 뻗은 기둥이면 그 끝 너머
  if (!twoV && list.includes('marcato')) {
    const p = Math.max(10, stemUp ? maxPos + 8.5 : maxPos + 2.5);
    out.push({ a: 'marcato', p });
  }
  return out;
}
/** 한 마디 한 줄에서 가장 높이 올라가는 자리(오선 위치 단위): 머리 · 위 기둥 끝 · 빔 · 머리 위 꾸밈 */
function staffTopPos(m, si, clef, c) { return staffExtPos(m, si, clef, c).top; }
/** 같은 규칙으로 위·아래 끝: top = 가장 높은 자리 · low = 아래로 뻗은 기둥·빔이 가장 낮게 내려가는 자리 */
function staffExtPos(m, si, clef, c) {
  const VL = voiceLayout(m, si, clef, c), cf = clefFn(m, si, c, clef);
  const items = [];
  let t = 0;
  // 한 기둥 화음으로 합쳐 그리는 화음 성부 음은 멜로디 화음 머리에 더해서 봐요
  const mergedAt = {};
  if (VL.merged) OVr(m, si).forEach(n => { const k = n.t || 0; mergedAt[k] = (mergedAt[k] || []).concat(notePitches(n)); });
  SNr(m, si).forEach(n => { items.push({ n, t }); t += noteTicks(n, c.cap); });
  // 빔 묶음 (drawStaffNotes 와 같은 규칙)
  const groups = beamGroupsOf(items, c);
  items.forEach(it => {
    const n = it.n; if (n.rest || !n.p) return;
    const ps = notePitches(n).concat(mergedAt[it.t] || []).map(p => posOf(p, cf(n)));
    it.ps = ps; it.hi = Math.max(...ps); it.lo = Math.min(...ps); it.mid = (it.hi + it.lo) / 2;
  });
  groups.forEach(gr => { const up = stemUpFor([].concat(...gr.map(x => x.ps))); gr.forEach(x => { x.grpUp = up; x.grp = gr; }); });
  let top = 8, low = 0;
  items.forEach(it => {
    const n = it.n; if (n.rest || !n.p) return;
    let up = VL.two ? !VL.ovUp : (it.grp ? it.grpUp : stemUpFor(it.ps));
    if (n.ph || n.dur === 'w') up = false;
    // 아래로 뻗은 기둥 끝: 빔 묶음이면 묶음에서 가장 낮은 머리 기준 (빔이 기울어도 닿지 않게)
    //  (그릴 때: 아래 빔의 아래 끝 = 묶음에서 가장 낮은 머리 − 3.5칸 · 빔 두께는 안쪽으로)
    if (!up && !n.ph && n.dur !== 'w') low = Math.min(low, it.grp ? Math.min(...it.grp.map(x => x.lo)) - grpStemP(it.grp) : it.lo - stemP(n) - (flagN(n) > 1 ? 2 : 0));
    // 아래 기둥 셋잇단: 기둥 끝 아래 16px 에 "3"과 괄호 (그릴 때 flushTri) → 그 밑까지 (계이름·가사가 닿지 않게)
    if (n.tri && !up) low = Math.min(low, (n.ph || n.dur === 'w' ? it.lo : it.grp ? Math.min(...it.grp.map(x => x.lo)) - grpStemP(it.grp) : it.lo - stemP(n)) - 4);
    let y = up ? it.hi + (it.grp ? grpStemP(it.grp) : stemP(n)) + (it.grp ? Math.max(...it.grp.map(x => x.hi)) - it.hi + 2 : 0) : it.hi + 1.5;
    // 머리 위(또는 위 성부 기둥 끝 너머 · 마르카토는 오선 위)에 붙는 꾸밈 (그릴 때와 같은 artPlace)
    const aboveA = artPlace(artMarks(n), it.lo, it.hi, up, VL.two).filter(q => q.p > it.hi);
    if (aboveA.length) y = Math.max(y, Math.max(...aboveA.map(q => q.p)) + 1.5);
    if ((n.art || []).includes('fermata')) y = Math.max(y, Math.max(it.hi, 8) + 5);
    // 꾸밈음: 작은 기둥이 위로
    if (n.gr && n.gr.length) y = Math.max(y, Math.max(...n.gr.map(p => posOf(p, cf(n)))) + 5.5);
    top = Math.max(top, y);
  });
  // 화음 성부: 아래 성부면 머리까지 · 위 성부(멜로디보다 높게 얹힘)면 위 기둥·빔 끝까지 · 아래 성부의 아래 기둥 끝
  OVr(m, si).forEach(n => {
    if (n.rest || !n.p) return;
    const ps = notePitches(n).map(p => posOf(p, cf(n))), hi = Math.max(...ps), lo = Math.min(...ps);
    const stem = !n.ph && n.dur !== 'w';
    if (VL.two && VL.ovUp && stem) top = Math.max(top, hi + stemP(n) + (flagN(n) ? 2 : 0));
    else top = Math.max(top, hi + 1.5);
    if (VL.two && !VL.ovUp && stem) low = Math.min(low, lo - stemP(n) - (flagN(n) > 1 ? 2 : 0));
  });
  return { top, low };
}
/**
 * 줄에 마디가 너무 많아 음표끼리 겹치면 그 줄을 나눠요 (자동 인식처럼 원래 악보 줄 나눔을 그대로 가져올 때)
 * → 바뀌었으면 true
 */
/** 쉬기만 하는 마디: 모든 줄이 쉼표뿐 (박자 맞음) · 코드·가사·송폼·기호·괄호·셈여림 없음 */
function isRestMeasure(s, c, m) {
  if (!c || c.status !== 'ok' || c.clefEv || m.pickup || m.form || m.volta || (m.marks && m.marks.length) || (m.chords && m.chords.length)) return false;
  if (Object.values(m.lyrics || {}).some(t => (t || '').trim())) return false;
  if (m.slyr && Object.values(m.slyr).some(t => (t || '').trim())) return false;
  const nSt = staffCount(s);
  for (let si = 0; si < nSt; si++) {
    const arr = SNr(m, si);
    if (!arr.length || OVr(m, si).length) return false;
    if (!arr.every(n => n.rest && !n.dyn && !n.text && !(n.art && n.art.length))) return false;
  }
  return true;
}
/** 2마디 이상 이어진 쉬는 마디 → Map(첫 마디 → 끝 마디) · 조·박자·음자리표 바뀜, 도돌이표·겹세로줄에서는 끊어요 */
function restRuns(s, ctxs) {
  const runs = new Map(), N = s.measures.length;
  let i = 0;
  while (i < N) {
    if (!isRestMeasure(s, ctxs[i], s.measures[i])) { i++; continue; }
    let e = i;
    while (e + 1 < N && !ctxs[e].clefTail && !s.measures[e].end && s.measures[e + 1].start !== 'repeatStart' && !ctxs[e + 1].keyChanged && !ctxs[e + 1].timeChanged && isRestMeasure(s, ctxs[e + 1], s.measures[e + 1])) e++;
    if (e > i) runs.set(i, e);
    i = e + 1;
  }
  return runs;
}
/** 그릴 줄: 보통은 s.lines 그대로 · 여러 마디 쉼이 있으면 그 묶음을 한 마디로 세어 줄마다 같은 칸 수로 채워요 (악보가 짧아져요) */
function displayLines(s, runs) {
  const orig = [];
  let mi = 0;
  s.lines.forEach((cnt, li) => {
    const idxs = [];
    for (let k = 0; k < cnt && mi + k < s.measures.length; k++) idxs.push(mi + k);
    mi += cnt;
    if (idxs.length) orig.push({ li, idxs });
  });
  if (!runs.size) return orig;
  const units = [];
  for (let i = 0; i < s.measures.length;) { const e = runs.has(i) ? runs.get(i) : i; units.push([i, e]); i = e + 1; }
  const out = [];
  let u = 0;
  // 여러 마디 쉼표를 만들며 늘어난 줄(예: 4마디 줄 → 8마디)은 숨은 마디만큼 칸 수를 줄여요 (보통 줄 길이까지)
  const sorted = s.lines.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 4;
  const hidden = new Set(); runs.forEach((e, i) => { for (let j = i + 1; j <= e; j++) hidden.add(j); });
  orig.forEach(o => {
    if (u >= units.length) return;
    const hid = o.idxs.filter(i => hidden.has(i)).length;
    const cap = Math.max(1, o.idxs.length - Math.min(hid, Math.max(0, o.idxs.length - med)));
    const take = units.slice(u, u + cap); u += take.length;
    const idxs = take.map(x => x[0]);
    const same = idxs.length === o.idxs.length && take.every((x, k) => x[0] === x[1] && x[0] === o.idxs[k]);
    out.push({ li: o.li, idxs, packed: !same });
  });
  while (u < units.length) { const take = units.slice(u, u + 4); u += take.length; out.push({ li: orig.length, idxs: take.map(x => x[0]), packed: true }); }
  return out;
}
function refitLines(s, opt) {
  let changed = false;
  for (let guard = 0; guard < 40; guard++) {
    const lay = computeLayout(s, computeContexts(s), opt || {});
    const bad = lay.systems.find(sy => mustSplit(sy, s));
    if (!bad) break;
    // 고르게 나누기: 2줄, 3줄 … 으로 나눠서 모든 줄이 들어가는 가장 적은 줄 수
    // 들어갈 수 있는 폭: 마디 앞뒤 여백은 (마디마다) 30%까지 줄일 수 있어요 — computeLayout 과 같은 규칙
    const avail = lay.pw - bad.x0 - L.MR - bad.headerW;
    const PADCUT = (L.MPAD_L + L.MPAD_R) * (1 - L.PAD_MIN);
    // 여백을 다 줄였을 때 폭 (임시표·꼬리가 마디선에 닿지 않게 더한 자리 포함 — needMin)
    const needs = bad.idxs.map(i => { const g = lay.meas[i]; return g.needMin !== undefined ? g.needMin : (g.needFull || g.need) - PADCUT; }), cnt = needs.length;
    let parts = null;
    for (let k = 2; k <= cnt && !parts; k++) {
      const sizes = Array.from({ length: k }, (_, q) => Math.floor(cnt / k) + (q < cnt % k ? 1 : 0));
      let at = 0;
      const ok = sizes.every(z => { const sum = needs.slice(at, at + z).reduce((a, b) => a + b, 0); at += z; return z === 1 || sum <= avail; });
      if (ok) parts = sizes;
    }
    if (bad.packed) {
      // 여러 마디 쉼으로 다시 묶은 줄: 원래 줄(s.lines[li])을 같은 수의 줄로 고르게 나눠요 (숨은 마디까지 세어서)
      const tot = s.lines[bad.li], k = Math.min(tot, parts ? parts.length : cnt);
      if (k < 2) break;
      s.lines.splice(bad.li, 1, ...Array.from({ length: k }, (_, q) => Math.floor(tot / k) + (q < tot % k ? 1 : 0)));
    } else s.lines.splice(bad.li, 1, ...(parts || needs.map(() => 1)));
    changed = true;
  }
  return changed;
}
/** 넘친 줄을 나눠야 하는지: 마디가 둘 이상 · (여러 마디 쉼으로 다시 묶은 줄은 원래 줄이 있을 때만) */
function mustSplit(sy, s) { return sy.overflow && sy.idxs.length > 1 && (!sy.packed || (sy.li < s.lines.length && s.lines[sy.li] > 1)); }
/**
 * 쪽 수 줄이기 (찬송가는 웬만하면 한 장에): 넘친 쪽이 있으면 아래를 섞어 가장 적은 쪽 수를 찾고,
 * 그 쪽 수가 되는 것 중 음표가 가장 큰 모양을 골라요
 *  · 전체 크기 줄이기 (scale 1 → 0.75 · 종이는 A4 그대로 · 3쪽 이하 악보만)
 *  · 줄 사이 빈칸·위아래 여백 줄이기 (tight · 필요한 만큼만)
 *  · (relines) 한 줄에 마디를 더 넣어 줄 수 줄이기 — 음표가 겹치지 않을 때만 (s.lines 를 바꿔요)
 * 줄여도 쪽 수가 그대로면 원래 모양(lay) 그대로 · 예전에 작게 줄였던 악보는 다시 클 수 있으면 커져요
 */
const FIT_SCALES = [1, 0.95, 0.9, 0.86, 0.82, 0.78, 0.75];
function fitLayout(s, ctxs, lay, opt, relines) {
  opt = opt || {};
  const nP = lay.pages.length, sc0 = lay.scale || 1;
  // 넘쳐서 방금 자동으로 나눈 줄이 있으면: 사용자 줄 나눔(나누기 전)을 크기를 줄여서라도 지킬 수 있는지 먼저 봐요
  const user = s.linesAuto && Array.isArray(s.linesAuto.user) && sumArr(s.linesAuto.user) === sumArr(s.lines) ? s.linesAuto.user.slice() : null;
  if (nP < 2 && sc0 >= 1 && !user) return lay;
  if (lay.pin) return lay;   // 쪽마다 줄 수 고정이면 줄 나눔·쪽 나눔을 바꾸지 않아요
  const ok = l => !l.systems.some(sy => mustSplit(sy, s));
  const at = (sc, t) => computeLayout(s, ctxs, Object.assign({}, opt, { scale: sc, tight: t }));
  const old = s.lines.slice(), nM = s.measures.length, nL = lay.systems.length;
  // 줄 나눔 후보: (자동으로 나누기 전 사용자 줄 나눔 →) 지금 그대로 → 한 줄씩 줄여서 고르게 (사용자가 마디 폭을 정했거나 여러 마디 쉼표가 있으면 그대로만)
  const sets = user ? [user, old] : [old];
  if (relines && !s.measures.some(m => m.width > 0) && !lay.systems.some(sy => sy.packed))
    for (let k = nL - 1; k >= Math.max(1, Math.ceil(nL * 0.6)); k--) sets.push(Array.from({ length: k }, (_, q) => Math.floor(nM / k) + (q < nM % k ? 1 : 0)));
  const scales = nP <= 3 || sc0 < 1 ? FIT_SCALES : [1];
  const minSc = scales[scales.length - 1];
  // 가장 많이 줄였을 때 몇 쪽까지 되는지
  let target = nP;
  sets.forEach(ls => { s.lines = ls; const l = at(minSc, 1); if (ok(l)) target = Math.min(target, l.pages.length); });
  if (target >= nP && sc0 >= 1 && !user) { s.lines = old; return lay; }
  // 사용자 줄 나눔(한 줄 마디 수)을 먼저 지켜요: 원래 줄 나눔으로 그 쪽 수가 되는 가장 큰 크기 → 안 될 때만 줄 나눔을 바꿔요
  //  (예전에는 크기를 조금 더 키우려고 줄 나눔을 바꿔서, 글꼴만 바꿔도 한 줄 마디 수가 달라졌어요)
  //  → 빈칸은 필요한 만큼만
  for (const ls of sets) {
    for (const sc of scales) {
      s.lines = ls;
      const l1 = at(sc, 1);
      if (!ok(l1) || l1.pages.length > target) continue;
      for (const t of [0, 0.25, 0.5, 0.75]) { const l2 = at(sc, t); if (ok(l2) && l2.pages.length <= target) return l2; }
      return l1;
    }
  }
  s.lines = old;
  return lay;
}
/** 그릴 모양: 지난번에 고른 크기로 그려 보고 · 넘치는 줄은 나누고 · 쪽 수 줄이기 (악보가 그대로면 지난번 결과 그대로) */
const _fitMemo = new WeakMap();
function fitKey(s, opt) {
  try { return JSON.stringify(s) + '|' + JSON.stringify(opt || {}) + '|' + (typeof App !== 'undefined' && App.settings ? App.settings.scoreFont : '') + '|' + _tw.gen + '|' + (typeof I18N !== 'undefined' ? I18N.lang : ''); } catch (e) { return ''; }
}
/**
 * 악보 글꼴(가사·글자)이 다 올라왔는지
 *  · 올라오기 전에 잰 글자 폭은 대신 쓰는 글꼴(맑은 고딕 등) 폭이라 더 넓어요 → 그 폭으로 줄을 나누면 안 돼요
 *    (앱을 켜고 '이전 작업 이어서'로 연 첫 화면에서 가사 줄이 넘친다고 잘못 보고 5마디 줄을 3+2로 쪼갰어요)
 *  · 아직이면 글꼴을 불러 놓고 다 오면 다시 그려요 · 끝내 못 불러오면 (한 번 기다린 뒤) 그대로 써요
 */
function fontsReady() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.check) return true;
  try {
    const f = scoreFontFamily(), specs = [`16px ${f}`, `700 16px ${f}`];
    if (specs.every(sp => document.fonts.check(sp, '가'))) return true;
    if (_tw.done === f) return true;          // 불러 봤는데도 안 되면 그대로
    if (_tw.wait === f) return false;         // 불러오는 중
    _tw.wait = f;
    Promise.all(specs.map(sp => document.fonts.load(sp, '가'))).catch(() => { }).then(() => {
      _tw.wait = null; _tw.done = f; _tw.cache.clear(); _tw.gen++;
      if (typeof render === 'function') render();
    });
    return false;
  } catch (e) { return true; }
}
/** 마디 목록 표시 (마디를 넣거나 빼면 바뀌어요) */
function measKey(s) {
  let h = 0;
  s.measures.forEach(m => { const t = String(m.id); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; h = (h * 31 + 44) | 0; });
  return s.measures.length + ':' + (h >>> 0).toString(36);
}
const sumArr = a => a.reduce((x, y) => x + y, 0);
function layoutScore(s, ctxs, opt, relines, refit) {
  opt = opt || {};
  // 글꼴이 올라오기 전 폭으로는 줄을 나누지 않아요 (다 오면 다시 그려요)
  if (refit && !fontsReady()) refit = false;
  const memo = _fitMemo.get(s), key0 = fitKey(s, opt);
  if (memo && key0 && memo.key === key0) return computeLayout(s, ctxs, Object.assign({}, opt, { scale: memo.scale, tight: memo.tight }));
  const o0 = Object.assign({}, opt, { scale: memo ? memo.scale : 1 });
  // 넘쳐서 자동으로 나눈 줄(s.linesAuto)은 늘 사용자 줄 나눔(user)에서 다시 시작해요
  //  → 이제 한 줄에 들어가면 원래대로 합쳐지고, 아직 넘치는 줄만 다시 나눠요 (한 번 나눈 줄이 영영 그대로 남지 않게)
  //  · 그 사이 마디를 넣거나 빼거나 줄 나눔을 손으로 바꿨으면 기억은 버려요
  if (refit && s.linesAuto) {
    const a = s.linesAuto;
    if (a && a.k === measKey(s) && Array.isArray(a.auto) && Array.isArray(a.user) && a.auto.join() === s.lines.join() && sumArr(a.user) === sumArr(s.lines)) {
      s.lines = a.user.slice();
      // 나누기 전의 '쪽마다 줄 수'(pp)도 되돌려요 (나눈 동안 줄 수가 달라져 쪽 고정이 풀렸던 것)
      if (s.vspace && Array.isArray(a.pp)) s.vspace.pp = a.pp.slice();
      // 모르면(예전 파일) 쪽 나눔을 다시 정하라고 표시 → app.js render 가 '들어가는 가장 적은 쪽 · 고르게'로 다시 고정해요
      else if (s.vspace && Array.isArray(s.vspace.pp) && sumArr(s.vspace.pp) === a.auto.length) { delete s.vspace.pp; s.vspace.ppLost = true; }
    }
    delete s.linesAuto;
  }
  let lay = computeLayout(s, ctxs, o0);
  // 한 줄에 다 안 들어가면(마디 여백·글자 사이 틈을 줄여도 음표·가사·계이름이 겹치면) 그 줄을 나눠요
  if (refit && lay.systems.some(sy => mustSplit(sy, s))) {
    const user = s.lines.slice(), pp = s.vspace && Array.isArray(s.vspace.pp) ? s.vspace.pp.slice() : null;
    if (refitLines(s, o0)) { s.linesAuto = { k: measKey(s), user, auto: s.lines.slice() }; if (pp) s.linesAuto.pp = pp; lay = computeLayout(s, ctxs, o0); }
  }
  lay = fitLayout(s, ctxs, lay, opt, relines);
  if (s.linesAuto && s.linesAuto.auto.join() !== s.lines.join()) delete s.linesAuto;   // 쪽 수 줄이기로 줄 나눔을 새로 정했으면
  _fitMemo.set(s, { key: fitKey(s, opt), scale: lay.scale, tight: lay.tight });
  return lay;
}
/* ---------- 계이름 ---------- */
const SOLFA_KO = ['도', '레', '미', '파', '솔', '라', '시'];
// 계이름 글자는 화면 언어에 맞춰요 (한국어 도레미 · English Do Re Mi · 日本語 ドレミ)
const SOLFA_BY_LANG = { ko: SOLFA_KO, en: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], ja: ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ'] };
function solfaOn(s, si) { return !!(s.solfa && s.solfa.staves && s.solfa.staves[si]); }
/** 고정도: C = 도 · 올림/내림은 #/♭ 를 붙여요 (예: 파#, 시♭) */
function solfaName(p, style) {
  const step = mod(p.d, 7);
  const lang = typeof I18N !== 'undefined' ? I18N.lang : 'ko';
  const base = style === 'abc' ? STEPS[step] : (SOLFA_BY_LANG[lang] || SOLFA_KO)[step];
  const acc = p.a > 0 ? '#'.repeat(p.a) : p.a < 0 ? '♭'.repeat(-p.a) : '';
  return base + acc;
}
/** 꾸밈음 계이름 (작은 글씨 · 순서대로 이어서, 영문은 사이를 띄워요) */
const SOL_GR_SIZE = 10;
function graceSolfa(n, style) {
  const names = (n.gr || []).map(p => solfaName(p, style));
  const lang = typeof I18N !== 'undefined' ? I18N.lang : 'ko';
  return names.join(style === 'abc' || lang === 'en' ? ' ' : '');
}
/* ---------- 가사 줄: 절 · 후렴 ----------
 * s.verseMeta[v] = { refrain: true (후렴 줄 · 번호 없이) , only: [마디 id…] (그 줄에만 만든 절 · 가사 모드에서 그 줄에만 칸) } */
function verseMetaOf(s, v) { return (s.verseMeta && s.verseMeta[v]) || {}; }
/** 인쇄 번호: 후렴을 뺀 절 순서 (1. 2. 3.) · 후렴이면 0 */
function verseNo(s, v) { if (verseMetaOf(s, v).refrain) return 0; let k = 0; for (let q = 0; q <= v; q++) if (!verseMetaOf(s, q).refrain) k++; return k; }
/** 화면 이름: 1절 · 2절 · 후렴 (후렴이 여럿이면 후렴2 …) */
function verseLabel(s, v) {
  const lg = typeof LG === 'function' ? LG : (a) => a;
  if (verseMetaOf(s, v).refrain) { let k = 0; for (let q = 0; q <= v; q++) if (verseMetaOf(s, q).refrain) k++; return lg('후렴', 'Refrain', 'リフレイン') + (k > 1 ? k : ''); }
  const n = verseNo(s, v); return lg(`${n}절`, `V${n}`, `${n}番`);
}
/** 가사 모드에서 이 줄(마디 목록)에 그 절 칸을 보일지: 한 줄에만 만든 절은 그 줄에만 */
function verseInLine(s, v, idxs) {
  const only = verseMetaOf(s, v).only;
  if (!only || !only.length) return true;
  const set = new Set(only);
  return idxs.some(i => s.measures[i] && set.has(s.measures[i].id));
}
/** 악보 오른쪽 위에 적는 글: 작곡가 → 작사가 → 아티스트 → 찬송가 */
function creditLines(s) { return [s.composer, s.lyricist, s.artist, s.hymn].map(x => (x || '').trim()).filter(Boolean); }
/** 마디 중간 조 바꿈 자리 (그 줄 조표 기준 · 조옮김 악기 줄은 다를 수 있어요) */
function keyChangeW(c, si) {
  const pk = c.prevKeys ? c.prevKeys[si] : c.prevKey, k = ctxKey(c, si);
  return (Math.abs(pk) * (Math.sign(pk) !== Math.sign(k) || Math.abs(k) < Math.abs(pk) ? 1 : 0) + Math.abs(k)) * 9;
}
/* ---------- 셈여림표 ---------- */
const DYN_LETTERS = /^[pmfszrn]+$/;
/** 셈여림 글자 너비 (뒤에 붙는 글자 자리) */
function dynW(d) { return DYN_LETTERS.test(d) ? d.length * 9 : d.length * 6.6; }
/** ppp~fff·sfz 같은 기호 = 굵은 기울임 · subito p = "subito" + 굵은 p · cresc. 같은 말 = 기울임 */
function svgDyn(d, x, y, col) {
  const serif = `font-family="'Times New Roman',serif" font-style="italic"`;
  if (DYN_LETTERS.test(d)) return `<text x="${f1(x)}" y="${f1(y)}" ${serif} font-weight="700" font-size="16" fill="${col}">${esc(d)}</text>`;
  const m = /^(subito)\s+([pmf]+)$/.exec(d);
  if (m) return `<text x="${f1(x)}" y="${f1(y)}" ${serif} font-size="14" fill="${col}">${m[1]} <tspan font-weight="700" font-size="16">${m[2]}</tspan></text>`;
  return `<text x="${f1(x)}" y="${f1(y)}" ${serif} font-size="14" fill="${col}">${esc(d)}</text>`;
}
/**
 * 셈여림·크레셴도 자리 (표기법): 성악 보표(가사가 있거나 노래 이름) = 오선 위 (아래는 가사 자리)
 *  · 피아노 큰보표 = 두 보표 사이 (위 보표 것은 그 아래 · 아래 보표 것은 그 위) · 기악 보표 = 오선 아래
 *  → 그 오선의 셈여림을 오선 아래에 쓰면 true (곡 전체 기준이라 줄마다 바뀌지 않아요)
 */
function dynBelowSt(s, si) {
  const sts = s.staves || [], st = sts[si] || {};
  const hasLyr = si === 0 ? s.measures.some(m => Object.values(m.lyrics || {}).some(t => (t || '').trim()))
    : s.measures.some(m => slyrOf(m, si).trim());
  if (hasLyr) return false;
  if (/voice|vocal|sing|choir|chorus|sopran|alto|tenor|bariton|노래|보컬|합창|성가|소프라노|알토|테너|바리톤/i.test(st.name || '')) return false;
  const pair = g => !!(g && st.grp && st.grp !== 'ens' && g.grp === st.grp);
  if (pair(sts[si + 1])) return true;      // 큰보표 위 보표 → 아래 (두 보표 사이)
  if (pair(sts[si - 1])) return false;     // 큰보표 아래 보표 → 위 (두 보표 사이)
  return true;                             // 기악 보표 → 아래
}
/** 오선 아래 셈여림 글자 밑줄(baseline) y: 오선 밑 내용 아래 · 아래 오선이 있으면 두 오선 사이 빈 곳 가운데(자리가 넉넉할 때) */
/** 가사 줄 바로 밑 오선(si): 윗오선 아래 끝 → 가사 마지막 줄 밑줄까지 거리 · 가사 줄이 없으면 null */
function lyrAboveOff(si, verses, slyrOn, ext, solH, lb, lrh) {
  if (si === 1 && verses && verses.length) return lb + (verses.length - 1) * lrh + Math.max(0, ext[0].below + ((solH && solH[0]) || 0));
  if (si > 0 && slyrOn && slyrOn[si - 1]) return lb + Math.max(0, ext[si - 1].below + ((solH && solH[si - 1]) || 0));
  return null;
}
/** 오선 위 셈여림을 올릴 수 있는 최대 높이: 가사 줄 밑(글자 아래 + 2)에 닿지 않게 · 가사 줄이 없으면 끝없이 */
function dynLiftMax(sys, si) {
  const off = si > 0 && sys.ext ? lyrAboveOff(si, sys.verses, sys.slyrOn, sys.ext, sys.solH, sys.lyrB || 25, sys.lyrRH || 21) : null;
  return off == null ? Infinity : sys.staffTops[si] - sys.staffTops[si - 1] - 4 * L.SP - off - 45;
}
function dynBelowY(sys, si) {
  const SP = L.SP, bot = sys.staffTops[si] + 4 * SP;
  let y = bot + ((sys.dynOff && sys.dynOff[si]) || 17);
  const nt = sys.staffTops[si + 1];
  if (nt !== undefined && sys.ext && sys.ext[si + 1]) {
    // 아래 오선 위쪽 내용(위 기둥·머리 · 그 오선의 위 셈여림 줄 24)
    const upper = nt - Math.max(0, sys.ext[si + 1].above) - 6;
    const mid = (y - 17 + upper) / 2 + 5;   // 글자 가운데(baseline − 5)가 빈 곳 가운데
    if (mid > y) y = Math.min(mid, upper - 5);
  }
  return y;
}
/** 줄(마디 목록)에 걸친 크레셴도·데크레셴도가 있는 오선 → { 오선 번호: true } */
function hpStaves(s, idxs) {
  const out = {};
  if (!s.hairpins || !s.hairpins.length || !idxs.length) return out;
  const idx = new Map(); s.measures.forEach((m, i) => idx.set(m.id, i));
  const lo = idxs[0], hi = idxs[idxs.length - 1];
  s.hairpins.forEach(hp => {
    const ia = idx.get(hp.a.m), ib = idx.get(hp.b.m);
    if (ia === undefined || ib === undefined) return;
    if (ia <= hi && ib >= lo) out[hp.si || 0] = true;
  });
  return out;
}
/** 크레셴도(<)·데크레셴도(>) 그리기 · 줄이 바뀌면 나눠서 · 고른 것은 양 끝 ○ (끌어서 길이) */
function drawHairpins(s, lay, st, pages) {
  lay.hps = []; lay.hpEnds = {};
  const hps = s.hairpins || [];
  if (!hps.length) return;
  const idx = new Map(); s.measures.forEach((m, i) => idx.set(m.id, i));
  const H = 11;
  hps.forEach(hp => {
    const ia = idx.get(hp.a.m), ib = idx.get(hp.b.m);
    if (ia === undefined || ib === undefined) return;
    const ga = lay.meas[ia], gb = lay.meas[ib]; if (!ga || !gb) return;
    const s0 = lay.systems.indexOf(ga.sys), s1 = lay.systems.indexOf(gb.sys);
    if (s0 < 0 || s1 < s0) return;
    const xa = tickX(ga, hp.a.t), xb = tickX(gb, hp.b.t);
    const segs = [];
    for (let k = s0; k <= s1; k++) {
      const sy = lay.systems[k];
      const x1 = k === s0 ? xa : sy.x0 + sy.headerW + 4, x2 = k === s1 ? xb : sy.x1 - 4;
      if (x2 > x1 + 1) segs.push({ sy, x1, x2 });
    }
    if (!segs.length) return;
    const total = segs.reduce((a, g) => a + g.x2 - g.x1, 0);
    const sel = st.selHp === hp.id;
    const open = c => hp.type === 'dim' ? H * (1 - c / total) : H * c / total;
    let cum = 0;
    const ends = lay.hpEnds[hp.id] = {};
    segs.forEach((g, k) => {
      const si = Math.min(hp.si || 0, g.sy.staffTops.length - 1);
      // 셈여림 줄과 같은 높이: 오선 위(코드가 있으면 코드 위) · 기악·피아노 위 보표는 오선 아래 셈여림 줄 (표기법)
      const y = (g.sy.dynBelow && g.sy.dynBelow[si])
        ? dynBelowY(g.sy, si) - 5
        : g.sy.staffTops[si] - 31 - (si === 0 ? (g.sy.chordDy || 0) + (g.sy.hasChords ? 18 : 0)
          : Math.max(0, Math.min((g.sy.ext && g.sy.ext[si] && g.sy.ext[si].dynLift) || 0, dynLiftMax(g.sy, si))));
      const o1 = open(cum) / 2, o2 = open(cum + g.x2 - g.x1) / 2;
      cum += g.x2 - g.x1;
      const d = `M${f1(g.x1)} ${f1(y - o1)} L${f1(g.x2)} ${f1(y - o2)} M${f1(g.x1)} ${f1(y + o1)} L${f1(g.x2)} ${f1(y + o2)}`;
      const P = pages[g.sy.page].parts;
      if (sel) P.push(`<path d="${d}" fill="none" stroke="rgba(37,99,235,.28)" stroke-width="6" stroke-linecap="round"/>`);
      P.push(`<path d="${d}" fill="none" stroke="#111" stroke-width="1.2" stroke-linecap="round"/>`);
      lay.hps.push({ id: hp.id, page: g.sy.page, x1: g.x1, x2: g.x2, y, h: H });
      if (k === 0) ends.a = { page: g.sy.page, x: g.x1, y };
      if (k === segs.length - 1) ends.b = { page: g.sy.page, x: g.x2, y };
    });
    if (sel && st.mode === 'slur') ['a', 'b'].forEach(k => { const e = ends[k]; if (e) pages[e.page].parts.push(`<circle cx="${f1(e.x)}" cy="${f1(e.y)}" r="${st.slurHandleR || 4}" fill="#fff" stroke="#2563eb" stroke-width="1.6"/>`); });
  });
}
/** 8va(위) · 8vb(아래): 글자 + 점선 + 끝 꺾임 · 줄이 바뀌면 이어지는 줄은 (8va) 로 다시 · 고른 것은 양 끝 ○ (끌어서 길이) */
function drawOttavas(s, lay, st, pages) {
  lay.otts = []; lay.ottEnds = {};
  if (!s.ottavas || !s.ottavas.length) return;
  lay.systems.forEach(sy => (sy.ott || []).forEach(r => {
    const g1 = lay.meas[r.i1], g2 = lay.meas[r.i2]; if (!g1 || !g2) return;
    const up = r.k > 0, sel = st.selOtt === r.o.id, col = '#111', top = sy.staffTops[r.si];
    const x1 = r.from ? sy.x0 + sy.headerW + 2 : tickX(g1, r.ta) + 4 - 7;
    const x2 = r.to ? sy.x1 - 4 : tickX(g2, r.tb) + 4 + 8;
    const y = up ? top - r.lift : top + 4 * L.SP + sy.ext[r.si].ottB + ((sy.solH && sy.solH[r.si]) || 0) + 15;
    const P = pages[sy.page].parts, nm = OTT_NAME[r.k], num = nm.replace(/[a-z]+/, ''), suf = nm.slice(num.length);
    const tw = num.length * 7.5 + suf.length * 5 + (r.from ? 10 : 0);
    const ly = up ? y - 5 : y - 4, hook = up ? 8 : -8;
    if (sel) P.push(`<path d="M${f1(x1)} ${f1(ly)} H${f1(Math.max(x2, x1 + tw))}" fill="none" stroke="rgba(37,99,235,.28)" stroke-width="14" stroke-linecap="round"/>`);
    let d = '';
    if (x2 > x1 + tw + 3) d = `<path d="M${f1(x1 + tw + 2)} ${f1(ly)} H${f1(x2)}" fill="none" stroke="${col}" stroke-width="1.1" stroke-dasharray="5 3.5"/>`;
    if (!r.to) d += `<path d="M${f1(Math.max(x2, x1 + tw + 2))} ${f1(ly)} v${hook}" fill="none" stroke="${col}" stroke-width="1.1"/>`;
    P.push(`<g class="ott"><text x="${f1(x1)}" y="${f1(y)}" font-family="'Times New Roman',serif" font-style="italic" font-weight="700" font-size="15" fill="${col}">${r.from ? '(' : ''}${num}<tspan font-size="11" dy="-3.5">${suf}</tspan>${r.from ? '<tspan dy="3.5">)</tspan>' : ''}</text>${d}</g>`);
    lay.otts.push({ id: r.o.id, page: sy.page, x1: x1 - 2, x2: Math.max(x2, x1 + tw) + 2, y: ly, y0: y - 13, y1: y + 4 });
    const ends = lay.ottEnds[r.o.id] = lay.ottEnds[r.o.id] || {};
    if (!r.from) ends.a = { page: sy.page, x: x1 - 3, y: ly };
    if (!r.to) ends.b = { page: sy.page, x: Math.max(x2, x1 + tw + 2), y: ly };
  }));
  const e = st.selOtt && lay.ottEnds[st.selOtt];
  if (e && st.mode === 'slur') ['a', 'b'].forEach(k => { const q = e[k]; if (q) pages[q.page].parts.push(`<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="${st.slurHandleR || 4}" fill="#fff" stroke="#2563eb" stroke-width="1.6"/>`); });
}
/** 맨 윗줄 위 글자 자리 나누기: 기호(D.S.·Fine …)는 0번 줄 · 빠르기·셈여림은 앞 글자와 겹치면 다음 줄로 (4줄까지)
 *  → { rows: 쓰는 줄 수, row: { 음표 id: 몇째 줄 } } */
function expRowsOf(s, idxs, gs, dynBelow) {
  const fixed = [], its = [];
  idxs.forEach((i, k) => {
    const m = s.measures[i], g = gs[k];
    (m.marks || []).forEach(mk => {
      if (mk === 'segno' || mk === 'coda') fixed.push([g.x + 2, g.x + 28]);
      else { const bx = g.x + g.w, w = (MARK_LABEL[mk] || '').length * 7; fixed.push([bx - 6 - w, bx - 2]); }
    });
    const arr = SNr(m, 0), st = g.startsSt[0] || [];
    const full = arr.length === 1 && arr[0].rest;
    arr.forEach((n, ni) => {
      const dyn = dynBelow ? '' : n.dyn;   // 셈여림을 오선 아래에 쓰면 위 글자 줄에는 빠르기·표현 글자만
      if (!dyn && !n.text) return;
      const nx = (full ? g.x + g.w / 2 : tickX(g, st[ni] || 0) + 4) - 6;
      its.push({ id: n.id, x0: nx - 3, x1: nx + (dyn ? dynW(dyn) + (n.text ? 6 : 0) : 0) + (n.text ? n.text.length * 6.6 : 0) + 3 });
    });
  });
  if (!its.length) return { rows: fixed.length ? 1 : 0, row: {} };
  const rows = [fixed.slice()], row = {};
  const free = (r, a) => !(rows[r] || []).some(([x0, x1]) => a.x0 < x1 + 4 && a.x1 > x0 - 4);
  its.sort((a, b) => a.x0 - b.x0).forEach(a => {
    let r = 0;
    while (r < 3 && !free(r, a)) r++;
    (rows[r] = rows[r] || []).push([a.x0, a.x1]);
    if (r) row[a.id] = r;
  });
  return { rows: rows.filter(x => x && x.length).length, row };
}
function m0HasChords(s, idxs) { return idxs.some(i => s.measures[i].chords && s.measures[i].chords.length); }
function tickX(g, t) {
  const a = g.anchors;
  if (!a || a.length < 2) return g.cx + g.cw * t / g.denom;
  if (t <= a[0][0]) return a[0][1];
  for (let k = 1; k < a.length; k++) if (t <= a[k][0]) { const [t0, x0] = a[k - 1], [t1, x1] = a[k]; return t1 === t0 ? x0 : x0 + (x1 - x0) * (t - t0) / (t1 - t0); }
  return a[a.length - 1][1];
}
function xTick(g, x) {
  const a = g.anchors;
  if (!a || a.length < 2) return (x - g.cx) / g.cw * g.denom;
  if (x <= a[0][1]) return 0;
  for (let k = 1; k < a.length; k++) if (x <= a[k][1]) { const [t0, x0] = a[k - 1], [t1, x1] = a[k]; return x1 === x0 ? t0 : t0 + (t1 - t0) * (x - x0) / (x1 - x0); }
  return a[a.length - 1][0];
}

function tieSets(s) {
  const from = new Map(), into = new Set();
  (s.slurs || []).forEach(x => { if (x.type === 'tie') { from.set(x.a, x.b); into.add(x.b); } });
  return { from, into, noSyl: noSylSet(s, into) };
}

/* ---------- 그리기 도우미 ---------- */
function svgSharp(x, y, col) {
  return `<g fill="${col}" stroke="${col}"><line x1="${f1(x - 2)}" y1="${f1(y - 10)}" x2="${f1(x - 2)}" y2="${f1(y + 11)}" stroke-width="1.1"/><line x1="${f1(x + 2)}" y1="${f1(y - 11)}" x2="${f1(x + 2)}" y2="${f1(y + 10)}" stroke-width="1.1"/>` +
    `<polygon points="${f1(x - 5)},${f1(y - 1.6)} ${f1(x + 5)},${f1(y - 4.6)} ${f1(x + 5)},${f1(y - 2)} ${f1(x - 5)},${f1(y + 1)}" stroke="none"/>` +
    `<polygon points="${f1(x - 5)},${f1(y + 4.4)} ${f1(x + 5)},${f1(y + 1.4)} ${f1(x + 5)},${f1(y + 4)} ${f1(x - 5)},${f1(y + 7)}" stroke="none"/></g>`;
}
function svgFlat(x, y, col) {
  return `<g fill="none" stroke="${col}"><line x1="${f1(x - 3)}" y1="${f1(y - 14)}" x2="${f1(x - 3)}" y2="${f1(y + 4.5)}" stroke-width="1.2"/>` +
    `<path d="M${f1(x - 3)} ${f1(y + 4.5)} C${f1(x + 7)} ${f1(y - 1)} ${f1(x + 4)} ${f1(y - 7)} ${f1(x - 3)} ${f1(y - 1.5)}" stroke-width="1.9"/></g>`;
}
function svgNatural(x, y, col) {
  return `<g fill="${col}" stroke="${col}"><line x1="${f1(x - 3)}" y1="${f1(y - 11)}" x2="${f1(x - 3)}" y2="${f1(y + 5)}" stroke-width="1.1"/><line x1="${f1(x + 3)}" y1="${f1(y - 5)}" x2="${f1(x + 3)}" y2="${f1(y + 11)}" stroke-width="1.1"/>` +
    `<polygon points="${f1(x - 3)},${f1(y - 2)} ${f1(x + 3)},${f1(y - 4.5)} ${f1(x + 3)},${f1(y - 1.8)} ${f1(x - 3)},${f1(y + 0.7)}" stroke="none"/>` +
    `<polygon points="${f1(x - 3)},${f1(y + 4.2)} ${f1(x + 3)},${f1(y + 1.7)} ${f1(x + 3)},${f1(y + 4.4)} ${f1(x - 3)},${f1(y + 6.9)}" stroke="none"/></g>`;
}
const ACC_COL = 11;   // 화음 임시표가 위아래로 가까우면 왼쪽으로 한 칸씩 (♯ 폭 10 + 틈 1)
/** 겹올림표 𝄪 (X 모양) */
function svgDblSharp(x, y, col) {
  return `<path d="M${f1(x - 4)} ${f1(y - 4)} L${f1(x + 4)} ${f1(y + 4)} M${f1(x - 4)} ${f1(y + 4)} L${f1(x + 4)} ${f1(y - 4)}" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>` +
    [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([dx, dy]) => `<rect x="${f1(x + dx - 1.6)}" y="${f1(y + dy - 1.6)}" width="3.2" height="3.2" fill="${col}"/>`).join('');
}
function svgAcc(a, x, y, col) {
  const g = a >= 2 ? svgDblSharp(x, y, col) : a <= -2 ? svgFlat(x - 6, y, col) + svgFlat(x + 1, y, col) : a > 0 ? svgSharp(x, y, col) : a < 0 ? svgFlat(x, y, col) : svgNatural(x, y, col);
  return `<g class="acc">${g}</g>`;
}

function svgRest(dur, x, staffTop, col) {
  const y = p => yOf(staffTop, p);
  switch (dur) {
    case 'w': return `<rect x="${f1(x - 6)}" y="${f1(y(6))}" width="12" height="4.6" fill="${col}"/>`;
    case 'h': return `<rect x="${f1(x - 6)}" y="${f1(y(4) - 4.6)}" width="12" height="4.6" fill="${col}"/>`;
    case 'q': {
      const t = y(7) + 1;
      return `<path d="M${f1(x - 2.5)} ${f1(t)} L${f1(x + 3.5)} ${f1(t + 7.5)} L${f1(x - 1)} ${f1(t + 13)} L${f1(x + 3.8)} ${f1(t + 19.5)} C${f1(x - 1)} ${f1(t + 17)} ${f1(x - 4)} ${f1(t + 21)} ${f1(x)} ${f1(t + 26)}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path d="M${f1(x + 3.5)} ${f1(t + 7.5)} L${f1(x - 1)} ${f1(t + 13)}" stroke="${col}" stroke-width="4"/>`;
    }
    case 'e': {
      const t = y(5) + 1;
      return `<circle cx="${f1(x - 2.5)}" cy="${f1(t)}" r="2.5" fill="${col}"/><path d="M${f1(x - 2.5)} ${f1(t + 1.5)} Q${f1(x + 1)} ${f1(t + 3)} ${f1(x + 4)} ${f1(t - 1.5)} L${f1(x - 0.5)} ${f1(t + 15)}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
    }
    case 's': {
      const t = y(5) + 1;
      return `<circle cx="${f1(x - 1.5)}" cy="${f1(t)}" r="2.4" fill="${col}"/><circle cx="${f1(x - 3.5)}" cy="${f1(t + 8)}" r="2.4" fill="${col}"/>` +
        `<path d="M${f1(x - 1.5)} ${f1(t + 1.5)} Q${f1(x + 2)} ${f1(t + 3)} ${f1(x + 5)} ${f1(t - 1.5)} L${f1(x - 1)} ${f1(t + 23)} M${f1(x - 3.5)} ${f1(t + 9.5)} Q${f1(x)} ${f1(t + 11)} ${f1(x + 3)} ${f1(t + 6.5)}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
    }
    case 't': {   // 32분쉼표: 16분쉼표 위에 갈고리 하나 더 (한 칸 위에서 시작)
      const t = y(7) + 1, hook = (dx, dy) => `<circle cx="${f1(x + dx)}" cy="${f1(t + dy)}" r="2.3" fill="${col}"/>`, arc = (dx, dy) => `M${f1(x + dx)} ${f1(t + dy + 1.5)} Q${f1(x + dx + 3.5)} ${f1(t + dy + 3)} ${f1(x + dx + 6.5)} ${f1(t + dy - 1.5)}`;
      return hook(-0.5, 0) + hook(-2.4, 8.6) + hook(-4.3, 17.2) +
        `<path d="${arc(-0.5, 0)} L${f1(x - 1)} ${f1(t + 32)} ${arc(-2.4, 8.6)} ${arc(-4.3, 17.2)}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
    }
  }
  return '';
}
function svgFlag(sx, sy, up, col, n) {
  let o = '';
  for (let k = 0; k < n; k++) {
    const yy = up ? sy + k * 7 : sy - k * 7;
    o += up
      ? `<path d="M${f1(sx)} ${f1(yy)} C${f1(sx + 1)} ${f1(yy + 6)} ${f1(sx + 10)} ${f1(yy + 8)} ${f1(sx + 8)} ${f1(yy + 18)} C${f1(sx + 8)} ${f1(yy + 11)} ${f1(sx + 3)} ${f1(yy + 9)} ${f1(sx)} ${f1(yy + 7)}Z" fill="${col}"/>`
      : `<path d="M${f1(sx)} ${f1(yy)} C${f1(sx + 1)} ${f1(yy - 6)} ${f1(sx + 10)} ${f1(yy - 8)} ${f1(sx + 8)} ${f1(yy - 18)} C${f1(sx + 8)} ${f1(yy - 11)} ${f1(sx + 3)} ${f1(yy - 9)} ${f1(sx)} ${f1(yy - 7)}Z" fill="${col}"/>`;
  }
  return o;
}
function svgClef(clef, x, staffTop) {
  // 로고에서 맞춘 좌표(줄 간격 10, 맨 윗줄 y36)를 오선 간격에 맞게 줄여서 그려요
  const s = L.SP / 10;
  if (isCClef(clef)) {
    // 가온음자리표: 가운데가 그 줄(가온 다)에 오도록 · 오선 높이만큼
    const cy = yOf(staffTop, 2 * (cLineOf(clef) - 1)), k = L.SP / 250;
    return `<path class="clefC" transform="translate(${f1(x + 5 * s)},${f1(cy)}) scale(${+k.toFixed(5)},${+(-k).toFixed(5)})" fill="#111" d="${CLEF_C_PATH}"/>`;
  }
  if (clef === 'bass') {
    // 낮은음자리표: 머리와 두 점이 아래에서 넷째 줄(F)
    return `<g transform="translate(${f1(x - 50 * s)},${f1(staffTop - 36 * s)}) scale(${s})" fill="#111">` +
      `<path d="M52 46 C52 33 80 30 80 48 C80 62 68 71 51 77 L50.5 75 C64 68 72 60 72 48 C72 36 58 35 57 43 Z"/>` +
      `<circle cx="56" cy="46" r="5"/><circle cx="85" cy="41" r="2.6"/><circle cx="85" cy="51" r="2.6"/></g>`;
  }
  // 높은음자리표: 소용돌이가 아래에서 둘째 줄(G)
  // 글자(𝄞)로 그리면 기기마다 글꼴이 달라(PC Segoe · 폰 Noto Music 등) 크기가 들쭉날쭉해요
  // → 모양을 경로로 넣어 어느 기기에서나 같게. 크기·굵기는 아래 TREBLE_CLEF 에서만 정해요
  const T = TREBLE_CLEF, k = L.SP / 250 * T.h / 1.756;       // 경로 단위: 줄 간격 = 250 · 원본 높이 = 오선 × 1.756
  return `<path class="clefG" transform="translate(${f1(x + T.dx * s)},${f1(yOf(staffTop, 2))}) scale(${+(k * T.w).toFixed(5)},${+(-k).toFixed(5)})" fill="#111" stroke="#111" stroke-width="${f1(T.t * 250 * 1.756 / T.h)}" stroke-linejoin="round" d="${CLEF_G_PATH}"/>`;
}
/* ── 높은음자리표 확정값 (2026-12-13 사용자가 시안 B 로 고름: _design/clef/) ──────────────
 * 다른 기능을 고칠 때 바꾸지 마세요. 사용자가 직접 다시 고를 때만 바꿔요.
 * _test/harness3.js T.clefLock() 이 이 값과 모양(CLEF_G_PATH)을 확인해요 → 바뀌면 실패. */
const TREBLE_CLEF = Object.freeze({
  h: 1.6,     // 높이 = 오선 높이 × 1.6 (굵기 더하기 전)
  w: 1.06,    // 가로 1.06배 (살짝 통통)
  t: 0.07,    // 테두리 굵기 = 줄 간격 × 0.07 (살짝 통통)
  dx: 3,      // 줄 시작에서 오른쪽으로 (줄 간격 10 기준 3)
});
// 높은음·가온음자리표 모양: Bravura 글꼴 gClef(U+E050) · cClef(U+E05C)
// Copyright © 2021 Steinberg Media Technologies GmbH — SIL Open Font License 1.1 (https://openfontlicense.org)
const CLEF_G_PATH = 'M376 415C374 427 376 428 382 434C490 535 572 662 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C153 432 0 289 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 750 435 660 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z';
const CLEF_C_PATH = 'M230 482C230 496 223 503 209 503H208C194 503 187 496 187 482V-482C187 -496 194 -503 208 -503H209C223 -503 230 -496 230 -482V-44C230 -36 235 -37 239 -38C265 -45 307 -71 328 -184C331 -200 337 -209 347 -209C358 -209 363 -199 368 -182C381 -138 404 -89 475 -89C540 -89 558 -153 558 -284C558 -415 535 -474 452 -474C438 -474 367 -468 367 -447C367 -442 383 -436 394 -432C414 -425 434 -405 434 -367C434 -323 405 -298 366 -298C323 -298 289 -327 289 -380C289 -443 344 -506 463 -506C627 -506 699 -391 699 -287C699 -149 623 -53 490 -53C461 -53 442 -58 429 -62C419 -65 409 -67 400 -61C386 -52 364 -20 364 0C364 20 386 52 400 61C409 67 419 65 429 62C442 58 461 53 490 53C623 53 699 149 699 287C699 391 627 506 463 506C344 506 289 443 289 380C289 327 323 298 366 298C405 298 434 323 434 367C434 405 414 425 394 432C383 436 367 442 367 447C367 468 438 474 452 474C535 474 558 415 558 284C558 153 540 89 475 89C404 89 381 138 368 182C363 199 358 209 347 209C337 209 331 200 328 184C307 71 265 45 239 38C235 37 230 36 230 44ZM21 503C7 503 0 496 0 482V-482C0 -496 7 -503 21 -503H107C121 -503 128 -496 128 -482V482C128 496 121 503 107 503Z';
function svgKey(key, clef, x, staffTop, col) {
  let o = '';
  const n = Math.abs(key);
  const ps = key > 0 ? sharpPositions(clef) : flatPositions(clef);
  for (let k = 0; k < n; k++) {
    const yy = yOf(staffTop, ps[k]);
    o += key > 0 ? svgSharp(x + 5 + k * 9, yy, col || '#111') : svgFlat(x + 5 + k * 9, yy, col || '#111');
  }
  return o;
}
function svgKeyCancel(prev, key, clef, x, staffTop) {
  // 이전 조표 취소(제자리표) 후 새 조표
  let o = '', cx = x;
  const cancelN = (Math.sign(prev) !== Math.sign(key)) ? Math.abs(prev) : Math.max(0, Math.abs(prev) - Math.abs(key));
  const ps = prev > 0 ? sharpPositions(clef) : flatPositions(clef);
  const startIdx = (Math.sign(prev) !== Math.sign(key)) ? 0 : Math.abs(key);
  for (let k = 0; k < cancelN; k++) { o += svgNatural(cx + 5, yOf(staffTop, ps[startIdx + k]), '#111'); cx += 9; }
  o += svgKey(key, clef, cx, staffTop);
  return o;
}
function svgTime(num, den, x, staffTop) {
  const st = `font-family="'Times New Roman',serif" font-weight="900" font-size="22" text-anchor="middle" fill="#111"`;
  return `<text x="${f1(x)}" y="${f1(staffTop + 16.5)}" ${st}>${num}</text><text x="${f1(x)}" y="${f1(staffTop + 34.5)}" ${st}>${den}</text>`;
}

/* ---------- 악보 전체 그리기 ---------- */
function renderScore(s, ctxs, lay, st) {
  const font = scoreFontCss(st.scoreFont);
  const PW = lay.pw || L.PW;
  const pages = lay.pages.map(p => ({ index: p.index, h: p.h, pw: PW, sc: lay.scale || 1, parts: [] }));
  const selSet = new Set(st.sel || []);
  const selM = new Set(st.selMeasures || []);
  const SP = L.SP;
  const P = pages[0].parts;
  // 머리말
  let hy = lay.topm !== undefined ? lay.topm : L.TOPM;
  if (s.title) { P.push(`<text x="${PW / 2}" y="${hy + 30}" text-anchor="middle" font-family="${font}" font-size="26" font-weight="700" fill="#111">${esc(s.title)}</text>`); hy += 52; }
  // 작곡가 · 작사가 · 아티스트 · 찬송가: 모두 오른쪽 위에 위에서부터 차례로
  const cred = creditLines(s);
  cred.forEach((t, k) => P.push(`<text x="${PW - L.MR}" y="${hy + 6 + k * 16}" text-anchor="end" font-family="${font}" font-size="13" fill="#333">${esc(t)}</text>`));
  if (cred.length) hy += 14 + (cred.length - 1) * 16;
  // 빠르기 표시: "Moderato ♩ = 112" / "Moderato" / "♩ = 90" / (둘 다 비면 없음)
  if (s.tempoText) {
    P.push(`<text class="tempo-mark" x="${L.ML}" y="${hy + 10}" font-family="${font}" fill="#111"><tspan font-size="16" font-weight="700">${esc(s.tempoText)}</tspan>` +
      (s.tempo ? `<tspan dx="7" font-family="${MUSIC_FONT}" font-size="17">♩</tspan><tspan font-size="13"> = ${s.tempo}</tspan>` : '') + `</text>`);
  } else if (s.tempo) {
    P.push(`<g class="tempo-mark"><path d="M${L.ML + 5} ${hy + 6} v-20" stroke="#111" stroke-width="1.3"/><ellipse cx="${L.ML + 1}" cy="${hy + 6.5}" rx="5" ry="3.6" transform="rotate(-20 ${L.ML + 1} ${hy + 6.5})" fill="#111"/>` +
      `<text x="${L.ML + 10}" y="${hy + 10}" font-family="${font}" font-size="13" fill="#111">= ${s.tempo}</text></g>`);
  }
  // 스윙: ♫ = ♩♪ (셋잇단) — 8분음표 둘을 "한 박 + 반 박"처럼 (2:1) 연주
  if (s.swing) {
    const tw = s.tempoText ? s.tempoText.length * 9 + (s.tempo ? 52 : 0) + 18 : s.tempo ? 70 : 0;
    P.push(svgSwing(L.ML + tw + 4, hy + 7));
  }

  lay.clefHits = [];       // 곡 중간 음자리표 누르는 자리 (고치기 · 지우기)
  const numOffset = s.measures[0] && s.measures[0].pickup ? 0 : 1;
  // 마디 편집 탭은 여러 마디 쉼표를 펼쳐 보여요 → 묶음을 점선 칸 + "N마디 쉼표"로 알려 줘요
  const mrOf = new Map();
  if (st.mode === 'measure') restRuns(s, ctxs).forEach((e, i) => { for (let j = i; j <= e; j++) mrOf.set(j, { a: i, e }); });

  lay.systems.forEach(sys => {
    const out = pages[sys.page].parts;
    const tops = sys.staffTops, nSt = tops.length;
    const top = tops[0], botAll = sys.staffBottom;
    // 마디 배경 (줄마다: 빈 칸 파랑 / 박자 안 맞음 빨강) · 고른 마디
    sys.idxs.forEach(i => {
      const g = lay.meas[i], c = ctxs[i];
      for (let si = 0; si < nSt; si++) {
        const stt = c.st[si] ? c.st[si].status : c.status, t = tops[si];
        if (stt === 'empty') out.push(`<rect x="${f1(g.x)}" y="${f1(t - 6)}" width="${f1(g.w)}" height="${f1(4 * SP + 12)}" fill="#e6f3fb"/>`);
        else if (stt !== 'ok') out.push(`<rect x="${f1(g.x)}" y="${f1(t - 6)}" width="${f1(g.w)}" height="${f1(4 * SP + 12)}" fill="#fde6e6"/>`);
      }
      // 박자 자유 마디 표시 (화면에서만 · 음표/마디 편집 탭)
      if (c.free && (st.mode === 'note' || st.mode === 'measure'))
        out.push(`<text x="${f1(g.x + g.w - 3)}" y="${f1(top - 3)}" text-anchor="end" font-family="${font}" font-size="9" fill="#c2410c" opacity=".85">${esc(typeof LG === 'function' ? LG('박자 자유', 'free', '自由拍子') : '박자 자유')}</text>`);
      if (selM.has(i)) {
        // 빈 마디 커서는 그 줄만, 마디 편집은 모든 줄
        const one = st.mode === 'note' && nSt > 1;
        const ta = one ? tops[st.staff || 0] : top, tb = one ? tops[st.staff || 0] + 4 * SP : botAll;
        out.push(`<rect x="${f1(g.x + 1)}" y="${f1(ta - 14)}" width="${f1(g.w - 2)}" height="${f1(tb - ta + 28)}" rx="3" fill="rgba(37,99,235,.13)" stroke="#2563eb" stroke-width="1.5"/>`);
      }
      if (st.hoverMeasure === i && (st.mode === 'lyric' || st.mode === 'bar' || st.mode === 'measure' || (st.mode === 'note' && !st.write)))
        out.push(`<rect x="${f1(g.x + 1)}" y="${f1(top - 10)}" width="${f1(g.w - 2)}" height="${f1(botAll - top + 20)}" rx="3" fill="rgba(37,99,235,.06)"/>`);
    });
    if (mrOf.size) {
      const done = new Set();
      sys.idxs.forEach(i => {
        const r = mrOf.get(i); if (!r || done.has(r.a)) return;
        done.add(r.a);
        const inSys = sys.idxs.filter(j => j >= r.a && j <= r.e);
        const ga = lay.meas[inSys[0]], gb = lay.meas[inSys[inSys.length - 1]];
        const x1 = ga.x + 2, x2 = gb.x + gb.w - 2, n = r.e - r.a + 1;
        out.push(`<rect x="${f1(x1)}" y="${f1(top - 18)}" width="${f1(x2 - x1)}" height="${f1(botAll - top + 26)}" rx="4" fill="none" stroke="#7c3aed" stroke-width="1.2" stroke-dasharray="4 3"/>`);
        const lbl = typeof LG === 'function' ? LG(`${n}마디 쉼표 (다른 탭에서 한 마디로 보여요)`, `${n}-measure rest (shown as one in other tabs)`, `${n}小節休符 (他のタブで1小節に表示)`) : `${n}마디 쉼표`;
        if (inSys[0] === r.a) out.push(`<text x="${f1(x1 + 4)}" y="${f1(top - 22)}" font-family="sans-serif" font-size="11" font-weight="700" fill="#7c3aed">${lbl}</text>`);
      });
    }
    // 가사 모드: 줄마다 절 칸 (1절·2절…) · 지금 쓰는 절은 파란 띠 · 빈 마디는 점선 칸 (눌러서 그 절·그 마디/줄 가사 쓰기)
    if (st.mode === 'lyric') sys.verses.forEach((v, row) => {
      const yy = lyrRowY(sys, row), cur = v === st.verse;
      const xa = lay.meas[sys.idxs[0]].x, xb = sys.x1;
      const rh = sys.lyrRH || 21, ra = Math.round(rh * 0.72);
      if (cur) out.push(`<rect x="${f1(xa)}" y="${f1(yy - ra)}" width="${f1(xb - xa)}" height="${f1(rh - 1)}" rx="3" fill="rgba(37,99,235,.10)"/>`);
      const lbl = verseLabel(s, v);
      out.push(`<text x="${f1(xa - 4)}" y="${f1(yy)}" text-anchor="end" font-family="sans-serif" font-size="11" font-weight="${cur ? 700 : 400}" fill="${cur ? '#2563eb' : '#7c8db5'}">${lbl}</text>`);
      sys.idxs.forEach(i => {
        if ((s.measures[i].lyrics[v] || '').trim()) return;
        const g = lay.meas[i];
        out.push(`<rect x="${f1(g.x + 5)}" y="${f1(yy - ra + 2)}" width="${f1(Math.max(8, g.w - 10))}" height="${f1(rh - 5)}" rx="3" fill="none" stroke="${cur ? '#60a5fa' : '#b7c3de'}" stroke-width="1" stroke-dasharray="3 3"/>`);
      });
    });
    // 가사 모드 · 아래 성부 가사 줄: 고른 오선은 파란 띠 + 빈 마디 점선 칸 · 다른 오선의 가사 줄은 이름만
    if (st.mode === 'lyric') (sys.slyrOn || []).forEach((on, si) => {
      if (!on) return;
      const yy = slyrRowY(sys, si), cur = st.lyrStaff === si;
      const xa = lay.meas[sys.idxs[0]].x, xb = sys.x1;
      const rh = sys.lyrRH || 21, ra = Math.round(rh * 0.72);
      if (cur) out.push(`<rect x="${f1(xa)}" y="${f1(yy - ra)}" width="${f1(xb - xa)}" height="${f1(rh - 1)}" rx="3" fill="rgba(124,58,237,.10)"/>`);
      const nm = (s.staves[si] && (s.staves[si].short || shortInstName(s.staves[si].name))) || `${si + 1}`;
      out.push(`<text x="${f1(xa - 4)}" y="${f1(yy)}" text-anchor="end" font-family="sans-serif" font-size="11" font-weight="${cur ? 700 : 400}" fill="${cur ? '#7c3aed' : '#a99bd0'}">${esc(nm)}</text>`);
      if (cur) sys.idxs.forEach(i => {
        if (slyrOf(s.measures[i], si).trim()) return;
        const g = lay.meas[i];
        out.push(`<rect x="${f1(g.x + 5)}" y="${f1(yy - ra + 2)}" width="${f1(Math.max(8, g.w - 10))}" height="${f1(rh - 5)}" rx="3" fill="none" stroke="#a78bfa" stroke-width="1" stroke-dasharray="3 3"/>`);
      });
    });
    // 오선 (줄마다)
    tops.forEach(t => { for (let k = 0; k < 5; k++) out.push(`<line x1="${sys.x0}" y1="${f1(t + k * SP)}" x2="${sys.x1}" y2="${f1(t + k * SP)}" stroke="#222" stroke-width="1"/>`); });
    // 맨 앞 세로줄: 모든 줄을 이어요
    out.push(`<line x1="${sys.x0}" y1="${f1(top)}" x2="${sys.x0}" y2="${f1(botAll)}" stroke="#222" stroke-width="1.4"/>`);
    // 피아노 묶음 = 중괄호
    staffGroups(s).forEach(gp => {
      if (gp.b === gp.a || !s.staves[gp.a].grp) return;
      // 앙상블 = 꺾쇠괄호 · 피아노 = 중괄호
      if (s.staves[gp.a].grp === 'ens') out.push(svgBracket(sys.x0 - 7, tops[gp.a], tops[gp.b] + 4 * SP));
      else out.push(svgBrace(sys.x0 - 5, tops[gp.a], tops[gp.b] + 4 * SP));
    });
    // 악기 이름: 첫 줄은 긴 이름 · 앙상블은 둘째 줄부터 짧은 이름 (줄마다 따로)
    if (sys.indent) {
      const first = sys.li === 0;
      staffGroups(s).forEach(gp => {
        const st0 = s.staves[gp.a];
        if (st0.grp === 'ens') {
          for (let si = gp.a; si <= gp.b; si++) {
            const name = first ? s.staves[si].name : lay.shorts[si]; if (!name) continue;
            out.push(`<text x="${f1(sys.x0 - 14)}" y="${f1(tops[si] + 2 * SP + 5)}" text-anchor="end" font-family="${font}" font-size="${first ? 14 : 13}" fill="#111">${esc(name)}</text>`);
          }
          return;
        }
        const name = first ? st0.name : lay.shorts[gp.a]; if (!name) return;
        const yy = (tops[gp.a] + tops[gp.b] + 4 * SP) / 2 + 5;
        out.push(`<text x="${f1(sys.x0 - (st0.grp && gp.b > gp.a ? 20 : 8))}" y="${f1(yy)}" text-anchor="end" font-family="${font}" font-size="14" fill="#111">${esc(name)}</text>`);
      });
    }
    // 머리: 음자리표, 조표, 박자표 (줄마다)
    const c0 = ctxs[sys.idxs[0]];
    // 조표 자리는 가장 긴 줄에 맞춰요 (조옮김 악기 줄은 조표가 달라도 박자표가 세로로 나란히)
    const keyMax = Math.max(...tops.map((_, si) => Math.abs(ctxKey(c0, si))));
    // 조표 자리 (우클릭 = 그 줄 조표 바꾸기) · 조표가 없어도(다장조) 음자리표와 박자표 사이를 누를 수 있게
    { const kx = sys.x0 + (sys.clefs.some(clefWide) ? 44 : 38) - 4; sys.keyX = [kx, kx + Math.max(14, keyMax * 9 + 8)]; }
    tops.forEach((t, si) => {
      const clef = sys.clefs[si], kk = ctxKey(c0, si);
      out.push(svgClef(clef, sys.x0 + 4, t));
      let hx = sys.x0 + (sys.clefs.some(clefWide) ? 44 : 38);
      if (kk) out.push(svgKey(kk, clef, hx, t));
      if (keyMax) hx += keyMax * 9 + 6;
      if (sys.showTime) out.push(svgTime(c0.num, c0.den, hx + 10, t));
    });
    // 마디 번호
    out.push(`<text x="${sys.x0}" y="${f1(top - 13)}" font-family="${font}" font-size="10" fill="#999">${sys.idxs[0] + numOffset}</text>`);

    sys.idxs.forEach((i, k) => drawMeasure(s, ctxs, lay, sys, i, k, out, { font, selSet, st }));

    // 괄호(volta)
    let run = null;
    const flushRun = () => {
      if (!run) return;
      const a = lay.meas[run.a], b = lay.meas[run.b];
      // 코드·빠르기·셈여림 줄 위 (위로 뻗은 기둥도 피해서)
      const yy = top - 34 - (sys.chordDy || 0) - (sys.hasChords ? 18 : 0) - (sys.expRows ? 18 + 16 * (sys.expRows - 1) : 0);
      const x1 = a.x + 3, x2 = b.x + b.w - 4;
      const vs = st.selVolta && st.selVolta.a === run.a, vc = vs ? '#2563eb' : '#222';   // 누른 괄호는 파랗게
      out.push(`<path d="M${f1(x1)} ${f1(yy + 12)} V${f1(yy)} H${f1(x2)}${run.v === 1 ? ` V${f1(yy + 12)}` : ''}" fill="none" stroke="${vc}" stroke-width="${vs ? 1.8 : 1.1}"/>` +
        `<text x="${f1(x1 + 4)}" y="${f1(yy + 12)}" font-family="${font}" font-size="12" fill="${vs ? vc : '#111'}">${run.v}.</text>`);
      // 괄호 누르는 자리 (어느 탭에서나 누르면 1·2·3번 바꾸기 · 지우기 · 길이)
      lay.voltas.push({ page: sys.page, x1: x1 - 4, x2: x2 + 4, y0: yy - 6, y1: yy + 14, a: run.a, b: run.b, v: run.v });
      run = null;
    };
    sys.idxs.forEach(i => {
      const v = s.measures[i].volta || 0;
      if (run && (v !== run.v)) flushRun();
      if (v) { if (!run) run = { v, a: i, b: i }; else run.b = i; }
    });
    flushRun();

    // 송폼
    sys.idxs.forEach(i => {
      const m = s.measures[i], g = lay.meas[i];
      if (m.form) {
        const w = Math.max(38, m.form.length * 8 + 14);
        const yy = sys.top + 2;
        out.push(`<g><rect x="${f1(g.x + 2)}" y="${f1(yy)}" width="${w}" height="19" rx="4" fill="#1e40af"/><text x="${f1(g.x + 2 + w / 2)}" y="${f1(yy + 14)}" text-anchor="middle" font-family="${font}" font-size="13" fill="#fff">${esc(m.form)}</text></g>`);
      }
    });
    // 코드 모드 점
    if (st.mode === 'chord') {
      sys.idxs.forEach(i => {
        const g = lay.meas[i], c = ctxs[i], m = s.measures[i];
        const beat = isCompound(c) ? 72 : c.beat;
        for (let t = 0; t < c.cap; t += beat) {
          if (m.chords.some(ch => ch.t === t)) continue;
          const active = st.chordEdit && st.chordEdit.mi === i && st.chordEdit.t === t;
          out.push(`<circle cx="${f1(tickX(g, t))}" cy="${f1(top - 22 - (sys.chordDy || 0))}" r="${active ? 4 : 2.6}" fill="${active ? '#2563eb' : '#9aa3b2'}"/>`);
        }
      });
    }
    // 송폼 모드 안내 영역
    if (st.mode === 'form') {
      sys.idxs.forEach(i => {
        const g = lay.meas[i];
        if (!s.measures[i].form) out.push(`<rect x="${f1(g.x + 2)}" y="${f1(sys.top + 2)}" width="44" height="19" rx="4" fill="none" stroke="#9aa3b2" stroke-dasharray="3 2"/><text x="${f1(g.x + 24)}" y="${f1(sys.top + 15)}" text-anchor="middle" font-size="11" font-family="${font}" fill="#9aa3b2">+</text>`);
      });
    }
  });

  // 이음줄·붙임줄
  lay.slurs = [];
  lay.slurEnds = {};     // 이음줄 양 끝 (끌어서 옮길 때 잡는 곳)
  const slurList = s.slurs || [];
  const allGeo = slurList.length ? Object.values(lay.notes) : [];
  const gKey = gg => gg.mi * 1e6 + (gg.t || 0);
  const vOf = gg => (gg.merged && gg.mainGeo) ? gg.mainGeo : gg;     // 멜로디 화음에 합쳐 그린 화음 음 = 그 화음 기둥
  const hasStem = v => !v.rest && !!v.heads && v.n.dur !== 'w' && !v.n.ph && v.stemUp !== undefined;
  // 기둥 방향 (true = 위) · 기둥 없는 음(온음표)은 기둥이 있다면 갈 쪽 (가운데 줄보다 아래 = 위)
  const upOf = gg => { const v = vOf(gg); if (v.rest || !v.heads) return null; return hasStem(v) ? v.stemUp : stemUpFor(v.heads.map(h => h.pos)); };
  const tipOf = gg => { const v = vOf(gg); return hasStem(v) && v.stemEnd !== undefined ? v.stemEnd : null; };
  // 두 성부(멜로디 기둥 위 + 화음 성부 기둥 아래)로 갈라 그린 음: 멜로디 = 위 · 화음 성부 = 아래
  const voiceSide = gg => (gg.merged || gg.rest || gg.forceUp === undefined) ? null : (gg.forceUp ? 'over' : 'under');
  slurList.forEach(sl => {
    const a = lay.notes[sl.a], b = lay.notes[sl.b];
    if (!a || !b) return;
    const sel = st.selSlur === sl.id;
    const col = '#222';          // 이음줄·붙임줄은 항상 검정 (고른 것은 뒤에 연한 표시만)
    const isTie = sl.type === 'tie';
    // 어느 쪽에 그릴지 (표기법):
    //  · 두 성부면 성부대로: 멜로디(위 성부) = 위 · 화음 성부(아래 성부) = 아래
    //  · 한 성부: 걸친 음이 모두 기둥 위(가운데 줄보다 아래 음)면 머리 쪽 = 아래
    //             하나라도 기둥이 아래(가운데 줄부터 위 음)면 위 (기둥이 섞여도 위)
    //  · 화음 붙임줄은 머리마다 하나씩: 아래쪽 머리 = 아래 · 위쪽 머리 = 위 · 가운데 머리 = 기둥 반대쪽
    const ka = gKey(a), kb = gKey(b);
    const mids = isTie ? [] : allGeo.filter(q => q !== a && q !== b && q.si === a.si && !!q.ov === !!a.ov && !q.rest && q.heads && gKey(q) > ka && gKey(q) < kb);
    const vs = voiceSide(a) || voiceSide(b);
    let side = vs;
    if (!side) { const ups = [a, b].concat(mids).map(upOf).filter(v => v !== null); side = ups.length && ups.every(Boolean) ? 'under' : 'over'; }
    const curves = [];
    if (isTie) {
      const ha = (a.heads || []).filter(h => !h.ovId), hb = (b.heads || []).filter(h => !h.ovId);
      let prs = ha.map(h => ({ ya: h.y, pos: h.pos, yb: (hb.find(q => q.p.d === h.p.d && q.p.a === h.p.a) || {}).y })).filter(x => x.yb !== undefined);
      if (!prs.length) prs = [{ ya: a.y, yb: b.y, pos: a.pos }];
      const mid = (prs.length - 1) / 2;
      prs.forEach((q, i) => {
        const un = vs ? vs === 'under' : (prs.length === 1 || i === mid) ? side === 'under' : i < mid;
        // 오선 안 줄 위 음: 끝점·꼭대기가 다음 줄에 걸치지 않게 머리 가까이 낮게 (표기법) — 칸 음은 그대로
        const flat = q.pos !== undefined && q.pos % 2 === 0 && (un ? q.pos >= 2 && q.pos <= 8 : q.pos >= 0 && q.pos <= 6);
        const off = flat ? 5 : 7;
        curves.push({ under: un, flat, a: { x: a.x + 3, y: q.ya + (un ? off : -off) }, b: { x: b.x - 3, y: q.yb + (un ? off : -off) } });
      });
    } else {
      const under = side === 'under';
      // 보통은 머리에서 시작해 머리에서 끝나요 · 기둥 끝 쪽으로 그릴 때(두 성부 · 기둥이 섞인 이음줄)는 기둥 끝 가까이에
      const endPt = (gg, isB) => {
        const v = vOf(gg), up = upOf(gg), tip = tipOf(gg);
        if (!under && up && tip !== null) return { x: v.x + (isB ? 3 : 6.5), y: Math.min(v.yHigh - 6, tip - 4) };
        if (under && up === false && tip !== null) return { x: v.x + (isB ? -6.5 : -3), y: Math.max(v.yLow + 6, tip + 4) };
        return { x: v.x + (isB ? -3 : 3), y: under ? v.yLow + 6 : v.yHigh - 6 };
      };
      curves.push({ under, a: endPt(a, false), b: endPt(b, true) });
    }
    const ends = lay.slurEnds[sl.id] = { tie: isTie };
    curves.forEach((cv, ci) => {
      const under = cv.under, segs = [];
      if (a.sysObj === b.sysObj) segs.push({ page: a.page, sys: a.sysObj, x1: cv.a.x, y1: cv.a.y, x2: cv.b.x, y2: cv.b.y });
      else {
        segs.push({ page: a.page, sys: a.sysObj, x1: cv.a.x, y1: cv.a.y, x2: a.sysObj.x1 - 2, y2: cv.a.y });
        segs.push({ page: b.page, sys: b.sysObj, x1: b.sysObj.x0 + b.sysObj.headerW - 6, y1: cv.b.y, x2: cv.b.x, y2: cv.b.y });
      }
      segs.forEach((sg, si0) => {
        let { x1, y1, x2, y2 } = sg;
        if (!isTie) {
          // 끝이 너무 비스듬하지 않게
          if (!under) { const ext = Math.min(y1, y2); y1 = Math.min(y1, ext + 6); y2 = Math.min(y2, ext + 6); }
          else { const ext = Math.max(y1, y2); y1 = Math.max(y1, ext - 6); y2 = Math.max(y2, ext - 6); }
        }
        const dx = x2 - x1;
        let hgt = (isTie ? (cv.flat ? 3.4 : 5) : Math.min(18, 7 + dx * 0.07)) * (under ? 1 : -1);
        // 사이 음표(머리·기둥 끝)에 닿으면 더 둥글게 넘어가요
        if (!isTie && dx > 1) mids.forEach(q => {
          if (q.sysObj !== sg.sys) return;
          const v = vOf(q), tt = (v.x - x1) / dx; if (tt <= 0.04 || tt >= 0.96) return;
          const base = y1 + (y2 - y1) * tt, k3 = 3 * tt * (1 - tt), up = upOf(q), tip = tipOf(q);
          if (!under) { const ob = Math.min(v.yHigh - 5, up && tip !== null ? tip : 1e9) - 3; hgt = Math.max(-42, Math.min(hgt, (ob - base) / k3)); }
          else { const ob = Math.max(v.yLow + 5, up === false && tip !== null ? tip : -1e9) + 3; hgt = Math.min(42, Math.max(hgt, (ob - base) / k3)); }
        });
        const mx1 = x1 + dx * 0.25, mx2 = x1 + dx * 0.75;
        const d = `M${f1(x1)} ${f1(y1)} C${f1(mx1)} ${f1(y1 + hgt)} ${f1(mx2)} ${f1(y2 + hgt)} ${f1(x2)} ${f1(y2)} C${f1(mx2)} ${f1(y2 + hgt * 0.75)} ${f1(mx1)} ${f1(y1 + hgt * 0.75)} ${f1(x1)} ${f1(y1)}Z`;
        if (sel) pages[sg.page].parts.push(`<path d="${d}" fill="none" stroke="rgba(37,99,235,.28)" stroke-width="7" stroke-linejoin="round"/>`);
        pages[sg.page].parts.push(`<path d="${d}" fill="${col}" stroke="${col}" stroke-width=".6"/>`);
        const pts = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; pts.push([u * u * u * x1 + 3 * u * u * t * mx1 + 3 * u * t * t * mx2 + t * t * t * x2, u * u * u * y1 + 3 * u * u * t * (y1 + hgt) + 3 * u * t * t * (y2 + hgt) + t * t * t * y2]); }
        lay.slurs.push({ id: sl.id, page: sg.page, pts, seg: si0, nseg: segs.length });
        if (ci === 0 && si0 === 0) ends.a = { page: sg.page, x: x1, y: y1 };
        if (ci === 0 && si0 === segs.length - 1) ends.b = { page: sg.page, x: x2, y: y2 };
      });
    });
    // 고른 이음줄: 양 끝 손잡이 (끌면 그 끝만 옮겨요 · 붙임줄은 통째로만)
    if (sel && !isTie) ['a', 'b'].forEach(k => { const e = ends[k]; if (e) pages[e.page].parts.push(`<circle cx="${f1(e.x)}" cy="${f1(e.y)}" r="${st.slurHandleR || 4}" fill="#fff" stroke="#2563eb" stroke-width="1.6"/>`); });
  });
  // 크레셴도 · 데크레셴도
  drawHairpins(s, lay, st, pages);
  // 8va · 8vb
  drawOttavas(s, lay, st, pages);
  return pages;
}

/** 스윙 표시 ♫ = ♩♪³ (x = 왼쪽, y = 음표 머리 높이) */
function svgSwing(x, y) {
  const head = (cx, cy) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="4.2" ry="3" transform="rotate(-20 ${f1(cx)} ${f1(cy)})" fill="#111"/>`;
  const stem = (cx, cy) => `<line x1="${f1(cx + 3.8)}" y1="${f1(cy - 1)}" x2="${f1(cx + 3.8)}" y2="${f1(cy - 19)}" stroke="#111" stroke-width="1.2"/>`;
  let o = '<g class="swing-mark">';
  // 왼쪽: 빔으로 묶은 8분음표 둘
  o += head(x + 4, y) + stem(x + 4, y) + head(x + 16, y) + stem(x + 16, y);
  o += `<rect x="${f1(x + 7.2)}" y="${f1(y - 20)}" width="12.6" height="3.6" fill="#111"/>`;
  // =
  o += `<rect x="${f1(x + 27)}" y="${f1(y - 7)}" width="9" height="1.5" fill="#111"/><rect x="${f1(x + 27)}" y="${f1(y - 3)}" width="9" height="1.5" fill="#111"/>`;
  // 오른쪽: 4분음표 + 8분음표 (셋잇단 3)
  const xa = x + 46, xb = x + 60;
  o += head(xa, y) + stem(xa, y) + head(xb, y) + stem(xb, y);
  o += `<path d="M${f1(xb + 3.8)} ${f1(y - 19)} q6 4 4 11" fill="none" stroke="#111" stroke-width="1.4"/>`;
  const bl = xa - 2, br = xb + 10, cm = (xa + xb) / 2 + 5;
  o += `<path d="M${f1(bl)} ${f1(y - 22)} v-4 H${f1(cm - 5)} M${f1(cm + 5)} ${f1(y - 26)} H${f1(br)} v4" fill="none" stroke="#111" stroke-width="0.9"/>`;
  o += `<text x="${f1(cm)}" y="${f1(y - 23)}" text-anchor="middle" font-family="'Times New Roman',serif" font-style="italic" font-size="11" fill="#111">3</text>`;
  return o + '</g>';
}
/** 줄 묶음: 피아노(같은 grp)는 하나로, 나머지는 따로 → [{a, b}] */
function staffGroups(s) {
  const n = staffCount(s), out = [];
  for (let si = 0; si < n; si++) {
    const grp = s.staves && s.staves[si] && s.staves[si].grp;
    const last = out[out.length - 1];
    if (grp && last && s.staves[last.a].grp === grp) last.b = si; else out.push({ a: si, b: si });
  }
  return out;
}
/** 꺾쇠괄호 (앙상블 묶음): 굵은 세로줄 + 위아래 끝이 오른쪽으로 휘어요 */
function svgBracket(x, y1, y2) {
  return `<rect x="${f1(x - 2)}" y="${f1(y1 - 2)}" width="3.6" height="${f1(y2 - y1 + 4)}" fill="#111"/>` +
    `<path d="M${f1(x - 2)} ${f1(y1 - 2)} C${f1(x + 4)} ${f1(y1 - 3)} ${f1(x + 8)} ${f1(y1 - 6)} ${f1(x + 10)} ${f1(y1 - 9)} C${f1(x + 9)} ${f1(y1 - 4)} ${f1(x + 5)} ${f1(y1)} ${f1(x + 1.6)} ${f1(y1 + 1)}Z" fill="#111"/>` +
    `<path d="M${f1(x - 2)} ${f1(y2 + 2)} C${f1(x + 4)} ${f1(y2 + 3)} ${f1(x + 8)} ${f1(y2 + 6)} ${f1(x + 10)} ${f1(y2 + 9)} C${f1(x + 9)} ${f1(y2 + 4)} ${f1(x + 5)} ${f1(y2)} ${f1(x + 1.6)} ${f1(y2 - 1)}Z" fill="#111"/>`;
}
function svgBrace(x, y1, y2) {
  const h = y2 - y1, m = (y1 + y2) / 2, w = Math.min(10, 4 + h * 0.05);
  return `<path d="M${f1(x)} ${f1(y1)} C${f1(x - w * 1.3)} ${f1(y1 + h * 0.06)} ${f1(x + w * 0.2)} ${f1(m - h * 0.22)} ${f1(x - w)} ${f1(m)} ` +
    `C${f1(x + w * 0.2)} ${f1(m + h * 0.22)} ${f1(x - w * 1.3)} ${f1(y2 - h * 0.06)} ${f1(x)} ${f1(y2)} ` +
    `C${f1(x - w * 0.8)} ${f1(y2 - h * 0.1)} ${f1(x + w * 0.65)} ${f1(m + h * 0.2)} ${f1(x - w * 0.55)} ${f1(m)} ` +
    `C${f1(x + w * 0.65)} ${f1(m - h * 0.2)} ${f1(x - w * 0.8)} ${f1(y1 + h * 0.1)} ${f1(x)} ${f1(y1)}Z" fill="#111"/>`;
}

function drawMeasure(s, ctxs, lay, sys, i, k, out, o) {
  const c = ctxs[i], g = lay.meas[i], SP = L.SP;
  // 여러 마디 쉼: 끝 세로줄은 묶음의 마지막 마디 것
  const m = g.mr ? Object.assign({}, s.measures[i], { end: s.measures[g.mrEnd].end }) : s.measures[i];
  const tops = sys.staffTops, nSt = tops.length;
  const top = tops[0], botAll = sys.staffBottom;
  const { font, st } = o;
  // 마디 중간 조/박자 바꿈 (줄마다)
  tops.forEach((t, si) => {
    let px = g.x + 2;
    if (m.start === 'repeatStart') px += 8;
    if (k > 0 && c.keyChanged) {
      const pk = c.prevKeys ? c.prevKeys[si] : c.prevKey, kk = ctxKey(c, si);
      out.push(svgKeyCancel(pk, kk, c.clefs[si], px, t));
      const px0 = px;
      px += Math.max(...tops.map((_, q) => { const a = c.prevKeys ? c.prevKeys[q] : c.prevKey, b = ctxKey(c, q); return ((Math.sign(a) !== Math.sign(b)) ? Math.abs(a) : Math.max(0, Math.abs(a) - Math.abs(b))) + Math.abs(b); })) * 9 + 8;   // 박자표는 줄마다 나란히
      g.keyX = [px0 - 2, px - 2];        // 줄 중간 조 바꿈 자리 (우클릭 = 그 줄 조표 바꾸기)
    } else if (si === 0) g.keyX = null;
    if (k > 0 && c.timeChanged) out.push(svgTime(c.num, c.den, px + 11, t));
  });
  const bx = g.x + g.w;
  // 작은 음자리표: 마디 중간에 바뀌는 것 · 다음 마디부터 바뀌는 것(마디선 바로 앞)
  const smallClef = (clef, x, si, mi, t) => {
    const w = clefSW(clef), y = tops[si];
    if (st.selClef && st.selClef.mi === mi && st.selClef.si === si && st.selClef.t === t)
      out.push(`<rect x="${f1(x - 3)}" y="${f1(y - 6)}" width="${f1(w + 6)}" height="${f1(4 * SP + 12)}" rx="3" fill="rgba(37,99,235,.12)" stroke="#2563eb" stroke-width="1.2" stroke-dasharray="3 2"/>`);
    out.push(svgClefSmall(clef, x, y));
    lay.clefHits.push({ page: sys.page, x0: x - 3, x1: x + w + 3, y0: y - 6, y1: y + 4 * SP + 6, mi, si, t, clef });
  };
  (g.clefPos || []).forEach(q => smallClef(q.clef, tickX(g, q.t) + 4 - 5.6 - q.off - 2.5 - q.w, q.si, i, q.t));
  const tailC = ctxs[g.mr ? g.mrEnd : i].clefTail;
  if (tailC) Object.keys(tailC).forEach(si => smallClef(tailC[si], bx - ({ double: 4.6, final: 7.6, repeatEnd: 14 }[m.end] || 0) - 4 - clefSW(tailC[si]), +si, (g.mr ? g.mrEnd : i) + 1, 0));
  // 세로줄 (피아노 두 줄은 이어서)
  const blCol = st.widthEdit ? '#2563eb' : '#222';
  const dots = (x, t) => `<circle cx="${f1(x)}" cy="${f1(t + 1.5 * SP)}" r="2" fill="#222"/><circle cx="${f1(x)}" cy="${f1(t + 2.5 * SP)}" r="2" fill="#222"/>`;
  staffGroups(s).forEach(gp => {
    const ya = tops[gp.a], yb = tops[gp.b] + 4 * SP;
    const allDots = x => { let d = ''; for (let si = gp.a; si <= gp.b; si++) d += dots(x, tops[si]); return d; };
    if (m.end === 'double') out.push(`<line x1="${f1(bx - 4)}" y1="${ya}" x2="${f1(bx - 4)}" y2="${yb}" stroke="${blCol}" stroke-width="1.1"/><line x1="${f1(bx)}" y1="${ya}" x2="${f1(bx)}" y2="${yb}" stroke="${blCol}" stroke-width="1.1"/>`);
    else if (m.end === 'final') out.push(`<line x1="${f1(bx - 7)}" y1="${ya}" x2="${f1(bx - 7)}" y2="${yb}" stroke="${blCol}" stroke-width="1.1"/><rect x="${f1(bx - 4)}" y="${ya}" width="4" height="${f1(yb - ya)}" fill="${blCol}"/>`);
    else if (m.end === 'repeatEnd') out.push(allDots(bx - 12) + `<line x1="${f1(bx - 7)}" y1="${ya}" x2="${f1(bx - 7)}" y2="${yb}" stroke="${blCol}" stroke-width="1.1"/><rect x="${f1(bx - 4)}" y="${ya}" width="4" height="${f1(yb - ya)}" fill="${blCol}"/>`);
    else out.push(`<line x1="${f1(bx)}" y1="${ya}" x2="${f1(bx)}" y2="${yb}" stroke="${blCol}" stroke-width="${st.widthEdit ? 2 : 1.1}"/>`);
    if (m.start === 'repeatStart') { const x = g.x; out.push(`<rect x="${f1(x)}" y="${ya}" width="4" height="${f1(yb - ya)}" fill="#222"/><line x1="${f1(x + 7)}" y1="${ya}" x2="${f1(x + 7)}" y2="${yb}" stroke="#222" stroke-width="1.1"/>` + allDots(x + 12)); }
  });
  // 마디선 끌기: 줄 가운데 마디선마다 오선 위에 파란 손잡이 (줄 끝 마디선은 못 옮겨요)
  if (st.widthEdit && k < sys.idxs.length - 1) out.push(`<rect x="${f1(bx - 5)}" y="${f1(top - 19)}" width="10" height="14" rx="3" fill="${st.selBar === i ? '#1d4ed8' : '#2563eb'}"/><path d="M${f1(bx - 2.5)} ${f1(top - 12)} l-1.5 0 M${f1(bx + 2.5)} ${f1(top - 12)} l1.5 0 M${f1(bx - 1)} ${f1(top - 16)} v8 M${f1(bx + 1)} ${f1(top - 16)} v8" stroke="#fff" stroke-width="1"/>`);
  if (st.selBar === i) out.push(`<rect x="${f1(bx - 3)}" y="${f1(top - 4)}" width="6" height="${f1(botAll - top + 8)}" fill="rgba(37,99,235,.35)"/>`);
  // 기호 (Segno, Coda, D.S. …) · 코드 — 맨 윗줄 위
  (m.marks || []).forEach(mk => {
    const yy = top - 24 - (sys.chordDy || 0) - (sys.hasChords ? 18 : 0);   // 코드 이름이 있으면 그 위 줄에
    if (mk === 'segno' || mk === 'coda') out.push(`<text x="${f1(g.x + 4)}" y="${f1(yy + 4)}" font-family="${MUSIC_FONT}" font-size="24" fill="#111">${MARK_LABEL[mk]}</text>`);
    else out.push(`<text x="${f1(bx - 4)}" y="${f1(yy)}" text-anchor="end" font-family="${font}" font-style="italic" font-size="14" fill="#111">${esc(MARK_LABEL[mk])}</text>`);
  });
  m.chords.forEach(ch => {
    const sel = st.chordEdit && st.chordEdit.mi === i && st.chordEdit.t === ch.t;
    out.push(`<text class="chd" x="${f1(tickX(g, ch.t) - 3)}" y="${f1(top - 15 - (sys.chordDy || 0))}" font-family="${font}" font-size="16" font-weight="700" fill="${sel ? '#2563eb' : '#111'}">${esc(prettyChord(ch.name))}</text>`);
  });

  // 음표 (줄마다)
  g.notesGeo = [];
  g.geoSt = [];
  if (g.mr) {
    // 여러 마디 쉼표: 마디 가운데 온쉼표 (넷째 줄에 매달린 네모) + 위에 쉬는 마디 수
    const cx = g.cx + g.cw / 2;
    tops.forEach(t => {
      out.push(`<g class="mrest"><rect x="${f1(cx - 6.5)}" y="${f1(t + SP)}" width="13" height="${f1(SP / 2 + 0.5)}" fill="#111"/>` +
        `<text x="${f1(cx)}" y="${f1(t - 7)}" text-anchor="middle" font-family="'Times New Roman',serif" font-size="19" font-weight="700" fill="#111">${g.mr}</text></g>`);
      g.geoSt.push([]);
    });
    return;
  }
  for (let si = 0; si < nSt; si++) {
    const geos = drawStaffNotes(s, c, g, sys, i, si, out, o, lay);
    g.geoSt.push(geos);
    g.notesGeo = g.notesGeo.concat(geos);
  }

  // 화음 탭: 화음 넣을 자리 표시
  if (st.mode === 'harm' && st.hc && st.hc.mi === i) {
    const t0 = sys.staffTops[st.hc.si] || top, x = tickX(g, st.hc.t) + 4;
    out.push(`<rect x="${f1(x - 9)}" y="${f1(t0 - 12)}" width="18" height="${f1(4 * SP + 24)}" rx="4" fill="rgba(37,99,235,.14)" stroke="#2563eb" stroke-width="1.4" stroke-dasharray="3 2"/>` +
      `<path d="M${f1(x - 5)} ${f1(t0 - 18)} l5 6 l5 -6 z" fill="#2563eb"/>`);
  }
  // 재생 시작점
  if (st.playStart && st.playStart.m === i && (st.playStart.t > 0 || i > 0)) {
    const x = tickX(g, st.playStart.t) - 2;
    out.push(`<path d="M${f1(x)} ${f1(top - 8)} l7 -4 l-7 -4 z" fill="#16a34a"/><line x1="${f1(x)}" y1="${f1(top - 16)}" x2="${f1(x)}" y2="${f1(botAll + 4)}" stroke="#16a34a" stroke-width="1.4" opacity=".7"/>`);
  }

  // 가사 (첫 줄 아래)
  const bot = top + 4 * SP;
  const sylTargets = g.geoSt[0].filter(gg => !gg.ov && lyrSlot(gg.n, lay.tied.noSyl));   // 쉼표도 한 자리
  sys.verses.forEach((v, row) => {
    const syl = parseLyrics(m.lyrics[v]);
    if (!syl.length) return;
    const yy = lyrRowY(sys, row);
    let lastX = null, lastW = 0;
    syl.forEach((sy, kk) => {
      const tg = sylTargets[kk];
      let x, red = false;
      if (tg) x = tg.lx !== undefined ? tg.lx : tg.x;
      else { red = true; x = (lastX !== null ? lastX + Math.max(18, lastW + 8) : g.cx + 6); }
      if (sy === '_') {
        if (lastX !== null) out.push(`<line x1="${f1(lastX + lastW / 2 + 2)}" y1="${f1(yy + 2)}" x2="${f1(x + 6)}" y2="${f1(yy + 2)}" stroke="#333" stroke-width="1"/>`);
        lastX = x; lastW = 0; return;
      }
      if (!sy) { lastX = x; lastW = 0; return; }   // 띄어쓰기로 비운 음
      const ls = lyrStyleOf(s, m, v, kk), zf = ls.z / 14;
      const w = sylWide(sy) * zf;
      const vno = verseNo(s, v);   // 후렴 줄은 번호를 안 붙여요
      const prefix = (vno && kk === 0 && (s.lyricLines > 1) && (i === 0 || !(s.measures[i - 1].lyrics[v] || '').trim())) ? `${vno}. ` : '';
      // 가사 모드에서 고른 음절 = 파란 점선 (인쇄 X)
      if (st.mode === 'lyric' && st.lyrSel && st.lyrSel.some(q => q.mi === i && q.v === v && q.k === kk))
        out.push(`<rect x="${f1(x - w / 2 - 3)}" y="${f1(yy - ls.z - 1)}" width="${f1(w + 6)}" height="${f1(ls.z + 6)}" rx="3" fill="rgba(37,99,235,.12)" stroke="#2563eb" stroke-width="1.3" stroke-dasharray="3 2"/>`);
      out.push(`<text x="${f1(x)}" y="${f1(yy)}" text-anchor="middle" font-family="${font}" font-size="${ls.z}"${ls.w !== 400 ? ` font-weight="${ls.w}"` : ''} fill="${red ? '#dc2626' : ls.c}" data-syl="${i}:${v}:${kk}">${esc(sy)}</text>`);
      // 가사 모드: 한 음에 묶은 여러 글자([크리스])는 아래에 파란 ⌣ 표시 (인쇄에는 안 나와요)
      if (st.mode === 'lyric' && sy.length > 1 && HANGUL.test(sy)) out.push(`<path d="M${f1(x - w / 2 + 1)} ${f1(yy + 4)} Q${f1(x)} ${f1(yy + 10)} ${f1(x + w / 2 - 1)} ${f1(yy + 4)}" fill="none" stroke="#2563eb" stroke-width="1.3" stroke-linecap="round"/>`);
      if (prefix) { const vs = lyrStyleOf(s, null, v, -1); out.push(`<text x="${f1(x - w / 2 - 3)}" y="${f1(yy)}" text-anchor="end" font-family="${font}" font-size="${f1(vs.z * 13 / 14)}"${vs.w !== 400 ? ` font-weight="${vs.w}"` : ''} fill="${vs.c}">${prefix}</text>`); }
      lay.lyr.push({ mi: i, v, k: kk, x, y: yy, w, page: sys.page });
      lastX = x; lastW = w;
    });
  });
  // 아래 성부 가사 (합창 주고받기 · 그 오선 바로 아래 한 줄)
  (sys.slyrOn || []).forEach((on, si) => {
    if (!on) return;
    const syl = parseLyrics(slyrOf(m, si));
    if (!syl.length || !g.geoSt[si]) return;
    const tgs = g.geoSt[si].filter(gg => !gg.ov && lyrSlot(gg.n));
    const yy = slyrRowY(sys, si), ls = lyrStyleOf(s, null, 0, -1), zf = ls.z / 14;
    let lastX = null, lastW = 0;
    syl.forEach((sy, kk) => {
      const tg = tgs[kk];
      let x, red = false;
      if (tg) x = tg.lx !== undefined ? tg.lx : tg.x;
      else { red = true; x = (lastX !== null ? lastX + Math.max(18, lastW + 8) : g.cx + 6); }
      if (sy === '_') {
        if (lastX !== null) out.push(`<line x1="${f1(lastX + lastW / 2 + 2)}" y1="${f1(yy + 2)}" x2="${f1(x + 6)}" y2="${f1(yy + 2)}" stroke="#333" stroke-width="1"/>`);
        lastX = x; lastW = 0; return;
      }
      if (!sy) { lastX = x; lastW = 0; return; }
      const w = sylWide(sy) * zf;
      out.push(`<text x="${f1(x)}" y="${f1(yy)}" text-anchor="middle" font-family="${font}" font-size="${ls.z}"${ls.w !== 400 ? ` font-weight="${ls.w}"` : ''} fill="${red ? '#dc2626' : ls.c}">${esc(sy)}</text>`);
      if (st.mode === 'lyric' && sy.length > 1 && HANGUL.test(sy)) out.push(`<path d="M${f1(x - w / 2 + 1)} ${f1(yy + 4)} Q${f1(x)} ${f1(yy + 10)} ${f1(x + w / 2 - 1)} ${f1(yy + 4)}" fill="none" stroke="#2563eb" stroke-width="1.3" stroke-linecap="round"/>`);
      lastX = x; lastW = w;
    });
  });
}

/** 한 줄(오선)의 음표 그리기 — 화음(여러 머리)까지 */
function drawStaffNotes(s, c, g, sys, i, si, out, o, lay) {
  const m = s.measures[i], SP = L.SP;
  const top = sys.staffTops[si], clef = c.clefs[si], cf = clefFn(m, si, c, clef);   // cf(음표) = 그 박의 음자리표
  const notes = SNr(m, si), starts = g.startsSt[si];
  const { font, selSet, st } = o;
  // 둘째 줄부터 오선 위 셈여림·글자: 이 마디의 위로 뻗은 기둥·빔 끝에 닿으면 그만큼 올려요
  //  (윗줄 가사·아래 성부 가사 줄 바로 밑이면 가사에 닿지 않는 데까지만 — 모자라면 레이아웃이 그 사이를 벌려 둬요)
  let dynLiftM = 0;
  if (si > 0) dynLiftM = Math.max(0, Math.min((staffTopPos(m, si, clef, c) - 8) * SP / 2 - 19 + (ottOver(sys.ott, si, i) ? OTT_H : 0), dynLiftMax(sys, si)));
  // 임시표: 두 성부 시간 순서 · 줄 첫머리 붙임줄 음은 다시 · 친절 임시표 (accPlan)
  const accP = accPlan(s, i, si, c, lay.tied, sys.idxs[0] === i);
  const notesGeo = [];
  const full = notes.length === 1 && notes[0].rest && (notes[0].full || noteTicks(notes[0], c.cap) === c.cap);
  const ovs = OVr(m, si);
  const items = notes.map((n, ni) => ({ n, ni, t: starts[ni], ov: false })).concat(ovs.map((n, oi) => ({ n, ni: oi, t: n.t || 0, ov: true })));
  items.forEach(({ n, ni, t, ov }) => {
    let x = tickX(g, t) + 4;
    if (full && !ov) x = g.x + g.w / 2;
    const sel = selSet.has(n.id);
    const col = sel ? '#2563eb' : '#111';
    const geo = { id: n.id, x, mi: i, ni, si, page: sys.page, sysObj: sys, sel, col, n, t, staffTop: top, ov };
    if (n.rest || !n.p) {
      geo.y = top + 2 * SP; geo.pos = 4; geo.rest = true; geo.yLow = geo.yHigh = geo.y;
    } else {
      const heads = notePitches(n).map((p, k) => ({ p, k: k - 1, pos: posOf(p, cf(n)) }));
      const ap = accP.get(n.id) || [];
      heads.forEach((h, k) => {
        h.y = yOf(top, h.pos);
        if (ap[k]) { h.acc = ap[k].acc; if (ap[k].court) h.court = true; }
      });
      heads.sort((a, b) => a.pos - b.pos);
      geo.heads = heads;
      geo.pos = posOf(n.p, cf(n)); geo.y = yOf(top, geo.pos);
      geo.minPos = heads[0].pos; geo.maxPos = heads[heads.length - 1].pos;
      geo.yLow = heads[0].y; geo.yHigh = heads[heads.length - 1].y;
      geo.midPos = (geo.minPos + geo.maxPos) / 2;
    }
    notesGeo.push(geo);
    lay.notes[n.id] = geo;
  });
  // ── 두 성부 (멜로디 + 화음 성부) ──
  // 화음 성부 음이 멜로디 음과 같은 박·같은 길이면 한 기둥 화음으로 합쳐 그려요
  //  단, 멜로디와 같은 음(1도)이거나 2도로 붙어 있으면 합치지 않아요 → 멜로디 기둥 위 · 화음 기둥 아래로 따로
  //  (합치면 같은 음은 머리 하나로 사라지고 2도는 한 기둥에 붙어서, 화음 부르는 사람이 자기 음을 못 찾아요)
  //  한 음이라도 따로 그려야 하면 그 마디(그 줄)의 화음 음은 모두 따로 (찬송가처럼 화음 기둥은 모두 아래로 · 섞이지 않게)
  const near = (o, q) => o.heads.some(a => q.heads.some(b => Math.abs(a.pos - b.pos) <= 1));
  const mateOf = o => notesGeo.find(q => !q.ov && !q.rest && q.t === o.t && noteTicks(q.n, c.cap) === noteTicks(o.n, c.cap) && !q.n.ph && !o.n.ph);
  const ovGeos = notesGeo.filter(o => o.ov);
  const allMerge = ovGeos.every(o => { if (o.rest) return false; const mg = mateOf(o); return mg && !near(o, mg); });
  if (allMerge) ovGeos.forEach(o => {
    const mg = mateOf(o);
    o.merged = true; o.mainGeo = mg; o.x = mg.x;
    o.heads.forEach(h => mg.heads.push(Object.assign({}, h, { ovId: o.id })));
    mg.heads.sort((p, q) => p.pos - q.pos);
    mg.minPos = mg.heads[0].pos; mg.maxPos = mg.heads[mg.heads.length - 1].pos;
    mg.yLow = mg.heads[0].y; mg.yHigh = mg.heads[mg.heads.length - 1].y; mg.midPos = (mg.minPos + mg.maxPos) / 2;
  });
  // 리듬이 다른 화음 성부가 있으면 두 성부로 (표기법: 성부 방향이 음높이 규칙보다 먼저)
  //  위 성부 기둥은 모두 위 · 아래 성부 기둥은 모두 아래 → 두 기둥이 서로 지나가지 않고 가운데가 비어요
  //  보통은 멜로디가 위 성부지만, 화음 성부가 멜로디보다 높게 얹혀 있으면 화음 성부가 위 성부예요
  const sep = notesGeo.filter(o => o.ov && !o.rest && !o.merged);
  const VL = (sep.length || notesGeo.some(o => o.ov && o.rest)) ? voiceLayout(m, si, clef, c) : null;
  const ovUp = !!(VL && VL.ovUp);
  const isUpperV = gg => gg.ov ? ovUp : !ovUp;       // 이 음(쉼표)이 위 성부인가
  // 화음 성부 쉼표만 있어도 두 성부로 (쉼표는 아래 성부 쪽, 멜로디 기둥은 위)
  if (VL) {
    notesGeo.forEach(q => { if (!q.rest) q.forceUp = isUpperV(q); q.upperV = isUpperV(q); });
    // 같은 박에서 머리가 붙으면(2도·같은 음) 아래 성부(아래 기둥)를 오른쪽으로 (Gould: 2도로 붙은 두 성부는 아래 성부를 오른쪽에)
    //  같은 음 · 같은 길이 = 머리 하나를 같이 쓰고 기둥만 위·아래 둘 (찬송가처럼)
    //  멜로디가 오른쪽으로 비키면 가사는 원래 자리(lx)에 그대로 둬요
    sep.forEach(o => {
      const mg = notesGeo.find(q => !q.ov && !q.rest && q.t === o.t);
      if (!mg) return;
      const second = mg.heads.some(h => o.heads.some(q => Math.abs(h.pos - q.pos) === 1));
      const unison = mg.heads.some(h => o.heads.some(q => h.pos === q.pos));
      const sameHead = noteTicks(mg.n, c.cap) === noteTicks(o.n, c.cap) && !!mg.n.dots === !!o.n.dots;
      // 오른쪽으로 비키는 아래 성부(아래 기둥) 안에 2도가 있으면 그 머리는 기둥 왼쪽으로 가요 → 그만큼(10.6) 더 비켜야 위 성부 머리와 안 겹쳐요
      const inner2 = gg => gg.heads.some((h, q) => q && Math.abs(h.pos - gg.heads[q - 1].pos) === 1) ? 10.6 : 0;
      if (second || (unison && !sameHead)) { if (ovUp) { mg.lx = mg.x; mg.x += 11 + inner2(mg); } else o.x += 11 + inner2(o); }
      else if (unison && sameHead && o.heads.length === mg.heads.length && o.heads.every(h => mg.heads.some(q => q.pos === h.pos))) o.sharedHead = mg.sharedHead = true;   // 머리 하나를 같이 써요 (점도 하나)
    });
    // 두 성부가 같은 박에 임시표를 달면 같이 자리를 나눠요 (따로 그리면 같은 자리에 겹쳐요)
    sep.forEach(o => {
      const mg = notesGeo.find(q => !q.ov && !q.rest && q.t === o.t);
      if (!mg || !mg.heads || !o.heads || !o.heads.some(h => h.acc !== undefined)) return;
      const all = mg.heads.concat(o.heads).filter(h => h.acc !== undefined).sort((a, b) => b.pos - a.pos);
      const cols = [];
      all.forEach(h => { let ci = 0; while (cols[ci] !== undefined && cols[ci] - h.pos < 6) ci++; cols[ci] = h.pos; h.accCol = ci; });
      mg.accX = o.accX = Math.min(mg.x, o.x);
    });
  }
  // 빔 묶기 (성부마다 따로: 멜로디끼리, 화음 성부끼리 · 박 단위 + 8분만 꽉 찬 박은 반 마디/마디로 — beamGroupsOf)
  const groups = [];
  const beamVoice = list => { beamGroupsOf(list, c).forEach(gr => groups.push(gr)); };
  beamVoice(notesGeo.filter(gg => !gg.ov));
  beamVoice(notesGeo.filter(gg => gg.ov && !gg.merged).sort((p, q) => p.t - q.t));
  groups.forEach(gr => gr.forEach(gg => gg.beam = gr));

  const ledger = (x0, x1, pos) => {
    let o2 = '';
    for (let p = -2; p >= pos; p -= 2) o2 += `<line x1="${f1(x0)}" y1="${f1(yOf(top, p))}" x2="${f1(x1)}" y2="${f1(yOf(top, p))}" stroke="#222" stroke-width="1.1"/>`;
    for (let p = 10; p <= pos; p += 2) o2 += `<line x1="${f1(x0)}" y1="${f1(yOf(top, p))}" x2="${f1(x1)}" y2="${f1(yOf(top, p))}" stroke="#222" stroke-width="1.1"/>`;
    return o2;
  };

  // 개별 음표 그리기
  notesGeo.forEach(gg => {
    if (gg.merged) return;          // 멜로디 화음 안에 같이 그려져요
    const n = gg.n, col = gg.col;
    const headCol = (k, h) => (h && h.ovId) ? (selSet.has(h.ovId) ? '#2563eb' : (gg.sel ? '#111' : '#111'))
      : (st.head && st.head.id === n.id) ? (k === st.head.k ? '#2563eb' : '#111') : col;
    let o2 = `<g data-id="${n.id}" class="note${gg.sel ? ' sel' : ''}">`;
    if (gg.rest && n.ph) {
      o2 += `<circle cx="${f1(gg.x)}" cy="${f1(top + 2 * SP)}" r="2.6" fill="${col}"/>`;
    } else if (gg.rest) {
      // 두 성부일 때 (표기법: 위 성부 쉼표는 위쪽 · 아래 성부 쉼표는 아래쪽)
      //  위 성부 쉼표가 같은 때 울리는 아래 성부 음과 겹치면 겹치지 않는 높이까지 올리고,
      //  아래 성부 쉼표는 같은 때 울리는 위 성부 음 아래로 내려요
      let dy = 0;
      const d = noteTicks(n, c.cap);
      const others = notesGeo.filter(q => !!q.ov !== !!gg.ov && !q.rest && q.heads && q.t < gg.t + d && q.t + noteTicks(q.n, c.cap) > gg.t);
      if (VL && isUpperV(gg) && (gg.ov || sep.length)) {
        const hi = Math.max(-99, ...others.map(q => q.maxPos));
        const low = { w: 6, h: 4, q: 1, e: 2, s: 0, t: 0 }[n.full ? 'w' : n.dur];
        if (hi > -99 && hi + 2 > low) dy = Math.ceil((hi + 2 - low) / 2) * SP;
      } else if (VL && !isUpperV(gg)) {
        const lo = Math.min(99, ...others.map(q => q.minPos));
        const high = { w: 7, h: 5, q: 7, e: 6, s: 6, t: 8 }[n.full ? 'w' : n.dur];
        if (lo < 99 && high + 2 > lo) dy = -Math.ceil((high + 2 - lo) / 2) * SP;
      }
      gg.restDy = dy;
      // 쉼표도 박이 보이게 (표기법): 4/4 의 2~3박 2분쉼표 → 4분쉼표 둘 · 3/4 에는 2분쉼표를 안 써요 → 4분쉼표 둘
      //  홑박자의 점4분쉼표 → 박 위치에 맞춰 4분 + 8분 (또는 8분 + 4분) — 데이터(길이)는 그대로, 그림만 나눠요
      const rd = n.full ? 'w' : n.dur;
      let parts = null;
      if (!n.full && !n.tri && !isCompound(c) && c.den === 4) {
        if (rd === 'h' && !n.dots && (c.num === 3 || (c.num === 4 && gg.t % 96 === 48))) parts = [['q', 0], ['q', 48]];
        else if (rd === 'q' && n.dots) parts = gg.t % 48 === 0 ? [['q', 0], ['e', 48]] : [['e', 0], ['q', 24]];
      }
      if (parts) parts.forEach(([pd, off]) => { o2 += svgRest(pd, off ? tickX(g, gg.t + off) + 4 : gg.x, top - dy, col); });
      else {
        o2 += svgRest(rd, gg.x, top - dy, col);
        if (n.dots && !n.full) o2 += `<circle cx="${f1(gg.x + 9)}" cy="${f1(top - dy + 1.5 * SP)}" r="1.7" fill="${col}"/>`;
      }
    } else {
      const x = gg.x;
      // 기둥 방향
      let up;
      // 두 성부 = 성부 방향 · 빔 묶음 = 묶음 전체 머리로 · 화음·한 음 = 가운데 줄에서 가장 먼 음 (같으면 다수결)
      if (gg.forceUp !== undefined) up = gg.forceUp;
      else if (gg.beam) up = stemUpFor([].concat(...gg.beam.map(b => b.heads.map(h => h.pos))));
      else up = stemUpFor(gg.heads.map(h => h.pos));
      if (n.ph || n.dur === 'w') up = false;
      gg.stemUp = (n.ph || n.dur === 'w') ? false : up;
      // 2도 화음: 머리를 기둥 반대편으로
      const hs = gg.heads;
      hs.forEach(h => h.shift = 0);
      if (up) { for (let q = 1; q < hs.length; q++) if (hs[q].pos - hs[q - 1].pos === 1 && !hs[q - 1].shift) hs[q].shift = 1; }
      else { for (let q = hs.length - 2; q >= 0; q--) if (hs[q + 1].pos - hs[q].pos === 1 && !hs[q + 1].shift) hs[q].shift = -1; }
      const anyR = hs.some(h => h.shift > 0), anyL = hs.some(h => h.shift < 0);
      // 덧줄
      o2 += ledger(x - 9 - (anyL ? 10.6 : 0), x + 9 + (anyR ? 10.6 : 0), gg.minPos);
      if (gg.maxPos >= 10) o2 += ledger(x - 9 - (anyL ? 10.6 : 0), x + 9 + (anyR ? 10.6 : 0), gg.maxPos);
      // 점 자리 (표기법): 칸 음은 그 칸 · 줄 음은 바로 위 칸 (두 성부의 아래 성부는 아래 칸)
      //  화음은 머리마다 점 하나 · 점마다 칸 하나 (이미 찬 칸이면 반대쪽 칸 → 그다음 칸)
      if (n.dots && !n.ph) {
        const lowerV = !!VL && gg.forceUp === false && !gg.sharedHead, used = new Set();
        hs.slice().sort((a, b) => lowerV ? a.pos - b.pos : b.pos - a.pos).forEach(h => {
          const onLine = h.pos % 2 === 0;
          const pref = onLine ? (lowerV ? [h.pos - 1, h.pos + 1] : [h.pos + 1, h.pos - 1]) : [h.pos, h.pos + (lowerV ? -2 : 2), h.pos + (lowerV ? 2 : -2)];
          let sp = pref.find(q => !used.has(q));
          if (sp === undefined) { sp = pref[0]; while (used.has(sp)) sp += lowerV ? -2 : 2; }
          used.add(sp); h.dotPos = sp;
        });
      }
      // 머리
      const clap = isClap(n);
      hs.forEach(h => {
        const hx = x + h.shift * 10.6, y = h.y, hc = headCol(h.k, h);
        // 박자치기: X 머리 (2분·온음표는 X 둘레에 동그라미)
        if (clap && !n.ph) {
          o2 += `<path d="M${f1(hx - 4.6)} ${f1(y - 4)} L${f1(hx + 4.6)} ${f1(y + 4)} M${f1(hx - 4.6)} ${f1(y + 4)} L${f1(hx + 4.6)} ${f1(y - 4)}" stroke="${hc}" stroke-width="1.8" stroke-linecap="round"/>`;
          if (n.dur === 'w' || n.dur === 'h') o2 += `<circle cx="${f1(hx)}" cy="${f1(y)}" r="6.6" fill="none" stroke="${hc}" stroke-width="1.2"/>`;
        }
        else if (n.ph) o2 +=`<ellipse cx="${f1(hx)}" cy="${f1(y)}" rx="5.6" ry="3.9" transform="rotate(-22 ${f1(hx)} ${f1(y)})" fill="${hc}"/>`;
        else if (n.dur === 'w') o2 += `<ellipse cx="${f1(hx)}" cy="${f1(y)}" rx="6.4" ry="4.3" fill="none" stroke="${hc}" stroke-width="2.2"/>`;
        // 2분음표(점2분 포함) 머리는 속이 빈 테두리만 — 오선·덧줄이 머리 안을 지나가는 게 보이게 (흰색으로 메우면 줄이 끊겨 보여요)
        else if (n.dur === 'h') o2 += `<ellipse cx="${f1(hx)}" cy="${f1(y)}" rx="5.5" ry="3.7" transform="rotate(-22 ${f1(hx)} ${f1(y)})" fill="none" stroke="${hc}" stroke-width="1.7"/>`;
        else o2 += `<ellipse cx="${f1(hx)}" cy="${f1(y)}" rx="5.6" ry="3.9" transform="rotate(-22 ${f1(hx)} ${f1(y)})" fill="${hc}"/>`;
        if (n.dots && !n.ph) o2 += `<circle cx="${f1(x + 10 + (anyR ? 10.6 : 0))}" cy="${f1(yOf(top, h.dotPos))}" r="1.7" fill="${hc}"/>`;
      });
      // 임시표: 겹치면 왼쪽으로 한 칸씩
      const accs = hs.filter(h => h.acc !== undefined).sort((a, b) => b.pos - a.pos);
      const cols = [];
      accs.forEach(h => {
        let cIdx = 0;
        if (h.accCol !== undefined) cIdx = h.accCol;   // 두 성부 같이 나눈 자리
        else { while (cols[cIdx] !== undefined && cols[cIdx] - h.pos < 6) cIdx++; cols[cIdx] = h.pos; }
        h.cIdx = cIdx;
      });
      // 칸 사이: 보통 11 · 겹내림표(♭♭, 왼쪽으로 넓음)·겹올림표(𝄪)가 낀 칸은 실제 폭만큼 더 벌려요 (닿지 않게 틈 1)
      const accLx = a => a <= -2 ? 9.6 : a > 0 ? 5.6 : 3.6, accRx = a => a <= -2 ? 6 : a >= 2 ? 5.6 : a > 0 ? 5 : a < 0 ? 4.6 : 3.6;
      const colOff = [0];
      for (let q = 1; q <= Math.max(0, ...accs.map(h => h.cIdx)); q++) {
        const prev = accs.filter(h => h.cIdx === q - 1), cur = accs.filter(h => h.cIdx === q);
        const need = Math.max(0, ...prev.map(h => accLx(h.acc))) + 1.5 + Math.max(0, ...cur.map(h => accRx(h.acc)));
        colOff[q] = colOff[q - 1] + (prev.concat(cur).some(h => Math.abs(h.acc) >= 2) ? Math.max(ACC_COL, need) : ACC_COL);
      }
      accs.forEach(h => {
        o2 += svgAcc(h.acc, (gg.accX !== undefined ? gg.accX : x) - 14 - (anyL ? 10.6 : 0) - colOff[h.cIdx], h.y, headCol(h.k, h));
      });
      // 꾸밈음 (앞꾸밈음): 원래 음표(임시표 포함) 왼쪽에 작은 8분음표 · 하나면 빗금 · 여럿이면 16분 빔
      if (n.gr && n.gr.length) {
        const gs = n.gr.map((p, g) => ({ p, k: -2 - g, pos: posOf(p, cf(n)) }));
        let gx = x - 13 - (anyL ? 10.6 : 0) - (accs.length ? cols.length * 9 + 3 : 0);
        // 뒤 꾸밈음부터 왼쪽으로 놓아요
        const xs = [];
        for (let g = gs.length - 1; g >= 0; g--) {
          const gh = gs[g];
          const expect = keyAlter(ctxKey(c, si), mod(gh.p.d, 7));
          gh.acc = gh.p.a !== expect ? gh.p.a : undefined;
          xs[g] = gx; gx -= 9 + (gh.acc !== undefined ? 7 : 0);
        }
        const stemTop = Math.min(...gs.map(gh => yOf(top, gh.pos))) - 17;
        gg.graceHeads = [];
        gs.forEach((gh, g) => {
          const hx = xs[g], y = yOf(top, gh.pos), hc = (st.head && st.head.id === n.id && st.head.k === gh.k) ? '#2563eb' : col;
          gg.graceHeads.push({ x: hx, y, k: gh.k });
          // 덧줄 (짧게)
          for (let p = -2; p >= gh.pos; p -= 2) o2 += `<line x1="${f1(hx - 6)}" y1="${f1(yOf(top, p))}" x2="${f1(hx + 6)}" y2="${f1(yOf(top, p))}" stroke="#222" stroke-width="1"/>`;
          for (let p = 10; p <= gh.pos; p += 2) o2 += `<line x1="${f1(hx - 6)}" y1="${f1(yOf(top, p))}" x2="${f1(hx + 6)}" y2="${f1(yOf(top, p))}" stroke="#222" stroke-width="1"/>`;
          o2 += `<ellipse cx="${f1(hx)}" cy="${f1(y)}" rx="3.9" ry="2.8" transform="rotate(-22 ${f1(hx)} ${f1(y)})" fill="${hc}"/>`;
          if (gh.acc !== undefined) o2 += `<g transform="translate(${f1(hx - 8)} ${f1(y)}) scale(.68) translate(${f1(-(hx - 8))} ${f1(-y)})">${svgAcc(gh.acc, hx - 8, y, hc)}</g>`;
          const sx = hx + 3.6, sTop = gs.length > 1 ? stemTop : y - 17;
          o2 += `<line x1="${f1(sx)}" y1="${f1(y)}" x2="${f1(sx)}" y2="${f1(sTop)}" stroke="${col}" stroke-width="1"/>`;
          if (gs.length === 1) {
            o2 += `<g transform="translate(${f1(sx)} ${f1(sTop)}) scale(.62) translate(${f1(-sx)} ${f1(-sTop)})">${svgFlag(sx, sTop, true, col, 1)}</g>`;
            o2 += `<line x1="${f1(sx - 4)}" y1="${f1(sTop + 11)}" x2="${f1(sx + 5)}" y2="${f1(sTop + 4)}" stroke="${col}" stroke-width="1.1"/>`;   // 빗금
          }
        });
        if (gs.length > 1) {
          const xa = xs[0] + 3.6, xb = xs[gs.length - 1] + 3.6;
          o2 += `<rect x="${f1(xa)}" y="${f1(stemTop)}" width="${f1(xb - xa)}" height="2.6" fill="${col}"/><rect x="${f1(xa)}" y="${f1(stemTop + 4.6)}" width="${f1(xb - xa)}" height="2.6" fill="${col}"/>`;
        }
        // 꾸밈음에서 원래 음으로 작은 이음줄
        const g0 = gs[gs.length - 1], gy = yOf(top, g0.pos);
        const ya = Math.max(gy, gg.yLow) + 5, xa = xs[gs.length - 1] + 1, xb = x - 4;
        if (xb > xa + 2) o2 += `<path d="M${f1(xa)} ${f1(ya)} Q${f1((xa + xb) / 2)} ${f1(ya + 5)} ${f1(xb)} ${f1(ya)}" fill="none" stroke="${col}" stroke-width="1"/>`;
      }
      // 기둥 · 꼬리
      if (!n.ph && n.dur !== 'w' && !gg.beam) {
        const sx = up ? x + 5.1 : x - 5.1;
        const sl = stemP(n) / 2 * SP, ey = up ? Math.min(gg.yHigh - sl, yOf(top, 4)) : Math.max(gg.yLow + sl, yOf(top, 4));
        o2 += `<line x1="${f1(sx)}" y1="${f1(up ? gg.yLow : gg.yHigh)}" x2="${f1(sx)}" y2="${f1(ey)}" stroke="${col}" stroke-width="1.2"/>`;
        gg.stemEnd = ey;
        if (flagN(n)) o2 += svgFlag(sx, ey, up, col, flagN(n));
      }
      // 꾸밈
      //  자리 = artPlace (머리 쪽 · 스타카토·테누토는 칸 가운데 · 나머지는 오선 밖 · 마르카토는 오선 위 · 두 성부면 성부 쪽)
      const placed = artPlace(artMarks(n), gg.minPos, gg.maxPos, gg.stemUp, !!VL);
      gg.artLow = null; gg.artHigh = null;
      artMarks(n).forEach((a, ai) => {
        const pl = placed.find(q => q.a === a);
        const yy = a === 'fermata' ? Math.min(top, gg.yHigh) - 10 - ai * 8 : yOf(top, pl.p);
        if (a !== 'fermata') { if (pl.p < gg.minPos) gg.artLow = Math.max(gg.artLow === null ? -1e9 : gg.artLow, yy + 4); else gg.artHigh = Math.min(gg.artHigh === null ? 1e9 : gg.artHigh, yy - 4); }
        if (a === 'staccato') o2 += `<circle cx="${f1(x)}" cy="${f1(yy)}" r="1.7" fill="${col}"/>`;
        else if (a === 'tenuto') o2 += `<line x1="${f1(x - 5)}" y1="${f1(yy)}" x2="${f1(x + 5)}" y2="${f1(yy)}" stroke="${col}" stroke-width="1.6"/>`;
        else if (a === 'accent') o2 += `<path d="M${f1(x - 5)} ${f1(yy - 3.5)} L${f1(x + 5)} ${f1(yy)} L${f1(x - 5)} ${f1(yy + 3.5)}" fill="none" stroke="${col}" stroke-width="1.3"/>`;
        else if (a === 'marcato') o2 += `<path d="M${f1(x - 4.5)} ${f1(yy + 3)} L${f1(x)} ${f1(yy - 5)} L${f1(x + 4.5)} ${f1(yy + 3)}" fill="none" stroke="${col}" stroke-width="1.8"/>`;
        else if (a === 'fermata') o2 += `<path d="M${f1(x - 8)} ${f1(yy)} A8 7 0 0 1 ${f1(x + 8)} ${f1(yy)}" fill="none" stroke="${col}" stroke-width="1.5"/><circle cx="${f1(x)}" cy="${f1(yy - 2)}" r="1.6" fill="${col}"/>`;
      });
    }
    // 맨 윗줄: 코드가 있으면 코드 위에 · 앞 글자와 겹치면 한 줄씩 더 위로 (레이아웃에서 정한 줄)
    const rowDy = si === 0 ? (sys.chordDy || 0) + (sys.hasChords ? 18 : 0) + 16 * ((sys.expRow && sys.expRow[n.id]) || 0) : dynLiftM;
    // 셈여림 자리 (표기법): 성악 보표 = 위 · 기악 보표·피아노 위 보표 = 아래(계이름 밑, 한 줄에 나란히)
    const dynB = !!(sys.dynBelow && sys.dynBelow[si]);
    if (n.dyn) {
      const dy0 = dynB ? dynBelowY(sys, si) : top - 26 - rowDy;
      o2 += svgDyn(n.dyn, gg.x - 6, dy0, col);
      gg.dynBox = { page: sys.page, x0: gg.x - 10, x1: gg.x - 2 + dynW(n.dyn), y0: dy0 - 15, y1: dy0 + 5 };   // 셈여림 글자 누르기 (고치기·지우기)
      if (st.selDyn === n.id) o2 += `<rect x="${f1(gg.x - 9)}" y="${f1(dy0 - 14)}" width="${f1(dynW(n.dyn) + 6)}" height="18" rx="3" fill="none" stroke="#2563eb" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }
    if (n.text) {
      const tx = gg.x - 6 + (n.dyn && !dynB ? dynW(n.dyn) + 6 : 0), ty = top - 26 - rowDy, tw = n.text.length * 6.6;
      o2 += `<text x="${f1(tx)}" y="${f1(ty)}" font-family="${font}" font-style="italic" font-size="14" fill="${col}">${esc(n.text)}</text>`;
      gg.txtBox = { page: sys.page, x0: tx - 3, x1: tx + tw + 3, y0: ty - 15, y1: ty + 5 };   // 빠르기·표현 글자 누르기 (고치기·지우기)
      if (st.selTxt === n.id) o2 += `<rect x="${f1(tx - 3)}" y="${f1(ty - 14)}" width="${f1(tw + 6)}" height="18" rx="3" fill="none" stroke="#2563eb" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }
    o2 += '</g>';
    out.push(o2);
  });

  // 빔 그리기
  groups.forEach(gr => {
    const up = gr[0].stemUp;
    const col = gr.some(x => x.sel) ? '#2563eb' : '#111';
    const sx = gr.map(gg => up ? gg.x + 5.1 : gg.x - 5.1);
    const sl = grpStemP(gr) / 2 * SP, nat = gr.map(gg => up ? gg.yHigh - sl : gg.yLow + sl);
    const x1 = sx[0], x2 = sx[sx.length - 1];
    // 기울기 (표기법): 첫 음 → 끝 음 방향 · 최대 1칸 · 덧줄 밖 음(첫째 덧줄 너머)이 있으면 1/2칸까지 · 첫·끝 음이 같으면 수평
    let dy = nat[nat.length - 1] - nat[0];
    const far = gr.some(gg => gg.minPos < -2 || gg.maxPos > 10);
    const maxDy = far ? SP / 2 : SP;
    dy = Math.max(-maxDy, Math.min(maxDy, dy));
    const slope = (x2 - x1) ? dy / (x2 - x1) : 0;
    let b0 = up ? Math.min(...nat.map((v, q) => v - slope * (sx[q] - x1))) : Math.max(...nat.map((v, q) => v - slope * (sx[q] - x1)));
    const midY = yOf(top, 4);
    if (up && b0 > midY) b0 = midY; if (!up && b0 < midY) b0 = midY;
    const by = xx => b0 + slope * (xx - x1);
    let o3 = '';
    gr.forEach((gg, q) => { o3 += `<line x1="${f1(sx[q])}" y1="${f1(up ? gg.yLow : gg.yHigh)}" x2="${f1(sx[q])}" y2="${f1(by(sx[q]))}" stroke="${gg.col}" stroke-width="1.2"/>`; gg.stemEnd = by(sx[q]); });
    const th = 4.6, dir = up ? 1 : -1;
    const beamPoly = (xa, xb, off) => `<polygon points="${f1(xa)},${f1(by(xa) + off * dir)} ${f1(xb)},${f1(by(xb) + off * dir)} ${f1(xb)},${f1(by(xb) + (off + th) * dir)} ${f1(xa)},${f1(by(xa) + (off + th) * dir)}" fill="${col}"/>`;
    o3 += beamPoly(x1 - 0.6, x2 + 0.6, 0);
    // 2차 빔: 빔 두께 0.5칸 + 사이 1/4칸 (표기법)
    // 2번째(16분) · 3번째(32분) 빔: 이웃도 그 빔을 가지면 잇고, 혼자면 짧은 토막
    //  (토막은 안쪽으로 · 양쪽에 이웃이 있으면 같은 반 박에 있는 쪽으로 — 8분 + 32분 옆 16분처럼)
    for (let lv = 2; lv <= 3; lv++) {
      const off2 = (lv - 1) * (th + SP / 4), has = x => !!x && flagN(x.n) >= lv;
      gr.forEach((gg, q) => {
        if (!has(gg)) return;
        const prev = gr[q - 1], next = gr[q + 1];
        if (has(next)) o3 += beamPoly(sx[q] - 0.6, sx[q + 1] + 0.6, off2);
        else if (!has(prev)) {
          if (lv === 3 && prev && next ? Math.floor(gg.t / 12) === Math.floor(next.t / 12) : next) o3 += beamPoly(sx[q], sx[q] + 9, off2); else o3 += beamPoly(sx[q] - 9, sx[q], off2);
        }
      });
    }
    out.push(o3);
  });
  // 계이름 (켠 줄만): 오선 아래에, 화음이면 높은 음부터 아래로 쌓아요
  if (sys.solH && sys.solH[si]) {
    const style = (s.solfa && s.solfa.style) || 'ko';
    const solFont = (o.font || 'sans-serif');
    const bot = top + 4 * SP;
    // 음표마다 가장 아래 끝(머리·덧줄·아래로 내린 기둥·빔) 밑에 적어요 · 빔으로 묶인 음표는 같은 높이로
    const lowOf = gg => {
      let y = Math.max(bot, gg.yLow + 5);
      if (gg.stemUp === false && gg.stemEnd !== undefined) y = Math.max(y, gg.stemEnd + (flagN(gg.n) > 1 ? 9 : 5));
      // 아래 기둥 셋잇단의 "3"·괄호 (기둥 끝 아래 16 = 글자 밑줄) 밑으로
      if (gg.n.tri && gg.stemUp === false && !gg.ov) y = Math.max(y, Math.max(gg.yLow, gg.stemEnd !== undefined ? gg.stemEnd : gg.yLow) + 18);
      // 머리 아래 꾸밈(스타카토·테누토·악센트)과 겹치지 않게 그 밑으로
      if (gg.artLow !== null && gg.artLow !== undefined) y = Math.max(y, gg.artLow + 1);
      // ♯·♮ 아래 끝(머리보다 7 더 아래)도 피해서
      (gg.heads || []).forEach(h => { if (h.acc !== undefined && h.acc >= 0) y = Math.max(y, h.y + 13); });
      return y;
    };
    // 한 마디 안에서는 같은 높이에 적어요 → 옆 음표의 아래 기둥·꼬리·꾸밈과 부딪치지 않아요
    let rowLow = bot;
    notesGeo.forEach(gg => { if (!gg.rest && !gg.merged && gg.heads) rowLow = Math.max(rowLow, lowOf(gg)); });
    // 같은 박에 시작하는 음(멜로디 + 리듬이 다른 화음 성부)은 한 덩어리로 높은 음부터 아래로 쌓아요
    const byT = new Map();
    notesGeo.forEach(gg => {
      if (gg.rest || gg.merged || !gg.heads) return;
      if (!byT.has(gg.t)) byT.set(gg.t, []);
      gg.heads.forEach(h => byT.get(gg.t).push({ gg, h }));
    });
    const y0 = rowLow + 13;
    byT.forEach(list => {
      list.sort((a, b) => b.h.pos - a.h.pos || (a.gg.ov ? 1 : 0) - (b.gg.ov ? 1 : 0));
      const x = Math.min(...list.map(it => it.gg.x));
      list.forEach(({ gg, h }, k) => {
        const sel = h.ovId ? selSet.has(h.ovId) : gg.sel;
        out.push(`<text class="sol" x="${f1(x)}" y="${f1(y0 + k * 14)}" text-anchor="middle" font-family="${solFont}" font-size="12.5" fill="${sel ? '#2563eb' : '#334155'}">${esc(solfaName(h.p, style))}</text>`);
      });
      // 꾸밈음 계이름: 첫 줄 계이름 바로 왼쪽에 작은 글씨로 (꾸밈음 순서대로 이어서)
      const gm = list.find(it => !it.gg.ov && it.gg.n.gr && it.gg.n.gr.length);
      if (gm) {
        const gTxt = graceSolfa(gm.gg.n, style);
        const mainW = textW(solfaName(list[0].h.p, style), 12.5);
        const sel = gm.gg.sel || (st.head && st.head.id === gm.gg.n.id && st.head.k <= -2);
        out.push(`<text class="sol sol-gr" x="${f1(x - mainW / 2 - 1.5)}" y="${f1(y0 - 1)}" text-anchor="end" font-family="${solFont}" font-size="${SOL_GR_SIZE}" fill="${sel ? '#2563eb' : '#64748b'}">${esc(gTxt)}</text>`);
      }
    });
  }
  // 합쳐 그린 화음 성부 음은 멜로디 음의 기둥 정보를 그대로 (이음줄 위치용)
  notesGeo.forEach(o => { if (o.merged) { o.stemUp = o.mainGeo.stemUp; o.stemEnd = o.mainGeo.stemEnd; o.yHigh = o.mainGeo.yHigh; o.yLow = o.mainGeo.yLow; } });
  // 셋잇단 표시
  let tri = [];
  const flushTri = () => {
    if (!tri.length) return;
    const xa = tri[0].x, xb = tri[tri.length - 1].x;
    const upT = tri[0].stemUp !== false;
    const yy = upT ? Math.min(...tri.map(gg => Math.min(gg.yHigh, gg.stemEnd !== undefined ? gg.stemEnd : gg.yHigh))) - 8
      : Math.max(...tri.map(gg => Math.max(gg.yLow, gg.stemEnd || gg.yLow))) + 16;
    const cx = (xa + xb) / 2 + (upT ? 3 : -3);
    // 셋잇단 괄호: ⌐― 3 ―¬ (양 끝은 음표 쪽으로 꺾어요)
    const x1 = xa - 5 + (upT ? 2 : 0), x2 = xb + 5 + (upT ? 1 : 0), by = yy - 4, hook = upT ? 5 : -5;
    out.push(`<path d="M${f1(x1)} ${f1(by + hook)} V${f1(by)} H${f1(cx - 7)} M${f1(cx + 7)} ${f1(by)} H${f1(x2)} V${f1(by + hook)}" fill="none" stroke="#111" stroke-width="1"/>`);
    out.push(`<text x="${f1(cx)}" y="${f1(yy)}" text-anchor="middle" font-family="'Times New Roman',serif" font-style="italic" font-weight="700" font-size="12" fill="#111">3</text>`);
    tri = [];
  };
  let triAcc = 0, triSpan = 0;
  notesGeo.filter(gg => !gg.ov).forEach(gg => {
    if (!gg.n.tri) { flushTri(); triAcc = 0; return; }
    if (!tri.length) { triSpan = DUR_T[gg.n.dur] * 2; triAcc = 0; }
    tri.push(gg); triAcc += noteTicks(gg.n, c.cap);
    if (triAcc >= triSpan) { flushTri(); triAcc = 0; }
  });
  flushTri();
  return notesGeo;
}
