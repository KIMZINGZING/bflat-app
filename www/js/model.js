'use strict';
/* ===== BFlat Studio — 데이터 모델 ===== */
const TPQ = 48;                                   // 4분음표 = 48틱 (셋잇단 16분까지 정수)
const DUR_T = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6 };   // t = 32분음표
const DUR_KO = { w: '온음표', h: '2분음표', q: '4분음표', e: '8분음표', s: '16분음표', t: '32분음표' };
const DUR_ORDER = ['w', 'h', 'q', 'e', 's', 't'];   // 긴 것부터 (단추 차례)
/** 꼬리(빔) 수: 8분 1 · 16분 2 · 32분 3 · 그 밖 0 */
function flagN(n) { return { e: 1, s: 2, t: 3 }[n.dur] || 0; }
const NUMKEY_DUR = { '5': 't', '3': 's', '`': 'e', '1': 'q', '2': 'h', '4': 'w' };
/** 빠르기말 (BPM 범위가 겹치면 위에서부터 먼저 맞는 것) */
const TEMPO_TERMS = [
  ['Larghissimo', 0, 24], ['Grave', 25, 45], ['Largo', 40, 60], ['Lento', 45, 60], ['Larghetto', 60, 66],
  ['Adagio', 66, 76], ['Adagietto', 72, 76], ['Andante', 76, 108], ['Andantino', 80, 108], ['Andante moderato', 92, 98],
  ['Moderato', 108, 120], ['Allegretto', 112, 120], ['Allegro moderato', 116, 120], ['Allegro', 120, 156],
  ['Vivace', 156, 176], ['Vivacissimo', 172, 176], ['Presto', 168, 200], ['Prestissimo', 200, 9999]];
function tempoTerm(bpm) {
  bpm = +bpm;
  if (!bpm) return '';
  const t = TEMPO_TERMS.find(([, lo, hi]) => bpm >= lo && bpm <= hi);
  return t ? t[0] : '';
}
function tempoRangeText(t) { return t[1] === 0 ? `${t[2]} 이하` : t[2] >= 9999 ? `${t[1]} 이상` : `${t[1]}~${t[2]}`; }
const STEPS = 'CDEFGAB';
const STEP_SEMI = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
const KEY_NAMES = { '-7': 'C♭ / a♭m', '-6': 'G♭ / e♭m', '-5': 'D♭ / b♭m', '-4': 'A♭ / fm', '-3': 'E♭ / cm', '-2': 'B♭ / gm', '-1': 'F / dm', '0': 'C / am', '1': 'G / em', '2': 'D / bm', '3': 'A / f♯m', '4': 'E / c♯m', '5': 'B / g♯m', '6': 'F♯ / d♯m', '7': 'C♯ / a♯m' };
const STD_DURS = [ // 큰 것부터
  { dur: 'w', dots: 1, t: 288 }, { dur: 'w', dots: 0, t: 192 }, { dur: 'h', dots: 1, t: 144 }, { dur: 'h', dots: 0, t: 96 },
  { dur: 'q', dots: 1, t: 72 }, { dur: 'q', dots: 0, t: 48 }, { dur: 'e', dots: 1, t: 36 }, { dur: 'e', dots: 0, t: 24 }, { dur: 's', dots: 1, t: 18 }, { dur: 's', dots: 0, t: 12 }, { dur: 't', dots: 1, t: 9 }, { dur: 't', dots: 0, t: 6 }];

let _uid = 1;
function uid() { return _uid++; }
const clone = o => JSON.parse(JSON.stringify(o));

function keyAlter(fifths, step) {
  if (fifths > 0) { const i = SHARP_ORDER.indexOf(step); return i < fifths ? 1 : 0; }
  if (fifths < 0) { const i = FLAT_ORDER.indexOf(step); return i < -fifths ? -1 : 0; }
  return 0;
}
const mod = (a, n) => ((a % n) + n) % n;
function pitchMidi(p) { return 12 * (Math.floor(p.d / 7) + 1) + STEP_SEMI[mod(p.d, 7)] + p.a; }
function pitchLabel(p) { return STEPS[mod(p.d, 7)] + (p.a > 0 ? '♯' : p.a < 0 ? '♭' : '') + (Math.floor(p.d / 7)); }
/** midi 번호를 조표에 맞게 철자 */
function midiToPitch(midi, fifths, prefer) {
  const pc = mod(midi, 12);
  const cands = [];
  for (let s = 0; s < 7; s++) for (const a of [0, 1, -1]) if (mod(STEP_SEMI[s] + a, 12) === pc) cands.push({ s, a });
  let best = cands.find(c => c.a === keyAlter(fifths, c.s));
  if (!best) best = cands.find(c => c.a === 0);
  if (!best) best = cands.find(c => c.a === ((prefer || (fifths < 0 ? -1 : 1)) > 0 ? 1 : -1)) || cands[0];
  const oct = Math.floor((midi - STEP_SEMI[best.s] - best.a) / 12) - 1;
  return { d: oct * 7 + best.s, a: best.a };
}

/** 음표 위아래에 그리는 꾸밈 표시만 (박자치기 'x' 는 머리 모양이라 빼요) */
function artMarks(n) { return (n.art || []).filter(a => a !== 'x'); }
/** 박자치기 (X 머리) */
function isClap(n) { return !!n && (n.art || []).includes('x'); }
function noteTicks(n, cap) {
  if (n.full) return cap;
  let t = DUR_T[n.dur];
  if (n.dots) t *= 1.5;
  if (n.tri) t = t * 2 / 3;
  return Math.round(t);
}

/* ===== 여러 줄 악보 (오선 / 큰보표 / 3단) ===== */
const SCORE_TYPES = {
  single: { label: '오선 (한 줄)', staves: o => [{ name: '', clef: o.clef || 'treble' }] },
  grand: { label: '큰보표 (피아노)', staves: () => [{ name: '', clef: 'treble', grp: 'piano' }, { name: '', clef: 'bass', grp: 'piano' }] },
  voicePiano: { label: '피아노 + 노래 (3단)', staves: o => [{ name: o.instName || 'Voice', clef: o.clef || 'treble' }, { name: 'Piano', clef: 'treble', grp: 'piano' }, { name: '', clef: 'bass', grp: 'piano' }] },
  instPiano: { label: '피아노 + 악기 (3단)', staves: o => [{ name: o.instName || 'Instrument', clef: o.clef || 'treble' }, { name: 'Piano', clef: 'treble', grp: 'piano' }, { name: '', clef: 'bass', grp: 'piano' }] },
  // 앙상블(2~5중주): 악기마다 한 줄 · 음자리표는 악기마다 (높은음 · 낮은음 · 가온음 1~5줄) · 왼쪽 꺾쇠괄호로 묶고 마디선은 이어서
  ensemble: { label: '앙상블 (2~5중주)', staves: o => ensembleStaves(o.parts && o.parts.length ? o.parts : ENSEMBLE_PRESETS[0].parts) },
};
const ENSEMBLE_SIZES = [[2, '2중주', '듀오'], [3, '3중주', '트리오'], [4, '4중주', '콰르텟'], [5, '5중주', '퀸텟']];
/** 편성 미리 정해 둔 것 (악기 이름 · 음자리표) — 이름·음자리표는 창에서 바꿀 수 있어요 */
const ENSEMBLE_PRESETS = (() => {
  // 짧게 쓰는 악기들 · 'grand' = 큰보표(높은음 + 낮은음 두 줄: 피아노 · 하프)
  const P = (name, clef) => { const p = { name, clef: clef || 'treble' }; const tr = guessTr(name); if (tr) p.tr = tr; return p; };
  const Vn = n => P(n ? 'Violin ' + n : 'Violin'), Va = n => P(n ? 'Viola ' + n : 'Viola', 'c3'), Vc = n => P(n ? 'Cello ' + n : 'Cello', 'bass');
  const Cb = P('Contrabass', 'bass'), Pno = P('Piano', 'grand'), Hp = P('Harp', 'grand'), Gtr = P('Guitar');
  const Fl = P('Flute'), Ob = P('Oboe'), Cl = P('Clarinet in B♭'), Bsn = P('Bassoon', 'bass'), Hn = P('Horn in F');
  const Tpt = n => P(n ? 'Trumpet in B♭ ' + n : 'Trumpet in B♭'), Tbn = P('Trombone', 'bass'), Tba = P('Tuba', 'bass');
  const SQ = [Vn(1), Vn(2), Va(), Vc()];
  const L = [
    // 2중주
    ['클라리넷 2중주', [P('Clarinet in B♭ 1'), P('Clarinet in B♭ 2')]],
    ['플루트 2중주', [P('Flute 1'), P('Flute 2')]],
    ['바이올린 2중주', [Vn(1), Vn(2)]],
    ['바이올린 + 비올라', [Vn(), Va()]],
    ['바이올린 + 첼로', [Vn(), Vc()]],
    ['플루트 + 클라리넷', [Fl, Cl]],
    ['플루트 + 기타', [Fl, Gtr]],
    // 3중주
    ['피아노 3중주', [Vn(), Vc(), Pno]],
    ['현악 3중주', [Vn(), Va(), Vc()]],
    ['클라리넷 3중주 (첼로 · 피아노)', [Cl, Vc(), Pno]],
    ['클라리넷 + 비올라 + 피아노', [Cl, Va(), Pno]],
    ['호른 3중주', [Hn, Vn(), Pno]],
    ['바이올린 + 클라리넷 + 피아노', [Vn(), Cl, Pno]],
    ['플루트 + 첼로 + 피아노', [Fl, Vc(), Pno]],
    ['플루트 + 비올라 + 하프', [Fl, Va(), Hp]],
    ['리드 3중주', [Ob, Cl, Bsn]],
    ['목관 3중주', [Fl, Cl, Bsn]],
    ['금관 3중주', [Tpt(), Hn, Tbn]],
    ['클라리넷 3중주 (클라리넷만)', [P('Clarinet in B♭ 1'), P('Clarinet in B♭ 2'), P('Clarinet in B♭ 3')]],
    ['플루트 3중주', [P('Flute 1'), P('Flute 2'), P('Flute 3')]],
    // 4중주
    ['현악 4중주', SQ],
    ['피아노 4중주', [Vn(), Va(), Vc(), Pno]],
    ['플루트 4중주', [Fl, Vn(), Va(), Vc()]],
    ['오보에 4중주', [Ob, Vn(), Va(), Vc()]],
    ['클라리넷 4중주 (클라리넷 + 현악 3중주)', [Cl, Vn(), Va(), Vc()]],
    ['클라리넷 + 바이올린 + 첼로 + 피아노', [Cl, Vn(), Vc(), Pno]],
    ['목관 4중주', [Fl, Ob, Cl, Bsn]],
    ['금관 4중주 (트롬본)', [Tpt(1), Tpt(2), Hn, Tbn]],
    ['금관 4중주 (튜바)', [Tpt(1), Tpt(2), Hn, Tba]],
    ['색소폰 4중주', [P('Soprano Sax'), P('Alto Sax'), P('Tenor Sax'), P('Baritone Sax')]],
    ['클라리넷 4중주 (클라리넷만)', [P('Clarinet in B♭ 1'), P('Clarinet in B♭ 2'), P('Clarinet in B♭ 3'), P('Bass Clarinet')]],
    ['혼성 4부 (SATB)', [P('Soprano'), P('Alto'), P('Tenor'), P('Bass', 'bass')]],
    // 5중주
    ['피아노 5중주', [...SQ, Pno]],
    ['피아노 5중주 (콘트라베이스)', [Vn(), Va(), Vc(), Cb, Pno]],
    ['피아노와 관악 5중주', [Ob, Cl, Hn, Bsn, Pno]],
    ['현악 5중주 (비올라 2)', [Vn(1), Vn(2), Va(1), Va(2), Vc()]],
    ['현악 5중주 (첼로 2)', [Vn(1), Vn(2), Va(), Vc(1), Vc(2)]],
    ['현악 5중주 (콘트라베이스)', [...SQ, Cb]],
    ['클라리넷 5중주', [Cl, ...SQ]],
    ['호른 5중주', [Hn, Vn(), Va(1), Va(2), Vc()]],
    ['기타 5중주', [Gtr, ...SQ]],
    ['목관 5중주', [Fl, Ob, Cl, Hn, Bsn]],
    ['금관 5중주', [Tpt(1), Tpt(2), Hn, Tbn, Tba]],
  ];
  return L.map(([label, parts]) => ({ n: parts.length, label, parts: clone(parts) }));
})();
/** 앙상블 악기 → 오선들 (큰보표 악기는 두 줄: 이름은 윗줄에만, 중괄호로 묶음) */
function ensembleStaves(parts) {
  const out = [];
  parts.forEach(p => {
    if (p.clef === 'grand') { out.push({ name: p.name || '', short: p.short || shortInstName(p.name), clef: 'treble', grp: 'piano' }, { name: '', short: '', clef: 'bass', grp: 'piano' }); return; }
    const st = { name: p.name || '', short: p.short || shortInstName(p.name), clef: p.clef || 'treble', grp: 'ens' };
    if (+p.tr) st.tr = +p.tr;   // 조옮김 악기
    out.push(st);
  });
  return out;
}
/** 악기 이름으로 조옮김 짐작 (B♭ 클라리넷 = -2 · 알토 색소폰 = -9 · F 호른 = -7 …) · 모르면 0 */
function guessTr(name) {
  const t = String(name || '').toLowerCase().replace(/♭/g, 'b');
  if (/\bin\s*c\b/.test(t)) return 0;
  if (/bass\s*clarinet|베이스\s*클라리넷|tenor\s*sax|테너\s*색소폰/.test(t)) return -14;
  if (/bari(tone)?\s*sax|바리톤\s*색소폰/.test(t)) return -21;
  if (/alto\s*sax|알토\s*색소폰|alto\s*clarinet/.test(t)) return -9;
  if (/soprano\s*sax|소프라노\s*색소폰/.test(t)) return -2;
  if (/alto\s*flute|알토\s*플루트/.test(t)) return -5;
  if (/english\s*horn|cor\s*anglais|잉글리시\s*호른/.test(t)) return -7;
  if (/\bin\s*eb\b|\beb\s*clarinet|e플랫/.test(t)) return 3;
  if (/\bin\s*a\b/.test(t)) return -3;
  if (/\bin\s*f\b|^horn|^french horn|호른/.test(t)) return -7;
  if (/\bin\s*bb?\b|\bbb\s|clarinet|클라리넷|trumpet|트럼펫|cornet|코넷|flugelhorn|플루겔/.test(t)) return -2;
  if (/piccolo|피콜로|glockenspiel|글로켄/.test(t)) return 12;
  if (/guitar|^기타|contrabass|double\s*bass|콘트라베이스/.test(t)) return -12;
  return 0;
}
/** 조옮김 이름 (창에 보여 줄 짧은 이름) */
function trLabel(tr, lang) {
  const it = TRANSP_LIST.find(x => x[0] === (+tr || 0));
  const k = lang === 'en' ? 2 : lang === 'ja' ? 3 : 1;
  return it ? it[k] : `${tr > 0 ? '+' : ''}${tr}`;
}
/** 앙상블 악보의 오선들 → 악기들 (피아노 두 줄은 하나로) */
function ensembleParts(staves) {
  const parts = [];
  (staves || []).forEach((st, si) => {
    if (isPianoStaff(st)) { if (si > 0 && staves[si - 1].grp === st.grp) return; parts.push({ name: st.name || 'Piano', clef: 'grand' }); return; }
    const p = { name: st.name || '', clef: st.clef || 'treble' };
    if (+st.tr) p.tr = +st.tr;
    p.trSet = true;   // 악보에 이미 정해진 조옮김 (이름을 바꿔도 짐작으로 덮지 않아요)
    parts.push(p);
  });
  return parts;
}
function ensembleStaffN(parts) { return parts.reduce((a, p) => a + (p.clef === 'grand' ? 2 : 1), 0); }
/** 둘째 줄부터 왼쪽에 쓰는 짧은 악기 이름 (Clarinet in B♭ 1 → Cl. 1) */
const INST_SHORT = [[/^clarinet|^클라리넷/i, 'Cl.'], [/^bass clarinet/i, 'B. Cl.'], [/^flute|^플루트/i, 'Fl.'], [/^piano|^피아노/i, 'Pno.'], [/^harp|^하프/i, 'Hp.'], [/^guitar|^기타/i, 'Gtr.'], [/^piccolo/i, 'Picc.'], [/^oboe|^오보에/i, 'Ob.'], [/^bassoon|^바순/i, 'Bsn.'], [/^horn|^호른/i, 'Hn.'], [/^trumpet|^트럼펫/i, 'Tpt.'], [/^trombone|^트롬본/i, 'Tbn.'], [/^tuba|^튜바/i, 'Tba.'], [/^violin|^바이올린/i, 'Vn.'], [/^viola|^비올라/i, 'Va.'], [/^cello|^violoncello|^첼로/i, 'Vc.'], [/^contrabass|^double bass|^콘트라베이스/i, 'Cb.'], [/^soprano sax/i, 'S. Sax.'], [/^alto sax/i, 'A. Sax.'], [/^tenor sax/i, 'T. Sax.'], [/^baritone sax/i, 'Bari. Sax.'], [/^soprano/i, 'S.'], [/^alto/i, 'A.'], [/^tenor/i, 'T.'], [/^bass$|^bass\b/i, 'B.'], [/^voice|^노래/i, 'V.']];
function shortInstName(name) {
  name = (name || '').trim();
  if (!name) return '';
  const hit = INST_SHORT.find(([re]) => re.test(name));
  const num = (/\s(\d)$/.exec(name) || [])[1];
  if (hit) return hit[1] + (num ? ' ' + num : '');
  return name.length <= 6 ? name : name.slice(0, 5) + '.';
}
function isPianoStaff(st) { return !!(st && st.grp && st.grp !== 'ens'); }
function staffCount(s) { return (s.staves && s.staves.length) || 1; }
function staffClef(s, si) { return s.staves && s.staves[si] ? s.staves[si].clef : (s.clef || 'treble'); }
/* ---------- 곡 중간 음자리표 바꾸기 ----------
 * 줄의 첫 음자리표 = s.staves[si].clef · 그 뒤로 바뀌는 자리만 m.clefs = { 오선 번호: [{ t: 박(틱), clef }] }
 *  · t = 0 은 "그 마디부터" (악보에서는 앞 마디 끝, 마디선 바로 앞에 작은 음자리표) · t > 0 은 마디 중간
 *  · 없으면 예전 악보와 똑같아요 (음표의 음은 그대로고, 오선 어느 자리에 그릴지만 달라져요) */
function clefOk(cl) { return cl === 'treble' || cl === 'bass' || /^c[1-5]$/.test(cl || ''); }
function clefList(m, si) { return (m && m.clefs && m.clefs[si || 0]) || []; }
/** 그 마디·그 줄·그 박의 음자리표 (c = computeContexts 의 마디 정보) */
function clefAt(c, si, t) {
  let k = c.clefs[si];
  const ev = c.clefEv && c.clefEv[si];
  if (ev) for (const e of ev) { if (e.t > t) break; k = e.clef; }
  return k;
}
/** 그 자리 바로 앞까지의 음자리표 (이 자리에 적힌 바꿈은 빼고) */
function clefBefore(s, ctxs, mi, si, t) {
  if (t > 0) { const c = ctxs[mi]; let k = c.clefs[si]; ((c.clefEv && c.clefEv[si]) || []).forEach(e => { if (e.t < t) k = e.clef; }); return k; }
  return mi > 0 ? clefAt(ctxs[mi - 1], si, Infinity) : staffClef(s, si);
}
/** 여기부터 음자리표 바꾸기 (다음 바꿈까지) */
function setClefAt(s, mi, si, t, clef) {
  const m = s.measures[mi]; if (!m || !clefOk(clef)) return;
  if (mi === 0 && t === 0) { if (s.staves && s.staves[si]) s.staves[si].clef = clef; if (!si) s.clef = clef; tidyClefs(s); return; }
  const L = clefList(m, si).filter(e => e.t !== t); L.push({ t, clef });
  m.clefs = m.clefs || {}; m.clefs[si] = L;
  tidyClefs(s);
}
function removeClefAt(s, mi, si, t) {
  const m = s.measures[mi]; if (!m || !m.clefs) return;
  m.clefs[si] = clefList(m, si).filter(e => e.t !== t);
  tidyClefs(s);
}
/** 음자리표 바꿈 정리: 차례대로 · 이상한 것·없는 줄 것은 빼요 · 남은 게 없으면 m.clefs 도 지워요
 *  (앞과 같아진 바꿈은 남겨 두고 그리지만 않아요 → 앞에 넣었던 것을 지우면 원래 바꿈이 다시 나와요) */
function tidyClefs(s, dropSame) {
  const n = staffCount(s), cur = []; for (let si = 0; si < n; si++) cur.push(staffClef(s, si));
  s.measures.forEach((m, i) => {
    if (!m.clefs) return;
    const out = {};
    for (let si = 0; si < n; si++) {
      const L = [];
      clefList(m, si).filter(e => e && clefOk(e.clef) && e.t >= 0).sort((a, b) => a.t - b.t).forEach(e => {
        if (i === 0 && e.t === 0) { if (s.staves && s.staves[si]) s.staves[si].clef = e.clef; if (!si) s.clef = e.clef; cur[si] = e.clef; return; }
        if (dropSame && e.clef === cur[si]) return;   // 불러온 파일: 줄마다 다시 적힌 같은 음자리표는 빼요
        if (L.length && L[L.length - 1].t === e.t) L.pop();
        L.push({ t: e.t, clef: e.clef }); cur[si] = e.clef;
      });
      if (L.length) out[si] = L;
    }
    if (Object.keys(out).length) m.clefs = out; else delete m.clefs;
  });
}
/* ---------- 8va · 8vb (옥타브 기호) ----------
 * s.ottavas = [{ id, si, k, a: { m: 마디 id, t }, b: { m, t } }]
 *  k = 1 8va (한 옥타브 위로 소리) · -1 8vb (아래로) · 2 15ma · -2 15mb
 *  a = 첫 음이 시작하는 박 · b = 마지막 음이 시작하는 박 (그 음까지 들어가요)
 *  음표에는 "적힌 음"이 들어 있어요 → 소리(재생·MusicXML)에서만 12 × k 반음을 더해요 (조옮김 악기 tr 과 같은 생각) */
const OTT_NAME = { 1: '8va', '-1': '8vb', 2: '15ma', '-2': '15mb' };
/** 구간들을 마디 번호로 풀기 → [{ o, si, k, ia, ta, ib, tb }] (지워진 마디에 걸린 것은 빼요) */
function ottSpans(s) {
  if (!s.ottavas || !s.ottavas.length) return [];
  const idx = new Map(); s.measures.forEach((m, i) => idx.set(m.id, i));
  return s.ottavas.map(o => ({ o, si: o.si || 0, k: o.k, ia: idx.get(o.a.m), ta: o.a.t, ib: idx.get(o.b.m), tb: o.b.t }))
    .filter(r => r.ia !== undefined && r.ib !== undefined && (r.ia < r.ib || (r.ia === r.ib && r.ta <= r.tb)));
}
/** (마디, 오선, 박) → 소리에 더할 반음 수 (8va 안이면 12) */
function ottShiftFn(s) {
  const L = ottSpans(s);
  if (!L.length) return () => 0;
  return (mi, si, t) => {
    const r = L.find(x => x.si === si && (mi > x.ia || (mi === x.ia && t >= x.ta)) && (mi < x.ib || (mi === x.ib && t <= x.tb)));
    return r ? 12 * r.k : 0;
  };
}
/* ---------- 조옮김 악기 (B♭ 클라리넷 · E♭ 알토 색소폰 · F 호른 …) ----------
 * staff.tr = 악보에 적힌 음 → 실제 소리 반음 수 (B♭ 클라리넷 = -2 · 0/없음 = C 악기)
 * 곡 조표(s.key) = 실제 소리(콘서트) 조 · 그 줄 조표 = 곡 조표 + trKeyOff(tr) · 음표는 그 줄에 적힌 음 그대로 */
const TRANSP_LIST = [
  [0, 'C (조옮김 없음)', 'C (concert pitch)', 'C (移調なし)'],
  [-2, 'B♭ (클라리넷 · 트럼펫 · 소프라노 색소폰)', 'B♭ (clarinet · trumpet · soprano sax)', 'B♭ (クラリネット · トランペット · ソプラノサックス)'],
  [-9, 'E♭ (알토 색소폰 · 알토 클라리넷)', 'E♭ (alto sax · alto clarinet)', 'E♭ (アルトサックス)'],
  [-7, 'F (호른 · 잉글리시 호른)', 'F (horn · English horn)', 'F (ホルン · イングリッシュホルン)'],
  [-3, 'A (A 클라리넷)', 'A (A clarinet)', 'A (A管クラリネット)'],
  [3, 'E♭ (E♭ 클라리넷 · 높은 음)', 'E♭ (E♭ clarinet · sounds higher)', 'E♭ (E♭クラリネット · 高い)'],
  [-14, 'B♭ 한 옥타브 아래 (테너 색소폰 · 베이스 클라리넷)', 'B♭ + octave down (tenor sax · bass clarinet)', 'B♭ 1オクターブ下 (テナーサックス · バスクラリネット)'],
  [-21, 'E♭ 한 옥타브 아래 (바리톤 색소폰)', 'E♭ + octave down (baritone sax)', 'E♭ 1オクターブ下 (バリトンサックス)'],
  [-5, 'G (알토 플루트)', 'G (alto flute)', 'G (アルトフルート)'],
  [-12, 'C 한 옥타브 아래 (기타 · 콘트라베이스 · 테너 노래)', 'C + octave down (guitar · double bass · tenor voice)', 'C 1オクターブ下 (ギター · コントラバス)'],
  [12, 'C 한 옥타브 위 (피콜로 · 글로켄슈필)', 'C + octave up (piccolo · glockenspiel)', 'C 1オクターブ上 (ピッコロ)']];
function staffTr(s, si) { const st = s && s.staves && s.staves[si]; return (st && +st.tr) || 0; }
/** 조옮김 악기의 조표 차이 (5도 수): B♭ = +2 · E♭ = +3 · F = +1 · A = -3 · 옥타브만 다르면 0 */
function trKeyOff(tr) { let r = mod(-(tr || 0) * 7, 12); if (r > 6) r -= 12; return r; }
/** 곡 조(소리) → 그 줄에 적는 조표 (조옮김 악기면 7개를 넘지 않게 딴이름한조로) */
function writtenKey(key, tr) {
  const off = trKeyOff(tr); if (!off) return key;
  let k = key + off; while (k > 6) k -= 12; while (k < -6) k += 12; return k;
}
/** 그 마디·그 줄의 조표 (c = computeContexts 의 마디 정보) */
function ctxKey(c, si) { return c && c.keys && c.keys[si] !== undefined ? c.keys[si] : (c ? c.key : 0); }
/** 그 마디·그 줄의 음표 배열 (si=0 은 m.notes) */
function SN(m, si) {
  if (!si) return m.notes;
  if (!m.sn) m.sn = {};
  if (!m.sn[si]) m.sn[si] = [];
  return m.sn[si];
}
/** 읽기 전용 (없으면 빈 배열, 만들지 않음) */
function SNr(m, si) { return !si ? m.notes : ((m.sn && m.sn[si]) || []); }
/** 둘째 성부(길이가 다른 화음 음): 마디 안 시작 박 n.t 를 가진 음표들 */
function OV(m, si) { si = si || 0; if (!m.ov) m.ov = {}; if (!m.ov[si]) m.ov[si] = []; return m.ov[si]; }
function OVr(m, si) { return (m.ov && m.ov[si || 0]) || []; }
function measureAllNotes(m) {
  let a = m.notes.slice();
  if (m.sn) Object.keys(m.sn).forEach(k => a = a.concat(m.sn[k] || []));
  if (m.ov) Object.keys(m.ov).forEach(k => a = a.concat(m.ov[k] || []));
  return a;
}
/** 화음까지 포함한 모든 음 */
function notePitches(n) { if (!n || n.rest || !n.p) return []; return [n.p].concat(n.ps || []); }

function newMeasure() {
  return { id: uid(), notes: [], chords: [], lyrics: {}, start: '', end: '', volta: 0, marks: [], form: '', width: 0, key: null, time: null, pickup: false };
}
function newNote(dur, p, rest) {
  return { id: uid(), dur: dur || 'q', dots: 0, tri: false, rest: !!rest, full: false, p: p ? { d: p.d, a: p.a } : null, art: [], dyn: '', text: '', edited: false };
}
function newScore(o) {
  o = Object.assign({ title: '', composer: '', lyricist: '', num: 4, den: 4, mpl: 4, lines: 4, clef: 'treble', key: 0, tempo: 90, lyricLines: 1, type: 'single' }, o || {});
  const staves = (SCORE_TYPES[o.type] || SCORE_TYPES.single).staves(o);
  o.clef = staves[0].clef;
  const s = {
    type: SCORE_TYPES[o.type] ? o.type : 'single', staves,
    app: 'BFlat Studio', version: 1, title: o.title, composer: o.composer, lyricist: o.lyricist, artist: o.artist || '', hymn: o.hymn || '',
    time: { num: +o.num, den: +o.den }, key: +o.key, clef: o.clef, tempo: +o.tempo || null, tempoText: o.tempoText || '', swing: !!o.swing, lyricLines: +o.lyricLines,
    lines: [], measures: [], slurs: [], lyrRest: true, lyrSlur: true, lyrTie: true
  };
  for (let i = 0; i < o.lines; i++) { s.lines.push(+o.mpl); for (let j = 0; j < o.mpl; j++) s.measures.push(newMeasure()); }
  return s;
}
/** 불러온 악보의 id 충돌 방지 */
function fixIds(s) {
  if (!s.staves || !s.staves.length) { s.staves = [{ name: '', clef: s.clef || 'treble' }]; s.type = s.type || 'single'; }
  s.clef = s.staves[0].clef;
  let max = 0;
  s.measures.forEach(m => { max = Math.max(max, m.id || 0); measureAllNotes(m).forEach(n => max = Math.max(max, n.id || 0)); });
  (s.slurs || []).forEach(x => max = Math.max(max, x.id || 0));
  (s.hairpins || []).forEach(x => max = Math.max(max, x.id || 0));
  (s.ottavas || []).forEach(x => max = Math.max(max, x.id || 0));
  _uid = Math.max(_uid, max + 1);
  s.measures.forEach(m => {
    if (!m.id) m.id = uid();
    measureAllNotes(m).forEach(n => { if (!n.id) n.id = uid(); n.art = n.art || []; });
    m.chords = m.chords || []; m.lyrics = m.lyrics || {}; m.marks = m.marks || [];
  });
  s.slurs = (s.slurs || []).filter(x => x.a && x.b);
  s.slurs.forEach(x => { if (!x.id) x.id = uid(); });
  // 크레셴도·데크레셴도: 지워진 마디에 걸린 것은 빼요
  const mids = new Set(s.measures.map(m => m.id));
  s.hairpins = (s.hairpins || []).filter(x => x && x.a && x.b && mids.has(x.a.m) && mids.has(x.b.m));
  s.hairpins.forEach(x => { if (!x.id) x.id = uid(); });
  // 8va · 8vb 도 같아요 (없으면 칸을 만들지 않아요 → 예전 파일 그대로)
  if (s.ottavas) {
    s.ottavas = s.ottavas.filter(x => x && x.a && x.b && mids.has(x.a.m) && mids.has(x.b.m) && OTT_NAME[x.k] && (x.si || 0) < s.staves.length);
    s.ottavas.forEach(x => { if (!x.id) x.id = uid(); });
    if (!s.ottavas.length) delete s.ottavas;
  }
  if (s.measures.some(m => m.clefs)) tidyClefs(s);
  migrateLyricRests(s);
  migrateLyricSlurs(s, !!s._fromXml); delete s._fromXml;
  migrateLyricTies(s);
  // 줄 정보 보정
  let total = s.lines.reduce((a, b) => a + b, 0);
  if (total !== s.measures.length) {
    if (total < s.measures.length) s.lines.push(s.measures.length - total);
    else { while (total > s.measures.length && s.lines.length) { const d = Math.min(s.lines[s.lines.length - 1], total - s.measures.length); s.lines[s.lines.length - 1] -= d; total -= d; if (!s.lines[s.lines.length - 1]) s.lines.pop(); } }
  }
  s.lines = s.lines.filter(c => c > 0);
  if (!s.measures.length) { s.measures.push(newMeasure()); s.lines = [1]; }
  return s;
}

/** 마디마다 박자·조표·용량 계산 */
function computeContexts(s) {
  const out = [];
  let num = s.time.num, den = s.time.den, key = s.key;
  let curClef = []; for (let si = 0; si < staffCount(s); si++) curClef.push(staffClef(s, si));
  s.measures.forEach((m, i) => {
    let keyChanged = false, timeChanged = false, prevKey = key;
    if (m.time && (m.time.num !== num || m.time.den !== den || i === 0)) { num = m.time.num; den = m.time.den; timeChanged = i > 0; }
    if (m.key !== null && m.key !== undefined && m.key !== key) { key = m.key; keyChanged = i > 0; }
    const full = Math.round(num * 192 / den);
    const nSt = staffCount(s);
    const sums = [];
    for (let si = 0; si < nSt; si++) sums.push(SNr(m, si).reduce((a, n) => a + noteTicks(n, full), 0));
    const sum = Math.max(...sums);
    let cap = full;
    if (m.pickup && sums[0] > 0 && sums[0] < full) cap = sums[0];
    // 박자 자유 마디: 악보에 적힌 대로 (박자표보다 길거나 짧아도) — 마디 길이 = 가장 긴 줄
    const free = !!m.free && sum > 0;
    if (free) cap = sum;
    // 줄마다 상태: 비었음 / 맞음 / 모자람 / 넘침
    const st = sums.map((sm, si) => ({ sum: sm, status: !SNr(m, si).length ? 'empty' : free ? 'ok' : sm < cap ? 'short' : sm > cap ? 'over' : 'ok' }));
    let status = 'ok';
    if (st.every(x => x.status === 'empty')) status = 'empty';
    else if (st.some(x => x.status === 'over')) status = 'over';
    else if (st.some(x => x.status !== 'ok')) status = 'short';
    // 줄마다 조표 (조옮김 악기 줄은 곡 조와 달라요)
    const keys = [], prevKeys = [];
    for (let si = 0; si < nSt; si++) { const tr = staffTr(s, si); keys.push(writtenKey(key, tr)); prevKeys.push(writtenKey(prevKey, tr)); }
    // 재생 길이: 박자 자유 마디는 기본으로 박자표 길이(full)에 맞춰 줄이거나 늘려요 · 'stretch' = 적힌 길이대로
    const playLen = free && m.freePlay !== 'stretch' ? full : Math.max(cap, sum);
    // 줄마다 음자리표: clefs = 마디가 시작할 때(마디 첫 박의 바꿈까지) · clefEv = 마디 중간에 바뀌는 것 · clefTail = 다음 마디부터 바뀌어서 이 마디 끝에 미리 적는 것
    let clefEv = null, clefs = curClef;
    if (m.clefs) {
      clefs = curClef.slice(); let next = clefs;
      for (let si = 0; si < nSt; si++) clefList(m, si).forEach(e => {
        if (e.t === 0) { if (i > 0 && out[i - 1] && clefs[si] !== e.clef) { const p = out[i - 1]; (p.clefTail = p.clefTail || {})[si] = e.clef; } clefs[si] = e.clef; }
        else { const pv = clefEv && clefEv[si] ? clefEv[si][clefEv[si].length - 1].clef : clefs[si]; if (pv === e.clef) return; clefEv = clefEv || {}; (clefEv[si] = clefEv[si] || []).push(e); if (next === clefs) next = clefs.slice(); next[si] = e.clef; }
      });
      if (next !== clefs) for (let si = 0; si < nSt; si++) if (!clefEv[si]) next[si] = clefs[si];
      curClef = next;
    }
    out.push({ num, den, key, prevKey, keys, prevKeys, keyChanged, timeChanged, full, cap, sum, status, st, beat: 192 / den, free, playLen, clefs, clefEv, clefTail: null });
  });
  return out;
}

/** 길이 합을 표준 음표로 나누기 */
function decompose(total, compound) {
  const parts = [];
  let rem = total;
  if (compound) { while (rem >= 72) { parts.push({ dur: 'q', dots: 1, t: 72 }); rem -= 72; } }
  while (rem > 0) {
    const d = STD_DURS.find(x => x.t <= rem);
    if (!d) break;
    parts.push(Object.assign({}, d)); rem -= d.t;
  }
  return parts;
}
/** 음표 개수 고르기: total 틱을 count 개로 나눔 */
function splitFill(total, count, compound) {
  let parts = decompose(total, compound);
  if (compound && parts.length > count) parts = decompose(total, false);
  let guard = 0;
  while (parts.length < count && guard++ < 200) {
    let bi = -1, bt = 0;
    parts.forEach((p, i) => { if (p.t >= bt && p.t > 6) { bt = p.t; bi = i; } });
    if (bi < 0) break;
    const p = parts[bi];
    let a, b;
    if (p.dots) { a = { dur: p.dur, dots: 0, t: DUR_T[p.dur] }; const ht = DUR_T[p.dur] / 2; b = Object.assign({}, STD_DURS.find(x => x.t === ht)); }
    else { const ht = p.t / 2; a = Object.assign({}, STD_DURS.find(x => x.t === ht)); b = Object.assign({}, a); }
    parts.splice(bi, 1, a, b);
  }
  return parts;
}
/** 남은 박자를 쉼표로 채우기 (박 위치 정렬) */
function restsFor(start, rem) {
  const out = [];
  let cur = start, guard = 0;
  while (rem > 0 && guard++ < 64) {
    const d = STD_DURS.find(x => !x.dots && x.t <= rem && cur % x.t === 0) || STD_DURS.find(x => x.t <= rem);
    if (!d) break;
    out.push(d); cur += d.t; rem -= d.t;
  }
  return out;
}

/* ===== 가사 ===== */
const HANGUL = /[가-힣ㄱ-ㆎ]/;
/** 가사 글 → 음표마다 한 음절
 *  - 한글 한 글자 = 한 음 · [두근] = 한 음에 묶음 · _ = 한 음 건너뛰기(늘임줄)
 *  - 띄어쓰기: 한 칸은 나누기만, 두 칸부터는 더 띄운 칸 하나마다 가사 없는 음 1개 ('' 음절) · 끝에 남은 띄어쓰기는 셈하지 않아요
 *  - '-': 낱말 안에 붙은 것(hel-lo)은 나누기만, 그 밖(한글 뒤·띄운 자리·맨 앞)은 '-' 자체가 한 음절 */
function parseLyrics(text) {
  const out = [];
  if (!text) return out;
  let i = 0, buf = '';
  const flush = () => { if (buf) { out.push(buf); buf = ''; } };
  while (i < text.length) {
    const c = text[i];
    if (c === '[') { flush(); const j = text.indexOf(']', i); const g = text.slice(i + 1, j < 0 ? text.length : j); if (g) out.push(g); i = j < 0 ? text.length : j + 1; continue; }
    if (/\s/.test(c)) {
      flush();
      let j = i; while (j < text.length && /\s/.test(text[j])) j++;
      if (j < text.length) for (let k = 1; k < j - i; k++) out.push('');
      i = j; continue;
    }
    if (c === '-') { if (buf) flush(); else out.push('-'); i++; continue; }
    if (c === '_') { flush(); out.push('_'); i++; continue; }
    if (HANGUL.test(c)) { flush(); out.push(c); i++; continue; }
    buf += c; i++;
  }
  flush();
  return out;
}
/** parseLyrics 와 똑같이 나누면서 글 안의 자리도 → [{ t, a, b }] (a~b = 그 음절 글자 자리 · 가사 칸에서 고른 글자 → 음절) */
function parseLyricsPos(text) {
  const out = [];
  if (!text) return out;
  let i = 0, buf = '', b0 = 0;
  const flush = () => { if (buf) { out.push({ t: buf, a: b0, b: b0 + buf.length }); buf = ''; } };
  while (i < text.length) {
    const c = text[i];
    if (c === '[') { flush(); const j = text.indexOf(']', i); const e = j < 0 ? text.length : j; const g = text.slice(i + 1, e); if (g) out.push({ t: g, a: i, b: Math.min(text.length, e + 1) }); i = j < 0 ? text.length : j + 1; continue; }
    if (/\s/.test(c)) {
      flush();
      let j = i; while (j < text.length && /\s/.test(text[j])) j++;
      if (j < text.length) for (let k = 1; k < j - i; k++) out.push({ t: '', a: i + k, b: i + k });
      i = j; continue;
    }
    if (c === '-') { if (buf) flush(); else out.push({ t: '-', a: i, b: i + 1 }); i++; continue; }
    if (c === '_') { flush(); out.push({ t: '_', a: i, b: i + 1 }); i++; continue; }
    if (HANGUL.test(c)) { flush(); out.push({ t: c, a: i, b: i + 1 }); i++; continue; }
    if (!buf) b0 = i;
    buf += c; i++;
  }
  flush();
  return out;
}
/* ===== 가사 모양 (크기 · 굵기 · 색) =====
 *  s.lyrFont = { z, w, c }            곡 전체
 *  s.verseMeta[v].sty = { z, w, c }   그 절(후렴 줄)만
 *  m.lyrSty[v][k] = { z, w, c }       그 마디 그 절의 k번째 음절 (k = parseLyrics 순서)
 *  z = 글자 크기(px) · w = 굵기 300/400/700/900 · c = 색 '#rrggbb' · 우선순위: 음절 > 절 > 곡 전체 > 기본 */
const LYR_DEF = { z: 14, w: 400, c: '#111111' };
const LYR_Z = [10, 28];
function lyrStyleOf(s, m, v, k) {
  const o = Object.assign({}, LYR_DEF, s && s.lyrFont);
  const vm = s && s.verseMeta && s.verseMeta[v]; if (vm && vm.sty) Object.assign(o, vm.sty);
  const ms = m && m.lyrSty && m.lyrSty[v] && m.lyrSty[v][k]; if (ms) Object.assign(o, ms);
  return o;
}
/** 악보에서 가장 큰 가사 글자 (가사 줄 간격을 정해요) */
function lyrMaxZ(s) {
  let z = Math.max(LYR_DEF.z, (s.lyrFont && s.lyrFont.z) || 0);
  (s.verseMeta || []).forEach(vm => { if (vm && vm.sty && vm.sty.z) z = Math.max(z, vm.sty.z); });
  s.measures.forEach(m => { if (m.lyrSty) Object.values(m.lyrSty).forEach(row => Object.values(row || {}).forEach(o => { if (o && o.z) z = Math.max(z, o.z); })); });
  return z;
}
/** 모양 조각 정리: 빈 칸은 빼요 → 남는 게 없으면 null */
function lyrStyClean(o) {
  if (!o) return null;
  const r = {};
  if (o.z) r.z = Math.max(LYR_Z[0], Math.min(LYR_Z[1], Math.round(+o.z)));
  if (o.w) r.w = +o.w;
  if (o.c) r.c = String(o.c).toLowerCase();
  return Object.keys(r).length ? r : null;
}
/** 가사 글을 바꿀 때 음절 모양을 따라가게: 음절 수가 같으면 자리 그대로 · 다르면 같은 글자끼리 맞춰서 (LCS) */
function lyrStyRemap(m, v, oldText, newText) {
  const row = m.lyrSty && m.lyrSty[v];
  if (!row || !Object.keys(row).length) return;
  const a = parseLyrics(oldText || ''), b = parseLyrics(newText || '');
  const out = {};
  if (a.length === b.length) Object.keys(row).forEach(k => { if (+k < b.length) out[k] = row[k]; });
  else {
    const n = a.length, q = b.length, L = Array.from({ length: n + 1 }, () => new Array(q + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = q - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < n && j < q) {
      if (a[i] === b[j]) { if (row[i]) out[j] = row[i]; i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    }
  }
  if (Object.keys(out).length) m.lyrSty[v] = out; else delete m.lyrSty[v];
  if (!Object.keys(m.lyrSty).length) delete m.lyrSty;
}
/** 마디의 그 절 가사 글 바꾸기 (음절 모양도 따라가요) · 빈 글 = 지우기 */
function lyrSetText(m, v, text) {
  m.lyrics = m.lyrics || {};
  lyrStyRemap(m, v, m.lyrics[v] || '', text || '');
  if (text) m.lyrics[v] = text; else delete m.lyrics[v];
}
/* ---------- 아래 성부 가사 (합창에서 가사를 주고받는 부분) ----------
 *  m.slyr = { 오선 번호(1~): 가사 글 } · 맨 윗줄(0) 가사는 m.lyrics (절마다)
 *  쓰고 싶은 마디에만 써요 — 안 쓴 마디·줄은 악보에 안 나와요 · 그 오선 음표·쉼표 하나 = 한 음절 */
function slyrOf(m, si) { return (si > 0 && m && m.slyr && m.slyr[si]) || ''; }
function slyrSet(m, si, text) {
  if (!(si > 0)) return;
  if (text && text.trim()) { m.slyr = m.slyr || {}; m.slyr[si] = text; }
  else if (m.slyr) { delete m.slyr[si]; if (!Object.keys(m.slyr).length) delete m.slyr; }
}
/** 그 마디·그 오선에서 가사가 붙는 음표·쉼표 수 */
function slyrSlots(m, si) { return SNr(m, si).filter(n => lyrSlot(n)).length; }
/** 가사 한 음절이 붙는 자리: 첫 줄 음표(붙임줄로 이어 받은 음은 빼고) · 쉼표도 한 자리 */
//  — 음표 머리·쉼표 하나 = 가사 한 자리 (붙임줄·이음줄로 이어진 음도 따로 셉니다 · 이어진 음에는 '-' 를 써요)
function lyrSlot(n) { return !!n && (n.rest || !!n.p); }
/** 예전 규칙(붙임줄로 이어 받은 음은 자리가 아님) — 예전 악보를 옮길 때만 써요 */
function lyrSlotOld(n, tiedInto) { return !!n && (n.rest || (!!n.p && !tiedInto.has(n.id))); }
/** 음절 목록 → 가사 글 (parseLyrics 로 다시 읽으면 똑같이 나와요) */
function lyrTokensText(toks) {
  while (toks.length && toks[toks.length - 1] === '') toks = toks.slice(0, -1);
  const t = toks.map(x => x === '' || x === '_' || x === '-' ? x : (x.length > 1 && (HANGUL.test(x) || /[\s\-_\[\]]/.test(x))) ? `[${x}]` : x).join(' ');
  return toks[0] === '' ? ' ' + t : t;
}
/** 이음줄 안의 음(첫 음 빼고) → Map(음 id → 이음줄) · 첫 줄(가사 줄)만 */
function slurInner(s) {
  const out = new Map();
  const slurs = (s.slurs || []).filter(x => x.type !== 'tie' && !x.syl);
  if (!slurs.length) return out;
  const seq = [], pos = new Map();
  s.measures.forEach(m => (SNr(m, 0) || []).forEach(n => { pos.set(n.id, seq.length); seq.push(n); }));
  slurs.forEach(x => {
    const a = pos.get(x.a), b = pos.get(x.b);
    if (a === undefined || b === undefined || b <= a) return;
    for (let k = a + 1; k <= b; k++) if (!seq[k].rest && !out.has(seq[k].id)) out.set(seq[k].id, x);
  });
  return out;
}
/** 가사를 받지 않는 음: 붙임줄로 이어 받은 음 + 이음줄 안의 음(첫 음 빼고)
 *  — 노래에서 이음줄 = 한 글자를 여러 음으로 늘여 불러요 (멜리스마) · syl 표시한 이음줄은 음마다 한 글자 */
function noSylSet(s, into) {
  const out = new Set(into);
  slurInner(s).forEach((x, id) => out.add(id));
  return out;
}
/** 예전 악보·가져온 악보 → 이음줄 안의 음에 있던 빈 자리('_'·빈 음절)를 빼서 가사가 같은 음에 그대로 붙게
 *  markSyl: 가져온 악보처럼 음마다 가사가 정확할 때 — 이음줄 안 음에 글자가 있으면 그 이음줄은 음마다 한 글자(syl) */
function migrateLyricSlurs(s, markSyl) {
  if (s.lyrSlur) return;
  s.lyrSlur = true;
  const into = new Set((s.slurs || []).filter(x => x.type === 'tie').map(x => x.b));
  const real = t => t && t !== '_' && t !== '-';
  if (!(s.slurs || []).some(x => x.type !== 'tie')) return;
  const slotsOf = m => (SNr(m, 0) || []).filter(n => lyrSlotOld(n, into));
  if (markSyl) {
    const inner = slurInner(s);
    s.measures.forEach(m => {
      const slots = slotsOf(m);
      Object.keys(m.lyrics || {}).forEach(v => parseLyrics(m.lyrics[v]).forEach((t, k) => { const sl = slots[k] && inner.get(slots[k].id); if (sl && real(t)) sl.syl = true; }));
    });
  }
  const inner = slurInner(s);
  s.measures.forEach(m => {
    const slots = slotsOf(m);
    Object.keys(m.lyrics || {}).forEach(v => {
      const toks = parseLyrics(m.lyrics[v]);
      const keep = toks.filter((t, k) => !(slots[k] && inner.has(slots[k].id) && !real(t)));
      if (keep.length !== toks.length) m.lyrics[v] = lyrTokensText(keep);
    });
  });
}
/** 예전 악보·가져온 악보(붙임줄로 이어 받은 음·이음줄 안의 음은 가사 자리가 아니던 때)
 *  → 그 음 자리에 '-' 를 넣어 가사가 그대로 같은 음에 붙게 (이제는 음표 머리·쉼표 하나 = 한 자리)
 *  - 그 마디에 그 절 가사가 있을 때만 · 가사가 끝난 뒤에는 바로 이어진 음까지만 '-' */
function migrateLyricTies(s) {
  if (s.lyrTie) return;
  s.lyrTie = true;
  const into = new Set((s.slurs || []).filter(x => x.type === 'tie').map(x => x.b));
  const skip = noSylSet(s, into);   // 예전에 가사 자리가 아니던 음
  if (!skip.size) return;
  s.measures.forEach(m => {
    const notes = SNr(m, 0) || [];
    if (!notes.some(n => skip.has(n.id))) return;
    Object.keys(m.lyrics || {}).forEach(v => {
      const old = parseLyrics(m.lyrics[v]);
      if (!old.length) return;
      const out = []; let k = 0, cont = true;
      notes.forEach(n => {
        if (!lyrSlot(n)) return;
        if (skip.has(n.id) && !n.rest) {
          if (k < old.length || cont) out.push('-');
          return;
        }
        if (k < old.length) { out.push(old[k++]); cont = true; }
        else cont = false;
      });
      m.lyrics[v] = lyrTokensText(out.concat(old.slice(k)));
    });
  });
}
/** 예전 악보(쉼표를 가사 자리로 세지 않던 때) → 쉼표 자리에 빈 음절을 넣어 가사가 그대로 같은 음에 붙게 */
function migrateLyricRests(s) {
  if (s.lyrRest) return;
  s.lyrRest = true;
  const into = new Set((s.slurs || []).filter(x => x.type === 'tie').map(x => x.b));
  s.measures.forEach(m => {
    const notes = SNr(m, 0) || [];
    if (!notes.some(n => n.rest)) return;
    Object.keys(m.lyrics || {}).forEach(v => {
      const old = parseLyrics(m.lyrics[v]);
      if (!old.length) return;
      const out = []; let k = 0;
      notes.forEach(n => {
        if (!lyrSlotOld(n, into) || k >= old.length) return;
        if (n.rest) out.push(''); else out.push(old[k++]);
      });
      if (out.length === k) return;                 // 가사 앞에 쉼표가 없으면 그대로
      m.lyrics[v] = lyrTokensText(out.concat(old.slice(k)));
    });
  });
}

/* ===== 코드 이름 ===== */
const CHORD_RE = /^([A-Ga-g])([#b♯♭]?)([^/]*)(?:\/([A-Ga-g])([#b♯♭]?))?$/;
function accVal(s) { return s === '#' || s === '♯' ? 1 : s === 'b' || s === '♭' ? -1 : 0; }
function accStr(a) { return a > 0 ? '#'.repeat(a) : a < 0 ? 'b'.repeat(-a) : ''; }
function parseChord(name) {
  const m = CHORD_RE.exec((name || '').trim());
  if (!m) return null;
  return { step: STEPS.indexOf(m[1].toUpperCase()), alt: accVal(m[2]), q: m[3] || '', bass: m[4] ? { step: STEPS.indexOf(m[4].toUpperCase()), alt: accVal(m[5]) } : null };
}
function chordToString(c) {
  return STEPS[c.step] + accStr(c.alt) + c.q + (c.bass ? '/' + STEPS[c.bass.step] + accStr(c.bass.alt) : '');
}
/** 코드 구성음 (midi, 루트 C3 근처) */
function chordTones(name) {
  const c = parseChord(name);
  if (!c) return null;
  const root = STEP_SEMI[c.step] + c.alt;
  const q = c.q.replace(/^maj/, 'M').replace(/^min/, 'm').replace(/^-/, 'm');
  let iv = [0, 4, 7];
  if (/^m(?!aj|M)/.test(q) && !/^m7b5|^m7♭5/.test(q)) iv = [0, 3, 7];
  if (/dim|°/.test(q)) iv = [0, 3, 6];
  if (/aug|\+/.test(q)) iv = [0, 4, 8];
  if (/sus4|sus(?!2)/.test(q)) iv = [0, 5, 7];
  if (/sus2/.test(q)) iv = [0, 2, 7];
  if (/m7b5|m7♭5|ø/.test(q)) iv = [0, 3, 6, 10];
  else if (/M(7|9|11|13)|Δ/.test(q)) iv = iv.concat(11);
  else if (/dim7|°7/.test(q)) iv = [0, 3, 6, 9];
  else if (/7|9|11|13/.test(q.replace(/add\d+|69/g, ''))) iv = iv.concat(10);   // add9 · 69 에는 7음이 없어요
  if (/6/.test(q) && !/7/.test(q)) iv = iv.concat(9);
  if (/9|add2/.test(q)) iv = iv.concat(14);
  if (/11/.test(q)) iv = iv.concat(17);
  // 5음 바꾸기: -5 / b5 / ♭5 (예: G♯m-5 = G♯ B D) · +5 / #5 / ♯5
  if (/[-b♭]5/.test(q.replace(/m7b5|m7♭5/, ''))) iv = iv.map(x => x === 7 ? 6 : x);
  if (/[+#♯]5/.test(q)) iv = iv.map(x => x === 7 ? 8 : x);
  const base = 48 + mod(root, 12);
  const bass = c.bass ? 36 + mod(STEP_SEMI[c.bass.step] + c.bass.alt, 12) : 36 + mod(root, 12);
  return { bass, tones: iv.map(x => base + x) };
}
function transposeChordName(name, dSteps, semis) {
  const c = parseChord(name);
  if (!c) return name;
  const tr = (step, alt) => {
    const ns = mod(step + dSteps, 7);
    const target = mod(STEP_SEMI[step] + alt + semis, 12);
    let a = target - STEP_SEMI[ns];
    while (a > 6) a -= 12; while (a < -6) a += 12;
    return { step: ns, alt: a };
  };
  const r = tr(c.step, c.alt);
  c.step = r.step; c.alt = r.alt;
  if (c.bass) c.bass = tr(c.bass.step, c.bass.alt);
  return chordToString(c);
}
function prettyChord(name) { return (name || '').replace(/([A-G])#/g, '$1♯').replace(/([A-G])b/g, '$1♭'); }

/* ===== 재생 순서 (도돌이표·괄호·D.S./D.C.·Coda·Fine) ===== */
function playOrder(s) {
  const M = s.measures, n = M.length, order = [];
  const has = (i, k) => (M[i].marks || []).includes(k);
  let i = 0, pass = 1, repStart = 0, jumped = false, jumpMode = '';
  const taken = new Set();
  let guard = 0, prevVolta = false;
  while (i < n && guard++ < 20000) {
    const m = M[i];
    if (m.start === 'repeatStart' && repStart !== i) { repStart = i; pass = 1; }
    if (m.volta) {
      const maxV = Math.max(...M.slice(Math.max(0, i - 4), Math.min(n, i + 5)).map(x => x.volta || 0));
      const want = jumped ? maxV : pass;
      if (m.volta !== want) { i++; prevVolta = true; continue; }
      prevVolta = true;
    } else if (prevVolta) { prevVolta = false; if (pass > 1) { pass = 1; repStart = i; } }
    order.push(i);
    if (jumped && jumpMode === 'fine' && has(i, 'fine')) break;
    if (jumped && jumpMode === 'coda' && has(i, 'tocoda')) {
      const c = M.findIndex((x, k) => k > i && (x.marks || []).includes('coda'));
      if (c >= 0) { i = c; jumpMode = ''; continue; }
    }
    if (m.end === 'repeatEnd' && !jumped && !taken.has(i)) { taken.add(i); pass++; i = repStart; prevVolta = false; continue; }
    if (m.end === 'repeatEnd' && !jumped && taken.has(i) && !m.volta) { repStart = i + 1; pass = 1; }
    if (!jumped) {
      const ds = ['ds', 'dsalcoda', 'dsalfine'].find(k => has(i, k));
      const dc = ['dc', 'dcalcoda', 'dcalfine'].find(k => has(i, k));
      if (ds || dc) {
        jumped = true;
        const k = ds || dc;
        jumpMode = /coda/.test(k) ? 'coda' : /fine/.test(k) ? 'fine' : (M.some(x => (x.marks || []).includes('fine')) ? 'fine' : (M.some(x => (x.marks || []).includes('tocoda')) ? 'coda' : ''));
        const seg = M.findIndex(x => (x.marks || []).includes('segno'));
        i = ds ? Math.max(0, seg) : 0; pass = 2; prevVolta = false; continue;
      }
    }
    i++;
  }
  return order;
}
function orderToText(order) {
  if (!order.length) return '';
  const parts = [];
  let a = order[0], b = order[0];
  for (let k = 1; k <= order.length; k++) {
    const x = order[k];
    if (x === b + 1) { b = x; continue; }
    parts.push(a === b ? `${a + 1}` : `${a + 1}–${b + 1}`);
    a = b = x;
  }
  return parts.join(', ');
}

/* ===== 되돌리기 ===== */
const History = {
  stack: [], redoStack: [],
  push(s) { this.stack.push(JSON.stringify(s)); if (this.stack.length > 300) this.stack.shift(); this.redoStack = []; },
  undo(s) { if (!this.stack.length) return null; this.redoStack.push(JSON.stringify(s)); return JSON.parse(this.stack.pop()); },
  redo(s) { if (!this.redoStack.length) return null; this.stack.push(JSON.stringify(s)); return JSON.parse(this.redoStack.pop()); },
  clear() { this.stack = []; this.redoStack = []; }
};
