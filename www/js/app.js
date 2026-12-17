'use strict';
/* ===== BFlat Studio — 편집기 / 화면 ===== */
const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => [...(el || document).querySelectorAll(sel)];
// 'slur' 모드 = 악상기호 탭 (이음줄·붙임줄 · 스타카토 등 · 셈여림 · 크레셴도)
const MODES = [['note', '음표', 'F1'], ['slur', '악상기호', 'F2'], ['harm', '화음', 'H'], ['chord', '코드', 'F3'], ['lyric', '가사', 'F4'], ['bar', '마디선', 'F5'], ['form', '송폼', 'F6'], ['measure', '마디 편집', 'F7']];
const FKEY_MODES = ['note', 'slur', 'chord', 'lyric', 'bar', 'form', 'measure'];   // F1 ~ F7
const FORMS = ['Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Interlude', 'Solo', 'Outro', 'Ending'];
// 셈여림표: [기호, 한국어 뜻, English, 日本語]
const DYN_GROUPS = [
  [['셈여림', 'Dynamics', '強弱'], [['ppp', '가능한 한 여리게', 'as soft as possible', 'できるだけ弱く'], ['pp', '매우 여리게', 'very soft', 'とても弱く'], ['p', '여리게', 'soft', '弱く'], ['mp', '조금 여리게', 'moderately soft', 'やや弱く'], ['mf', '조금 세게', 'moderately loud', 'やや強く'], ['f', '세게', 'loud', '強く'], ['ff', '매우 세게', 'very loud', 'とても強く'], ['fff', '가능한 한 세게', 'as loud as possible', 'できるだけ強く']]],
  [['갑자기 변하는', 'Sudden', '急な変化'], [['sf', '그 음만 특히 세게', 'that note strongly', 'その音だけ特に強く'], ['sfz', '그 음만 특히 세게', 'that note strongly', 'その音だけ特に強く'], ['sfp', '세게 친 뒤 바로 여리게', 'loud, then soft at once', '強く、すぐ弱く'], ['fp', '세게 친 뒤 바로 여리게', 'loud, then soft at once', '強く、すぐ弱く'], ['rf', '갑자기 세게', 'suddenly loud', '急に強く'], ['rfz', '갑자기 세게', 'suddenly loud', '急に強く'], ['subito p', '갑자기 여리게', 'suddenly soft', '急に弱く'], ['subito f', '갑자기 세게', 'suddenly loud', '急に強く']]],
  [['점점 변하는', 'Gradual', 'だんだん変化'], [['cresc.', '점점 세게', 'gradually louder', 'だんだん強く'], ['decresc.', '점점 여리게', 'gradually softer', 'だんだん弱く'], ['dim.', '점점 여리게', 'gradually softer', 'だんだん弱く'], ['morendo', '사라지듯 점점 여리게', 'dying away', '消えるように'], ['smorzando', '꺼지듯 점점 여리게', 'fading out', '消え入るように']]]];
const DYNS = DYN_GROUPS.flatMap(g => g[1].map(d => d[0]));
// 빠르기말: [악보에 쓰는 글자, 이름, 한국어 뜻, English, 日本語] → 음표의 템포·표현 글자(n.text)로 들어가요
//  fermata = 늘임표 기호(𝄐)로 · 함께 쓰는 말(molto·poco …)은 그 음표의 빠르기말 앞에 붙어요 (molto rit.)
const TEMPO_GROUPS = [
  [['점점 느리게', 'Slowing down', 'だんだん遅く'], [
    ['rit.', 'ritardando', '점점 느리게', 'gradually slower', 'だんだん遅く'], ['rall.', 'rallentando', '점점 느리게', 'gradually slower', 'だんだん遅く'],
    ['riten.', 'ritenuto', '바로 느리게', 'held back at once', 'すぐ遅く'], ['allarg.', 'allargando', '점점 느리고 폭넓게', 'slower and broader', 'だんだん遅く幅広く'],
    ['slentando', 'slentando', '점점 느리게', 'gradually slower', 'だんだん遅く'], ['lentando', 'lentando', '점점 느리게', 'gradually slower', 'だんだん遅く'],
    ['calando', 'calando', '점점 느리고 여리게', 'slower and softer', 'だんだん遅く弱く'], ['smorz.', 'smorzando', '꺼지듯 느리고 여리게', 'fading, slower and softer', '消え入るように遅く弱く'],
    ['morendo', 'morendo', '사라지듯 느리고 여리게', 'dying away', '消えるように遅く弱く'], ['perdendosi', 'perdendosi', '점점 사라지듯', 'gradually fading away', 'だんだん消えるように']]],
  [['점점 빠르게', 'Speeding up', 'だんだん速く'], [
    ['accel.', 'accelerando', '점점 빠르게', 'gradually faster', 'だんだん速く'], ['string.', 'stringendo', '몰아가듯 점점 빠르게', 'pressing forward', '追い込むようにだんだん速く'],
    ['affrettando', 'affrettando', '서두르듯 점점 빠르게', 'hurrying', '急ぐようにだんだん速く'], ['incalzando', 'incalzando', '몰아치듯 빠르고 세게', 'faster and louder, driving', '追い立てるように速く強く'],
    ['animando', 'animando', '점점 생기 있게', 'becoming lively', 'だんだん生き生きと'], ['stretto', 'stretto', '빠르게 몰아서', 'pressed, faster', '速く追い込んで']]],
  [['지금보다', 'Than now', '今より'], [
    ['più mosso', 'più mosso', '지금보다 빠르게', 'faster than now', '今より速く'], ['meno mosso', 'meno mosso', '지금보다 느리게', 'slower than now', '今より遅く'],
    ['più lento', 'più lento', '지금보다 더 느리게', 'even slower', '今よりもっと遅く'], ['più allegro', 'più allegro', '지금보다 더 빠르게', 'even faster', '今よりもっと速く']]],
  [['원래 빠르기', 'Back to tempo', '元の速さ'], [
    ['a tempo', 'a tempo', '원래 빠르기로', 'back to the tempo', '元の速さで'], ['Tempo I', 'tempo primo', '처음 빠르기로', 'the first tempo', '最初の速さで'],
    ["l'istesso tempo", "l'istesso tempo", '같은 빠르기로', 'the same tempo', '同じ速さで']]],
  [['자유롭게', 'Freely', '自由に'], [
    ['rubato', 'rubato', '빠르기를 자유롭게', 'tempo freely', '速さを自由に'], ['ad lib.', 'ad libitum', '마음대로', 'at will', '思いのままに'],
    ['a piacere', 'a piacere', '자유롭게', 'freely', '自由に'], ['colla parte', 'colla parte', '주선율에 맞춰서', 'follow the melody', '主旋律に合わせて'],
    ['fermata', 'fermata', '음을 늘여서 (늘임표 𝄐)', 'hold the note (𝄐)', '音を延ばして (𝄐)']]],
  [['함께 쓰는 말', 'Modifiers', '組み合わせる言葉'], [
    ['poco a poco', 'poco a poco', '조금씩', 'little by little', '少しずつ'], ['molto', 'molto', '매우', 'very', 'とても'],
    ['poco', 'poco', '조금', 'a little', '少し'], ['subito', 'subito', '갑자기', 'suddenly', '急に']]]];
const TEMPO_MODS = ['poco a poco', 'molto', 'poco', 'subito'];
// 악상기호 탭 단추 순서: 스타카토 · 늘임표 · 악센트 · 테누토 · 마르카토 · 박자치기
const ARTS = [['staccato', '·', '스타카토'], ['fermata', '𝄐', '늘임표'], ['accent', '>', '악센트'], ['tenuto', '–', '테누토'], ['marcato', '^', '마르카토'], ['x', '✕', '박자치기 (X 머리 · 손뼉·말하듯 리듬만)']];
const DUR_GLYPH = { w: '𝅝', h: '𝅗𝅥', q: '♩', e: '♪', s: '𝅘𝅥𝅯', t: '𝅘𝅥𝅰' };
const REST_GLYPH = { w: '𝄻', h: '𝄼', q: '𝄽', e: '𝄾', s: '𝄿', t: '𝅀' };
const REST_KO = { w: ['온쉼표', 'Whole rest', '全休符'], h: ['2분쉼표', 'Half rest', '2分休符'], q: ['4분쉼표', 'Quarter rest', '4分休符'], e: ['8분쉼표', 'Eighth rest', '8分休符'], s: ['16분쉼표', '16th rest', '16分休符'], t: ['32분쉼표', '32nd rest', '32分休符'] };
const MAX_VERSES = 10;   // 가사 절은 10절까지

const App = {
  s: null, ctxs: [], lay: null, mode: 'note', write: false, sel: [], anchor: null,
  selMeasures: [], mAnchor: null, curDur: 'q', zoom: 1, verse: 0, playStart: { m: 0, t: 0 },
  selSlur: null, selBar: null, widthEdit: false, chordEdit: null, hoverMeasure: null, clipboard: null,
  fileHandle: null, drag: null, lyrUnit: 'measure',
  settings: { chordAccomp: false, timbre: 'piano', volume: .8, scoreFont: 'main', theme: 'dark', paper: 'cream', paperAlpha: 1, winAlpha: 1, lang: 'ko' }
};

/* ---------- 기본 ---------- */
function S() { return App.s; }
/** 화면 픽셀 ÷ 악보 단위: 화면 배율 × 악보 크기 (찬송가를 한 장에 맞추려고 작게 그리면 scale < 1) */
function UZ() { return App.zoom * ((App.lay && App.lay.scale) || 1); }
/* ---------- 악보집 (여러 곡을 PDF 합치듯 한 파일에) ----------
 * 곡마다 오선 수·악기가 달라도 돼요 · 곡이 끝나면 다음 곡은 새 페이지에서 시작
 * 한 번에 한 곡(App.s)을 고쳐요 · 다른 곡 페이지를 누르면 그 곡으로 바뀌어요
 * 곡마다 s._bk = 악보집 id (되돌리기로 다른 악보가 되면 악보집도 저절로 꺼져요)
 * 저장 모양: { bflatBook: 1, id, title, cur, songs: [악보, 악보, …] } */
function curBook() { const id = App.s && App.s._bk; return (id && App._books && App._books[id]) || null; }
/** 저장할 것: 악보집이면 악보집 전체, 아니면 지금 악보 */
function docOut() {
  const b = curBook(); if (!b) return App.s;
  b.songs[b.cur] = App.s;
  return { bflatBook: 1, id: b.id, title: b.title, cur: b.cur, songs: b.songs };
}
function docTitle() { const b = curBook(); return b ? b.title : (S() && S().title) || ''; }
const isBookDoc = o => !!(o && o.bflatBook && Array.isArray(o.songs) && o.songs.length);
/** 읽은 것 → 열 악보 (악보집이면 App._book 을 맞추고 그 안의 지금 곡) */
function docIn(o) {
  if (!isBookDoc(o)) return fixIds(o);
  const id = o.id || Math.random().toString(16).slice(2, 12);
  const songs = o.songs.map(x => { const s = fixIds(x); s._bk = id; return s; });
  const cur = Math.max(0, Math.min(songs.length - 1, o.cur | 0));
  App._books = App._books || {};    // 되돌리기로 예전 악보집에 돌아가도 그 악보집 그대로
  App._books[id] = { id, title: o.title || songs.map(x => x.title).filter(Boolean).join(' + '), cur, songs };
  return songs[cur];
}
/** 새 악보집 만들기 (곡들은 복사해서 넣어요) */
function makeBook(songs, title) {
  return docIn({ bflatBook: 1, title, cur: 0, songs: songs.map(x => { const c = JSON.parse(JSON.stringify(x)); delete c._bk; return c; }) });
}
/** 악보집의 다른 곡으로 (되돌리기는 곡마다 따로 기억해요 · 화면은 그 곡 제목줄이 같은 자리에 남게) */
function bookSwitch(k, quiet) {
  const b = curBook(); if (!b || k === b.cur || !b.songs[k]) return;
  closeEditors(); closePop(); stopPlay();
  const hd = $(`#pages .bhead[data-bsong="${k}"]`), y0 = hd ? hd.getBoundingClientRect().top : null;
  b.songs[b.cur] = App.s; _bookPages.delete(App.s);   // 고친 곡은 다시 그려요
  const H = b._hist = b._hist || {};
  H[b.cur] = { stack: History.stack, redo: History.redoStack };
  b.cur = k; App.s = b.songs[k];
  History.clear(); if (H[k]) { History.stack = H[k].stack; History.redoStack = H[k].redo; }
  App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.staff = 0; App.head = null; App.hc = null; App.selSlur = null; App.selHp = null; App.selOtt = null; App.selClef = null; App.selBar = null; App.chordEdit = null;
  buildSubbar(); changed();
  const hd2 = $(`#pages .bhead[data-bsong="${k}"]`);
  if (hd2 && y0 !== null) $('#scroller').scrollTop += hd2.getBoundingClientRect().top - y0;
  if (!quiet) toast(LG(`${k + 1}번째 곡을 고쳐요 — ${App.s.title || ''}`, `Editing song ${k + 1} — ${App.s.title || ''}`, `${k + 1}曲目を編集 — ${App.s.title || ''}`));
}
/** 화면 가운데쯤 보이는 곡 번호 (악보집이 아니면 -1) */
function bookInView() {
  const b = curBook(); if (!b) return -1;
  const sr = $('#scroller').getBoundingClientRect(), mid = sr.top + sr.height * 0.4;
  let best = -1, bestD = Infinity;
  $$('#pages > .page').forEach(pg => {
    const r = pg.getBoundingClientRect(), k = pg.dataset.bsong !== undefined ? +pg.dataset.bsong : b.cur;
    const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
    if (d < bestD) { bestD = d; best = k; }
  });
  return best;
}
/** 도구(계이름·조옮김·곡 정보…)를 열 때: 지금 고치는 곡이 화면에 안 보이면 보고 있는 곡으로 (맨 위 곡만 바뀌지 않게) */
function bookFollowView() {
  const b = curBook(); if (!b) return;
  const sr = $('#scroller').getBoundingClientRect();
  const curSeen = $$('#pages > .page:not(.bpage)').some(pg => { const r = pg.getBoundingClientRect(); return r.bottom > sr.top + 40 && r.top < sr.bottom - 40; });
  if (curSeen) return;
  const k = bookInView(); if (k >= 0 && k !== b.cur) bookSwitch(k);
}
function bookScrollTo(k) { const hd = $(`#pages .bhead[data-bsong="${k}"]`); if (hd) $('#scroller').scrollBy({ top: hd.getBoundingClientRect().top - $('#scroller').getBoundingClientRect().top - 8 }); }
/** 악보집 모든 곡에 똑같이 고치기: 지금 곡은 commit(되돌리기 한 번), 다른 곡은 그 곡의 되돌리기 기록에 남겨요 */
function bookEach(fn) {
  const b = curBook(); if (!b) return commit(() => fn(App.s));
  const prev = App.s, H = b._hist = b._hist || {};
  try {
    b.songs.forEach((so, k) => {
      if (k === b.cur) return;
      const h = H[k] = H[k] || { stack: [], redo: [] };
      h.stack.push(JSON.stringify(so)); if (h.stack.length > 300) h.stack.shift(); h.redo = [];
      App.s = so;
      fn(so);
      _bookPages.delete(so);
    });
  } finally { App.s = prev; }
  return commit(() => fn(App.s));
}
/** 악보집이면 창 위에: 고칠 곡 고르기 (누르면 그 곡으로 바꾸고 창을 다시 열어요) + "모든 곡에 똑같이" */
function bookTargetHtml(allLabel) {
  const b = curBook(); if (!b) return '';
  return `<div class="book-target"><div class="fld">${LG('고칠 곡', 'Song to edit', '編集する曲')}</div>
    <div class="chips">${b.songs.map((so, k) => `<button type="button" class="chip${k === b.cur ? ' on' : ''}" data-bt="${k}" data-notr>${k + 1}. ${esc(so.title || LG('제목 없음', 'Untitled', '無題'))}</button>`).join('')}</div>
    ${allLabel ? `<label class="chk"><input type="checkbox" id="btAll"> ${allLabel}</label>` : ''}</div>`;
}
function bookTargetWire(md, reopen) {
  $$('[data-bt]', md).forEach(c => c.addEventListener('click', () => {
    const k = +c.dataset.bt, b = curBook(); if (!b || k === b.cur) return;
    bookSwitch(k, true); bookScrollTo(k); reopen();
  }));
  return () => { const x = $('#btAll', md); return !!(x && x.checked); };
}
const _bookPages = new WeakMap();
/** 악보집의 다른 곡 페이지 (고치지 않는 곡이라 인쇄 모양으로 · 바뀌지 않으면 다시 안 그려요) */
function bookSongPages(so, lopt) {
  const key = `${App.settings.scoreFont}|${_tw.gen}|${lopt.noMr}|${lopt.lyrAll}`;
  const c = _bookPages.get(so); if (c && c.key === key) return c.pages;
  // 계이름을 켜서 한 줄이 넘치면 그 줄을 나눠요 (고칠 때와 같은 모양)
  const cx = computeContexts(so), ly = layoutScore(so, cx, lopt, !lopt.noMr && !lopt.lyrAll, !lopt.noMr && !lopt.lyrAll);
  const pages = renderScore(so, cx, ly, { sel: [], selMeasures: [], mode: 'print', write: false, verse: 0, playStart: { m: 0, t: 0 }, slurHandleR: 4, widthEdit: false, scoreFont: App.settings.scoreFont, staff: 0 });
  pages._lay = ly;   // 손글씨 자리 찾기용
  _bookPages.set(so, { key, pages });
  return pages;
}
function toast(msg, ms) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms || 2200);
}
function commit(fn, keepRender) {
  History.push(App.s);
  const r = fn();
  changed(keepRender);
  return r;
}
let _saveT = 0;
function changed(noRender) {
  clearTimeout(_saveT);
  _saveT = setTimeout(() => { if (App.blank) return; try { localStorage.setItem('bflat.autosave', JSON.stringify(docOut())); $('#stSave').textContent = '자동 저장됨 (이 브라우저)'; } catch (e) { $('#stSave').textContent = '자동 저장 안 됨'; } }, 300);
  if (!noRender) render();
}
function saveSettings() { try { localStorage.setItem('bflat.settings', JSON.stringify(App.settings)); } catch (e) { } }

/* ---------- 찾기 도우미 ---------- */
function nStaves() { return staffCount(S()); }
/** 음표 찾기 (모든 줄) → { mi, ni, n, m, si, arr } */
function findNote(id) {
  const ms = S().measures, ns = nStaves();
  for (let mi = 0; mi < ms.length; mi++) for (let si = 0; si < ns; si++) {
    const arr = SNr(ms[mi], si), ni = arr.findIndex(n => n.id === id);
    if (ni >= 0) return { mi, ni, n: arr[ni], m: ms[mi], si, arr: SN(ms[mi], si) };
    const ov = OVr(ms[mi], si), oi = ov.findIndex(n => n.id === id);
    if (oi >= 0) return { mi, ni: oi, n: ov[oi], m: ms[mi], si, arr: OV(ms[mi], si), ov: true };
  }
  return null;
}
/** 음표 목록 (si를 주면 그 줄만, 아니면 줄 순서대로 전부) */
function allNotes(si) {
  const out = [];
  const list = si === undefined ? Array.from({ length: nStaves() }, (_, k) => k) : [si];
  list.forEach(s0 => S().measures.forEach((m, mi) => SNr(m, s0).forEach((n, ni) => out.push({ n, mi, ni, si: s0 }))));
  return out;
}
/** 그 줄 음표 배열 바꾸기 */
function setSN(m, si, arr) { if (!si) m.notes = arr; else { m.sn = m.sn || {}; m.sn[si] = arr; } }
/** 모든 줄에서 조건에 맞는 음표 빼기 */
function filterAllNotes(keep) { S().measures.forEach(m => { const ns = nStaves(); for (let si = 0; si < ns; si++) { setSN(m, si, SNr(m, si).filter(keep)); if (m.ov && m.ov[si]) m.ov[si] = m.ov[si].filter(keep); } }); }
function selNotes() { return App.sel.map(findNote).filter(Boolean); }
/** 한 성부의 음표 차례: 멜로디(줄 음표) · 화음으로 얹은 음(ov = 마디마다 박 순서) → [{ n, mi, ni, si, ov }] */
function voiceNotes(si, ov) {
  if (!ov) return allNotes(si);
  const out = [];
  S().measures.forEach((m, mi) => OVr(m, si).map((n, ni) => ({ n, mi, ni, si, ov: true })).sort((a, b) => (a.n.t || 0) - (b.n.t || 0)).forEach(x => out.push(x)));
  return out;
}
function lineOf(mi) { let acc = 0; const L = S().lines; for (let li = 0; li < L.length; li++) { if (mi < acc + L[li]) return { li, start: acc, count: L[li] }; acc += L[li]; } return { li: L.length - 1, start: acc - L[L.length - 1], count: L[L.length - 1] }; }
function curStaff() { return Math.min(App.staff || 0, nStaves() - 1); }
/** 그 자리의 음자리표 (곡 중간에 바뀐 것까지) · mi 가 없으면 줄의 첫 음자리표 */
function clefHere(si, mi, t) { const c = mi === undefined || mi === null ? null : App.ctxs[mi]; return c && c.clefs ? clefAt(c, si, t || 0) : staffClef(S(), si); }
function defaultPitch(si, mi, t) { return { d: clefMidD(clefHere(si === undefined ? curStaff() : si, mi, t)), a: 0 }; }
/** 개수만 정한 자리표 음: 높은음자리표 = 솔(G4) · 낮은음자리표 = 레(D3) · 가온음자리표 = 가운데 줄 */
function placeholderPitch(si, mi) { const cl = clefHere(si, mi); return cl === 'bass' ? { d: 22, a: 0 } : isCClef(cl) ? { d: clefMidD(cl), a: 0 } : { d: 32, a: 0 }; }
/** 그 마디·그 줄의 조표 (조옮김 악기 줄은 곡 조와 달라요) */
function keyAt(mi, si) {
  if (si === undefined || si === null) si = curStaff();
  const c = App.ctxs[mi];
  return c ? ctxKey(c, si) : writtenKey(S().key, staffTr(S(), si));
}
function pitchAtPos(mi, pos, si, x) {
  if (si === undefined) si = curStaff();
  // 마디 중간에 바뀌는 음자리표: 누른 자리가 작은 음자리표 오른쪽이면 바뀐 것으로
  let cl = clefHere(si, mi);
  if (x !== undefined && App.lay.clefHits) App.lay.clefHits.filter(c => c.mi === mi && c.si === si && c.t > 0 && x > c.x0).sort((a, b) => a.t - b.t).forEach(c => { cl = c.clef; });
  const d = bottomD(cl) + Math.max(-10, Math.min(18, pos));
  // 같은 마디 앞쪽 임시표 이어받기
  return { d, a: keyAlter(keyAt(mi, si), mod(d, 7)) };
}
/** 고른 음 미리 듣기·재생: 조옮김 악기 줄은 실제 소리로 */
function soundMidi(p, si, mi, t) { return pitchMidi(p) + staffTr(S(), si || 0) + (S().ottavas && mi !== undefined ? ottShiftFn(S())(mi, si || 0, t || 0) : 0); }
function setPlayStart(mi, t) { App.playStart = { m: mi, t: t || 0 }; }
function removeSlursFor(ids) { const set = new Set(ids); S().slurs = S().slurs.filter(x => !set.has(x.a) && !set.has(x.b)); }

/* ---------- 그리기 ---------- */
function render() {
  const s = App.s;
  App.ctxs = computeContexts(s);
  // 쉬는 마디 여러 개 = 한 마디에 숫자로 (마디 편집 모드에서는 하나하나 펼쳐서 고칠 수 있게)
  if (!(App.lyrStaff > 0 && App.lyrStaff < staffCount(s))) App.lyrStaff = 0;   // 아래 성부 가사를 쓰는 오선 (0 = 맨 윗줄 절 가사)
  const lopt = { noMr: App.mode === 'measure', lyrAll: App.mode === 'lyric', slyrAll: App.mode === 'lyric' ? App.lyrStaff : 0 };
  // 한 줄에 다 안 들어가면 그 줄을 나누고 (조옮김으로 ♭·♯ 계이름이 넓어졌을 때, 계이름을 켰을 때, 음표를 많이 넣었을 때)
  // 쪽이 넘치면 크기·간격·줄 나눔을 줄여 쪽 수를 줄여요 (찬송가는 웬만하면 한 장) · 가사 쓰기·마디 편집 중에는 줄 나눔은 안 바꿔요
  App.lay = App.blank ? computeLayout(s, App.ctxs, lopt) : layoutScore(s, App.ctxs, lopt, !lopt.noMr && !lopt.lyrAll, true);
  // 자동으로 나눴던 줄을 되돌려서 쪽 나눔(쪽마다 줄 수)을 잃었으면: 들어가는 가장 적은 쪽 · 고르게 다시 고정 (2줄짜리 쪽에 구멍이 나지 않게)
  if (!App.blank && s.vspace && s.vspace.ppLost) {
    delete s.vspace.ppLost;
    try { s.vspace = vsEvenPlan(s, true).v; App.lay = layoutScore(s, App.ctxs, lopt, !lopt.noMr && !lopt.lyrAll, true); } catch (e) { console.error(e); }
  }
  const st = { sel: App.sel, selMeasures: App.selMeasures, mode: App.mode, write: App.write, verse: App.verse, lyrStaff: App.lyrStaff, lyrSel: App.lyrSel, playStart: App.playStart, selSlur: App.selSlur, selHp: App.selHp, selOtt: App.selOtt, selClef: App.selClef, selDyn: App.selDyn, selTxt: App.selTxt, selVolta: App.selVolta, slurHandleR: isTouchUI() ? Math.max(6, 8 / UZ()) : 4, selBar: App.selBar, widthEdit: App.widthEdit, chordEdit: App.chordEdit, hoverMeasure: App.hoverMeasure, scoreFont: App.settings.scoreFont, staff: curStaff(), head: App.head, hc: App.hc };
  const pages = App.blank ? [] : renderScore(s, App.ctxs, App.lay, st);
  // 마디 폭: 끌기 손잡이 · 넘침 표시 (편집 화면만)
  pages.forEach(p => { const o = vsOverlaySvg(App.lay, p.index); if (o) p.parts.push(o); });
  const z = App.zoom;
  // 열려 있는 코드·가사 입력칸은 다시 그려도 그대로 (마우스가 다른 마디로 가도 쓰던 글이 안 사라져요)
  const keep = $$('#pages .editor').map(el => { const i = el.querySelector('input'); return { el, focus: !!i && document.activeElement === i, a: i ? i.selectionStart : 0, b: i ? i.selectionEnd : 0 }; });
  // 종이 폭은 늘 같고(A4), 작게 그린 악보(p.sc < 1)는 악보 단위 쪽(p.pw)을 그 폭에 줄여 넣어요
  // 손글씨(ink)는 악보 위에 한 겹 더 (쓰기 모드 · 펜 메모)
  // 인쇄·PDF 내보내기: 쪽마다 맨 아래 가운데에 쪽 번호 (악보집은 곡을 넘어 이어서 · 한 쪽뿐이면 안 써요)
  let pgNo = 0, pgTotal = 0;
  const pageNum = p => {
    if (App.mode !== 'print' || pgTotal < 2) return '';
    const sc = p.sc || 1, pw = p.pw || L.PW;
    return `<text class="page-no" x="${f1(pw / 2)}" y="${f1(p.h - 18 / sc)}" text-anchor="middle" font-family="${scoreFontCss(App.settings.scoreFont)}" font-size="${f1(14 / sc)}" fill="#333">${++pgNo}</text>`;
  };
  const pageHtml = (p, attr, ink) => { const pw = p.pw || L.PW, k = z * (p.sc || 1); return `<div class="page${attr ? ' bpage' : ''}" ${attr || `data-page="${p.index}"`} style="width:${f1(pw * k)}px;height:${f1(p.h * k)}px"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(pw)} ${f1(p.h)}" width="${f1(pw * k)}" height="${f1(p.h * k)}">${p.parts.join('')}${pageNum(p)}${ink || ''}</svg></div>`; };
  // 악보집: 곡마다 새 페이지에서 · 지금 고치는 곡만 고칠 수 있고, 다른 곡 페이지를 누르면 그 곡으로
  const bk = App.blank ? null : curBook();
  if (bk) bk.songs[bk.cur] = s;
  const bookPages = bk ? bk.songs.map((so, k) => k === bk.cur ? null : bookSongPages(so, lopt)) : null;
  pgTotal = bk ? bookPages.reduce((a, bp, k) => a + (k === bk.cur ? pages.length : bp.length), 0) : pages.length;
  const tip = esc(LG('눌러서 이 곡 고치기', 'Click to edit this song', 'クリックでこの曲を編集'));
  // 곡마다 제목줄: 지금 고치는 곡 / 눌러서 고치기 (인쇄할 때는 안 나와요)
  const head = (so, k) => App.mode === 'print' ? '' : `<div class="bhead${k === bk.cur ? ' cur' : ''}" data-bsong="${k}" style="width:${f1(L.PW * z)}px"><b>${k + 1}</b><span class="bt" data-notr>${esc(so.title || LG('제목 없음', 'Untitled', '無題'))}</span><span class="bs">${k === bk.cur ? LG('✎ 지금 고치는 곡', '✎ Editing now', '✎ 編集中') : LG('눌러서 이 곡 고치기', 'Click to edit', 'クリックで編集')}</span></div>`;
  const curPages = () => pages.map(p => pageHtml(p, null, Ink.svg(s, App.lay, p.index, 'c'))).join('');
  $('#pages').innerHTML = !bk ? curPages()
    : bk.songs.map((so, k) => head(so, k) + (k === bk.cur ? curPages()
      : (bp => bp.map(p => pageHtml(p, `data-bsong="${k}" title="${tip}"`, Ink.svg(so, bp._lay, p.index, 'b' + k))).join(''))(bookPages[k]))).join('');
  keep.forEach(k => {
    if (!k.el._place || !k.el._place()) { if (k.el._save) k.el._save(); return; }
    const i = k.el.querySelector('input');
    if (k.focus && i) { i.focus({ preventScroll: true }); try { i.setSelectionRange(k.a, k.b); } catch (_) { } }
  });
  if (!App.blank) drawCountButtons();
  document.body.dataset.mode = App.mode;
  document.body.classList.toggle('writing', App.write);
  document.body.classList.toggle('dyn-picking', !!(App.dynPick || App.tmpPick || App.clefPick) && App.mode === 'slur');
  updateStatus();
  updateSlurBar();
  updateLyrStyBar();
}
function updateStatus() {
  const s = S(), c = App.ctxs;
  const bad = c.filter(x => x.status === 'short' || x.status === 'over').length;
  const empty = c.filter(x => x.status === 'empty').length;
  const keyNm = s.key ? KEY_NAMES[s.key].split(' / ')[0] : '';
  $('#stInfo').textContent = LG(`${s.measures.length}마디 · ${s.time.num}/${s.time.den}${keyNm ? ' · ' + keyNm + '장조' : ''}`,
    `${s.measures.length} measures · ${s.time.num}/${s.time.den}${keyNm ? ' · ' + keyNm + ' major' : ''}`,
    `${s.measures.length}小節 · ${s.time.num}/${s.time.den}${keyNm ? ' · ' + keyNm + '長調' : ''}`);
  const bk = curBook();
  if (bk) $('#stInfo').textContent = LG(`악보집 ${bk.cur + 1}/${bk.songs.length}곡 · `, `Songbook ${bk.cur + 1}/${bk.songs.length} · `, `楽譜集 ${bk.cur + 1}/${bk.songs.length}曲 · `) + $('#stInfo').textContent;
  const ps = App.playStart;
  $('#stStart').innerHTML = (ps.m === 0 && ps.t === 0) ? LG('▶ 처음부터', '▶ From start', '▶ 最初から') : LG(`▶ ${ps.m + 1}마디부터`, `▶ From m.${ps.m + 1}`, `▶ ${ps.m + 1}小節から`);
  const order = playOrder(s);
  const simple = order.length === s.measures.length && order.every((v, k) => v === k);
  $('#stOrder').textContent = App.mode === 'bar' || !simple ? `${LG('재생 순서', 'Playback order', '再生順')} ${orderToText(order)}` : '';
  $$('.chk-beats').forEach(b => { b.className = 'btn chk-beats ' + (bad ? 'warn' : 'good'); b.textContent = bad ? LG(`박자 안 맞는 마디 ${bad}개 →`, `${bad} measures with wrong beats →`, `拍が合わない小節 ${bad}個 →`) : LG('박자 모두 맞음 ✓', 'All beats OK ✓', '拍はすべてOK ✓'); });
  $$('.chk-empty').forEach(b => { b.style.display = empty ? '' : 'none'; b.textContent = LG(`작업하지 않은 마디 ${empty}개 →`, `${empty} measures not worked on →`, `作業していない小節 ${empty}個 →`); });
  $('#zoomLbl').textContent = Math.round(App.zoom * 100) + '%';
  const zfl = $('#zoomFabLbl'); if (zfl) zfl.textContent = Math.round(App.zoom * 100) + '%';
  $('#btnPlay').innerHTML = Player.playing ? '■ 정지' : '▶ 재생';
  // 음표 모드 버튼 상태
  const has = App.sel.length > 0;
  $$('.need-sel').forEach(b => b.disabled = !has);
  const ns = selNotes();
  $$('[data-art]').forEach(b => b.classList.toggle('on', has && ns.every(x => (x.n.art || []).includes(b.dataset.art))));
  $$('[data-dur]').forEach(b => b.classList.toggle('on', has ? ns.some(x => !x.n.rest && x.n.dur === b.dataset.dur) : App.curDur === b.dataset.dur));
  $$('[data-rdur]').forEach(b => b.classList.toggle('on', has && ns.some(x => x.n.rest && (x.n.full ? 'w' : x.n.dur) === b.dataset.rdur)));
  const dotB = $('#bDot'); if (dotB) dotB.classList.toggle('on', has && ns.every(x => x.n.dots));
  const triB = $('#bTri'); if (triB) triB.classList.toggle('on', has && ns.every(x => x.n.tri));
  const grB = $('#bGrace'); if (grB) grB.classList.toggle('on', has && ns.every(x => x.n.gr && x.n.gr.length));
  const pn = ns.filter(x => !x.n.rest && x.n.p);
  $$('[data-acc]').forEach(b => b.classList.toggle('on', pn.length > 0 && pn.every(x => x.n.p.a === +b.dataset.acc && (+b.dataset.acc !== 0 || keyAlter(keyAt(x.mi, x.si), mod(x.n.p.d, 7)) !== 0))));
  const dynS = $('#selDyn'); if (dynS) { dynS.disabled = !has; dynS.value = has && ns[0] && ns[0].n.dyn ? ns[0].n.dyn : ''; }
  const wb = $('#bWrite'); if (wb) { wb.classList.toggle('on', !!App.ink); wb.innerHTML = inkBtnLabel(); }
  const tb = $('#bTieToggle'); if (tb) { const sl = S().slurs.find(x => x.id === App.selSlur); tb.disabled = !sl; tb.textContent = sl && sl.type === 'tie' ? '이음줄로 바꾸기' : '붙임줄로 바꾸기'; }
  const td = $('#bSlurDel'); if (td) td.disabled = !App.selSlur && !App.selHp && !App.selOtt && !App.selClef && !(App.selDyn && App.sel.includes(App.selDyn)) && !(App.selTxt && App.sel.includes(App.selTxt));
  $$('[data-verse]').forEach(b => b.classList.toggle('on', +b.dataset.verse === App.verse && !App.lyrStaff));
  $$('[data-lyrstaff]').forEach(b => b.classList.toggle('on', +b.dataset.lyrstaff === App.lyrStaff));
  $$('[data-lyrunit]').forEach(b => b.classList.toggle('on', b.dataset.lyrunit === App.lyrUnit));
  const we = $('#bWidthEdit'); if (we) we.classList.toggle('on', App.widthEdit);
  $$('.need-msel').forEach(b => b.disabled = !App.selMeasures.length);
  $('[data-act="undo"]').disabled = !History.stack.length;
  $('[data-act="redo"]').disabled = !History.redoStack.length;
}

/* ---------- 모드 / 아래 막대 ---------- */
function statusButtons() { return `<span class="grow"></span><button class="btn chk-beats good" data-act="nextBad">박자 모두 맞음 ✓</button><button class="btn chk-empty" data-act="nextEmpty">작업하지 않은 마디 →</button>`; }
function setMode(m) {
  if (App.mode === m) return;
  closeEditors(); closePop();
  const from = App.mode;
  App.mode = m;
  App.selSlur = null; App.selHp = null; App.selOtt = null; App.selClef = null; App.chordEdit = null;
  App.head = null; App.lastTone = null; App.lyrPick = false; App.lyrPickFrom = null; App.dynPick = null; App.tmpPick = null; App.clefPick = null; App.lyrSel = [];
  if (m === 'harm') {
    App.write = false;
    // 화음 탭: 고른 음표의 박에서 화음 넣을 자리(커서) 시작
    const f = App.sel.length ? findNote(App.sel[0]) : null;
    if (f) App.hc = { mi: f.mi, si: f.si, t: f.ov ? (f.n.t || 0) : App.lay.meas[f.mi].startsSt[f.si][f.ni] };
    else App.hc = { mi: App.selMeasures.length ? App.selMeasures[0] : (App.playStart.m || 0), si: curStaff(), t: App.selMeasures.length ? 0 : (App.playStart.t || 0) };
    const h0 = harmAt(App.hc.mi, App.hc.si, App.hc.t);
    App.sel = h0 ? [h0.id] : [];
    toast('화음 탭 · 멜로디 잠김 · ←→ = 화음 넣을 자리 · 길이 키 = 그 자리에 화음 음 (멜로디와 리듬 달라도 돼요) · 빈 자리 A~G·0 = 넣고 다음 자리로 (둘째 성부 쭉 입력) · Esc/H = 끝', 4200);
  } else if (from === 'harm') toast('화음 쌓기 끝 · 이제 멜로디를 고칠 수 있어요');
  if (m !== 'measure') { App.widthEdit = false; App.selBar = null; }
  if (m !== 'measure' && m !== 'bar') App.selMeasures = [];
  $$('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  buildSubbar();
  render();
}
function buildSubbar() {
  const sb = $('#subbar');
  const m = App.mode;
  let h = '';
  if (m === 'note') {
    h = `<div class="hint narrow">마디 오른쪽 위 ♩ 버튼 / Caps Lock = 음표 개수 고르기 · 길이 = 5:32분음표 3:16분음표 \`:8분음표 1:4분음표 2:2분음표 4:온음표 · ↑↓ = 음높이 · H = 화음 · Alt+↑↓ = 줄 바꾸기 · ←→/Enter = 다음 음표 · 빈 곳 끌기 = 여러 개 고르기 · 고른 음표 끌기 = 다른 마디로 · N = 쓰기 모드</div>
    <button class="btn" id="bWrite" data-act="inkToggle" title="${esc(isTouchUI() ? LG('손글씨 쓰기 — 켜면 악보는 잠기고 펜·손가락으로 메모·애드리브를 적어요', 'Handwriting — locks the score so you can write with a pen or finger', '手書き — 楽譜をロックしてペン・指で書き込み')
      : LG('손그림 — 켜면 악보는 잠기고 마우스(펜 태블릿)로 메모·애드리브를 그려요 · 지우개로 지우기 · 악보와 함께 저장돼서 다음에 열어도 다시 그리고 지울 수 있어요', 'Hand drawing — locks the score so you can draw notes with the mouse (or a pen tablet) · erase with the eraser · saved with the score, so you can keep drawing and erasing next time', '手描き — 楽譜をロックしてマウス(ペンタブ)で書き込み · 消しゴムで消去 · 楽譜と一緒に保存され、次に開いても描き直し・消去できます'))}">${inkBtnLabel()}</button>
    ${durRestButtons(false)}
    <div class="seg">${[[1, '♯', '샵 (반음 올림)'], [-1, '♭', '플랫 (반음 내림)'], [0, '♮', '제자리표']].map(([a, g, t]) => `<button class="btn art acc" data-act="acc" data-acc="${a}" title="${t} — 고른 음표에 · 다시 누르면 조표대로">${g}</button>`).join('')}</div>
    <button class="btn" id="bDot" data-act="dot" title="점 붙이기 (.)">점 붙이기 •</button>`;
  } else if (m === 'harm') {
    h = `<div class="hint"><b class="lock">🔒 멜로디 잠김</b> · ←→/클릭 = 화음 넣을 자리 · 길이 키(5 3 \` 1 2 4) = 그 자리에 화음 음 (리듬 따로 · 마디당 16개까지) · . = 점 · 0 = 쉼표 · ↑↓/A~G = 높이 · ＋아래 ＋위 −빼기 = 그 자리 화음에 음 쌓기 (Insert · Shift+Insert) · 넣을 때 1~4음 = 한 번에 쌓을 음 수 · Delete = 지우기 · Esc/H = 끝</div>
    ${durRestButtons(true)}
    <button class="btn" id="bDot" data-act="dot" title="방금 얹은 화음 음에 점 (.)">점 붙이기 •</button>
    <span class="sep"></span>
    <div class="seg harm-stack" title="${esc(LG('그 자리 화음에 음 더 쌓기 · 빼기', 'Stack more tones on this chord · remove', 'この和音に音を重ねる · 外す'))}"><span class="seg-lbl">${LG('화음 쌓기', 'Stack', '重ねる')}</span><button class="btn" data-act="harmAddDown" title="${esc(LG('맨 아래 음의 3도 아래에 한 음 더 (Insert)', 'Add a tone a 3rd below the lowest (Insert)', '一番下の音の3度下に追加 (Insert)'))}">＋ ${LG('아래', 'below', '下')}</button><button class="btn" data-act="harmAddUp" title="${esc(LG('맨 위 음의 3도 위에 한 음 더 (Shift+Insert)', 'Add a tone a 3rd above the highest (Shift+Insert)', '一番上の音の3度上に追加 (Shift+Insert)'))}">＋ ${LG('위', 'above', '上')}</button><button class="btn" data-act="harmDelTone" title="${esc(LG('고른 머리(없으면 마지막에 쌓은 음)를 빼기', 'Remove the selected head (or the last added tone)', '選んだ音(なければ最後の音)を外す'))}">− ${LG('빼기', 'remove', '外す')}</button></div>
    <div class="seg harm-n" title="${esc(LG('길이 단추로 새 화음 음을 넣을 때 한 번에 몇 음을 쌓을지 (3도씩 아래로)', 'How many tones a new harmony note gets (stacked in 3rds downward)', '新しい和音に何音重ねるか (3度ずつ下へ)'))}"><span class="seg-lbl">${LG('넣을 때', 'New', '新規')}</span>${[1, 2, 3, 4].map(n => `<button class="btn${harmStackN() === n ? ' on' : ''}" data-act="harmN" data-n="${n}">${LG(`${n}음`, `${n}`, `${n}音`)}</button>`).join('')}</div>
    <span class="sep"></span>
    <button class="btn primary" data-act="harmDone">화음 쌓기 끝 → 음표</button>`;
  } else if (m === 'slur') {
    // 악상기호 탭: 음표를 눌러 고르고 → 단추로 달기
    const T = (ko, en, ja) => esc(LG(ko, en, ja));
    h = `<div class="hint narrow">${LG('음표 클릭 = 고르기 (Shift·Ctrl = 여러 개 · 빈 곳 끌기 = 한꺼번에) · 음표를 누른 채 다른 음표로 끌기 = 이음줄 · 이음줄·크레셴도를 누르면 고치기 (끝 ○ 끌기 = 길이) · Delete = 지우기 · T = 붙임줄 ↔ 이음줄',
      'Click a note = select (Shift/Ctrl = more · drag on empty space = many) · drag from a note to another = slur · click a slur or hairpin to edit it (drag an end ○ = length) · Delete = remove · T = tie ↔ slur',
      '音符クリック = 選択 (Shift・Ctrl = 複数 · 空白をドラッグ = まとめて) · 音符から別の音符へドラッグ = スラー · スラー・クレシェンドをクリックで編集 (端の○をドラッグ = 長さ) · Delete = 削除 · T = タイ ↔ スラー')}</div>
    <div class="sub-rows"><div class="sub-row">
    <div class="seg"><button class="btn art" id="bSlur" data-act="slurTool" title="${T('이음줄 (S) — 고른 음표에 달기 · 악보의 이음줄을 누르면 여기서 고치기', 'Slur (S) — on the selected notes · click a slur in the score to edit it', 'スラー (S) — 選んだ音符に · 楽譜のスラーをクリックで編集')}">${SLUR_ICON}</button><button class="btn need-sel" data-act="tieTool" title="${T('붙임줄 (+) — 고른 음표와 바로 다음 음을 같은 높이로 이어요', 'Tie (+) — joins the selected note to the next one at the same pitch', 'タイ (+) — 選んだ音符と次の音を同じ高さでつなぐ')}">${T('붙임줄', 'Tie', 'タイ')}</button></div>
    <div class="seg">${ARTS.map(([k, g, t]) => `<button class="btn need-sel art" data-art="${k}" title="${t}">${g}</button>`).join('')}</div>
    <button class="btn need-sel" id="bGrace" data-act="grace" title="꾸밈음 (앞꾸밈음) — 고른 음표 앞에 작은 음 · ↑↓ = 꾸밈음 높이">꾸밈음</button>
    <button class="btn need-sel" id="bTri" data-act="tri" title="셋잇단 (T)">셋잇단</button>
    <div class="seg">${[[-1, '♭', '플랫 (반음 내림)'], [0, '♮', '제자리표'], [1, '♯', '샵 (반음 올림)']].map(([a, g, t]) => `<button class="btn need-sel art acc" data-act="acc" data-acc="${a}" title="${t} — 고른 음표에 · 다시 누르면 조표대로">${g}</button>`).join('')}</div>
    </div><div class="sub-row">
    <div class="seg"><button class="btn${App.dynPick ? ' on' : ''}" id="bDyn" data-act="dynPal" title="${T('셈여림 — 고른 뒤 악보에서 넣을 자리를 눌러요 (여러 곳 계속 · Esc = 끝)', 'Dynamics — pick one, then click where it goes (keep clicking · Esc = done)', '強弱 — 選んでから楽譜で入れる場所を押す (続けて · Esc = 終了)')}">${App.dynPick ? (App.dynPick === '-' ? `🗑 ${T('지우개', 'Eraser', '消しゴム')}` : `${T('셈여림', 'Dynamics', '強弱')}: <b class="dyn-g">${esc(App.dynPick)}</b>`) : T('셈여림', 'Dynamics', '強弱')} ▾</button>${App.dynPick ? `<button class="btn" data-act="dynOff" title="${T('넣기 끝 (Esc)', 'Stop (Esc)', '終了 (Esc)')}">✕</button>` : ''}</div>
    <div class="seg"><button class="btn${App.tmpPick ? ' on' : ''}" id="bTmp" data-act="tmpPal" title="${T('빠르기 (rit. · accel. · a tempo …) — 고른 뒤 악보에서 넣을 자리를 눌러요 (여러 곳 계속 · Esc = 끝)', 'Tempo (rit. · accel. · a tempo …) — pick one, then click where it goes (keep clicking · Esc = done)', '速度 (rit. · accel. · a tempo …) — 選んでから楽譜で入れる場所を押す (続けて · Esc = 終了)')}">${App.tmpPick ? (App.tmpPick === '-' ? `🗑 ${T('지우개', 'Eraser', '消しゴム')}` : `${T('빠르기', 'Tempo', '速度')}: <b class="dyn-g tmp-g">${esc(App.tmpPick)}</b>`) : T('빠르기', 'Tempo', '速度')} ▾</button>${App.tmpPick ? `<button class="btn" data-act="tmpOff" title="${T('넣기 끝 (Esc)', 'Stop (Esc)', '終了 (Esc)')}">✕</button>` : ''}</div>
    <div class="seg"><button class="btn need-sel art hp" data-act="hp" data-hp="cresc" title="${T('크레셴도 (점점 세게) — 고른 음표 처음~끝 · 끝 ○ 을 끌어 길이를 바꿔요', 'Crescendo (gradually louder) — over the selected notes · drag an end ○ to change the length', 'クレシェンド — 選んだ音符の最初〜最後 · 端の○をドラッグで長さ')}">${HP_ICON.cresc}</button><button class="btn need-sel art hp" data-act="hp" data-hp="dim" title="${T('데크레셴도 (점점 여리게) — 고른 음표 처음~끝 · 끝 ○ 을 끌어 길이를 바꿔요', 'Decrescendo (gradually softer) — over the selected notes · drag an end ○ to change the length', 'デクレシェンド — 選んだ音符の最初〜最後 · 端の○をドラッグで長さ')}">${HP_ICON.dim}</button></div>
    <button class="btn need-sel" data-act="text" title="템포·표현 글자 (rit., Swing, ♩=100 …)">글자…</button>
    <div class="seg"><button class="btn${App.clefPick ? ' on' : ''}" id="bClef" data-act="clefPal" aria-label="${T('음자리표', 'Clef', '音部記号')}" title="${T('음자리표 — 고른 음표부터 바꾸기 · 안 골랐으면 종류를 고른 뒤 악보에서 바꿀 자리를 눌러요 (음 높이는 그대로)', 'Clef — change it from the selected note · or pick one, then click where it changes (pitches stay the same)', '音部記号 — 選んだ音符から変更 · 選んでいなければ種類を選んで楽譜の場所を押す (音の高さはそのまま)')}"><span class="mus" style="font-size:17px;line-height:1">𝄞</span><span class="mus" style="font-size:17px;line-height:1;margin-left:4px">𝄢</span> ▾</button><button class="btn" id="bOtt" data-act="ottPal" title="${T('8va · 8vb — 고른 음표 처음부터 끝까지 한 옥타브 위·아래로 소리나요 · 끝 ○ 을 끌어 길이를 바꿔요', '8va · 8vb — the selected notes sound an octave higher/lower · drag an end ○ to change the length', '8va · 8vb — 選んだ音符を1オクターブ上・下で · 端の○をドラッグで長さ')}"><b class="dyn-g">8va</b> ▾</button></div>
    <span class="sep"></span>
    <button class="btn" id="bTieToggle" data-act="toggleTie" disabled>붙임줄로 바꾸기</button><button class="btn" id="bSlurDel" data-act="delSlur" disabled>지우기</button>
    ${statusButtons()}</div></div>`;
  } else if (m === 'bar') {
    const vsOn = !!(S().vspace && S().vspace.on);
    h = `<div class="hint one">마디선 클릭 = 도돌이표·겹세로줄·끝세로줄 · 마디 클릭 = 1·2번 괄호, D.S., Coda, Fine · 끌기·Shift+클릭 = 여러 마디에 괄호를 한꺼번에</div>
    <span class="sep"></span>
    <span class="mini" title="${esc(LG('줄과 줄 사이 위·아래 간격', 'Vertical space between staves', '段と段の上下の間隔'))}">↕ ${LG('마디 폭', 'Staff spacing', '段の間隔')}${vsOn ? ' 🔒' : ''}:</span>
    <button class="btn" data-act="vsDialog" title="${esc(LG('보표 사이 · 큰보표 사이 간격을 숫자로 · 간격 고정 · 쪽 채우기 · 내 기본값', 'Set gaps by number · fixed spacing · page fill · my defaults', '間隔を数値で · 固定 · ページ埋め · マイ既定値'))}">⚙ ${LG('설정', 'Settings', '設定')}</button>
    <button class="btn${VS_UI.handles ? ' on' : ''}" data-act="vsHandles" title="${esc(LG('악보 왼쪽 손잡이를 마우스·손가락·펜으로 위아래로 끌어 간격 바꾸기 (파랑 = 보표 사이 · 주황 = 큰보표 사이)', 'Drag the handles left of the score up/down with mouse, finger or pen (blue = staves · orange = systems)', '左のハンドルを上下にドラッグ'))}">↕ ${LG('손잡이', 'Handles', 'ハンドル')}</button>
    <button class="btn" data-act="vsAuto" title="${esc(LG('쪽마다 맨 위 ~ 맨 아래 빈 곳 없이 같은 간격으로: 내용에 딱 맞게(쪽 수 줄이기) · 넉넉하게(템플릿 기본값) · 내 기본값', 'Fill every page top to bottom with even gaps: fit to content (fewer pages) · roomy (template) · my defaults', '各ページ上から下まで均等に'))}">🪄 ${LG('전체 폭 자동 설정', 'Auto spacing', '全体の間隔を自動')} ▾</button>`;
  } else if (m === 'chord') {
    h = `<div class="hint one">${LG('마디 위 점(또는 점 사이 빈 곳 = 가장 가까운 반 박)을 클릭해 코드 입력 · Enter = 저장 · → ← = 한 박씩 (<< >>) · ↑ ↓ = 반 박씩 (◀ ▶) · Tab = 다음 점 · 빈칸으로 저장 = 지우기', 'Click a dot above a measure to type a chord · Enter = save · → ← = one beat (<< >>) · ↑ ↓ = half a beat (◀ ▶) · Tab = next dot · save empty = remove', '小節上の点をクリックしてコード入力 · Enter = 保存 · → ← = 1拍ずつ (<< >>) · ↑ ↓ = 半拍ずつ (◀ ▶) · Tab = 次の点 · 空で保存 = 削除').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`;
  } else if (m === 'lyric') {
    const n = S().lyricLines || 1;
    h = `<div class="hint">절 칸(1절·2절…)을 눌러 그 절 가사 쓰기 · 빈 칸은 비워 두면 안 나와요 (후렴처럼 1절만 쓰는 줄) · 음표 머리·쉼표 하나 = 한 음절 · 붙임줄·이음줄로 이어진 음 = - · [두근] 또는 글자를 드래그해 ✓ 한 음절로 = 한 음에 여러 글자 · _ = 한 음 건너뛰기 · 띄어쓰기 두 칸 = 빈 음 · 줄씩 쓸 때 | = 다음 마디${staffCount(S()) > 1 ? '<span> · 합창 주고받기 = 아래 오선 바로 밑을 누르거나 [아래 성부 가사] 단추 → 그 성부만 부르는 마디에만 쓰기</span>' : ''}</div>
    <div class="seg">${Array.from({ length: n }, (_, k) => `<button class="btn" data-verse="${k}">${esc(verseLabel(S(), k))}</button>`).join('')}</div>
    <button class="btn" data-act="verseAdd" title="${esc(LG('절 하나 더 (모든 줄에 빈 칸 · "고른 줄에만"을 켜면 그 줄에만)', 'One more verse (all lines · only the chosen line when "Chosen line only" is on)', '番を追加 (全段 ·「選んだ段だけ」なら その段だけ)'))}"${n >= MAX_VERSES ? ' disabled' : ''}>＋ ${LG('절 추가', 'Verse', '番を追加')}</button>
    <button class="btn" data-act="verseDel" title="지금 고른 절을 지워요 (Ctrl+Z 로 되돌리기)"${n <= 1 ? ' disabled' : ''}>− 이 절 지우기</button>
    <button class="btn" data-act="refrainAdd" title="${esc(LG('후렴 가사 줄 하나 더 (번호 없이 "후렴" · 인쇄할 때 1. 2. 번호가 안 붙어요)', 'Add a refrain lyric line (no verse number)', 'リフレインの歌詞行を追加 (番号なし)'))}"${n >= MAX_VERSES ? ' disabled' : ''}>＋ ${LG('후렴구 추가', 'Refrain', 'リフレイン追加')}</button>
    <label class="mini" title="${esc(LG('켜면 절·후렴 추가가 마지막으로 누른 마디의 줄(오선 한 줄)에만 칸을 만들어요', 'When on, a new verse/refrain row appears only on the line you last clicked', 'オンにすると最後に押した段だけに欄を作ります'))}"><input type="checkbox" id="lyrLineOnly"${App.lyrLineOnly ? ' checked' : ''}> ${LG('고른 줄에만', 'Chosen line only', '選んだ段だけ')}</label>
    <button class="btn${App.lyrPick ? ' on' : ''}" data-act="refrainUnify" title="${esc(LG('후렴 마디를 드래그(또는 처음·끝 마디를 차례로 탭)해서 고르고 → 통일할 절을 체크 → 지금 절의 가사를 그 절들에 똑같이 복사', 'Drag over the refrain measures (or tap first and last), tick verses → copies this verse\'s lyrics to them', 'リフレインの小節をドラッグして選び → 統一する番をチェック → 今の番の歌詞をコピー'))}">${LG('후렴 가사 통일…', 'Unify refrain…', 'リフレイン統一…')}</button>
    ${lyrStaffBtns()}
    <span class="sep"></span>
    <span class="mini">입력 칸</span>
    <div class="seg"><button class="btn" data-lyrunit="measure" title="마디 하나씩 입력 · Enter = 다음 마디">마디씩</button><button class="btn" data-lyrunit="line" title="한 줄(여러 마디)을 한 번에 입력 · 음표 수대로 마디에 나눠 넣어요 · | 로 마디를 직접 나눌 수도 있어요 · Enter = 다음 줄">줄씩</button></div>
    <button class="btn" id="lyrPasteBtn" title="인터넷 등에서 복사한 가사 글 전체를 붙여 넣으면 고른 마디부터 음표마다 한 음절씩 채워요 (자동 인식이 잘못 읽은 가사를 한 번에 바꾸기)">📋 ${LG('곡 전체 붙여넣기', 'Paste whole lyrics', '歌詞をまとめて貼り付け')}</button>
    ${lyrStyBarHtml()}`;
  } else if (m === 'form') {
    h = `<div class="hint one">마디 위쪽 클릭 → Intro, Verse, Chorus … (직접 입력도 돼요)</div>`;
  } else if (m === 'measure') {
    h = `<div class="hint">마디 클릭 / Shift+클릭 / 끌기 = 마디 고르기 · 고른 마디 끌기 = 옮기기 · Ctrl+C/X/V · Delete · Insert</div>
    <button class="btn need-msel" data-act="mAdd">마디 추가하기</button>
    <button class="btn need-msel" data-act="mDel">마디 지우기</button>
    <span class="sep"></span>
    <button class="btn need-msel" data-act="lineBefore">앞에 줄 넣기</button>
    <button class="btn need-msel" data-act="lineAfter">뒤에 줄 넣기</button>
    <label class="mini">새 줄 <input id="newLineCount" type="number" min="1" max="12" value="${S().lines[0] || 4}"> 마디</label>
    <button class="btn need-msel" data-act="lineDel">줄 지우기</button>
    <span class="sep"></span>
    <span class="mini" title="${esc(LG('마디를 눌러 고른 뒤 [◂ 좁게] [넓게 ▸] 를 누르세요 · 같은 줄의 다른 마디가 그만큼 좁아지거나 넓어져요', 'Click a measure, then press [◂ Narrower] [Wider ▸] · the other measures in that line make room', '小節を選んで [◂ 狭く] [広く ▸] を押します'))}">${LG('마디 폭', 'Measure width', '小節の幅')}:</span>
    <div class="seg"><button class="btn need-msel" data-act="widthNarrow" title="${esc(LG('고른 마디를 좁게 (같은 줄 다른 마디가 넓어져요) · 단축키 [', 'Make the selected measures narrower ([)', '選んだ小節を狭く ([)'))}">◂ ${LG('좁게', 'Narrower', '狭く')}</button><button class="btn need-msel" data-act="widthWide" title="${esc(LG('고른 마디를 넓게 (같은 줄 다른 마디가 좁아져요) · 단축키 ]', 'Make the selected measures wider (])', '選んだ小節を広く (])'))}">${LG('넓게', 'Wider', '広く')} ▸</button></div>
    <button class="btn" id="bWidthEdit" data-act="widthEdit" title="${esc(LG('켜면 마디선이 파랗게 바뀌어요 → 마디선 위 파란 손잡이를 마우스로 끌어 폭을 바꿔요 · 다시 누르거나 Esc = 끝', 'Turn on, then drag the blue handles on the bar lines · press again or Esc to finish', 'オンにして小節線の青いハンドルをドラッグ · もう一度押すか Esc で終了'))}">↔ ${LG('마디선 끌기', 'Drag bar lines', '小節線ドラッグ')}</button>
    <button class="btn" data-act="widthSame" title="${esc(LG('고른 마디가 있는 줄의 마디 폭을 원래대로 (음표 수에 맞춰 자동)', 'Reset widths in the selected measure\'s line', '選んだ小節の段の幅を元に戻す'))}">${LG('이 줄 원래대로', 'Reset this line', 'この段を元に戻す')}</button>
    <button class="btn" data-act="widthAuto" title="${esc(LG('박자가 맞는 모든 줄을 음표 수에 맞춰 폭을 나눠요', 'Split widths by note count in every complete line', '全段を音符の数で幅を分けます'))}">${LG('전체 자동', 'Auto all', '全体自動')}</button>
    <span class="sep"></span>
    <button class="btn need-msel" data-act="multiRest" title="${esc(LG('고른 마디부터 여러 마디를 쉬어요 — 한 마디에 온쉼표와 숫자로 그려요 (몇 마디인지는 숫자로)', 'Rest for several measures from the selected one — drawn as one measure with a whole rest and a number', '選んだ小節から何小節か休み — 1小節に全休符と数字で表示'))}"><span class="mus">𝄻</span> ${LG('여러 마디 쉼표', 'Multi-measure rest', '複数小節休符')}</button>
    <span class="sep"></span>
    <button class="btn primary" data-act="fillAll">모든 부족한 박자를 쉼표로 채움</button>
    <button class="btn outline" data-act="fillWorked">작업한 마디만 쉼표로 채움</button>`;
  }
  sb.innerHTML = m === 'slur' ? h : h + statusButtons();   // 악상기호 탭은 둘째 버튼 줄 끝에 이미 넣었어요
  updateStatus();
}
/** 음표·화음 탭: 음표 길이 6개 + 쉼표 길이 6개 단추 */
function durRestButtons(harm) {
  const key = d => Object.keys(NUMKEY_DUR).find(k => NUMKEY_DUR[k] === d);
  return `<div class="seg">${DUR_ORDER.map(d => `<button class="btn mus" data-dur="${d}" title="${DUR_KO[d]}${harm ? ' 화음 음 얹기' : ''} (${key(d)})">${DUR_GLYPH[d]}</button>`).join('')}</div>
    <div class="seg">${DUR_ORDER.map(d => `<button class="btn mus rest" data-act="restDur" data-rdur="${d}" title="${esc(LG(...REST_KO[d]))}${harm ? esc(LG(' — 그 자리에 화음 성부 쉼표', ' — harmony-voice rest here', ' — その位置に和音声部の休符')) : esc(LG(' — 고른 음표를 이 쉼표로 · 빈 마디를 골랐으면 쉼표 넣기 (0)', ' — turns the selected notes into this rest · adds one to a selected empty measure (0)', ' — 選んだ音符をこの休符に · 空の小節なら休符を入れる (0)'))}">${REST_GLYPH[d]}</button>`).join('')}</div>`;
}
const HP_ICON = {
  cresc: '<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M24 2 L2 7 L24 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dim: '<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M2 2 L24 7 L2 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ---------- 음표 편집 ---------- */
function editNotes(fn) {
  const ns = selNotes();
  if (!ns.length) return false;
  commit(() => ns.forEach(x => { fn(x.n, x); x.n.edited = true; }));
  return true;
}
/** 길이 키·단추 · asNote = 음표 단추를 누른 것 (쉼표를 골랐으면 음표로 바꿔요 · 길이 키는 쉼표 길이만 바꿔요) */
function setDur(d, asNote) {
  // 화음 탭: 길이 키 = 고른 멜로디 음 위에 그 길이로 음 하나 얹기 (멜로디는 그대로)
  if (App.mode === 'harm') {
    const hc = App.hc, ex = asNote && hc && harmAt(hc.mi, hc.si, hc.t);
    harmPlace(d);
    if (ex && ex.rest) { const now = harmAt(hc.mi, hc.si, hc.t); if (now && now.rest && now.dur === d) harmRest(); }
    return;
  }
  if (!App.sel.length) { App.curDur = d; updateStatus(); toast(`${DUR_KO[d]}로 쓰기`); return; }
  App.curDur = d;
  editNotes((n, x) => { n.dur = d; n.full = false; n.ph = false; if (asNote && n.rest && !x.ov) { n.rest = false; if (!n.p) n.p = defaultPitch(x.si, x.mi, noteStartT(x)); } });
}
/** . = 고른 음표에 바로 점 붙이기/떼기 (화음 탭에서는 방금 얹은 화음 음에) */
function toggleDot() {
  if (App.mode === 'harm') return harmDot();
  if (!App.sel.length) return;
  const all = selNotes().every(x => x.n.dots);
  editNotes(n => { n.dots = all ? 0 : 1; n.full = false; n.ph = false; });
}
function toggleTri() { if (!App.sel.length) return; const all = selNotes().every(x => x.n.tri); editNotes(n => { n.tri = !all; n.ph = false; }); }
function toggleRest() {
  editNotes((n, x) => { n.rest = !n.rest; n.full = false; n.ph = false; if (!n.rest && !n.p) n.p = defaultPitch(x.si, x.mi, noteStartT(x)); if (n.rest) n.ps = []; });
  App.head = null;
}
function previewSel() {
  const x = selNotes()[0];
  // 화음 재생이 켜져 있으면 ←→ 이동·높이 바꾸기에도 그 박의 화음 전체를 들려줘요
  if (x && App.chordListen && playChordAt(x.mi, noteStartT(x))) return;
  if (!x || !x.n.p || x.n.rest) return;
  if (App.head && App.head.id === x.n.id) { const p = headPitch(x.n, App.head.k); if (p) Player.preview(soundMidi(p, x.si, x.mi, noteStartT(x)), App.settings); return; }
  notePitches(x.n).forEach(p => Player.preview(soundMidi(p, x.si, x.mi, noteStartT(x)), App.settings));
}
/* ----- 화음 ----- */
/** k = -1 이면 원래 음, 0.. 이면 얹은 음, -2 이하면 꾸밈음 (-2 = 첫 꾸밈음, -3 = 둘째 …) */
function headPitch(n, k) { return k <= -2 ? (n.gr || [])[-2 - k] : k < 0 ? n.p : (n.ps || [])[k]; }
function setHeadPitch(n, k, p) { if (k <= -2) n.gr[-2 - k] = p; else if (k < 0) n.p = p; else n.ps[k] = p; }
/* ----- 꾸밈음 (앞꾸밈음): n.gr = [{d, a}, …] · 박 길이를 차지하지 않고 원래 음표 바로 앞에 작게 ----- */
function toggleGrace() {
  const ns = selNotes().filter(x => !x.n.rest && x.n.p);
  if (!ns.length) { toast('꾸밈음은 음표에만 붙일 수 있어요 · 음표를 먼저 고르세요'); return; }
  const all = ns.every(x => x.n.gr && x.n.gr.length);
  commit(() => ns.forEach(({ n, mi, si }) => {
    if (all) delete n.gr;
    else if (!(n.gr && n.gr.length)) { const d = Math.min(63, n.p.d + 1); n.gr = [{ d, a: keyAlter(keyAt(mi, si), mod(d, 7)) }]; }
    n.edited = true;
  }));
  // 하나만 골랐으면 바로 꾸밈음 높이를 고칠 수 있게 그 머리를 골라 둬요
  App.head = (!all && ns.length === 1) ? { id: ns[0].n.id, k: -2 } : null;
  render();
  if (!all) { toast('꾸밈음 · ↑↓/A~G = 꾸밈음 높이 · 꾸밈음을 클릭해 고르고 Delete = 그 꾸밈음만 지우기', 3500); previewSel(); }
}
/** 박 위치 (원래 성부는 순서로, 화음 성부는 n.t) */
function noteStart(x) { return x.ov ? (x.n.t || 0) : App.lay.meas[x.mi].startsSt[x.si][x.ni]; }
/* ===== 화음 탭: 화음 성부 (멜로디와 리듬이 따로) =====
 * App.hc = { mi, si, t } : 화음 넣을 자리 (←→ 로 옮겨요)
 * 길이 키 = 그 자리에서 시작하는 화음 음 넣기 (이미 있으면 길이 바꾸기)
 * 화음 음이 멜로디와 같은 박·같은 길이면 한 기둥으로 합쳐 그려요
 */
const HARM_MAX = 16;
function harmAt(mi, si, t) { return OVr(S().measures[mi], si).find(n => (n.t || 0) === t); }
/** 그 자리에서 울리는 멜로디 음 */
function melodyAt(mi, si, t) {
  const g = App.lay.meas[mi], arr = SNr(S().measures[mi], si), c = App.ctxs[mi];
  return arr.find((n, q) => { const s0 = g.startsSt[si][q]; return s0 <= t && t < s0 + noteTicks(n, c.cap); });
}
/** ←→ 로 설 수 있는 자리: 멜로디 박 + 화음 음 시작·끝 */
function harmStops(mi, si) {
  const m = S().measures[mi], c = App.ctxs[mi], g = App.lay.meas[mi];
  const set = new Set([0]);
  (g.startsSt[si] || []).forEach(t => set.add(t));
  OVr(m, si).forEach(n => { const t = n.t || 0; set.add(t); set.add(t + noteTicks(n, c.cap)); });
  return [...set].filter(t => t < c.cap).sort((a, b) => a - b);
}
function setHC(mi, si, t, opts) {
  App.hc = { mi, si, t };
  App.staff = si;
  const h = harmAt(mi, si, t);
  App.sel = h ? [h.id] : [];
  if (!opts || !opts.keepHead) App.head = null;
  App.selMeasures = [];
  setPlayStart(mi, t);
  render();
  scrollToMeasureIfHidden(mi);
  // 화음 재생: 화음 음이 없는 자리여도 그 박의 멜로디·베이스를 같이 들려줘요
  if (App.chordListen) playChordAt(mi, t);
  else if (h) previewSel();
}
function harmNav(dir, byMeasure) {
  const hc = App.hc || { mi: 0, si: curStaff(), t: 0 };
  const M = S().measures.length;
  if (byMeasure) { const mi = hc.mi + dir; if (mi < 0 || mi >= M) return; return setHC(mi, hc.si, 0); }
  const st = harmStops(hc.mi, hc.si);
  let k = st.indexOf(hc.t);
  if (k < 0) k = st.findIndex(t => t > hc.t) - (dir > 0 ? 1 : 0);
  const nk = k + dir;
  if (nk >= 0 && nk < st.length) return setHC(hc.mi, hc.si, st[nk]);
  const mi = hc.mi + dir;
  if (mi < 0 || mi >= M) return;
  const st2 = harmStops(mi, hc.si);
  setHC(mi, hc.si, dir > 0 ? st2[0] : st2[st2.length - 1]);
}
/** 화음 음이 [t, t+len) 에 들어갈 수 있는지 (다른 화음 음과 겹치지 않게) */
function harmFits(m, si, t, len, self, cap) {
  if (t + len > cap) return '그 길이는 마디를 넘어가요';
  const clash = OVr(m, si).some(o => o !== self && (o.t || 0) < t + len && t < (o.t || 0) + noteTicks(o, cap));
  return clash ? '뒤(또는 앞) 화음 음과 겹쳐요 · 짧은 길이로 하거나 그 음을 먼저 지우세요' : '';
}
/** 길이 키: 그 자리에 화음 음 넣기 / 이미 있으면 길이 바꾸기 */
function harmPlace(d) {
  if (!App.hc) { toast('화음 넣을 자리를 먼저 고르세요 (클릭 또는 ←→)'); return; }
  const { mi, si, t } = App.hc, m = S().measures[mi], c = App.ctxs[mi];
  const ex = harmAt(mi, si, t);
  const len = DUR_T[d];
  const err = harmFits(m, si, t, len, ex, c.cap);
  if (err) { toast(err); return; }
  if (ex) {
    commit(() => { ex.dur = d; ex.dots = 0; ex.ph = false; });
  } else {
    if (OVr(m, si).length >= HARM_MAX) { toast(`화음 음은 한 마디에 ${HARM_MAX}개까지예요`); return; }
    const n2 = newNote(d, harmDefaultPitch(mi, si, t)); n2.t = t; n2.edited = true;
    const key = keyAt(mi, si); n2.ps = [];
    for (let k = 1; k < harmStackN(); k++) { const nd = n2.p.d - 2 * k; if (nd < 7) break; n2.ps.push({ d: nd, a: keyAlter(key, mod(nd, 7)) }); }
    commit(() => OV(m, si).push(n2));
  }
  App.curDur = d;
  setHC(mi, si, t);
}
/** 새 화음 음의 처음 높이: 쌓기 설정의 첫 음 (기본 = 멜로디 가장 낮은 음의 3도 아래) */
function harmDefaultPitch(mi, si, t) {
  const mel = melodyAt(mi, si, t), key = keyAt(mi, si);
  if (mel && !mel.rest && mel.p) { const low = notePitches(mel).reduce((a, q) => q.d < a.d ? q : a); const nd = Math.max(7, low.d - 2); return { d: nd, a: keyAlter(key, mod(nd, 7)) }; }
  return defaultPitch(si, mi, t);
}
/* ----- 화음 쌓기 설정: 방향(아래·위) · 간격(3도~옥타브) · 한 번에 쌓을 음(1~3) ----- */
const HARM_IVS = [[2, '3도', '3rd', '3度'], [3, '4도', '4th', '4度'], [4, '5도', '5th', '5度'], [5, '6도', '6th', '6度'], [7, '옥타브', 'Octave', 'オクターブ']];
function harmCfg() {
  if (!App.harmCfg) {
    let c = {}; try { c = JSON.parse(localStorage.getItem('bflat.harmCfg') || '{}'); } catch (e) { }
    App.harmCfg = { dir: c.dir === 1 ? 1 : -1, iv: HARM_IVS.some(x => x[0] === c.iv) ? c.iv : 2, cnt: Math.max(1, Math.min(3, (c.cnt | 0) || 1)), keep: c.keep !== false };
  }
  return App.harmCfg;
}
function harmCfgSave() { try { localStorage.setItem('bflat.harmCfg', JSON.stringify(App.harmCfg)); } catch (e) { } }
function harmCfgLabel(c) {
  c = c || harmCfg(); const iv = HARM_IVS.find(x => x[0] === c.iv) || HARM_IVS[0];
  return LG(`${iv[1]} ${c.dir < 0 ? '아래' : '위'} ×${c.cnt}`, `${iv[2]} ${c.dir < 0 ? 'below' : 'above'} ×${c.cnt}`, `${iv[3]}${c.dir < 0 ? '下' : '上'} ×${c.cnt}`);
}
/** base 음에서 설정 간격으로 cnt 음 쌓기 (조표의 음으로) */
function harmStack(base, key, c, cnt) {
  const out = [];
  for (let k = 1; k <= cnt; k++) { const d = base.d + c.dir * c.iv * k; if (d < 7 || d > 63) break; out.push({ d, a: keyAlter(key, mod(d, 7)) }); }
  return out;
}
/** 새 화음 음의 높이들: 그 자리 멜로디(아래로 쌓으면 가장 낮은 음 · 위로 쌓으면 가장 높은 음)에서 쌓아요 */
function harmNewPitches(mi, si, t) {
  const c = harmCfg(), mel = melodyAt(mi, si, t), key = keyAt(mi, si);
  if (mel && !mel.rest && mel.p) {
    const base = notePitches(mel).reduce((a, q) => (c.dir < 0 ? q.d < a.d : q.d > a.d) ? q : a);
    const r = harmStack(base, key, c, c.cnt); if (r.length) return r;
  }
  const d0 = defaultPitch(si, mi, t);
  return [d0].concat(harmStack(d0, key, c, c.cnt - 1));
}
/** 멜로디 따라 한꺼번에 쌓기: 범위의 멜로디 음마다 같은 리듬으로 화음 음 (쉼표·셋잇단은 건너뛰어요) */
function harmAuto(range) {
  const c = harmCfg(), s = S(), hc = App.hc || { mi: 0, si: curStaff(), t: 0 }, si = hc.si;
  const mis = range === 'all' ? s.measures.map((_, i) => i)
    : range === 'line' ? (l => Array.from({ length: l.count }, (_, k) => l.start + k))(lineOf(hc.mi)) : [hc.mi];
  let added = 0, kept = 0, full = 0;
  commit(() => mis.forEach(mi => {
    const m = s.measures[mi], cx = App.ctxs[mi], g = App.lay.meas[mi];
    if (!g || g.hidden) return;
    SNr(m, si).forEach((n, q) => {
      if (n.rest || !n.p || n.tri) return;
      const t = g.startsSt[si][q], len = noteTicks(n, cx.cap);
      const ex = harmAt(mi, si, t);
      if (ex) {
        if (c.keep) { kept++; return; }
        const arr = OV(m, si); arr.splice(arr.indexOf(ex), 1); removeSlursFor([ex.id]);
      }
      if (harmFits(m, si, t, len, null, cx.cap) || OVr(m, si).length >= HARM_MAX) { full++; return; }
      const P = harmNewPitches(mi, si, t);
      const n2 = newNote(n.dur, P[0]); n2.dots = n.dots || 0; n2.t = t; n2.edited = true;
      if (P.length > 1) n2.ps = P.slice(1);
      OV(m, si).push(n2); added++;
    });
  }));
  setHC(hc.mi, si, hc.t);
  toast(LG(`화음 음 ${added}개를 쌓았어요 (${harmCfgLabel()})${kept ? ` · 이미 있던 ${kept}개는 그대로` : ''}${full ? ` · 겹쳐서 못 넣은 ${full}개` : ''} · 되돌리기 Ctrl+Z`,
    `Stacked ${added} harmony notes (${harmCfgLabel()})${kept ? ` · kept ${kept} existing` : ''}${full ? ` · ${full} skipped (overlap)` : ''} · undo Ctrl+Z`,
    `和音を${added}個積みました (${harmCfgLabel()})${kept ? ` · 既存${kept}個はそのまま` : ''}${full ? ` · 重なって${full}個入らず` : ''} · 元に戻す Ctrl+Z`), 4200);
}
/** 쌓기 설정 미리보기: 작은 오선에 멜로디(검정) + 쌓을 음(파랑) */
function harmStackPreview(c) {
  const base = c.dir < 0 ? 35 : 28, ps = harmStack({ d: base, a: 0 }, 0, c, c.cnt), all = [base].concat(ps.map(p => p.d));
  const yOf = d => 60 - (d - 30) * 5;   // 아래 줄(미) = y 60 · 줄 간격 10
  const ys = all.map(yOf), top = Math.min(10, ...ys) - 12, bot = Math.max(60, ...ys) + 12;
  const lines = [0, 1, 2, 3, 4].map(k => `<line x1="10" x2="150" y1="${20 + k * 10}" y2="${20 + k * 10}" stroke="currentColor" stroke-width="1" opacity=".55"/>`).join('');
  const ledg = []; all.forEach(d => { for (let L = 28; L >= d; L -= 2) ledg.push(L); for (let L = 40; L <= d; L += 2) ledg.push(L); });
  const led = [...new Set(ledg)].map(L => `<line x1="66" x2="94" y1="${yOf(L)}" y2="${yOf(L)}" stroke="currentColor" stroke-width="1" opacity=".55"/>`).join('');
  const head = (d, col) => `<ellipse cx="80" cy="${yOf(d)}" rx="6.5" ry="4.6" transform="rotate(-20 80 ${yOf(d)})" fill="${col}"/>`;
  const sol = SOLFA_BY_LANG[I18N.lang] || SOLFA_KO, nm = d => sol[mod(d, 7)];
  return `<svg viewBox="0 ${top} 160 ${bot - top}" width="200" height="${Math.round((bot - top) * 1.25)}" aria-hidden="true">${lines}${led}${ps.map(p => head(p.d, 'var(--blue)')).join('')}${head(base, 'currentColor')}</svg>
    <div class="hs-names"><b>${LG('멜로디', 'Melody', 'メロディ')} ${nm(base)}</b> → <span>${ps.map(p => nm(p.d)).join(' · ')}</span></div>`;
}
function harmStackDialog() {
  const c = harmCfg(), hc = App.hc || { mi: 0, si: curStaff(), t: 0 }, ln = lineOf(hc.mi);
  const chips = (g, opts, cur) => `<div class="chips" data-hs="${g}">${opts.map(([v, l]) => `<button type="button" class="chip${v === cur ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  modal(`<h2>${LG('화음 쌓기 설정', 'Harmony stacking', '和音の積み設定')}</h2>
    <p class="muted">${LG('길이 키로 새 화음 음을 넣을 때와 <b>＋ 한 음 더</b>(Insert)를 누를 때 이 설정대로 쌓여요. 높이는 조표에 맞춰요.', 'New harmony notes (length keys) and <b>＋ One more</b> (Insert) stack by these settings, in the key signature.', '長さキーで和音を入れる時と <b>＋ もう1音</b>(Insert) はこの設定どおりに積みます。高さは調号に合わせます。')}</p>
    <div class="hs-grid"><div>
      <div class="fld">${LG('방향', 'Direction', '方向')}</div>${chips('dir', [[-1, LG('↓ 아래로', '↓ Below', '↓ 下へ')], [1, LG('↑ 위로', '↑ Above', '↑ 上へ')]], c.dir)}
      <div class="fld">${LG('간격', 'Interval', '間隔')}</div>${chips('iv', HARM_IVS.map(x => [x[0], LG(x[1], x[2], x[3])]), c.iv)}
      <div class="fld">${LG('한 번에 쌓을 음', 'Notes per stack', '一度に積む音')}</div>${chips('cnt', [[1, LG('1개', '1', '1音')], [2, LG('2개', '2', '2音')], [3, LG('3개', '3', '3音')]], c.cnt)}
    </div><div class="hs-prev" id="hsPrev">${harmStackPreview(c)}</div></div>
    <div class="hs-sec">
      <div class="fld"><b>${LG('멜로디 따라 한꺼번에 쌓기', 'Stack along the melody', 'メロディに沿ってまとめて積む')}</b></div>
      <p class="muted">${LG('고른 범위의 멜로디 음마다 같은 리듬으로 화음 음을 넣어요. (쉼표·셋잇단은 건너뛰어요)', 'Adds a harmony note with the same rhythm under every melody note in the range (rests and triplets are skipped).', '範囲内のメロディ音ごとに同じリズムで和音を入れます (休符・3連符は除く)。')}</p>
      ${chips('rng', [['m', LG(`이 마디 (${hc.mi + 1})`, `This measure (${hc.mi + 1})`, `この小節 (${hc.mi + 1})`)], ['line', LG(`이 줄 (${ln.start + 1}~${ln.start + ln.count})`, `This line (${ln.start + 1}–${ln.start + ln.count})`, `この段 (${ln.start + 1}〜${ln.start + ln.count})`)], ['all', LG('곡 전체', 'Whole song', '曲全体')]], App.hsRange || 'line')}
      <label class="chk"><input type="checkbox" id="hsKeep"${c.keep ? ' checked' : ''}> ${LG('이미 넣은 화음 음은 그대로 두기', 'Keep harmony notes already there', '入力済みの和音はそのまま')}</label>
    </div>
    <div class="modal-btns"><button class="btn" data-close>${LG('닫기', 'Close', '閉じる')}</button><button class="btn primary" id="hsGo">${LG('한꺼번에 쌓기', 'Stack all', 'まとめて積む')}</button></div>`, md => {
    md.addEventListener('click', e => {
      const b = e.target.closest('[data-hs] .chip'); if (!b) return;
      const g = b.parentNode.dataset.hs;
      $$('.chip', b.parentNode).forEach(x => x.classList.toggle('on', x === b));
      if (g === 'rng') { App.hsRange = b.dataset.v; return; }
      c[g] = +b.dataset.v; harmCfgSave();
      $('#hsPrev', md).innerHTML = harmStackPreview(c);
      const sb = $('#bHarmStack'); if (sb) sb.textContent = '⚙ ' + harmCfgLabel();
    });
    $('#hsKeep', md).addEventListener('change', e => { c.keep = e.target.checked; harmCfgSave(); });
    $('#hsGo', md).addEventListener('click', () => { closeModal(); harmAuto(App.hsRange || 'line'); });
  }, 'hs-modal');
}
/** 0 : 그 자리 화음 음 ↔ 쉼표 (비어 있으면 지금 길이로 화음 성부 쉼표 넣기) */
function harmRest() {
  if (!App.hc) { toast('화음 넣을 자리를 먼저 고르세요 (클릭 또는 ←→)'); return; }
  const { mi, si, t } = App.hc, m = S().measures[mi], c = App.ctxs[mi];
  const ex = harmAt(mi, si, t);
  if (ex) {
    if (ex.rest) commit(() => { ex.rest = false; ex.ph = false; if (!ex.p) ex.p = harmDefaultPitch(mi, si, t); });
    else commit(() => { ex.rest = true; ex.ps = []; ex.ph = false; removeSlursFor([ex.id]); });
  } else {
    if (OVr(m, si).length >= HARM_MAX) { toast(`화음 음은 한 마디에 ${HARM_MAX}개까지예요`); return; }
    // 지금 길이가 안 들어가면 들어가는 가장 긴 길이로
    const order = DUR_ORDER;
    const cands = order.slice(Math.max(0, order.indexOf(App.curDur)));
    const d = cands.find(x => !harmFits(m, si, t, DUR_T[x], null, c.cap));
    if (!d) { toast(harmFits(m, si, t, DUR_T[cands[cands.length - 1]], null, c.cap)); return; }
    const n2 = newNote(d, null, true); n2.t = t; n2.edited = true;
    commit(() => OV(m, si).push(n2));
    // 새 쉼표는 그 끝 자리로 넘어가요 (둘째 성부를 쭉 입력)
    const end = t + DUR_T[d];
    App.head = null;
    if (end < App.ctxs[mi].cap) return setHC(mi, si, end);
    if (mi + 1 < S().measures.length) return setHC(mi + 1, si, 0);
  }
  App.head = null;
  setHC(mi, si, t);
}
/** . : 그 자리 화음 음에 바로 점 */
function harmDot() {
  const hc = App.hc; const ex = hc && harmAt(hc.mi, hc.si, hc.t);
  if (!ex) { toast('이 자리에 화음 음이 없어요 · 먼저 길이 키로 넣으세요'); return; }
  const m = S().measures[hc.mi], c = App.ctxs[hc.mi];
  const nd = ex.dots ? 0 : 1, len = Math.round(DUR_T[ex.dur] * (nd ? 1.5 : 1));
  const err = harmFits(m, hc.si, hc.t, len, ex, c.cap);
  if (err) { toast(err); return; }
  commit(() => ex.dots = nd);
  setHC(hc.mi, hc.si, hc.t);
}
/** ↑↓ · A~G : 그 자리 화음 음 높이 (화음 음 안의 한 머리를 클릭해 골랐으면 그것만) */
function harmPitch(dir, kind, letter) {
  const hc = App.hc; let ex = hc && harmAt(hc.mi, hc.si, hc.t);
  // 빈 자리에서 A~G = 지금 길이로 화음 음(둘째 성부) 넣고 다음 자리로 (한 줄을 쭉 입력)
  if (!ex && letter && hc) return harmEnterLetter(letter);
  // 방금 A~G 로 넣고 넘어온 자리면 ↑↓ 는 방금 넣은 음을 고쳐요
  let lastOne = false;
  if (!ex && hc) { const lx = harmLastAt(hc); if (lx) { ex = lx; lastOne = true; } }
  if (!ex) { toast('멜로디는 잠겨 있어요 · 이 자리에 화음 음을 먼저 넣으세요 (길이 키 또는 A~G)'); return; }
  const key = keyAt(hc.mi, hc.si);
  // 쉼표면 높이 키 = 다시 음으로
  if (ex.rest || !ex.p) { commit(() => { ex.rest = false; if (!ex.p) ex.p = harmDefaultPitch(hc.mi, hc.si, hc.t); }); if (!letter) return setHC(hc.mi, hc.si, hc.t); }
  const shift = p => {
    p = { d: p.d, a: p.a };
    if (letter) { const step = STEPS.indexOf(letter); let best = null; for (let o = 1; o <= 7; o++) { const d = o * 7 + step; if (best === null || Math.abs(d - p.d) < Math.abs(best - p.d)) best = d; } return { d: best, a: keyAlter(key, step) }; }
    if (kind === 'oct') p.d += 7 * dir;
    else if (kind === 'semi') p = midiToPitch(pitchMidi(p) + dir, key, dir);
    else { p.d += dir; p.a = keyAlter(key, mod(p.d, 7)); }
    p.d = Math.max(7, Math.min(63, p.d));
    return p;
  };
  const hd = App.head && App.head.id === ex.id ? App.head.k : null;
  commit(() => {
    if (hd !== null && hd >= 0) ex.ps[hd] = shift(ex.ps[hd]);
    else if (hd === -1 || letter) ex.p = shift(ex.p);
    else { ex.p = shift(ex.p); ex.ps = (ex.ps || []).map(shift); }
  });
  setHC(hc.mi, hc.si, hc.t, { keepHead: true });
  if (lastOne && ex.p) Player.preview(soundMidi(ex.p, hc.si, hc.mi, hc.t), App.settings);
}
/** 방금 A~G 로 넣고 커서가 다음 자리로 넘어갔다면 그 음 (↑↓ 로 바로 고치게) */
function harmLastAt(hc) {
  const L = App.hcLast;
  if (!L || L.at.mi !== hc.mi || L.at.si !== hc.si || L.at.t !== hc.t) return null;
  const n = OVr(S().measures[L.mi], L.si).find(x => x.id === L.id);
  return n && !n.rest ? n : null;
}
/** 빈 자리 A~G : 지금 길이(안 들어가면 들어가는 가장 긴 길이)로 화음 음 하나 넣고 그 음 끝 자리로 넘어가요 */
function harmEnterLetter(letter) {
  const { mi, si, t } = App.hc, m = S().measures[mi], c = App.ctxs[mi];
  if (OVr(m, si).length >= HARM_MAX) { toast(`화음 음은 한 마디에 ${HARM_MAX}개까지예요`); return; }
  const order = DUR_ORDER;
  const cands = order.slice(Math.max(0, order.indexOf(App.curDur || 'q')));
  const d = cands.find(x => !harmFits(m, si, t, DUR_T[x], null, c.cap));
  if (!d) { toast(harmFits(m, si, t, DUR_T[cands[cands.length - 1]], null, c.cap)); return; }
  const key = keyAt(mi, si), step = STEPS.indexOf(letter), ref = harmDefaultPitch(mi, si, t);
  let best = null; for (let o = 1; o <= 8; o++) { const dd = o * 7 + step; if (dd < 7 || dd > 63) continue; if (best === null || Math.abs(dd - ref.d) < Math.abs(best - ref.d)) best = dd; }
  const n2 = newNote(d, { d: best, a: keyAlter(key, step) }); n2.t = t; n2.edited = true; n2.ps = [];
  commit(() => OV(m, si).push(n2));
  const end = t + DUR_T[d];
  const nx = end < App.ctxs[mi].cap ? { mi, t: end } : (mi + 1 < S().measures.length ? { mi: mi + 1, t: 0 } : { mi, t });
  App.hcLast = { id: n2.id, mi, si, at: { mi: nx.mi, si, t: nx.t } };
  setHC(nx.mi, si, nx.t);
  Player.preview(soundMidi(n2.p, si, mi, t), App.settings);
}
/** 화음 음 하나에 쌓을 수 있는 음 수 (머리) */
const HARM_TONES_MAX = 6;
/** 길이 단추로 새 화음 음을 넣을 때 한 번에 쌓을 음 수 (1~4 · 이 기기에 기억) */
function harmStackN() { const n = +App.settings.harmStack; return n >= 1 && n <= 4 ? n : 1; }
/** Insert : 그 자리 화음 음에 한 음 더 · dir = -1 맨 아래 음의 3도 아래 (기본) · +1 맨 위 음의 3도 위 */
function harmAddTone(dir) {
  dir = dir > 0 ? 1 : -1;
  const hc = App.hc; const ex = hc && harmAt(hc.mi, hc.si, hc.t);
  if (!ex) { toast(LG('이 자리에 화음 음이 없어요 · 먼저 길이 단추로 화음 음을 넣으세요', 'No harmony note here · add one with a length button first', 'ここに和音の音がありません')); return; }
  if (ex.rest || !ex.p) { toast('쉼표에는 음을 더할 수 없어요 · ↑↓ 나 0 으로 먼저 음으로 바꾸세요'); return; }
  const ps = notePitches(ex);
  if (ps.length >= HARM_TONES_MAX) { toast(LG(`한 자리에 화음 음은 ${HARM_TONES_MAX}개까지예요`, `Up to ${HARM_TONES_MAX} tones in one place`, `1か所に${HARM_TONES_MAX}音まで`)); return; }
  const key = keyAt(hc.mi, hc.si);
  const edge = ps.reduce((a, q) => (dir < 0 ? q.d < a.d : q.d > a.d) ? q : a);
  // 멜로디 음과 같은 자리는 건너뛰어요 (같은 음을 두 번 쌓지 않게)
  const mel = melodyAt(hc.mi, hc.si, hc.t), taken = new Set(ps.map(q => q.d).concat(mel && !mel.rest && mel.p ? notePitches(mel).map(q => q.d) : []));
  let nd = edge.d + 2 * dir; while (taken.has(nd) && nd > 7 && nd < 63) nd += 2 * dir;
  nd = Math.max(7, Math.min(63, nd));
  if (taken.has(nd)) { toast(LG('더 쌓을 자리가 없어요 (너무 높거나 낮아요)', 'No room to stack further (too high or low)', 'これ以上重ねられません')); return; }
  commit(() => ex.ps = (ex.ps || []).concat([{ d: nd, a: keyAlter(key, mod(nd, 7)) }]));
  App.head = { id: ex.id, k: ex.ps.length - 1 };   // 방금 쌓은 음이 골라져서 ↑↓ 로 바로 높이를 고쳐요
  setHC(hc.mi, hc.si, hc.t, { keepHead: true });
}
/** − 빼기 : 고른 머리(없으면 마지막에 쌓은 음)를 빼요 · 한 음만 남으면 그 음은 그대로 (지우기는 ⌫) */
function harmDelTone() {
  const hc = App.hc; const ex = hc && harmAt(hc.mi, hc.si, hc.t);
  if (!ex || ex.rest) { toast(LG('이 자리에 화음 음이 없어요', 'No harmony note here', 'ここに和音の音がありません')); return; }
  const hd = App.head && App.head.id === ex.id ? App.head.k : null;
  if (!ex.ps || !ex.ps.length) { toast(LG('한 음만 남았어요 · 이 화음 음을 지우려면 ⌫ (Delete)', 'Only one tone left · press ⌫ (Delete) to remove this harmony note', '1音だけです · 消すには ⌫')); return; }
  commit(() => {
    if (hd !== null && hd >= 0) ex.ps.splice(hd, 1);
    else if (hd === -1) { ex.p = ex.ps.shift(); }   // 맨 처음 음을 골랐으면 그 음을 빼고 다음 음이 그 자리로
    else ex.ps.pop();
  });
  App.head = null;
  setHC(hc.mi, hc.si, hc.t);
}
/** Delete : 그 자리 화음 음 지우기 (한 머리만 골랐으면 그 머리만) */
function harmDelete() {
  const hc = App.hc; const ex = hc && harmAt(hc.mi, hc.si, hc.t);
  if (!ex) { toast('멜로디는 잠겨 있어요 · 지울 화음 음이 이 자리에 없어요'); return; }
  const hd = App.head && App.head.id === ex.id ? App.head.k : null;
  if (hd !== null && hd >= 0) commit(() => ex.ps.splice(hd, 1));
  else commit(() => { const arr = OV(S().measures[hc.mi], hc.si); arr.splice(arr.indexOf(ex), 1); removeSlursFor([ex.id]); });
  App.head = null;
  setHC(hc.mi, hc.si, hc.t);
}

function moveStep(dir, kind) {
  const hd = App.head;
  const ok = editNotes((n, x) => {
    if (n.rest) { n.rest = false; if (!n.p) n.p = defaultPitch(x.si, x.mi, noteStartT(x)); return; }
    if (!n.p) n.p = defaultPitch(x.si, x.mi, noteStartT(x));
    const key = keyAt(x.mi, x.si);
    // 화음의 한 음만 고른 상태면 그 음만, 아니면 화음 전체를 함께
    // (음표 전체를 옮기면 꾸밈음도 같이)
    const ks = (hd && hd.id === n.id) ? [hd.k] : [-1].concat((n.ps || []).map((_, k) => k), (n.gr || []).map((_, g) => -2 - g));
    ks.forEach(k => {
      let p = headPitch(n, k); if (!p) return;
      p = { d: p.d, a: p.a };
      if (kind === 'oct') p.d += 7 * dir;
      else if (kind === 'semi') p = midiToPitch(pitchMidi(p) + dir, key, dir);
      else { p.d += dir; p.a = keyAlter(key, mod(p.d, 7)); }
      p.d = Math.max(7, Math.min(63, p.d));
      setHeadPitch(n, k, p);
    });
  });
  if (ok) previewSel();
}
/** 우클릭 메뉴 "옥타브 올리기·내리기": 고른 음표들을 통째로 (화음 머리·꾸밈음까지) 한 옥타브 옮겨요
 *  쉼표는 그대로 · 악보 범위를 넘어가는 음표는 건드리지 않아요 */
function octaveNotes(ids, dir) {
  const ns = ids.map(findNote).filter(x => x && !x.n.rest && x.n.p);
  if (!ns.length) { toast(LG('옮길 음표가 없어요 (쉼표만 골랐어요)', 'No notes to move (only rests selected)', '移動する音符がありません')); return; }
  const heads = n => [-1].concat((n.ps || []).map((_, k) => k), (n.gr || []).map((_, g) => -2 - g));
  const fits = n => heads(n).every(k => { const p = headPitch(n, k); return !p || (p.d + 7 * dir >= 7 && p.d + 7 * dir <= 63); });
  const ok = ns.filter(x => fits(x.n)), skip = ns.length - ok.length;
  if (!ok.length) { toast(LG('더 옮길 수 없어요 (음역 끝)', 'Can\'t go further (end of range)', 'これ以上移動できません')); return; }
  commit(() => ok.forEach(x => {
    heads(x.n).forEach(k => { const p = headPitch(x.n, k); if (p) setHeadPitch(x.n, k, { d: p.d + 7 * dir, a: p.a }); });
    x.n.edited = true;
  }));
  App.sel = ok.map(x => x.n.id); App.head = null; render(); previewSel();
  const up = dir > 0;
  toast(LG(`음표 ${ok.length}개 한 옥타브 ${up ? '올렸어요' : '내렸어요'}${skip ? ` · ${skip}개는 음역 끝이라 그대로` : ''} (되돌리기 Ctrl+Z)`,
    `Moved ${ok.length} note(s) an octave ${up ? 'up' : 'down'}${skip ? ` · ${skip} left (end of range)` : ''} (undo: Ctrl+Z)`,
    `音符 ${ok.length}個を1オクターブ${up ? '上げました' : '下げました'}${skip ? ` · ${skip}個は音域の端` : ''}`));
}
/** 고른 마디가 덮는 줄: 음표 탭(여러 줄 악보)은 지금 줄만 파랗게 고르니까 그 줄만 · 그 밖에는 모든 줄 */
function selMeasureStaves() { return App.mode === 'note' && nStaves() > 1 ? [curStaff()] : Array.from({ length: nStaves() }, (_, k) => k); }
/** 고른 마디들 안의 음표 id 전부 (멜로디 + 화음 성부) */
function measureNoteIds(idx, staves) {
  const ms = S().measures, out = [];
  idx.forEach(mi => { const m = ms[mi]; if (m) staves.forEach(si => SNr(m, si).concat(OVr(m, si)).forEach(n => out.push(n.id))); });
  return out;
}
/** 우클릭 메뉴의 옥타브 대상: 고른 마디 위면 그 마디들의 음표 전부 · 여러 음표를 고른 채면 그 음표들 · 아니면 누른 음 하나 */
function octTargets(mi, si, id) {
  const st = selMeasureStaves();
  if (App.selMeasures.length && App.selMeasures.includes(mi) && (si === null || st.includes(si))) return { ids: measureNoteIds(App.selMeasures, st), measures: true };
  if (App.sel.length > 1 && (id === null || App.sel.includes(id))) return { ids: App.sel.slice(), measures: false };
  return { ids: id === null ? [] : [id], measures: false };
}
const octItems = n => [
  { v: 'octUp', label: '↑ ' + LG(`옥타브 올리기${n > 1 ? ` (${n}개)` : ''}`, `Octave up${n > 1 ? ` (${n})` : ''}`, `1オクターブ上げる${n > 1 ? ` (${n})` : ''}`) },
  { v: 'octDown', label: '↓ ' + LG(`옥타브 내리기${n > 1 ? ` (${n}개)` : ''}`, `Octave down${n > 1 ? ` (${n})` : ''}`, `1オクターブ下げる${n > 1 ? ` (${n})` : ''}`) },
];
/** ♭ ♮ ♯ 단추: 고른 음표의 같은 자리(줄·칸)에 임시표 (화음이면 모든 머리 · 한 머리만 골랐으면 그 머리)
 *  이미 그 임시표면 다시 누를 때 조표대로 돌아가요 */
function setAccidental(a) {
  const hd = App.head;
  const ns = selNotes().filter(x => !x.n.rest && x.n.p);
  if (!ns.length) { toast(LG('임시표는 음표에만 붙여요 · 음표를 먼저 고르세요', 'Accidentals go on notes · select a note first', '臨時記号は音符に付けます · 先に音符を選んでください')); return; }
  const heads = n => (hd && hd.id === n.id) ? [hd.k] : [-1].concat((n.ps || []).map((_, k) => k));
  const all = ns.every(x => heads(x.n).every(k => { const p = headPitch(x.n, k); return !p || p.a === a; }));
  const ok = editNotes((n, x) => {
    if (n.rest || !n.p) return;
    const key = keyAt(x.mi, x.si);
    heads(n).forEach(k => { const p = headPitch(n, k); if (p) setHeadPitch(n, k, { d: p.d, a: all ? keyAlter(key, mod(p.d, 7)) : a }); });
  });
  if (ok) previewSel();
}
/** 쉼표 단추: 고른 음표 → 그 길이 쉼표 · 빈 마디를 골랐으면 쉼표 하나 넣기 · 화음 탭은 그 자리에 화음 성부 쉼표 */
function setRestDur(d) {
  if (App.mode === 'harm') {
    if (!App.hc) { toast('화음 넣을 자리를 먼저 고르세요 (클릭 또는 ←→)'); return; }
    harmPlace(d);
    const hc = App.hc, ex = hc && harmAt(hc.mi, hc.si, hc.t);
    if (ex && ex.dur === d && !ex.rest) harmRest();
    return;
  }
  App.curDur = d;
  if (!App.sel.length) {
    const em = emptyCursor();
    if (em !== null) return addToEmptyMeasure(em, 'rest');
    toast(LG('쉼표로 바꿀 음표(또는 빈 마디)를 먼저 고르세요', 'Select notes (or an empty measure) first', '休符にする音符(または空の小節)を先に選んでください'));
    updateStatus(); return;
  }
  editNotes(n => { n.rest = true; n.dur = d; n.full = false; n.ph = false; n.ps = []; delete n.gr; });
  App.head = null;
}
/* ----- 크레셴도 · 데크레셴도 (헤어핀): s.hairpins = [{ id, type: 'cresc'|'dim', si, a: { m: 마디 id, t }, b: { m, t } }]
 *  양 끝은 박 위치(틱)라서 음표와 상관없이 자유롭게 늘이고 줄여요 */
function hpIndex() { const map = new Map(); S().measures.forEach((m, i) => map.set(m.id, i)); return map; }
function addHairpin(type) {
  const ns = selNotes().filter(x => !x.ov);
  if (!ns.length) { toast(LG('크레셴도·데크레셴도를 달 음표를 먼저 고르세요 (여러 개 = 처음~끝)', 'Select notes first (several = first to last)', '先に音符を選んでください (複数 = 最初〜最後)')); return; }
  const first = ns[0], last = ns[ns.length - 1];
  const ms = S().measures;
  const endT = noteStart(last) + noteTicks(last.n, App.ctxs[last.mi].cap);
  const hp = { id: uid(), type, si: first.si, a: { m: ms[first.mi].id, t: noteStart(first) }, b: { m: ms[last.mi].id, t: Math.max(endT, noteStart(first) + 1) } };
  if (ns.length === 1 && endT - noteStart(first) < App.ctxs[first.mi].beat) hp.b.t = Math.min(App.ctxs[first.mi].cap, noteStart(first) + App.ctxs[first.mi].beat * 2);
  commit(() => { S().hairpins = (S().hairpins || []).concat(hp); });
  App.selHp = hp.id; App.selSlur = null;
  render();
  toast(LG('양 끝 ○ 을 끌어 길이를 바꿔요 · 가운데를 끌면 통째로 옮겨요 · Delete = 지우기', 'Drag an end ○ to change the length · drag the middle to move it · Delete = remove', '端の○をドラッグで長さ · 真ん中をドラッグで移動 · Delete = 削除'), 3200);
}
function deleteHairpin() {
  const id = App.selHp; if (!id) return;
  commit(() => { S().hairpins = (S().hairpins || []).filter(x => x.id !== id); });
  App.selHp = null; render();
}
/** 누른 곳의 헤어핀: 고른 것의 끝 ○ 먼저 · 그다음 몸통 */
function hpGrab(p) {
  const lay = App.lay; if (!lay || !lay.hps) return null;
  const tol = isTouchUI() ? Math.max(8, 20 / UZ()) : 7;
  const ends = App.selHp && lay.hpEnds && lay.hpEnds[App.selHp];
  if (ends) for (const k of ['a', 'b']) { const e = ends[k]; if (e && e.page === p.page && Math.hypot(e.x - p.x, e.y - p.y) < tol + 2) return { id: App.selHp, end: k }; }
  for (const sg of lay.hps) if (sg.page === p.page && p.x >= sg.x1 - 3 && p.x <= sg.x2 + 3 && Math.abs(p.y - sg.y) < sg.h / 2 + tol) return { id: sg.id, end: 'both' };
  return null;
}
/** 악보 위 한 점 → 헤어핀 끝 자리 { m, t } (마디 안 박 위치 · 자유롭게) */
function hpPosAt(pt) {
  const h = hit(pt); if (!h || !h.g) return null;
  const g = h.g.hidden ? App.lay.meas[h.g.mrFirst] : h.g;
  const t = Math.max(0, Math.min(App.ctxs[g.mi].cap, Math.round(xTick(g, pt.x))));
  return { m: S().measures[g.mi].id, t };
}
function hpOrder(pos, idx) { return idx.get(pos.m) * 1e6 + pos.t; }
function startHpDrag(gr, p) {
  const hp = (S().hairpins || []).find(x => x.id === gr.id); if (!hp) return;
  App.selHp = hp.id; App.selSlur = null; App.sel = [];
  const ends = App.lay.hpEnds[hp.id];
  App.drag = { type: 'hp', id: hp.id, end: gr.end, p0: p, a0: { ...hp.a }, b0: { ...hp.b }, ea: ends && ends.a, eb: ends && ends.b, pushed: false, moved: false };
  render();
}
function moveHpDrag(p) {
  const d = App.drag, hp = (S().hairpins || []).find(x => x.id === d.id); if (!hp || !p) return;
  if (!d.moved && Math.hypot(p.x - d.p0.x, p.y - d.p0.y) < 3) return;
  const idx = hpIndex();
  let a = hp.a, b = hp.b;
  if (d.end === 'a') a = hpPosAt(p) || a;
  else if (d.end === 'b') b = hpPosAt(p) || b;
  else if (d.ea && d.eb) {
    const dx = p.x - d.p0.x, dy = p.y - d.p0.y;
    const na = hpPosAt({ page: d.ea.page, x: d.ea.x + dx, y: d.ea.y + dy }), nb = hpPosAt({ page: d.eb.page, x: d.eb.x + dx, y: d.eb.y + dy });
    if (na && nb) { a = na; b = nb; }
  }
  if (hpOrder(b, idx) - hpOrder(a, idx) < 2) return;   // 끝이 처음보다 앞으로 넘어가지 않게
  if (!d.pushed) { History.push(S()); d.pushed = true; }
  d.moved = true;
  hp.a = a; hp.b = b;
  render();
}
/* ----- 곡 중간 음자리표 (악상기호 탭 [음자리표 ▾] · 저장 모양과 계산은 model.js) ----- */
const CLEF_PICKS = [['treble', '𝄞', '높은음자리표', 'Treble clef', 'ト音記号'], ['bass', '𝄢', '낮은음자리표', 'Bass clef', 'ヘ音記号'],
  ['c3', '𝄡', '가온음자리표 (알토)', 'Alto clef', 'ハ音記号 (アルト)'], ['c4', '𝄡', '가온음자리표 (테너)', 'Tenor clef', 'ハ音記号 (テノール)']];
function clefName(cl) { const c = CLEF_PICKS.find(x => x[0] === cl); return c ? LG(c[2], c[3], c[4]) : LG('가온음자리표', 'C clef', 'ハ音記号'); }
function clefItems(cur) { return CLEF_PICKS.map(([v, g, ko, en, ja]) => ({ v, html: `<span class="mus">${g}</span> ${esc(LG(ko, en, ja))}`, on: v === cur })); }
function clefPalette(btn) {
  const r = btn.getBoundingClientRect(), items = clefItems(App.clefPick);
  if (App.clefPick) items.unshift({ v: 'off', html: `✕ ${esc(LG('넣기 끝', 'Stop placing', '入力を終了'))} <kbd>Esc</kbd>` }, '-');
  popMenu(r.left, r.bottom + 4, items, v => clefPickSet(v === 'off' ? null : v), LG('음자리표 — 고른 자리부터 바뀌어요 (음 높이는 그대로)', 'Clef — changes from here on (pitches stay the same)', '音部記号 — ここから変わります (音の高さはそのまま)'));
}
function clefPickSet(v) {
  const was = App.clefPick || App.dynPick || App.tmpPick;
  App.clefPick = v || null;
  if (v) { App.dynPick = null; App.tmpPick = null; }
  const ns = v && !was ? selNotes() : [];
  if (ns.length) {   // 고른 음표가 있으면 그 자리부터 바로 바꾸고 끝
    const x = ns.map(f => ({ f, t: noteStartT(f) })).sort((a, b) => a.f.mi - b.f.mi || a.t - b.t)[0];
    App.clefPick = null;
    clefPut(x.f.mi, x.f.si, x.t, v);
  } else if (v) toast(LG(`${clefName(v)} — 악보에서 바꿀 자리(음표)를 누르세요 · Esc = 끝`, `${clefName(v)} — click the note where it should change · Esc = done`, `${clefName(v)} — 変える場所(音符)を押す · Esc = 終了`), 3600);
  buildSubbar(); render();
}
/** 여기부터 음자리표 바꾸기 */
function clefPut(mi, si, t, cl) {
  if (clefAt(App.ctxs[mi], si, t) === cl) { toast(LG(`여기는 이미 ${clefName(cl)}예요`, `Already ${clefName(cl)} here`, `ここはもう${clefName(cl)}です`)); return; }
  commit(() => setClefAt(S(), mi, si, t, cl));
  toast(LG(`${mi + 1}마디부터 ${clefName(cl)}로 바꿨어요 (음 높이는 그대로) · 작은 음자리표를 누르면 바꾸기·지우기`, `${clefName(cl)} from m. ${mi + 1} (pitches unchanged) · click the small clef to change or remove it`, `${mi + 1}小節から${clefName(cl)} (音の高さはそのまま) · 小さい音部記号を押すと変更・削除`), 3600);
}
/** 넣기 상태에서 악보를 눌렀을 때: 누른 음표(빈 곳이면 그 줄에서 가장 가까운 음표 · 빈 마디면 마디 처음)부터 */
function clefPickAt(h, p) {
  if (!h.sys) return;
  let g = h.note;
  if (!g && h.g) { let bd = 1e9; (h.g.notesGeo || []).forEach(n => { if (n.si !== h.si || n.ov) return; const d = Math.abs(n.x - p.x); if (d < bd) { bd = d; g = n; } }); }
  const f = g && findNote(g.id), mi = f ? f.mi : h.mi; if (mi === null || mi === undefined) return;
  const v = App.clefPick; App.clefPick = null; App.sel = []; buildSubbar();
  clefPut(mi, f ? f.si : h.si || 0, f && !(f.n.full) ? noteStartT(f) : 0, v);
  render();
}
/** 악보의 작은 음자리표를 눌렀을 때: 바꾸기 · 지우기 */
function midClefMenu(c, x, y) {
  App.selClef = { mi: c.mi, si: c.si, t: c.t }; App.sel = []; App.selSlur = null; App.selHp = null; App.selOtt = null; render();
  popMenu(x, y, [{ v: '-', html: `🗑 ${esc(LG('음자리표 지우기 (앞 음자리표 그대로)', 'Remove clef change', '音部記号の変更を削除'))} <kbd>Delete</kbd>` }, '-'].concat(clefItems(c.clef)), v => {
    if (v === '-') return deleteMidClef();
    commit(() => setClefAt(S(), c.mi, c.si, c.t, v)); App.selClef = null; render();
  }, `${c.mi + 1}${LG('마디부터', ' · from this m', '小節から')} · ${LG('음자리표', 'Clef', '音部記号')}`);
}
function deleteMidClef() {
  const c = App.selClef; if (!c) return;
  App.selClef = null;
  commit(() => removeClefAt(S(), c.mi, c.si, c.t));
  toast(LG('음자리표 바꿈을 지웠어요 (음 높이는 그대로)', 'Clef change removed (pitches unchanged)', '音部記号の変更を削除しました (音の高さはそのまま)'));
}
/** 마디를 지우고·옮기고·끼워 넣어도 나머지 마디는 보던 음자리표 그대로 · more = () => [[마디 id, [줄마다 음자리표]]] 새로 들어온 마디 것 */
function keepClefs(fn, more) {
  const s = S();
  const was = more || s.measures.some(m => m.clefs) ? new Map(computeContexts(s).map((c, i) => [s.measures[i].id, c.clefs.slice()])) : null;
  fn();
  if (!was) return;
  if (more) more().forEach(([id, cl]) => was.set(id, cl));
  const cur = Array.from({ length: staffCount(s) }, (_, si) => staffClef(s, si));
  s.measures.forEach(m => {
    const w = was.get(m.id);
    cur.forEach((_, si) => {
      let Lc = clefList(m, si);
      if (w && clefOk(w[si])) {
        Lc = Lc.filter(e => e.t > 0);
        if (w[si] !== cur[si]) Lc = [{ t: 0, clef: w[si] }].concat(Lc);
        if (Lc.length) { m.clefs = m.clefs || {}; m.clefs[si] = Lc; } else if (m.clefs) delete m.clefs[si];
      }
      if (Lc.length) cur[si] = Lc[Lc.length - 1].clef;
    });
  });
  tidyClefs(s);
}
/* ----- 8va · 8vb (옥타브 기호): s.ottavas (model.js) ----- */
const OTT_PICKS = [[1, '한 옥타브 위로 소리나요', 'sounds an octave higher', '1オクターブ上で鳴る'], [-1, '한 옥타브 아래로 소리나요', 'sounds an octave lower', '1オクターブ下で鳴る'],
  [2, '두 옥타브 위로 소리나요', 'sounds two octaves higher', '2オクターブ上で鳴る'], [-2, '두 옥타브 아래로 소리나요', 'sounds two octaves lower', '2オクターブ下で鳴る']];
const ottG = k => `<b class="dyn-g">${OTT_NAME[k]}</b>`;
function ottPalette(btn) {
  if (!selNotes().length) { toast(LG('8va를 걸 음표를 먼저 고르세요 (여러 개 = 처음~끝 · 빈 곳 끌기 = 한꺼번에)', 'Select the notes for the 8va first (several = first to last)', '先に音符を選んでください (複数 = 最初〜最後)'), 3200); return; }
  const r = btn.getBoundingClientRect();
  popMenu(r.left, r.bottom + 4, OTT_PICKS.map(([k, ko, en, ja]) => ({ v: 's' + k, html: `${ottG(k)}<span class="muted">${esc(LG(ko, en, ja))}</span>` })).concat('-',
    [1, -1].map(k => ({ v: 'w' + k, html: `${ottG(k)}<span class="muted">${esc(k > 0 ? LG('소리는 그대로 · 음표를 한 옥타브 내려 적기 (덧줄 줄이기)', 'same sound · write the notes an octave lower (fewer ledger lines)', '音はそのまま · 音符を1オクターブ下げて書く (加線を減らす)')
      : LG('소리는 그대로 · 음표를 한 옥타브 올려 적기 (덧줄 줄이기)', 'same sound · write the notes an octave higher (fewer ledger lines)', '音はそのまま · 音符を1オクターブ上げて書く (加線を減らす)'))}</span>` }))),
    v => addOttava(+v.slice(1), v[0] === 'w'), LG('8va — 고른 음표 처음부터 끝까지', '8va — over the selected notes', '8va — 選んだ音符の最初から最後まで'));
}
/** 구간 안의 음표(꾸밈음·화음·둘째 성부까지)를 d 칸 옮겨 적기 */
function ottRewrite(o, dSteps) {
  const s = S(), r = ottSpans(s).find(x => x.o === o || x.o.id === o.id); if (!r) return;
  for (let i = r.ia; i <= r.ib; i++) {
    const m = s.measures[i], inR = t => (i > r.ia || t >= r.ta) && (i < r.ib || t <= r.tb);
    const mv = n => notePitches(n).concat(n.gr || []).forEach(p => { p.d += dSteps; });
    let t = 0; SNr(m, r.si).forEach(n => { if (!n.rest && n.p && inR(t)) mv(n); t += noteTicks(n, App.ctxs[i].cap); });
    OVr(m, r.si).forEach(n => { if (!n.rest && n.p && inR(n.t || 0)) mv(n); });
  }
}
function addOttava(k, keepSound) {
  const all = selNotes().map(f => ({ f, t: noteStartT(f) })).sort((a, b) => a.f.mi - b.f.mi || a.t - b.t); if (!all.length) return;
  const si = all[0].f.si, ns = all.filter(x => x.f.si === si), a = ns[0], b = ns[ns.length - 1], ms = S().measures;
  const o = { id: uid(), si, k, a: { m: ms[a.f.mi].id, t: a.t }, b: { m: ms[b.f.mi].id, t: b.t } };
  const key = (i, t) => i * 1e6 + t, lo = key(a.f.mi, a.t), hi = key(b.f.mi, b.t);
  commit(() => {
    // 겹치는 옥타브 기호는 새 것으로 바꿔요
    const over = new Set(ottSpans(S()).filter(r => r.si === si && key(r.ia, r.ta) <= hi && key(r.ib, r.tb) >= lo).map(r => r.o));
    S().ottavas = (S().ottavas || []).filter(x => !over.has(x)).concat(o);
    if (keepSound) ottRewrite(o, -7 * k);
  });
  App.selOtt = o.id; App.selSlur = null; App.selHp = null; App.sel = []; render();
  toast(LG('양 끝 ○ 을 끌어 길이를 바꿔요 · 기호를 누르면 바꾸기·지우기 · Delete = 지우기', 'Drag an end ○ to change the length · click the sign to change or remove it · Delete = remove', '端の○をドラッグで長さ · 記号を押すと変更・削除 · Delete = 削除'), 3400);
}
function deleteOttava(keepSound) {
  const o = (S().ottavas || []).find(x => x.id === App.selOtt); App.selOtt = null; if (!o) return;
  commit(() => { if (keepSound) ottRewrite(o, 7 * o.k); S().ottavas = S().ottavas.filter(x => x !== o); if (!S().ottavas.length) delete S().ottavas; });
  toast(LG(`${OTT_NAME[o.k]} 를 지웠어요`, `${OTT_NAME[o.k]} removed`, `${OTT_NAME[o.k]} を削除しました`));
}
function ottMenu(id, x, y) {
  const o = (S().ottavas || []).find(q => q.id === id); if (!o) return;
  const down = o.k > 0;
  const grow = [['a-', '처음을 한 음 앞으로', 'Start one note earlier', '始めを1音前へ'], ['a+', '처음을 한 음 뒤로', 'Start one note later', '始めを1音後へ'], ['b-', '끝을 한 음 앞으로', 'End one note earlier', '終わりを1音前へ'], ['b+', '끝을 한 음 뒤로', 'End one note later', '終わりを1音後へ']];
  popMenu(x, y, [{ v: '-', html: `🗑 ${esc(LG('지우기 (음표는 그대로)', 'Remove (notes stay)', '削除 (音符はそのまま)'))} <kbd>Delete</kbd>` },
    { v: '=', html: `🗑 ${esc(down ? LG('지우고 소리 그대로 (음표를 올려 적기)', 'Remove, keep the sound (write notes higher)', '削除して音はそのまま (音符を上げて書く)') : LG('지우고 소리 그대로 (음표를 내려 적기)', 'Remove, keep the sound (write notes lower)', '削除して音はそのまま (音符を下げて書く)'))}` }, '-']
    .concat(OTT_PICKS.map(([k, ko, en, ja]) => ({ v: 'k' + k, html: `${ottG(k)}<span class="muted">${esc(LG(ko, en, ja))}</span>`, on: k === o.k }))).concat('-', grow.map(([v, ko, en, ja]) => ({ v: 'g' + v, html: `${v[1] === '-' ? '◀' : '▶'} ${esc(LG(ko, en, ja))}` }))), v => {
    if (v[0] === 'g') { ottStep(o, v[1], v[2] === '-' ? -1 : 1); return ottMenu(id, x, y); }
    if (v === '-' || v === '=') { App.selOtt = id; return deleteOttava(v === '='); }
    commit(() => { o.k = +v.slice(1); });
  }, `${LG('옥타브 기호', 'Octave sign', 'オクターブ記号')} <b>${OTT_NAME[o.k]}</b>`);
}
/** 8va 의 처음(a)·끝(b)을 한 음씩 옮기기 (손가락으로 끌기 어려울 때) */
function ottStep(o, end, dir) {
  const s = S(), si = o.si || 0, all = [], idx = hpIndex();
  s.measures.forEach((m, i) => { let t = 0; SNr(m, si).forEach(n => { all.push({ m: m.id, t }); t += noteTicks(n, App.ctxs[i].cap); }); });
  const cur = hpOrder(o[end], idx), pos = dir > 0 ? all.find(q => hpOrder(q, idx) > cur) : all.filter(q => hpOrder(q, idx) < cur).pop();
  if (!pos || (end === 'a' ? hpOrder(pos, idx) > hpOrder(o.b, idx) : hpOrder(pos, idx) < hpOrder(o.a, idx))) return;
  commit(() => { o[end] = pos; }); App.selOtt = o.id; render();
}
/** 누른 곳의 8va: 고른 것의 끝 ○ 먼저 · 그다음 글자·점선 */
function ottGrab(p) {
  const lay = App.lay; if (!lay || !lay.otts) return null;
  const tol = isTouchUI() ? Math.max(8, 20 / UZ()) : 6, ends = App.selOtt && lay.ottEnds && lay.ottEnds[App.selOtt];
  if (ends) for (const k of ['a', 'b']) { const e = ends[k]; if (e && e.page === p.page && Math.hypot(e.x - p.x, e.y - p.y) < tol + 2) return { id: App.selOtt, end: k }; }
  const o = lay.otts.find(q => q.page === p.page && p.x >= q.x1 - 3 && p.x <= q.x2 + 3 && p.y >= q.y0 - tol / 3 && p.y <= q.y1 + tol / 3);
  return o ? { id: o.id, end: 'both' } : null;
}
function startOttDrag(gr, p, e) {
  App.selOtt = gr.id; App.selSlur = null; App.selHp = null; App.sel = [];
  App.drag = { type: 'ott', id: gr.id, end: gr.end, p0: p, client: { x: e.clientX, y: e.clientY }, pushed: false, moved: false };
  render();
}
/** 끝을 끌면 그 오선에서 가장 가까운 음표에 붙어요 */
function moveOttDrag(p) {
  const d = App.drag, o = (S().ottavas || []).find(x => x.id === d.id); if (!o || !p || d.end === 'both') return;
  if (!d.moved && Math.hypot(p.x - d.p0.x, p.y - d.p0.y) < 3) return;
  const h = hit(p); if (!h || !h.g) return;
  let best = null, bd = 1e9; (h.g.notesGeo || []).forEach(n => { if (n.si !== (o.si || 0) || n.ov) return; const q = Math.abs(n.x - p.x); if (q < bd) { bd = q; best = n; } });
  if (!best) return;
  const pos = { m: S().measures[best.mi].id, t: best.t || 0 }, idx = hpIndex();
  if (d.end === 'a' ? hpOrder(pos, idx) > hpOrder(o.b, idx) : hpOrder(pos, idx) < hpOrder(o.a, idx)) return;
  if (pos.m === o[d.end].m && pos.t === o[d.end].t) return;
  if (!d.pushed) { History.push(S()); d.pushed = true; }
  d.moved = true; o[d.end] = pos; render();
}
/** 지울 마디(del)에 걸친 8va 는 남는 마디까지로 줄여요 (다 지워지면 같이 지워요) */
function ottBeforeDelete(s, del) {
  ottSpans(s).forEach(({ o, si, ia, ib }) => {
    let a = ia, b = ib;
    while (a <= ib && del.has(a)) a++;
    while (b >= a && del.has(b)) b--;
    if (a > b) { s.ottavas = s.ottavas.filter(x => x !== o); return; }
    if (a !== ia) o.a = { m: s.measures[a].id, t: 0 };
    if (b !== ib) { let t = 0, last = 0; SNr(s.measures[b], si).forEach(n => { last = t; t += noteTicks(n, App.ctxs[b] ? App.ctxs[b].cap : 192); }); o.b = { m: s.measures[b].id, t: last }; }
  });
  if (s.ottavas && !s.ottavas.length) delete s.ottavas;
}/* ----- 여러 마디 쉼표: 쉬는 마디 N개 → 다른 탭·인쇄에서 한 마디에 온쉼표 + 숫자 ----- */
function multiRestDialog() {
  if (!App.selMeasures.length) { toast(LG('쉬는 마디로 만들 마디를 먼저 고르세요', 'Select a measure first', '先に小節を選んでください')); return; }
  const mi0 = Math.min(...App.selMeasures), mi1 = Math.max(...App.selMeasures);
  const s = S();
  let a = mi0, cur = mi1 - mi0 + 1;
  restRuns(s, App.ctxs).forEach((e, i) => { if (mi0 >= i && mi0 <= e) { a = i; cur = Math.max(cur, e - i + 1); } });
  const hasNotes = Array.from({ length: cur }, (_, k) => s.measures[a + k]).some(m => m && App.ctxs[s.measures.indexOf(m)].status !== 'empty' && !isRestMeasure(s, App.ctxs[s.measures.indexOf(m)], m));
  const def = cur > 1 ? cur : 4;
  modal(`<h2>${LG('𝄻 여러 마디 쉼표', '𝄻 Multi-measure rest', '𝄻 複数小節休符')}</h2>
    <p class="muted">${LG(`${a + 1}마디부터 쉬는 마디 수를 정해요. 다른 탭과 인쇄에서는 <b>한 마디에 온쉼표와 숫자</b>로 보여요 (마디 편집 탭에서는 한 마디씩 펼쳐서 보여요). 폭은 이 악보의 보통 마디 폭으로 자동으로 맞춰요.`, `How many measures to rest, starting at m.${a + 1}. Other tabs and printing show them as <b>one measure with a whole rest and a number</b> (the Measures tab shows them one by one). The width follows this score's usual measure width.`, `${a + 1}小節から休む小節数を決めます。他のタブと印刷では<b>1小節に全休符と数字</b>で表示されます (小節編集タブでは1小節ずつ表示)。幅はこの楽譜の普通の小節幅に自動で合わせます。`)}</p>
    ${hasNotes ? `<p class="warn">${LG('⚠ 고른 마디에 있는 음표·코드·가사는 지워져요', '⚠ Notes, chords and lyrics in the selected measures will be removed', '⚠ 選んだ小節の音符・コード・歌詞は消えます')}</p>` : ''}
    <label class="fld">${LG('쉬는 마디 수', 'Measures to rest', '休む小節数')} <input class="inp" id="mrN" type="number" min="2" max="200" value="${def}"></label>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" data-ok>${LG('만들기', 'Create', '作成')}</button></div>`, md => {
    const inp = md.querySelector('#mrN'); setTimeout(() => inp.select(), 0);
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const n = Math.round(+inp.value);
      if (!(n >= 2 && n <= 200)) { toast(LG('2 ~ 200 사이 숫자를 넣어 주세요', 'Enter a number from 2 to 200', '2〜200の数を入れてください')); return; }
      closeModal(); applyMultiRest(a, cur, n);
    });
  });
}
function applyMultiRest(a, cur, n) {
  const s = S();
  const restMeasure = m => {
    removeSlursFor(measureAllNotes(m).map(x => x.id));
    for (let si = 0; si < nStaves(); si++) { const r = newNote('w', null, true); r.full = true; r.edited = true; setSN(m, si, [r]); OV(m, si).splice(0); }
    m.chords = []; m.lyrics = {}; delete m.lyrSty; delete m.slyr; m.width = 0;
  };
  commit(() => {
    const keep = Math.min(cur, n);
    for (let k = 0; k < keep; k++) restMeasure(s.measures[a + k]);
    const lastOld = a + cur - 1;
    if (n > cur) {
      const add = Array.from({ length: n - cur }, () => { const m = newMeasure(); restMeasure(m); return m; });
      insertMeasures(lastOld + 1, add, lineOf(lastOld).li);
      // 끝 세로줄(겹세로줄 등)은 묶음의 마지막 마디로 옮겨야 한 묶음이 돼요
      const first = s.measures[a + cur - 1], last = s.measures[a + n - 1];
      if (first.end) { last.end = first.end; first.end = ''; }
    } else if (n < cur) {
      const endMark = s.measures[lastOld].end;
      deleteMeasures(Array.from({ length: cur - n }, (_, k) => a + n + k));
      if (endMark) s.measures[a + n - 1].end = endMark;
    }
    // 묶음 안 마디의 끝 세로줄은 마지막 마디에만
    for (let k = 0; k < n - 1; k++) if (s.measures[a + k].end) { s.measures[a + n - 1].end = s.measures[a + n - 1].end || s.measures[a + k].end; s.measures[a + k].end = ''; }
  });
  App.selMeasures = Array.from({ length: n }, (_, k) => a + k);
  render();
  toast(LG(`${n}마디 쉼표를 만들었어요 · 다른 탭과 인쇄에서는 한 마디에 숫자 ${n}으로 보여요`, `Made a ${n}-measure rest · other tabs and printing show one measure with "${n}"`, `${n}小節の休符を作りました · 他のタブと印刷では1小節に数字${n}で表示`), 3600);
}
function setLetter(L) {
  const hd = App.head;
  const ok = editNotes((n, x) => {
    const step = STEPS.indexOf(L);
    const key = keyAt(x.mi, x.si);
    const k = (hd && hd.id === n.id) ? hd.k : -1;
    const cur = headPitch(n, k);
    let ref = cur ? cur.d : defaultPitch(x.si, x.mi, noteStartT(x)).d;
    if (!cur) { const prev = prevNote(x.n.id); if (prev && prev.n.p) ref = prev.n.p.d; }
    let best = null;
    for (let o = 1; o <= 7; o++) { const d = o * 7 + step; if (best === null || Math.abs(d - ref) < Math.abs(best - ref)) best = d; }
    if (k === -1) { n.p = { d: best, a: keyAlter(key, step) }; n.rest = false; } else setHeadPitch(n, k, { d: best, a: keyAlter(key, step) });
  });
  if (ok) previewSel();
}
function prevNote(id) { const f = findNote(id); if (!f) return null; const a = allNotes(f.si); const k = a.findIndex(x => x.n.id === id); return k > 0 ? a[k - 1] : null; }
/** 이동할 자리: 음표마다 한 칸, 빈 마디는 마디 자체가 한 칸 (지금 줄 안에서) */
function navStops(si) {
  const out = [];
  S().measures.forEach((m, mi) => { const arr = SNr(m, si); if (arr.length) arr.forEach(n => out.push({ mi, id: n.id })); else out.push({ mi, id: null }); });
  return out;
}
/** 빈 마디에 서 있는 커서 (음표 모드) */
function emptyCursor() {
  if (App.mode !== 'note' || App.sel.length || App.selMeasures.length !== 1) return null;
  const mi = App.selMeasures[0];
  return S().measures[mi] && !SNr(S().measures[mi], curStaff()).length ? mi : null;
}
/** 화음 성부 안에서 ←→ (Ctrl = 다음 마디의 첫 화음 음) */
function navOverlay(f, dir, byMeasure) {
  const list = [];
  S().measures.forEach((m, mi) => OVr(m, f.si).slice().sort((a, b) => ((a.t || 0) - (b.t || 0)) || ((a.p ? a.p.d : 0) - (b.p ? b.p.d : 0))).forEach(n => list.push({ mi, n })));
  const k = list.findIndex(x => x.n.id === f.n.id);
  let nk;
  if (byMeasure) {
    nk = dir > 0 ? list.findIndex(x => x.mi > f.mi) : (() => { const prev = [...list].reverse().find(x => x.mi < f.mi); return prev ? list.findIndex(x => x.mi === prev.mi) : -1; })();
  } else nk = k + dir;
  if (nk < 0 || nk >= list.length) return false;
  const it = list[nk];
  App.sel = [it.n.id]; App.anchor = it.n.id; App.selMeasures = []; App.lastTone = null;
  setPlayStart(it.mi, it.n.t || 0);
  render(); scrollToNote(it.n.id); previewSel();
  return true;
}
function navNote(dir, byMeasure) {
  App.head = null;
  if (App.sel.length) {
    const f = findNote(App.sel[App.sel.length - 1]);
    if (f) App.staff = f.si;
    // 음표 탭에서 화음 음을 골랐으면 화음 음끼리 (끝이면 멜로디로) · 화음 탭에서는 항상 멜로디 음표 사이로
    if (f && f.ov && App.mode !== 'harm' && navOverlay(f, dir, byMeasure)) return;
  }
  App.lastTone = null;
  const si = curStaff();
  const st = navStops(si);
  if (!st.length) return;
  let k = -1, curMi = null;
  if (App.sel.length) {
    let id = App.sel[App.sel.length - 1];
    // 화음으로 얹은(둘째 성부) 음이면 같은 박의 원래 음에서 출발
    const f = findNote(id);
    if (f && f.ov) { const g = App.lay.meas[f.mi]; const arr = SNr(f.m, f.si); let best = null; arr.forEach((n, q) => { if (g.startsSt[f.si][q] <= (f.n.t || 0)) best = n; }); id = best ? best.id : null; if (!id) { k = st.findIndex(x => x.mi === f.mi) - (dir > 0 ? 1 : 0); curMi = f.mi; } }
    if (id) { k = st.findIndex(x => x.id === id); if (k >= 0) curMi = st[k].mi; }
  }
  else if (App.selMeasures.length) {
    curMi = App.selMeasures[0];
    const first = st.findIndex(x => x.mi === curMi);
    k = (st[first].id === null || dir < 0) ? first : first - 1;
  }
  let nk;
  if (byMeasure) {
    const cur = curMi !== null ? curMi : (dir > 0 ? -1 : S().measures.length);
    const tMi = dir > 0 ? cur + 1 : cur - 1;
    if (tMi < 0 || tMi >= S().measures.length) return;
    nk = st.findIndex(x => x.mi === tMi);
  } else {
    nk = k < 0 ? (dir > 0 ? 0 : st.length - 1) : Math.max(0, Math.min(st.length - 1, k + dir));
  }
  goStop(st[nk]);
}
function goStop(stop) {
  if (stop.id) { App.sel = [stop.id]; App.selMeasures = []; }
  else { App.sel = []; App.selMeasures = [stop.mi]; }
  App.anchor = stop.id;
  if (stop.id) { const f = findNote(stop.id); setPlayStart(f.mi, App.lay.meas[f.mi].startsSt[f.si][f.ni]); }
  else setPlayStart(stop.mi, 0);
  render();
  if (stop.id) { scrollToNote(stop.id); previewSel(); } else scrollToMeasureIfHidden(stop.mi);
}
/** Alt+↑↓: 위/아래 줄로 (같은 마디 · 가까운 박) */
function switchStaff(dir) {
  const ns = nStaves();
  if (ns < 2) return;
  let mi = App.selMeasures[0], t = 0;
  if (App.sel.length) { const f = findNote(App.sel[0]); if (f) { App.staff = f.si; mi = f.mi; t = App.lay.meas[mi].startsSt[f.si][f.ni]; } }
  if (mi === undefined) mi = App.playStart.m;
  const si = Math.max(0, Math.min(ns - 1, curStaff() + dir));
  if (si === curStaff() && App.sel.length) return;
  App.staff = si; App.head = null;
  const arr = SNr(S().measures[mi], si);
  if (!arr.length) { goStop({ mi, id: null }); return; }
  const starts = App.lay.meas[mi].startsSt[si];
  let best = 0; starts.forEach((s0, q) => { if (Math.abs(s0 - t) < Math.abs(starts[best] - t)) best = q; });
  goStop({ mi, id: arr[best].id });
}
function scrollToMeasureIfHidden(mi) {
  const g = App.lay.meas[mi]; if (!g) return;
  const c = clientOf(g.page, g.x, g.staffTop), sr = $('#scroller').getBoundingClientRect();
  if (c.y < sr.top + 40 || c.y > sr.bottom - 80) scrollToMeasure(mi);
}
/** 빈 마디 커서에서 바로 음표/쉼표 넣기 */
function addToEmptyMeasure(mi, kind, letter) {
  const si = curStaff();
  const m = S().measures[mi];
  let n;
  if (kind === 'rest') n = newNote(App.curDur, null, true);
  else {
    let p = defaultPitch(si, mi);
    if (letter) {
      const step = STEPS.indexOf(letter), key = keyAt(mi, si);
      const prevN = [...S().measures.slice(0, mi)].reverse().flatMap(x => [...SNr(x, si)].reverse()).find(x => x.p && !x.rest);
      const ref = prevN ? prevN.p.d : defaultPitch(si, mi).d;
      let best = null;
      for (let o = 1; o <= 7; o++) { const d = o * 7 + step; if (best === null || Math.abs(d - ref) < Math.abs(best - ref)) best = d; }
      p = { d: best, a: keyAlter(key, step) };
    }
    n = newNote(App.curDur, p);
  }
  n.edited = true;
  commit(() => SN(m, si).push(n), true);
  App.sel = [n.id]; App.anchor = n.id; App.selMeasures = [];
  render(); previewSel();
}
function deleteSel() {
  const ns = selNotes();
  if (!ns.length) return;
  // 화음의 얹은 음만 고른 상태면 그 음만 지우기
  const hd = App.head;
  // 꾸밈음 하나만 고른 상태면 그 꾸밈음만
  if (hd && ns.length === 1 && hd.id === ns[0].n.id && hd.k <= -2) {
    commit(() => { const n = ns[0].n; n.gr.splice(-2 - hd.k, 1); if (!n.gr.length) delete n.gr; });
    App.head = null; render(); return;
  }
  if (hd && ns.length === 1 && hd.id === ns[0].n.id && hd.k >= 0) {
    commit(() => ns[0].n.ps.splice(hd.k, 1));
    App.head = ns[0].n.ps.length ? { id: hd.id, k: ns[0].n.ps.length - 1 } : null;
    render(); return;
  }
  const first = ns[0];
  commit(() => {
    const ids = ns.map(x => x.n.id);
    removeSlursFor(ids);
    filterAllNotes(n => !ids.includes(n.id));
  });
  const arr = SNr(S().measures[first.mi], first.si);
  const nn = arr[Math.min(first.ni, arr.length - 1)] || arr[first.ni - 1];
  App.sel = nn ? [nn.id] : []; App.head = null;
  if (!nn) { App.selMeasures = [first.mi]; App.staff = first.si; }
  render();
}
function insertAfterSel() {
  const ns = selNotes();
  if (!ns.length) { toast('먼저 음표를 고르세요'); return; }
  const last = ns[ns.length - 1];
  if (last.ov) { toast('화음으로 얹은 음 뒤에는 새 음표를 넣을 수 없어요'); return; }
  const nn = newNote(last.n.dur, last.n.p || defaultPitch(last.si), last.n.rest);
  nn.edited = true;
  commit(() => last.arr.splice(last.ni + 1, 0, nn));
  App.sel = [nn.id]; App.head = null; render();
}
function swapSel(dir) {
  const ns = selNotes();
  if (ns.length !== 1) return;
  const a = allNotes(ns[0].si);
  const k = a.findIndex(x => x.n.id === ns[0].n.id), j = k + dir;
  if (k < 0 || j < 0 || j >= a.length) return;
  commit(() => {
    const A = a[k], B = a[j];
    SN(S().measures[A.mi], A.si)[A.ni] = B.n; SN(S().measures[B.mi], B.si)[B.ni] = A.n;
  });
  render();
}
function addSlurNext(type) {
  let ns = selNotes();
  if (!ns.length) return;
  // 화음으로 얹은 음(화음 성부)도 멜로디와 똑같이: 그 성부 안에서 다음 음 · 고른 처음~끝
  const f0 = ns[0], a = voiceNotes(f0.si, f0.ov);
  const ix = id => a.findIndex(x => x.n.id === id);
  ns = ns.filter(x => x.si === f0.si && !!x.ov === !!f0.ov).sort((p, q) => ix(p.n.id) - ix(q.n.id));
  const first = ns[0].n, lastSel = ns[ns.length - 1].n;
  let target;
  if (ns.length > 1) target = lastSel;
  else { const k = ix(first.id); const nx = a.slice(k + 1).find(x => !x.n.rest && x.n.p); target = nx && nx.n; }
  if (!target && type !== 'tie') return;
  if (type === 'tie') {
    const k = ix(first.id); const nx = a[k + 1] && a[k + 1].n;
    if (!nx || first.rest || !first.p) { toast('붙임줄은 바로 옆 음끼리만 돼요'); return; }
    commit(() => {
      S().slurs = S().slurs.filter(x => !(x.a === first.id && x.type === 'tie'));
      nx.p = { d: first.p.d, a: first.p.a }; nx.ps = (first.ps || []).map(p => ({ d: p.d, a: p.a })); nx.rest = false;
      S().slurs.push({ id: uid(), a: first.id, b: nx.id, type: 'tie' });
    });
  } else if (target.id !== first.id) commit(() => S().slurs.push({ id: uid(), a: first.id, b: target.id, type: 'slur' }));
}
/** 음표에서 음표로 끌어서 잇기 (마우스·손가락 공통): 같은 성부의 바로 옆 같은 높이 음 = 붙임줄 · 그 밖 = 이음줄 */
function slurByDrag(idA, idB) {
  const fa = findNote(idA), fb = findNote(idB);
  if (!fa || !fb || idA === idB) return null;
  const key = f => f.mi * 1e6 + noteStartT(f);
  const [A, B] = key(fa) <= key(fb) ? [fa, fb] : [fb, fa];
  if (key(A) === key(B)) { toast(LG('같은 박의 음끼리는 이을 수 없어요 · 앞 음에서 뒤 음으로 끌어요', 'Notes on the same beat cannot be joined · drag from an earlier to a later note', '同じ拍の音どうしはつなげません')); return null; }
  let type = 'slur';
  if (A.si === B.si && !!A.ov === !!B.ov && A.n.p && B.n.p && !A.n.rest && !B.n.rest && A.n.p.d === B.n.p.d && A.n.p.a === B.n.p.a) {
    const v = voiceNotes(A.si, A.ov), i = v.findIndex(x => x.n.id === A.n.id);
    if (v[i + 1] && v[i + 1].n.id === B.n.id) type = 'tie';
  }
  if (S().slurs.some(x => x.a === A.n.id && x.b === B.n.id)) { toast(LG('이미 이어져 있어요', 'Already joined', 'すでにつながっています')); return null; }
  const sl = { id: uid(), a: A.n.id, b: B.n.id, type };
  commit(() => S().slurs.push(sl));
  toast(type === 'tie' ? LG('붙임줄을 달았어요', 'Tie added', 'タイを付けました') : LG('이음줄을 달았어요', 'Slur added', 'スラーを付けました'), 1400);
  return sl;
}
function toggleArt(k) { if (!App.sel.length) return; const all = selNotes().every(x => (x.n.art || []).includes(k)); editNotes(n => { n.art = (n.art || []).filter(a => a !== k); if (!all) n.art.push(k); }); }
function setDyn(v) { editNotes(n => { n.dyn = v === '-' ? '' : v; }); if (v === '-') App.selDyn = null; }
/** 셈여림 표 (악상기호 탭 [셈여림 ▾]): 고르면 "넣기" 상태 → 악보에서 누른 자리에 들어가요 (계속 · Esc = 끝)
 *  음표를 먼저 골라 두었으면 그 음표에도 바로 넣어요 · 🗑 = 지우개 (누른 셈여림을 지워요) */
function dynPalette(btn) {
  const r = btn.getBoundingClientRect(), cur = App.dynPick;
  const items = [{ v: '-', html: `🗑 <b>${esc(LG('셈여림 지우개', 'Dynamic eraser', '強弱消しゴム'))}</b><span class="muted">${esc(LG('누른 셈여림을 지워요', 'click a dynamic to remove it', '押した強弱を削除'))}</span>`, on: cur === '-' }];
  if (cur) items.push({ v: 'off', html: `✕ ${esc(LG('넣기 끝', 'Stop placing', '入力を終了'))} <kbd>Esc</kbd>` });
  items.push('-');
  DYN_GROUPS.forEach(([, list], gi) => { if (gi) items.push('-'); list.forEach(([d, ko, en, ja]) => items.push({ v: d, html: `<b class="dyn-g">${esc(d)}</b><span class="muted">${esc(LG(ko, en, ja))}</span>`, on: d === cur })); });
  const pop = popMenu(r.left, r.bottom + 4, items, v => dynPickSet(v === 'off' ? null : v), LG('셈여림 — 고른 뒤 악보에서 넣을 자리를 누르세요', 'Dynamics — pick one, then click where it goes', '強弱 — 選んでから楽譜で入れる場所を押す'));
  pop.classList.add('dyn-pop');
}
function dynPickSet(v) {
  const was = App.dynPick || App.tmpPick;   // 이미 넣는 중이었으면 고른 음표 = 방금 넣은 자리 → 덮어쓰지 않아요
  App.dynPick = v || null;
  if (v) { App.tmpPick = null; App.clefPick = null; }   // 빠르기·음자리표 넣기와 동시에는 안 돼요
  if (v && v !== '-' && App.sel.length && !was) {
    setDyn(v);
    toast(LG(`고른 음표에 ${v} 넣었어요 · 다른 자리를 누르면 거기에도 넣어요 · Esc = 끝`, `${v} added to the selected notes · click elsewhere to add more · Esc = done`, `選んだ音符に ${v} · 他の場所を押すとそこにも · Esc = 終了`), 3600);
  } else if (v === '-') toast(LG('지우개: 지울 셈여림(또는 그 음표)을 누르세요 · Esc = 끝', 'Eraser: click a dynamic (or its note) to remove it · Esc = done', '消しゴム: 消す強弱を押す · Esc = 終了'), 3600);
  else if (v) toast(LG(`${v} — 악보에서 넣을 자리(음표)를 누르세요 · 여러 곳 계속 · Esc = 끝`, `${v} — click where it goes (a note) · keep clicking for more · Esc = done`, `${v} — 楽譜で入れる場所(音符)を押す · 続けて何か所でも · Esc = 終了`), 3600);
  buildSubbar(); render();
}
/** 넣기 상태에서 악보를 눌렀을 때: 누른 음표(빈 곳이면 그 줄 가장 가까운 음표)에 셈여림 넣기·지우기 */
function dynAt(h, p) {
  let g = h.dyn || h.note;
  if (!g && h.sys) {
    let bd = 1e9;
    for (const i of h.sys.idxs) (App.lay.meas[i].notesGeo || []).forEach(n => { if (n.si !== h.si || n.ov) return; const d = Math.abs(n.x - p.x); if (d < bd) { bd = d; g = n; } });
  }
  const f = g && findNote(g.id); if (!f) return;
  const v = App.dynPick === '-' ? '' : App.dynPick;
  App.sel = [g.id]; App.anchor = g.id; App.staff = f.si; App.selDyn = v ? g.id : null; App.selSlur = null; App.selHp = null;
  if ((f.n.dyn || '') === v) { render(); return; }
  commit(() => { f.n.dyn = v; });
}
/** 악보의 셈여림 글자를 눌렀을 때: 그 음표를 고르고 바꾸기·지우기 메뉴 */
function dynMenu(g, x, y) {
  App.sel = [g.id]; App.anchor = g.id; App.head = null; App.selMeasures = []; App.selSlur = null; App.selHp = null;
  App.staff = g.si; App.selDyn = g.id;
  render();
  const cur = g.n.dyn;
  const items = [{ v: '-', html: `🗑 ${esc(LG('셈여림 지우기', 'Remove dynamic', '強弱を削除'))} <kbd>Delete</kbd>` }, '-'];
  DYN_GROUPS.forEach(([, list], gi) => { if (gi) items.push('-'); list.forEach(([d, ko, en, ja]) => items.push({ v: d, html: `<b class="dyn-g">${esc(d)}</b><span class="muted">${esc(LG(ko, en, ja))}</span>`, on: d === cur })); });
  const pop = popMenu(x, y, items, v => setDyn(v), `${g.mi + 1}${LG('마디', ' · m', '小節')} · ${LG('셈여림', 'Dynamic', '強弱')} <b>${esc(cur)}</b>`);
  pop.classList.add('dyn-pop');
}
/** 모양을 바꾼 뒤 창 밖으로 나가면 다시 안으로 */
function popFit(pop) { const r = pop.getBoundingClientRect(); if (r.right > innerWidth - 8) pop.style.left = Math.max(8, innerWidth - r.width - 8) + 'px'; if (r.bottom > innerHeight - 8) pop.style.top = Math.max(8, innerHeight - r.height - 8) + 'px'; }
/* ---------- 빠르기말 (악상기호 탭 [빠르기 ▾]) — 셈여림과 똑같이: 고르고 → 악보에서 누른 자리에 ---------- */
/** 빠르기말 표의 칸들 (cur = 지금 고른 것) */
function tmpItems(cur) {
  const items = [];
  TEMPO_GROUPS.forEach(([, list], gi) => { if (gi) items.push('-'); list.forEach(([t, name, ko, en, ja]) => items.push({ v: t, html: `<b class="dyn-g tmp-g">${esc(t)}</b><span class="muted">${esc(LG(ko, en, ja))}${name !== t ? ` <i>${esc(name)}</i>` : ''}</span>`, on: t === cur })); });
  return items;
}
/** 음표 글자에 빠르기말 t 를 넣은 결과 (함께 쓰는 말은 앞에 붙이기 · 함께 쓰는 말만 있던 곳엔 뒤에 붙이기) */
function tmpMerge(old, t) {
  old = (old || '').trim();
  if (!old) return t;
  const onlyMods = s => { let r = ' ' + s + ' '; TEMPO_MODS.forEach(m => { r = r.split(' ' + m + ' ').join(' '); }); return !r.trim(); };
  if (TEMPO_MODS.includes(t)) return (' ' + old + ' ').includes(' ' + t + ' ') ? old : `${t} ${old}`;   // molto + rit. → molto rit.
  if (onlyMods(old)) return `${old} ${t}`;   // poco a poco + accel. → poco a poco accel.
  return t;
}
/** 음표 하나에 빠르기말 넣기 ('' = 지우기 · fermata = 늘임표 기호) — commit 안에서 불러요 */
function tmpApply(n, v) {
  if (v === 'fermata') { n.art = (n.art || []).filter(a => a !== 'fermata'); n.art.push('fermata'); return; }
  n.text = v ? tmpMerge(n.text, v) : '';
}
function setTmp(v) { editNotes(n => tmpApply(n, v === '-' ? '' : v)); if (v === '-') App.selTxt = null; }
function tmpPalette(btn) {
  const r = btn.getBoundingClientRect(), cur = App.tmpPick;
  const items = [{ v: '-', html: `🗑 <b>${esc(LG('빠르기 지우개', 'Tempo eraser', '速度消しゴム'))}</b><span class="muted">${esc(LG('누른 빠르기말을 지워요', 'click a tempo mark to remove it', '押した速度記号を削除'))}</span>`, on: cur === '-' }];
  if (cur) items.push({ v: 'off', html: `✕ ${esc(LG('넣기 끝', 'Stop placing', '入力を終了'))} <kbd>Esc</kbd>` });
  items.push('-', ...tmpItems(cur));
  const pop = popMenu(r.left, r.bottom + 4, items, v => tmpPickSet(v === 'off' ? null : v), LG('빠르기 — 고른 뒤 악보에서 넣을 자리를 누르세요', 'Tempo — pick one, then click where it goes', '速度 — 選んでから楽譜で入れる場所を押す'));
  pop.classList.add('dyn-pop', 'tmp-pop'); popFit(pop);
}
function tmpPickSet(v) {
  const was = App.tmpPick || App.dynPick;   // 이미 넣는 중이었으면 고른 음표 = 방금 넣은 자리 → 덮어쓰지 않아요
  App.tmpPick = v || null; if (v) App.clefPick = null;
  if (v) App.dynPick = null;   // 셈여림 넣기와 동시에는 안 돼요
  if (v && v !== '-' && App.sel.length && !was) {
    setTmp(v);
    toast(LG(`고른 음표에 ${v} 넣었어요 · 다른 자리를 누르면 거기에도 넣어요 · Esc = 끝`, `${v} added to the selected notes · click elsewhere to add more · Esc = done`, `選んだ音符に ${v} · 他の場所を押すとそこにも · Esc = 終了`), 3600);
  } else if (v === '-') toast(LG('지우개: 지울 빠르기말(또는 그 음표)을 누르세요 · Esc = 끝', 'Eraser: click a tempo mark (or its note) to remove it · Esc = done', '消しゴム: 消す速度記号を押す · Esc = 終了'), 3600);
  else if (v) toast(LG(`${v} — 악보에서 넣을 자리(음표)를 누르세요 · 여러 곳 계속 · Esc = 끝`, `${v} — click where it goes (a note) · keep clicking for more · Esc = done`, `${v} — 楽譜で入れる場所(音符)を押す · 続けて何か所でも · Esc = 終了`), 3600);
  buildSubbar(); render();
}
/** 넣기 상태에서 악보를 눌렀을 때: 누른 음표(빈 곳이면 그 줄 가장 가까운 음표)에 빠르기말 넣기·지우기 */
function tmpAt(h, p) {
  let g = h.txt || h.dyn || h.note;
  if (!g && h.sys) {
    let bd = 1e9;
    for (const i of h.sys.idxs) (App.lay.meas[i].notesGeo || []).forEach(n => { if (n.si !== h.si || n.ov) return; const d = Math.abs(n.x - p.x); if (d < bd) { bd = d; g = n; } });
  }
  const f = g && findNote(g.id); if (!f) return;
  const v = App.tmpPick === '-' ? '' : App.tmpPick;
  App.sel = [g.id]; App.anchor = g.id; App.staff = f.si; App.selTxt = v && v !== 'fermata' ? g.id : null; App.selDyn = null; App.selSlur = null; App.selHp = null;
  const before = JSON.stringify([f.n.text || '', f.n.art || []]);
  const tmp = { text: f.n.text, art: (f.n.art || []).slice() }; tmpApply(tmp, v);
  if (JSON.stringify([tmp.text || '', tmp.art]) === before) { render(); return; }
  commit(() => tmpApply(f.n, v));
}
/** 악보의 빠르기·표현 글자를 눌렀을 때: 그 음표를 고르고 바꾸기·지우기 메뉴 */
function tmpMenu(g, x, y) {
  App.sel = [g.id]; App.anchor = g.id; App.head = null; App.selMeasures = []; App.selSlur = null; App.selHp = null; App.selDyn = null; App.selTxt = null;
  App.staff = g.si; App.selTxt = g.id;
  render();
  const cur = g.n.text;
  const items = [{ v: '-', html: `🗑 ${esc(LG('글자 지우기', 'Remove text', '文字を削除'))} <kbd>Delete</kbd>` }, { v: '=', html: `✎ ${esc(LG('직접 고쳐 쓰기…', 'Edit text…', '直接編集…'))}` }, '-', ...tmpItems(cur)];
  const pop = popMenu(x, y, items, v => v === '=' ? editText() : setTmp(v), `${g.mi + 1}${LG('마디', ' · m', '小節')} · ${LG('빠르기', 'Tempo', '速度')} <b>${esc(cur)}</b>`);
  pop.classList.add('dyn-pop', 'tmp-pop'); popFit(pop);
}
function editText() {
  const ns = selNotes(); if (!ns.length) return;
  askText('템포·표현 글자', '예) rit., a tempo, Swing, ♩=100 (♩=숫자를 쓰면 재생 빠르기도 바뀌어요)', ns[0].n.text || '', v => editNotes(n => { n.text = v; }));
}
function fillRests(onlyWorked) {
  commit(() => {
    S().measures.forEach((m, i) => {
      const c = App.ctxs[i];
      for (let si = 0; si < nStaves(); si++) {
        const stt = c.st[si];
        if (stt.status === 'empty' && (!onlyWorked || c.status !== 'empty')) { if (onlyWorked && c.status === 'empty') continue; const r = newNote('w', null, true); r.full = true; SN(m, si).push(r); }
        else if (stt.status === 'short') restsFor(stt.sum, c.cap - stt.sum).forEach(d => { const r = newNote(d.dur, null, true); r.dots = d.dots; SN(m, si).push(r); });
      }
    });
  });
  toast(onlyWorked ? '작업한 마디를 쉼표로 채웠어요' : '부족한 박자를 모두 쉼표로 채웠어요');
}
/** 음표 개수 고르기 (그 줄) */
function setMeasureCount(mi, count, asRest, si) {
  si = si === undefined ? curStaff() : si;
  const m = S().measures[mi], c = App.ctxs[mi];
  const arr = SNr(m, si);
  let lastEdited = -1;
  arr.forEach((n, k) => { if (n.edited) lastEdited = k; });
  let keep = arr.slice(0, Math.min(count, lastEdited + 1));
  const used = keep.reduce((a, n) => a + noteTicks(n, c.full), 0);
  const rem = c.full - used;
  const need = count - keep.length;
  if (need > 0 && rem <= 0) { toast('남은 박자가 없어요'); return; }
  const parts = need > 0 ? splitFill(rem, need, isCompound(c)) : [];
  if (parts.length < need) { toast('그만큼 나눌 수 없어요'); return; }
  // 새로 채우는 음표는 "솔" 자리에 기둥 없는 머리만 (길이는 숫자키로 정하면 기둥이 생겨요)
  // 높은음자리표 = 솔(G4) · 낮은음자리표 = 레(D3, 가운데 줄)
  const pp = placeholderPitch(si, mi);
  commit(() => {
    const removed = arr.slice(keep.length).map(n => n.id);
    removeSlursFor(removed);
    setSN(m, si, keep.concat(parts.map(p => { const n = asRest ? newNote(p.dur, null, true) : newNote(p.dur, pp); n.dots = p.dots; n.ph = true; return n; })));
  });
  const now = SNr(m, si);
  App.sel = now.length ? [now[keep.length] ? now[keep.length].id : now[0].id] : [];
  App.selMeasures = []; App.staff = si; App.head = null;
  render();
}

/* ---------- 마디 편집 ---------- */
function cloneMeasures(arr) {
  const idMap = {};
  const out = arr.map(m => { const c = clone(m); c.id = uid(); measureAllNotes(c).forEach(n => { const nid = uid(); idMap[n.id] = nid; n.id = nid; }); return c; });
  return { out, idMap };
}
function insertMeasures(at, list, li) {
  S().measures.splice(at, 0, ...list);
  S().lines[li] += list.length;
}
function deleteMeasures(idxs) {
  const s = S();
  idxs = [...new Set(idxs)].sort((a, b) => b - a);
  // 지우는 마디에 조표·박자 바뀜이 있었으면 바로 뒤에 남는 마디가 이어받아요 (뒤 악보의 조·박자가 그대로)
  const del = new Set(idxs), cx = computeContexts(s);
  let cKey = false, cTime = false;
  s.measures.forEach((m, i) => {
    if (del.has(i)) { if (m.key !== null && m.key !== undefined) cKey = true; if (m.time) cTime = true; return; }
    if (cKey && (m.key === null || m.key === undefined)) m.key = cx[i].key;
    if (cTime && !m.time) m.time = { num: cx[i].num, den: cx[i].den };
    cKey = cTime = false;
  });
  const lineCounts = idxs.map(i => lineOf(i).li);
  ottBeforeDelete(s, del);
  keepClefs(() => idxs.forEach((i, k) => {
    removeSlursFor(measureAllNotes(s.measures[i]).map(n => n.id));
    s.measures.splice(i, 1);
    s.lines[lineCounts[k]]--;
  }));
  s.lines = s.lines.filter(c => c > 0);
  if (!s.measures.length) { s.measures.push(newMeasure()); s.lines = [1]; }
}
function addMeasureAfter(mi, before) {
  commit(() => { const ln = lineOf(mi); insertMeasures(before ? mi : mi + 1, [newMeasure()], ln.li); });
  App.selMeasures = [before ? mi : mi + 1]; render();
}
/* ----- 마디 복사 · 붙여넣기 -----
 *  고른 마디 (마디 편집 탭 · 마디 클릭 · 끌어서 고르기) 또는 고른 음표가 있는 마디를 복사해요.
 *  붙여넣기: 'over' = 그 마디부터 내용 덮어쓰기 (빈 마디 채우기) · 'after' = 그 마디 뒤에 끼워 넣기 */
function clipRange() {
  let idx = App.selMeasures.slice();
  if (!idx.length && App.sel.length) {
    const mis = selNotes().map(x => x.mi);
    if (mis.length) { const a = Math.min(...mis), b = Math.max(...mis); idx = Array.from({ length: b - a + 1 }, (_, k) => a + k); }
  }
  return [...new Set(idx)].filter(i => i >= 0 && i < S().measures.length).sort((a, b) => a - b);
}
function mRangeLabel(idx) {
  if (!idx.length) return '';
  const a = idx[0] + 1, b = idx[idx.length - 1] + 1, contig = idx.length === b - a + 1;
  return a === b ? LG(`${a}마디`, `m. ${a}`, `${a}小節`) : contig ? LG(`${a}~${b}마디`, `m. ${a}–${b}`, `${a}〜${b}小節`) : LG(`${idx.length}마디`, `${idx.length} measures`, `${idx.length}小節`);
}
/** 빈 마디: 진짜 음이 없고 (쉼표·개수만 정한 자리표 음만) 코드도 없는 마디 */
function isEmptyMeasure(m) {
  return !measureAllNotes(m).some(n => !n.rest && n.p && !n.ph) && !(m.chords || []).length;
}
function copyMeasures(cut, idx) {
  idx = idx || clipRange();
  if (!idx.length) { toast(LG('복사할 마디를 먼저 고르세요 (마디를 누르거나 끌어서)', 'Select measures to copy first (click or drag)', 'コピーする小節を選んでください')); return; }
  const ms = idx.map(i => S().measures[i]);
  const ids = new Set(ms.flatMap(m => measureAllNotes(m).map(n => n.id)));
  const mids = new Set(ms.map(m => m.id));
  App.clipboard = {
    measures: clone(ms), ns: nStaves(),
    slurs: clone(S().slurs.filter(x => ids.has(x.a) && ids.has(x.b))),
    hairpins: clone((S().hairpins || []).filter(x => x.a && x.b && mids.has(x.a.m) && mids.has(x.b.m))),
    ottavas: clone((S().ottavas || []).filter(x => mids.has(x.a.m) && mids.has(x.b.m))),
    clefs: S().measures.some(m => m.clefs) ? idx.map(i => App.ctxs[i].clefs.slice()) : null,   // 곡 중간 음자리표가 있는 악보: 마디마다 보던 음자리표
  };
  const lab = mRangeLabel(idx);
  if (cut) { commit(() => deleteMeasures(idx)); App.selMeasures = []; App.sel = []; render(); toast(LG(`${lab} 잘라냈어요 · 붙여넣기 Ctrl+V`, `Cut ${lab} · paste with Ctrl+V`, `${lab}を切り取りました`)); }
  else toast(LG(`${lab} 복사했어요 · 붙여넣을 마디를 고르고 Ctrl+V (또는 우클릭)`, `Copied ${lab} · select a measure and press Ctrl+V (or right-click)`, `${lab}をコピーしました · 貼り付け先を選んで Ctrl+V`), 3000);
}
/** 붙여넣기. at = 기준 마디 (over: 여기부터 덮어쓰기 · after: 이 마디 뒤에 · -1 이면 맨 앞에) */
function pasteMeasures(how, at) {
  const cb = App.clipboard;
  if (!cb) { toast(LG('복사한 마디가 없어요 — 먼저 마디를 고르고 Ctrl+C (또는 우클릭 → 마디 복사)', 'Nothing copied yet — select measures and press Ctrl+C', 'コピーした小節がありません')); return; }
  const s = S(), ns = nStaves(), N = cb.measures.length;
  if (at === undefined || at === null) {
    // Ctrl+V: 고른 마디 (없으면 마우스가 올라간 마디) — 붙일 자리가 다 비어 있으면 채우고, 아니면 뒤에 끼워 넣어요
    const sel = clipRange();
    const base = sel.length ? sel : (App.hoverMeasure !== null && App.hoverMeasure !== undefined ? [App.hoverMeasure] : []);
    if (!base.length) { toast(LG('붙여넣을 마디를 먼저 고르세요', 'Select where to paste first', '貼り付け先の小節を選んでください')); return; }
    const t0 = base[0];
    const allEmpty = Array.from({ length: N }, (_, k) => s.measures[t0 + k]).every(m => !m || isEmptyMeasure(m));
    how = how || (allEmpty ? 'over' : 'after');
    at = how === 'over' ? t0 : base[base.length - 1];
  }
  const { out, idMap } = cloneMeasures(cb.measures);
  const midMap = {};
  cb.measures.forEach((m, k) => { midMap[m.id] = out[k].id; });
  // 줄 수가 다른 악보로 붙일 때: 없는 줄(성부)은 버려요
  const trimSt = m => { ['sn', 'ov'].forEach(f => { if (m[f]) Object.keys(m[f]).forEach(si => { if (+si >= ns) delete m[f][si]; }); }); };
  out.forEach(trimSt);
  let first;
  // 붙인 마디는 복사할 때 보던 음자리표로 · 그 뒤 마디는 원래대로
  const put = out.map(m => m.id), keepN = Math.min(ns, cb.ns || 1);
  const more = cb.clefs || s.measures.some(m => m.clefs) ? () => (cb.clefs || []).map((cl, k) => [put[k], cl.slice(0, keepN)]) : null;
  commit(() => keepClefs(() => {
    if (how === 'over') {
      first = at;
      out.forEach((src, k) => {
        const i = at + k;
        if (i >= s.measures.length) {   // 악보 끝을 넘치면 새 마디를 덧붙여요
          const ln = lineOf(s.measures.length - 1);
          const nm = newMeasure(); insertMeasures(s.measures.length, [nm], ln.li);
        }
        const t = s.measures[i];
        midMap[cb.measures[k].id] = t.id; put[k] = t.id;
        for (let si = 0; si < ns; si++) {
          if (si >= (cb.ns || 1)) continue;   // 원래 악보에 없던 줄은 그대로 둬요
          removeSlursFor(SNr(t, si).concat(OVr(t, si)).map(n => n.id));
          setSN(t, si, SNr(src, si).slice());
          if (OVr(src, si).length) { t.ov = t.ov || {}; t.ov[si] = src.ov[si]; } else if (t.ov) delete t.ov[si];
          const mid = clefList(src, si).filter(e => e.t > 0), t0 = clefList(t, si).filter(e => e.t === 0);   // 마디 중간 음자리표도 같이
          if (mid.length || t0.length) { t.clefs = t.clefs || {}; t.clefs[si] = t0.concat(clone(mid)); } else if (t.clefs) delete t.clefs[si];
        }
        t.chords = clone(src.chords || []);
        const hasLyr = Object.values(t.lyrics || {}).some(v => (v || '').trim());
        if (!hasLyr) { t.lyrics = clone(src.lyrics || {}); if (src.lyrSty) t.lyrSty = clone(src.lyrSty); else delete t.lyrSty; }   // 가사가 이미 있으면 그대로
        if (src.slyr && !t.slyr) Object.keys(src.slyr).forEach(k => { if (+k < Math.min(ns, cb.ns || 1)) slyrSet(t, +k, src.slyr[k]); });   // 아래 성부 가사도
        if (s.hairpins) s.hairpins = s.hairpins.filter(x => !(x.a && x.a.m === t.id) && !(x.b && x.b.m === t.id));
        if (s.ottavas) s.ottavas = s.ottavas.filter(x => x.a.m !== t.id && x.b.m !== t.id);
      });
    } else {
      first = at + 1;
      insertMeasures(first, out, lineOf(Math.max(0, at)).li);
    }
    cb.slurs.forEach(x => { if (idMap[x.a] && idMap[x.b]) s.slurs.push({ id: uid(), a: idMap[x.a], b: idMap[x.b], type: x.type }); });
    (cb.hairpins || []).forEach(x => { if (x.si !== undefined && x.si >= ns) return; const hp = clone(x); hp.id = uid(); hp.a.m = midMap[x.a.m]; hp.b.m = midMap[x.b.m]; s.hairpins = (s.hairpins || []).concat(hp); });
    (cb.ottavas || []).forEach(x => { if ((x.si || 0) >= ns) return; const o = clone(x); o.id = uid(); o.a.m = midMap[x.a.m]; o.b.m = midMap[x.b.m]; s.ottavas = (s.ottavas || []).concat(o); });
  }, more));
  App.sel = []; App.head = null;
  App.selMeasures = out.map((_, k) => first + k); App.mAnchor = first; render();
  const lab = mRangeLabel(App.selMeasures);
  toast(how === 'over' ? LG(`${lab}에 붙여넣었어요 (되돌리기 Ctrl+Z)`, `Pasted into ${lab} (undo: Ctrl+Z)`, `${lab}に貼り付けました`) : LG(`${lab}로 끼워 넣었어요 (되돌리기 Ctrl+Z)`, `Inserted as ${lab} (undo: Ctrl+Z)`, `${lab}として挿入しました`));
}
/** 마디 우클릭 메뉴: 복사 · 잘라내기 · 붙여넣기 (idx = 고른 마디 · mi = 누른 마디) */
function clipMenu(idx, mi, x, y) {
  const cb = App.clipboard, N = cb ? cb.measures.length : 0;
  const kb = (t, k) => `<span>${esc(t)}</span><kbd>${k}</kbd>`;
  const items = [
    { v: 'copy', html: kb(LG('마디 복사', 'Copy measures', '小節をコピー'), 'Ctrl+C') },
    { v: 'cut', html: kb(LG('마디 잘라내기', 'Cut measures', '小節を切り取り'), App.mode === 'measure' ? 'Ctrl+X' : '') }, '-',
  ];
  if (cb) {
    const empty = isEmptyMeasure(S().measures[mi]);
    items.push({ v: 'over', html: kb(LG(`${mi + 1}마디에 붙여넣기${N > 1 ? ` (${N}마디 덮어쓰기)` : empty ? '' : ' (덮어쓰기)'}`, `Paste into m. ${mi + 1}${N > 1 ? ` (${N} measures)` : ''}`, `${mi + 1}小節に貼り付け`), empty ? 'Ctrl+V' : '') });
    items.push({ v: 'after', html: kb(LG(`${mi + 1}마디 뒤에 끼워 넣기`, `Insert after m. ${mi + 1}`, `${mi + 1}小節の後に挿入`), empty ? '' : 'Ctrl+V') });
    items.push({ v: 'before', label: LG(`${mi + 1}마디 앞에 끼워 넣기`, `Insert before m. ${mi + 1}`, `${mi + 1}小節の前に挿入`) });
  } else items.push({ v: 'none', label: LG('붙여넣기 (복사한 마디 없음)', 'Paste (nothing copied)', '貼り付け (コピーなし)'), disabled: true });
  // 고른 마디 (또는 끌어서 고른 음표) 한꺼번에 옥타브 올리기·내리기
  const tg = App.mode !== 'harm' ? octTargets(mi, null, null) : { ids: [] };
  const octSel = tg.ids, keepM = tg.measures ? App.selMeasures.slice() : null;
  const nOct = octSel.map(findNote).filter(x => x && !x.n.rest && x.n.p).length;
  if (nOct) items.push('-', ...octItems(nOct));
  // 박자 안 맞는 마디 (또는 이미 박자 자유) = 바로 박자 자유로 켜고 끄기
  const fm = S().measures[mi], fc = App.ctxs[mi];
  if (fm && fc && (fm.free || fc.status === 'over' || fc.status === 'short'))
    items.push('-', { v: 'free', label: fm.free ? LG('박자 자유 해제', 'Turn off free measure', '自由拍子を解除') : LG('박자 자유 마디로 (박자 무시하고 적힌 대로)', 'Make free measure (ignore the time signature)', '自由拍子の小節にする'), on: !!fm.free });
  items.push('-', { v: 'more', label: LG('마디 메뉴 더 보기…', 'More measure options…', '小節メニュー…') });
  const pop = popMenu(x, y, items, v => {
    if (v === 'octUp' || v === 'octDown') { octaveNotes(octSel, v === 'octUp' ? 1 : -1); if (keepM) { App.sel = []; App.selMeasures = keepM; render(); } }
    else if (v === 'copy') copyMeasures(false, idx);
    else if (v === 'cut') copyMeasures(true, idx);
    else if (v === 'over') pasteMeasures('over', mi);
    else if (v === 'after') pasteMeasures('after', mi);
    else if (v === 'before') pasteMeasures('after', mi - 1);
    else if (v === 'more') contextMenu(mi, x, y);
    else if (v === 'free') toggleFreeMeasure(mi);
  }, `${mRangeLabel(idx)}${cb ? ' · ' + LG(`복사해 둔 ${N}마디`, `${N} copied`, `コピー済み ${N}小節`) : ''}`);
  // 메뉴 위에서 한 번 더 우클릭 = 마디 메뉴 전체 (예전처럼 우클릭 두 번)
  pop.addEventListener('contextmenu', ev => { ev.preventDefault(); App.lastCtx = null; closePop(); contextMenu(mi, ev.clientX, ev.clientY); });
}
/** 악보 빈 곳 우클릭: 새 줄 추가 (마디 수 정하기) · 윗줄에 마디 덧붙이기 · 줄 지우기 · 붙여넣기
 *  새 줄의 첫 마디에는 음자리표·조표가 저절로 붙어요 — 줄 머리는 그 자리의 악보 흐름 (줄마다 음자리표 ·
 *  그때까지 바뀐 조표 · 조옮김 악기 조표) 을 읽어 그리니까, 새 마디는 앞 마디의 조·박자를 그대로 이어받아요. */
function clipMenuEmpty(p, x, y) {
  const lay = App.lay, s = S();
  let after = s.measures.length - 1, tgtMi = after;
  const sy = lay.systems.filter(sy => sy.page < p.page || (sy.page === p.page && sy.top <= p.y));
  if (sy.length) {
    const last = sy[sy.length - 1]; after = last.idxs[last.idxs.length - 1]; tgtMi = after;
    if (last.page === p.page && p.y < last.bottom && p.x < last.x0) { after = last.idxs[0] - 1; tgtMi = last.idxs[0]; }
  } else { after = -1; tgtMi = 0; }
  const ln = lineOf(Math.max(0, Math.min(s.measures.length - 1, tgtMi)));   // 기준 줄 (바로 위 줄)
  const lnLab = ln.count > 1 ? LG(`${ln.start + 1}~${ln.start + ln.count}마디`, `m. ${ln.start + 1}–${ln.start + ln.count}`, `${ln.start + 1}〜${ln.start + ln.count}小節`) : LG(`${ln.start + 1}마디`, `m. ${ln.start + 1}`, `${ln.start + 1}小節`);
  const cb = App.clipboard;
  const where = after < 0 ? LG('맨 앞에', 'at the start', '先頭に') : LG(`${after + 1}마디 뒤에`, `after m. ${after + 1}`, `${after + 1}小節の後に`);
  let n = Math.max(1, Math.min(16, ln.count || 4));   // 처음엔 윗줄과 같은 마디 수
  const addLab = () => LG(`여기에 새 줄 추가 — ${n}마디`, `Add a new line here — ${n} measures`, `ここに新しい段 — ${n}小節`);
  const appLab = () => LG(`윗줄 (${lnLab}) 끝에 ${n}마디 덧붙이기`, `Append ${n} measures to the line above (${lnLab})`, `上の段 (${lnLab}) の末尾に${n}小節`);
  const items = [
    { v: 'addLine', html: `<span class="em-add">${esc(addLab())}</span>` },
    { v: 'append', html: `<span class="em-app">${esc(appLab())}</span>` }, '-',
    { v: 'delLine', html: `<span style="color:var(--red)">${esc(LG(`줄 지우기 — ${lnLab}`, `Delete line — ${lnLab}`, `段を削除 — ${lnLab}`))}</span>`, disabled: s.measures.length <= ln.count },
    { v: 'delLast', html: `<span style="color:var(--red)">${esc(LG(`윗줄 끝 마디 지우기 — ${ln.start + ln.count}마디`, `Delete last measure of the line — m. ${ln.start + ln.count}`, `段の最後の小節を削除 — ${ln.start + ln.count}小節`))}</span>`, disabled: s.measures.length <= 1 }, '-',
  ];
  if (cb) items.push({ v: 'paste', html: `<span>${esc(LG(`여기에 붙여넣기 — ${where} ${cb.measures.length}마디`, `Paste here — ${cb.measures.length} measures ${where}`, `ここに貼り付け — ${where}`))}</span>` });
  else items.push({ v: 'none', label: LG('붙여넣기 (복사한 마디 없음)', 'Paste (nothing copied)', '貼り付け (コピーなし)'), disabled: true });
  const pop = popMenu(x, y, items, v => {
    if (v === 'paste') pasteMeasures('after', after);
    else if (v === 'addLine') insertLineAt(after, n);
    else if (v === 'append') appendToLine(ln.li, n);
    else if (v === 'delLine') {
      commit(() => deleteMeasures(Array.from({ length: ln.count }, (_, k) => ln.start + k)));
      App.selMeasures = []; App.sel = []; render();
      toast(LG(`${lnLab} 줄을 지웠어요 (되돌리기 Ctrl+Z)`, `Deleted line ${lnLab} (undo: Ctrl+Z)`, `${lnLab}の段を削除しました`));
    } else if (v === 'delLast') {
      commit(() => deleteMeasures([ln.start + ln.count - 1]));
      App.selMeasures = []; App.sel = []; render();
      toast(LG(`${ln.start + ln.count}마디를 지웠어요 (되돌리기 Ctrl+Z)`, `Deleted m. ${ln.start + ln.count} (undo: Ctrl+Z)`, `${ln.start + ln.count}小節を削除しました`));
    }
  }, LG('빈 곳 — 줄 · 마디', 'Empty space — lines · measures', '空白 — 段 · 小節'));
  // 마디 수 정하기 (− n +) — 메뉴 맨 위
  const row = document.createElement('div');
  row.className = 'em-count';
  row.innerHTML = `<span>${esc(LG('새 마디 수', 'Measures', '小節数'))}</span><button data-d="-1">−</button><input type="number" min="1" max="16" value="${n}"><button data-d="1">+</button>`;
  const inp = row.querySelector('input');
  const upd = v => { n = Math.max(1, Math.min(16, Math.round(+v) || 1)); inp.value = n; pop.querySelector('.em-add').textContent = addLab(); pop.querySelector('.em-app').textContent = appLab(); };
  row.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); upd(n + +b.dataset.d); }));
  inp.addEventListener('input', () => upd(inp.value || 1));
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { closePop(); insertLineAt(after, n); } else if (e.key === 'Escape') closePop(); });
  const t = pop.querySelector('.pop-title');
  t.after(row);
}
/** 빈 마디 n개로 된 새 줄을 after 마디 뒤 (줄 경계) 에 끼워요 — 조·박자는 앞 마디에서 이어받아요 */
function insertLineAt(after, n) {
  const s = S();
  let at = 0, li = 0;
  if (after >= 0) { const ln = lineOf(Math.min(after, s.measures.length - 1)); at = ln.start + ln.count; li = ln.li + 1; }
  commit(() => {
    s.measures.splice(at, 0, ...Array.from({ length: n }, () => newMeasure()));
    s.lines.splice(li, 0, n);
  });
  App.sel = []; App.head = null;
  App.selMeasures = Array.from({ length: n }, (_, k) => at + k); App.mAnchor = at; render();
  toast(LG(`새 줄을 넣었어요 — ${at + 1}~${at + n}마디 (음자리표·조표는 악보 흐름대로 · 되돌리기 Ctrl+Z)`, `Added a new line — m. ${at + 1}–${at + n} (clef & key follow the score · undo: Ctrl+Z)`, `新しい段を追加 — ${at + 1}〜${at + n}小節`), 3000);
}
/** 줄 li 의 끝에 빈 마디 n개 덧붙이기 */
function appendToLine(li, n) {
  const s = S();
  let at = 0; for (let k = 0; k <= li; k++) at += s.lines[k];
  commit(() => insertMeasures(at, Array.from({ length: n }, () => newMeasure()), li));
  App.sel = []; App.head = null;
  App.selMeasures = Array.from({ length: n }, (_, k) => at + k); App.mAnchor = at; render();
  toast(LG(`${at + 1}~${at + n}마디를 덧붙였어요 (되돌리기 Ctrl+Z)`, `Appended m. ${at + 1}–${at + n} (undo: Ctrl+Z)`, `${at + 1}〜${at + n}小節を追加しました`));
}
function addLine(after) {
  if (!App.selMeasures.length) return;
  const n = Math.max(1, Math.min(16, +($('#newLineCount') || { value: 4 }).value || 4));
  const ln = lineOf(after ? Math.max(...App.selMeasures) : Math.min(...App.selMeasures));
  commit(() => {
    const ms = Array.from({ length: n }, () => newMeasure());
    const at = after ? ln.start + ln.count : ln.start;
    S().measures.splice(at, 0, ...ms);
    S().lines.splice(after ? ln.li + 1 : ln.li, 0, n);
  });
}
function deleteLine() {
  if (!App.selMeasures.length) return;
  const ln = lineOf(Math.min(...App.selMeasures));
  commit(() => deleteMeasures(Array.from({ length: ln.count }, (_, k) => ln.start + k)));
  App.selMeasures = []; render();
}
function moveMeasures(target) {
  const idx = [...App.selMeasures].sort((a, b) => a - b);
  if (idx.includes(target)) return;
  commit(() => keepClefs(() => {
    const s = S();
    const tId = s.measures[target].id;
    const moving = idx.map(i => s.measures[i]);
    const lines = idx.map(i => lineOf(i).li);
    for (let k = idx.length - 1; k >= 0; k--) { s.measures.splice(idx[k], 1); s.lines[lines[k]]--; }
    let t = s.measures.findIndex(m => m.id === tId);
    const after = target > idx[idx.length - 1];
    // 줄 수 계산 (빈 줄 자리를 유지한 채)
    let acc = 0, li = 0;
    for (; li < s.lines.length; li++) { if (t < acc + s.lines[li]) break; acc += s.lines[li]; }
    if (after) t++;
    s.measures.splice(t, 0, ...moving);
    s.lines[Math.min(li, s.lines.length - 1)] += moving.length;
    s.lines = s.lines.filter(c => c > 0);
    App.selMeasures = moving.map((_, k) => t + k);
  }));
}
function freezeLineWidths(li) {
  const lay = App.lay;
  let st = 0; for (let k = 0; k < li; k++) st += S().lines[k];
  for (let k = 0; k < S().lines[li]; k++) { const m = S().measures[st + k]; m.width = lay.meas[st + k].w; }
}
function widthAuto() {
  commit(() => {
    let st = 0;
    S().lines.forEach(cnt => {
      const idx = Array.from({ length: cnt }, (_, k) => st + k);
      if (idx.every(i => App.ctxs[i].status === 'ok')) idx.forEach(i => { const m = S().measures[i]; m.width = 60 + Math.max(1, ...Array.from({ length: nStaves() }, (_, si) => SNr(m, si).length)) * 26; });
      st += cnt;
    });
  });
  toast('박자가 다 맞는 줄만 음표 수에 맞춰 폭을 나눴어요');
}
function widthSame() {
  const mi = App.selBar !== null ? App.selBar : (App.selMeasures[0] !== undefined ? App.selMeasures[0] : null);
  if (mi === null) { toast(LG('마디(또는 마디선)를 먼저 누르세요', 'Click a measure (or bar line) first', '先に小節を選んでください')); return; }
  const ln = lineOf(mi);
  commit(() => { for (let k = 0; k < ln.count; k++) S().measures[ln.start + k].width = 0; });
}
/** 고른 마디를 넓게(f>1)·좁게(f<1) — 같은 줄의 다른 마디가 그만큼 비켜요 (줄 길이는 그대로) */
function widthStep(f) {
  const sel = App.selMeasures.length ? App.selMeasures.slice() : (App.selBar !== null ? [App.selBar] : []);
  if (!sel.length) { toast(LG('폭을 바꿀 마디를 먼저 누르세요', 'Click the measure to resize first', '幅を変える小節を先に選んでください')); return; }
  const lines = new Map();
  sel.forEach(mi => { const ln = lineOf(mi); if (!lines.has(ln.li)) lines.set(ln.li, { ln, n: 0 }); lines.get(ln.li).n++; });
  const ok = [...lines.values()].filter(x => x.n < x.ln.count);
  if (!ok.length) { toast(LG('줄 안의 마디를 모두 고르면 폭이 안 바뀌어요 · 한 줄에서 일부 마디만 고르세요', 'With every measure of the line selected nothing changes · select only some measures', '段の小節を全部選ぶと変わりません · 一部だけ選んでください'), 3200); return; }
  const before = sel.map(mi => App.lay.meas[mi] ? App.lay.meas[mi].w : 0);
  commit(() => {
    ok.forEach(x => freezeLineWidths(x.ln.li));
    sel.forEach(mi => { if (ok.some(x => x.ln.li === lineOf(mi).li)) { const m = S().measures[mi]; m.width = Math.max(40, m.width * f); } });
  });
  // 음표가 빽빽해서 더 좁아지지 않을 때 알려 줘요
  if (f < 1 && sel.every((mi, k) => App.lay.meas[mi] && App.lay.meas[mi].w >= before[k] - 0.5)) toast(LG('음표가 들어갈 자리 때문에 더 좁힐 수 없어요', 'Cannot go narrower — the notes need the room', '音符の場所のためこれ以上狭くできません'));
}
function nudgeBar(dx) {
  const i = App.selBar; if (i === null) return;
  const ln = lineOf(i);
  if (i >= ln.start + ln.count - 1) { toast('줄 끝 마디선은 옮길 수 없어요'); return; }
  commit(() => {
    freezeLineWidths(ln.li);
    const a = S().measures[i], b = S().measures[i + 1];
    const d = Math.max(40 - a.width, Math.min(b.width - 40, dx));
    a.width += d; b.width -= d;
  });
}

/* ---------- 조옮김 ---------- */
function transposeMeasures(from, to, semis, dSteps) {
  const s = S();
  for (let i = from; i < to; i++) {
    const m = s.measures[i];
    const tr = p => {
      const target = pitchMidi(p) + semis;
      const nd = p.d + dSteps;
      const a = target - pitchMidi({ d: nd, a: 0 });
      return Math.abs(a) > 2 ? midiToPitch(target, 0) : { d: nd, a };
    };
    measureAllNotes(m).forEach(n => {
      if (!n.p) return;
      n.p = tr(n.p);
      if (n.ps) n.ps = n.ps.map(tr);
      if (n.gr) n.gr = n.gr.map(tr);
    });
    m.chords.forEach(c => c.name = transposeChordName(c.name, dSteps, semis));
  }
}
/** 한 줄(si)의 음표만 반음 semis 만큼 옮기기 (조옮김 악기로 바꿀 때 · 코드 이름은 그대로) */
function transposeStaff(si, semis) {
  const dSteps = Math.round(semis * 7 / 12);
  const tr = p => {
    const target = pitchMidi(p) + semis, nd = p.d + dSteps;
    const a = target - pitchMidi({ d: nd, a: 0 });
    return Math.abs(a) > 2 ? midiToPitch(target, 0) : { d: nd, a };
  };
  S().measures.forEach(m => SNr(m, si).concat(OVr(m, si)).forEach(n => {
    if (!n.p) return;
    n.p = tr(n.p);
    if (n.ps) n.ps = n.ps.map(tr);
    if (n.gr) n.gr = n.gr.map(tr);
  }));
}
function keyInterval(f0, f1, dir) {
  let semis = mod(7 * (f1 - f0), 12), d = mod(4 * (f1 - f0), 7);
  if (dir === 'down' || (dir === 'near' && semis > 6)) { if (semis > 0) { semis -= 12; d -= 7; } }
  if (dir === 'down' && semis === 0) { semis = -12; d = -7; }
  if (dir === 'up' && semis === 0 && f0 === f1) { semis = 12; d = 7; }
  return { semis, d };
}

/* ---------- 재생 ---------- */
let _cursor = null, _playingIds = [];
function togglePlay() {
  if (Player.playing) { stopPlay(); return; }
  closeEditors();
  Player.start(S(), App.ctxs, { startM: App.playStart.m, startT: App.playStart.t }, App.settings, onPlayFrame, stopPlay);
  updateStatus();
}
function stopPlay() {
  Player.stop();
  if (_cursor) { _cursor.remove(); _cursor = null; }
  _playingIds.forEach(id => { const el = $(`g[data-id="${id}"]`); if (el) el.classList.remove('playing'); });
  _playingIds = [];
  updateStatus();
}
/* ---------- 화음 재생: 켠 뒤 음표를 누르면 그 박에 쌓인 음(모든 줄 · 둘째 성부까지)이 한꺼번에 ---------- */
function toggleChordListen() {
  App.chordListen = !App.chordListen;
  if (App.chordListen && Player.playing) stopPlay();
  updateChordBtn();
  toast(App.chordListen
    ? LG('화음 재생 켬 — 음표를 누르면 그 박에 쌓인 음이 한꺼번에 울려요 · 버튼을 다시 누르면 꺼요', 'Chord play on — click a note to hear every note stacked at that beat · click the button again to turn off', '和音再生オン — 音符をクリックするとその拍に重なった音が一度に鳴ります · もう一度押すとオフ')
    : LG('화음 재생 끔', 'Chord play off', '和音再生オフ'), 3200);
}
function updateChordBtn() {
  const b = $('#btnChord'); if (b) b.classList.toggle('on', !!App.chordListen);
  document.body.classList.toggle('chord-listen', !!App.chordListen);
}
/** 그 마디 그 박(t)에 울리고 있는 음표들 — 모든 줄, 앞에서 시작해 아직 끌고 있는 음도 */
function notesSoundingAt(mi, t) {
  const m = S().measures[mi], c = App.ctxs[mi], out = [];
  if (!m || !c) return out;
  for (let si = 0; si < nStaves(); si++) {
    const take = (n, a) => { const d = noteTicks(n, c.cap); if (!n.rest && n.p && !isClap(n) && t >= a && t < a + d) out.push({ n, si }); };
    let a = 0;
    SNr(m, si).forEach(n => { take(n, a); a += noteTicks(n, c.cap); });
    OVr(m, si).forEach(n => take(n, n.t || 0));
  }
  return out;
}
let _chordFlash = null;
/** 음표가 마디 안에서 시작하는 박 */
function noteStartT(f) { if (f.ov) return f.n.t || 0; const g = App.lay && App.lay.meas[f.mi]; return g && g.startsSt[f.si] ? g.startsSt[f.si][f.ni] || 0 : 0; }
/** 누른 음표: 화음을 울리고, 그 음표로 커서도 옮겨요 (←→ 로 다음·앞 화음을 이어서 들을 수 있게) */
function playChordAtGeo(geo) {
  const mi = geo.mi, t = geo.t || 0;
  if (App.mode === 'harm') { App.hc = { mi, si: geo.si, t }; App.staff = geo.si; const h = harmAt(mi, geo.si, t); App.sel = h ? [h.id] : []; App.head = null; App.selMeasures = []; setPlayStart(mi, t); render(); }
  else if (App.mode === 'note') { App.sel = [geo.id]; App.anchor = geo.id; App.head = null; App.selMeasures = []; App.staff = geo.si; setPlayStart(mi, t); render(); }
  return playChordAt(mi, t);
}
/** 그 마디 그 박의 화음 울리기 · 울린 음표를 잠깐 초록으로 — 울린 게 없으면 false */
function playChordAt(mi, t) {
  const hits = notesSoundingAt(mi, t || 0);
  const midis = [...new Set(hits.flatMap(x => notePitches(x.n).map(p => soundMidi(p, x.si, x.mi === undefined ? mi : x.mi, t))))].filter(Number.isFinite).sort((a, b) => a - b);
  if (!midis.length) return false;
  Player.chord(midis, App.settings);
  if (_chordFlash) { clearTimeout(_chordFlash.timer); _chordFlash.els.forEach(el => el.classList.remove('playing')); }
  const els = hits.map(x => $(`#pages g[data-id="${x.n.id}"]`)).filter(Boolean);
  els.forEach(el => el.classList.add('playing'));
  _chordFlash = { els, timer: setTimeout(() => { els.forEach(el => el.classList.remove('playing')); _chordFlash = null; }, 1000) };
  return true;
}
let _lastMi = -1;
function onPlayFrame(el, perf) {
  const mk = perf.marks.find(m => el >= m.time && el < m.time + m.dur) || perf.marks[perf.marks.length - 1];
  if (!mk) return;
  const g = App.lay.meas[mk.mi];
  if (!g) return;
  const tick = mk.skip + (mk.dur ? (el - mk.time) / mk.dur : 0) * (mk.len - mk.skip);
  const x = tickX(g, Math.min(tick, g.denom));
  const pageEl = $(`.page[data-page="${g.page}"]`);
  if (!_cursor) { _cursor = document.createElement('div'); _cursor.className = 'play-cursor'; }
  if (_cursor.parentNode !== pageEl) pageEl.appendChild(_cursor);
  const z = UZ();
  _cursor.style.left = (x * z) + 'px';
  _cursor.style.top = ((g.staffTop - 18) * z) + 'px';
  _cursor.style.height = (((g.sys.staffBottom || g.staffTop + 4 * L.SP) - g.staffTop + 36) * z) + 'px';
  if (mk.mi !== _lastMi) { _lastMi = mk.mi; const r = _cursor.getBoundingClientRect(), sr = $('#scroller').getBoundingClientRect(); if (r.top < sr.top + 20 || r.bottom > sr.bottom - 20) $('#scroller').scrollBy({ top: r.top - sr.top - sr.height / 3, behavior: 'smooth' }); }
  const now = perf.ev.filter(e => el >= e.time && el < e.time + e.dur).map(e => e.id);
  _playingIds.forEach(id => { if (!now.includes(id)) { const e2 = $(`g[data-id="${id}"]`); if (e2) e2.classList.remove('playing'); } });
  now.forEach(id => { const e2 = $(`g[data-id="${id}"]`); if (e2) e2.classList.add('playing'); });
  _playingIds = now;
}

/* ---------- 화면 좌표 / 맞히기 ---------- */
function pagePoint(e) {
  const pg = e.target.closest ? e.target.closest('.page[data-page]') : null;
  if (!pg) return null;
  const r = pg.getBoundingClientRect();
  const z = UZ();
  return { page: +pg.dataset.page, x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z, el: pg };
}
function pagePointAt(page, clientX, clientY) {
  const pg = $(`.page[data-page="${page}"]`); const r = pg.getBoundingClientRect(), z = UZ();
  return { page, x: (clientX - r.left) / z, y: (clientY - r.top) / z, el: pg };
}
function hit(p) {
  const lay = App.lay, SP = L.SP;
  const out = { page: p.page, x: p.x, y: p.y, sys: null, g: null, mi: null, note: null, bar: null };
  // 1·2번 괄호 (오선 위 꺾쇠) — 줄 위쪽이라 어느 줄(시스템)에도 안 걸릴 수 있어서 먼저 봐요
  out.volta = (lay.voltas || []).find(v => v.page === p.page && p.x >= v.x1 && p.x <= v.x2 && p.y >= v.y0 && p.y <= v.y1) || null;
  const sys = lay.systems.find(s => s.page === p.page && p.y >= s.top && p.y < s.bottom);
  if (!sys) return out;
  out.sys = sys;
  for (const i of sys.idxs) { const m = lay.meas[i]; if (p.x >= m.x && p.x < m.x + m.w) { out.g = m; break; } }
  if (!out.g && p.x >= sys.x0 && p.x < sys.x0 + sys.headerW) { out.g = lay.meas[sys.idxs[0]]; out.header = true; }
  if (out.g) out.mi = out.g.mi;
  // 어느 줄(오선)인지: 줄 사이 가운데를 경계로
  const tops = sys.staffTops || [sys.staffTop];
  let si = 0;
  for (let q = 1; q < tops.length; q++) if (p.y > (tops[q - 1] + 4 * SP + tops[q]) / 2) si = q;
  out.si = si;
  let best = 1e9;
  for (const i of sys.idxs) (lay.meas[i].notesGeo || []).forEach(n => {
    if (n.si !== si) return;
    // 화음이면 가장 가까운 머리로
    const ys = n.heads ? n.heads.filter(h => !h.ovId).map(h => ({ x: n.x, y: h.y, k: h.k, w: 9 })) : [{ x: n.x, y: n.y, k: -1, w: 9 }];
    (n.graceHeads || []).forEach(h => ys.push({ x: h.x, y: h.y, k: h.k, w: 5 }));   // 꾸밈음 머리 (작아요)
    ys.forEach(h => {
      const dx = Math.abs(h.x - p.x), dy = Math.abs(h.y - p.y);
      if (dx < h.w && dy < (n.rest ? 16 : 7)) { const d = dx + dy; if (d < best) { best = d; out.note = n; out.headK = h.k; } }
    });
  });
  // 조표 자리 (줄 맨 앞 · 줄 중간 조 바꿈) → 그 줄 조표
  if (p.y > tops[0] - 8 && p.y < (sys.staffBottom || tops[tops.length - 1] + 4 * SP) + 8) {
    if (sys.keyX && p.x >= sys.keyX[0] && p.x <= sys.keyX[1]) out.keySig = { mi: sys.idxs[0], si };
    else if (out.g && out.g.keyX && p.x >= out.g.keyX[0] && p.x <= out.g.keyX[1]) out.keySig = { mi: out.g.mi, si };
  }
  // 셈여림 글자(f, mp, cresc. …)를 누른 곳 → 그 글자가 달린 음표
  for (const i of sys.idxs) (lay.meas[i].notesGeo || []).forEach(n => {
    const b = n.dynBox;
    if (b && p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) out.dyn = n;
    const tb = n.txtBox;   // 빠르기·표현 글자 (rit., a tempo …)
    if (tb && p.x >= tb.x0 && p.x <= tb.x1 && p.y >= tb.y0 && p.y <= tb.y1) out.txt = n;
  });
  // 곡 중간의 작은 음자리표
  out.midClef = (lay.clefHits || []).find(c => c.page === p.page && p.x >= c.x0 - 2 && p.x <= c.x1 + 2 && p.y >= c.y0 && p.y <= c.y1) || null;
  const top = tops[si], bot = top + 4 * SP;
  // 마디선 (마디선 끌기를 켜면 더 넓게 잡혀요 + 오선 위 파란 손잡이)
  const bTol = App.widthEdit ? 11 : 6, bTop = App.widthEdit ? 22 : 8;
  if (p.y > tops[0] - bTop && p.y < (sys.staffBottom || bot) + 8) for (const i of sys.idxs) { const m = lay.meas[i]; if (Math.abs(p.x - (m.x + m.w)) < bTol) out.bar = i; }
  out.pos = Math.round(8 - (p.y - top) / (SP / 2));
  out.zone = p.y < tops[0] - 6 ? 'above' : p.y > (sys.staffBottom || bot) + 6 ? 'below' : 'staff';
  if (out.g) out.t = Math.max(0, Math.min(out.g.denom, xTick(out.g, p.x)));
  return out;
}
function hitSlur(p) { const g = slurGrab(p); return g ? g.id : null; }

/* ---------- 이음줄·붙임줄 고치기: 우클릭 지우기 · 끌어서 옮기기(다른 마디로도) · 터치 버튼 ---------- */
function isTouchUI() { return document.body.classList.contains('touch'); }
/** 손글씨(쓰기 모드) 단추 글자 — PC는 "손그림" (N 키의 음표 쓰기 모드와 헷갈리지 않게) */
function inkBtnLabel() {
  const on = !!App.ink;
  return isTouchUI() ? `✎ 쓰기 모드 ${on ? '켬' : '끔'}`
    : `✎ ${on ? LG('손그림 켬', 'Drawing on', '手描き オン') : LG('손그림', 'Draw', '手描き')}`;
}
/** 누른 곳의 이음줄과 잡은 곳: 'a'(시작 끝) · 'b'(끝 끝) · 'both'(통째로) · 붙임줄은 늘 통째로
 *  tol = 화면 픽셀 (손가락은 넉넉하게) */
function slurGrab(p, tol) {
  if (!p || !App.lay) return null;
  tol = tol ? tol / UZ() : isTouchUI() ? Math.max(7, 20 / UZ()) : 7;   // tol = 화면 픽셀 → 악보 단위 (기본: 마우스 7 · 손가락 넉넉히)
  const S0 = S().slurs;
  let best = null, bd = tol;
  (App.lay.slurs || []).forEach(sg => {
    if (sg.page !== p.page) return;
    sg.pts.forEach(([x, y], k) => {
      const d = Math.hypot(x - p.x, y - p.y) - (sg.id === App.selSlur ? 2 : 0);
      if (d < bd) { bd = d; best = { id: sg.id, k, seg: sg.seg, nseg: sg.nseg }; }
    });
  });
  // 고른 이음줄의 끝 손잡이(○): 줄보다 손가락에 더 가까울 때만 (휴대폰처럼 작게 보일 때 가운데를 잡아도 끝이 잡히지 않게)
  const sel = App.selSlur && App.lay.slurEnds && App.lay.slurEnds[App.selSlur];
  if (sel && !sel.tie) for (const k of ['a', 'b']) {
    const e = sel[k]; if (!e || e.page !== p.page) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y) - 3;
    if (d < bd) { bd = d; best = { id: App.selSlur, end: k }; }
  }
  if (!best) return null;
  if (best.end) return best;
  const sl = S0.find(x => x.id === best.id);
  let end = 'both';
  if (sl && sl.type !== 'tie') {
    if (best.seg === 0 && best.k <= 1) end = 'a';
    else if (best.seg === best.nseg - 1 && best.k >= 11) end = 'b';
  }
  return { id: best.id, end };
}
/** 이음줄이 걸린 줄의 음표 차례 (쉼표 빼고) · ia/ib = 두 끝 자리 */
function slurSeq(sl) {
  const fa = findNote(sl.a); if (!fa) return null;
  const list = voiceNotes(fa.si, fa.ov).filter(x => !x.n.rest && x.n.p).map(x => x.n.id);
  const ia = list.indexOf(sl.a), ib = list.indexOf(sl.b);
  if (ia < 0 || ib < 0) return null;
  return { si: fa.si, ov: !!fa.ov, list, ia, ib };
}
/** 옮긴 뒤 붙임줄 확인: 바로 옆 음 · 같은 높이가 아니면 이음줄로 */
function slurAfterMove(sl) {
  if (sl.type !== 'tie') return;
  const fa = findNote(sl.a), fb = findNote(sl.b);
  const a = fa && voiceNotes(fa.si, fa.ov), i = a ? a.findIndex(x => x.n.id === sl.a) : -1;
  const adj = i >= 0 && a[i + 1] && a[i + 1].n.id === sl.b;
  const same = fa && fb && fa.n.p && fb.n.p && fa.n.p.d === fb.n.p.d && fa.n.p.a === fb.n.p.a;
  if (!adj || !same) { sl.type = 'slur'; toast(LG('음 높이가 다르거나 바로 옆 음이 아니라서 이음줄로 바꿨어요', 'Not the same pitch on neighbouring notes, so it became a slur', '隣の同じ高さの音ではないので、スラーに変えました')); }
}
/** 음표 자리 ia~ib → 새 두 끝 [a, b] (못 옮기거나 그대로면 null · 같은 자리에 줄이 이미 있어도 null) */
function slurSpan(sl, q, ia, ib) {
  if (ia > ib) [ia, ib] = [ib, ia];
  if (ia === ib || ia < 0 || ib >= q.list.length) return null;
  const a = q.list[ia], b = q.list[ib];
  if (a === sl.a && b === sl.b) return null;
  if (S().slurs.some(x => x !== sl && x.a === a && x.b === b)) return null;
  return [a, b];
}
function startSlurDrag(g, p, touch) {
  const sl = S().slurs.find(x => x.id === g.id); if (!sl) return false;
  const q = slurSeq(sl); if (!q) return false;
  const near = nearestStaffNote(p, q.si, q.ov);
  const ga = App.lay.notes[sl.a];
  App.drag = { type: 'slurMove', id: sl.id, end: g.end, p0: p, q, ia0: q.ia, ib0: q.ib, k0: near ? q.list.indexOf(near.id) : -1, ax0: ga ? ga.x : p.x, sys0: ga ? App.lay.systems.indexOf(ga.sysObj) : -1, moved: false, pushed: false, touch: !!touch };
  return true;
}
/** 끄는 곳에서 가장 가까운 그 줄 음표 (끄는 곳의 악보 줄 안에서 · 다른 줄·다른 쪽으로도) */
function nearestStaffNote(p, si, ov) {
  if (!p) return null;
  const lay = App.lay;
  const sys = lay.systems.find(s => s.page === p.page && p.y >= s.top - 30 && p.y < s.bottom + 30);
  let best = null, bd = 1e9;
  Object.values(lay.notes).forEach(g => {
    if (g.page !== p.page || g.si !== si || g.rest || !!g.ov !== !!ov) return;
    const d = sys ? (g.sysObj === sys ? Math.abs(g.x - p.x) : 1e9) : Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bd) { bd = d; best = g; }
  });
  return best;
}
function moveSlurDrag(clientX, clientY) {
  const d = App.drag; if (!d || d.type !== 'slurMove') return;
  const el = document.elementFromPoint(clientX, clientY);
  const pg = el && el.closest && el.closest('.page[data-page]');
  const p = pg ? pagePointAt(+pg.dataset.page, clientX, clientY) : null;
  if (!p) return;
  if (!d.moved && p.page === d.p0.page && Math.hypot(p.x - d.p0.x, p.y - d.p0.y) * UZ() < 6) return;
  d.moved = true;
  const sl = S().slurs.find(x => x.id === d.id); if (!sl) return;
  const t = nearestStaffNote(p, d.q.si, d.q.ov); if (!t) return;
  const k = d.q.list.indexOf(t.id); if (k < 0) return;
  let ia = d.ia0, ib = d.ib0;
  if (d.end === 'a') ia = k;
  else if (d.end === 'b') ib = k;
  else {
    // 같은 줄 안: 시작 음이 손가락이 간 거리만큼 따라가요 · 다른 줄로 가면: 잡은 음 기준으로 몇 음 옮겼는지
    let dk;
    const sysP = App.lay.systems.findIndex(s0 => s0.page === p.page && p.y >= s0.top - 30 && p.y < s0.bottom + 30);
    if (d.sys0 >= 0 && sysP === d.sys0) {
      const ta = nearestStaffNote({ page: p.page, x: d.ax0 + (p.x - d.p0.x), y: p.y }, d.q.si, d.q.ov);
      dk = ta ? d.q.list.indexOf(ta.id) - d.ia0 : 0;
    } else dk = k - (d.k0 >= 0 ? d.k0 : d.ia0);
    dk = Math.max(-d.ia0, Math.min(d.q.list.length - 1 - d.ib0, dk));
    ia += dk; ib += dk;
  }
  const ab = slurSpan(sl, d.q, ia, ib); if (!ab) return;
  if (!d.pushed) { History.push(S()); d.pushed = true; }
  [sl.a, sl.b] = ab;
  render();
}
function endSlurDrag() {
  const d = App.drag; if (!d || d.type !== 'slurMove') return;
  App.drag = null;
  App.selSlur = d.id;
  if (d.moved && d.pushed) { const sl = S().slurs.find(x => x.id === d.id); if (sl) slurAfterMove(sl); changed(); }
  else render();
}
/** 버튼으로 옮기기: end = 'both' | 'a' | 'b' · dir = -1(앞) / +1(뒤) */
function slurStep(end, dir) {
  const sl = S().slurs.find(x => x.id === App.selSlur); if (!sl) return;
  const q = slurSeq(sl); if (!q) return;
  let ia = q.ia, ib = q.ib;
  if (end === 'a') ia += dir; else if (end === 'b') ib += dir; else { ia += dir; ib += dir; }
  const ab = ia >= 0 && ib < q.list.length && ia < ib ? slurSpan(sl, q, ia, ib) : null;
  if (!ab) { toast(LG('더 옮길 수 없어요', 'Cannot move further', 'これ以上動かせません')); return; }
  History.push(S());
  [sl.a, sl.b] = ab;
  slurAfterMove(sl);
  changed();
  const g = App.lay.notes[end === 'b' ? sl.b : sl.a]; if (g) scrollToNote(g.id);
}
function deleteSelSlur() {
  if (!App.selSlur) return;
  commit(() => S().slurs = S().slurs.filter(x => x.id !== App.selSlur));
  App.selSlur = null; App.slurEdit = false; render();
}
/** 이음줄 우클릭 메뉴 (모든 모드) */
function slurMenu(id, x, y) {
  const sl = S().slurs.find(s0 => s0.id === id); if (!sl) return;
  App.selSlur = id; render();
  const tie = sl.type === 'tie';
  popMenu(x, y, [
    { v: 'del', label: LG('🗑 지우기', '🗑 Delete', '🗑 削除') },
    { v: 'toggle', label: tie ? LG('이음줄로 바꾸기', 'Change to slur', 'スラーに変える') : LG('붙임줄로 바꾸기', 'Change to tie', 'タイに変える') },
    '-',
    { v: 'left', label: LG('◀ 앞 음으로 옮기기', '◀ Move to previous note', '◀ 前の音へ') },
    { v: 'right', label: LG('뒤 음으로 옮기기 ▶', 'Move to next note ▶', '次の音へ ▶') },
  ], v => {
    if (v === 'del') deleteSelSlur();
    else if (v === 'toggle') toggleTieType();
    else if (v === 'left') slurStep('both', -1);
    else if (v === 'right') slurStep('both', 1);
  }, tie ? LG('붙임줄 · 끌어서 옮기기', 'Tie · drag to move', 'タイ · ドラッグで移動') : LG('이음줄 · 끌어서 옮기기 (끝 ○ = 한쪽만)', 'Slur · drag to move (end ○ = one end)', 'スラー · ドラッグで移動 (端の○ = 片側)'));
}
/** 터치 화면: 이음줄을 누르면 아래 막대 = 지우기 / 옮기기 → 옮기기면 ◀▶ 버튼 + 손가락으로 끌기 */
function updateSlurBar() {
  let bar = $('#slurBar');
  const sl = App.selSlur && S().slurs.find(x => x.id === App.selSlur);
  // 음표 탭: 악센트·스타카토 옆 이음줄 그림 버튼 아래에 작은 상자로 (컴퓨터·휴대폰·태블릿 모두)
  const anchor = App.mode === 'note' ? $('#bSlur') : null;
  if (anchor) anchor.classList.toggle('on', !!sl);
  if (!sl || App.blank || (!anchor && !isTouchUI())) { if (bar) bar.hidden = true; document.body.classList.remove('slurbar-on'); App.slurEdit = sl ? App.slurEdit : false; return; }
  document.body.classList.toggle('slurbar-on', !anchor);
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'slurBar'; bar.className = 'slur-bar';
    document.body.appendChild(bar);
    bar.addEventListener('mousedown', e => { e.__bflat = true; e.stopPropagation(); });
    bar.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-sb]'); if (!b) return;
      const v = b.dataset.sb;
      if (v === 'del') deleteSelSlur();
      else if (v === 'move') { App.slurEdit = true; updateSlurBar(); }
      else if (v === 'toggle') toggleTieType();
      else if (v === 'done') { App.slurEdit = false; App.selSlur = null; render(); }
      else { const [end, dir] = v.split(':'); slurStep(end, +dir); }
    });
  }
  const tie = sl.type === 'tie';
  const name = tie ? LG('붙임줄', 'Tie', 'タイ') : LG('이음줄', 'Slur', 'スラー');
  const key = (App.slurEdit ? 'm' : 'c') + (tie ? 't' : 's') + I18N.lang;
  if (bar.dataset.k !== key) {
    bar.dataset.k = key;
    bar.innerHTML = !App.slurEdit
      ? `<span class="sb-title">${name}</span>
         <button class="btn danger" data-sb="del">🗑 ${LG('지우기', 'Delete', '削除')}</button>
         <button class="btn primary" data-sb="move">✥ ${LG('옮기기', 'Move', '移動')}</button>
         <button class="btn" data-sb="toggle">${tie ? LG('이음줄로', 'To slur', 'スラーに') : LG('붙임줄로', 'To tie', 'タイに')}</button>
         <button class="btn" data-sb="done">✕</button>`
      : `<span class="sb-title">${LG(`${name} 옮기기 · 손가락이나 펜으로 끌어도 돼요`, `Move ${name.toLowerCase()} · or drag it with a finger or pen`, `${name}を移動 · 指やペンでドラッグもできます`)}</span>
         <span class="sb-grp"><button class="btn" data-sb="both:-1">◀</button><b>${LG('통째로', 'Whole', '全体')}</b><button class="btn" data-sb="both:1">▶</button></span>
         ${tie ? '' : `<span class="sb-grp"><button class="btn" data-sb="a:-1">◀</button><b>${LG('시작', 'Start', '始点')}</b><button class="btn" data-sb="a:1">▶</button></span>
         <span class="sb-grp"><button class="btn" data-sb="b:-1">◀</button><b>${LG('끝', 'End', '終点')}</b><button class="btn" data-sb="b:1">▶</button></span>`}
         <button class="btn danger" data-sb="del">🗑</button>
         <button class="btn primary" data-sb="done">${LG('완료', 'Done', '完了')}</button>`;
  }
  bar.hidden = false;
  bar.classList.toggle('anchored', !!anchor);
  if (anchor) {
    // 휴대폰에서 아래 막대를 옆으로 밀거나 화면 크기가 바뀌면 상자도 버튼을 따라가요
    if (!updateSlurBar._hooked) { updateSlurBar._hooked = true; const sb = $('#subbar'); if (sb) sb.addEventListener('scroll', () => updateSlurBar(), { passive: true }); window.addEventListener('resize', () => updateSlurBar()); }
    const r = anchor.getBoundingClientRect(), bw = bar.offsetWidth;
    bar.style.top = Math.round(r.bottom + 6) + 'px';
    bar.style.left = Math.round(Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - 24))) + 'px';
    bar.style.setProperty('--tip', Math.round(r.left + r.width / 2 - parseFloat(bar.style.left)) + 'px');
  } else { bar.style.top = ''; bar.style.left = ''; }
}
/** 이음줄 그림 버튼: 음표를 골랐으면 이음줄 달기 · 이음줄을 골랐으면 고치기 상자 닫기 */
const SLUR_ICON = '<svg class="slur-ico" width="24" height="14" viewBox="0 0 24 14" aria-hidden="true"><path d="M2 11 C6 1.5 18 1.5 22 11 C17.5 5 6.5 5 2 11Z" fill="currentColor"/><ellipse cx="3.2" cy="12" rx="2.2" ry="1.6" fill="currentColor" opacity=".55"/><ellipse cx="20.8" cy="12" rx="2.2" ry="1.6" fill="currentColor" opacity=".55"/></svg>';
function slurTool() {
  if (App.selSlur) { App.selSlur = null; App.slurEdit = false; render(); return; }
  const ns = selNotes();
  if (!ns.length) { toast(LG('음표를 고르고 누르면 이음줄을 달아요 (여러 개 고르면 처음~끝) · 악보의 이음줄을 누르면 여기서 고쳐요', 'Select notes, then tap to add a slur (first to last) · tap a slur in the score to edit it here', '音符を選んで押すとスラーを付けます (複数なら最初〜最後) · 楽譜のスラーを押すとここで編集')); return; }
  const before = new Set(S().slurs.map(x => x.id));
  addSlurNext('slur');
  const made = S().slurs.find(x => !before.has(x.id));
  if (made) { App.selSlur = made.id; App.sel = []; App.slurEdit = false; }
  render();
}
/** 터치: 고른 이음줄을 손가락·펜으로 끌기 (화면이 밀리지 않게 막고 옮겨요) */
function onSlurTouchStart(e) {
  if (e.touches.length !== 1 || !App.selSlur || App.blank) return;
  const t = e.touches[0];
  const pg = t.target && t.target.closest && t.target.closest('.page[data-page]'); if (!pg) return;
  const p = pagePointAt(+pg.dataset.page, t.clientX, t.clientY);
  const g = slurGrab(p, App.slurEdit ? 34 : 22);
  if (!g || g.id !== App.selSlur) return;
  e.preventDefault();
  closePop();
  if (!startSlurDrag(g, p, true)) return;
  // 끄는 동안 악보를 다시 그리면 처음 누른 그림 조각이 사라져요 → 그 뒤 터치는 window까지 안 올라와서
  //  누른 조각에 직접 귀를 달아요 (떨어진 조각에도 터치는 계속 와요)
  const tgt = e.target;
  const off = () => { tgt.removeEventListener('touchmove', onSlurTouchMove); tgt.removeEventListener('touchend', end); tgt.removeEventListener('touchcancel', end); };
  const end = () => { off(); onSlurTouchEnd(); };
  tgt.addEventListener('touchmove', onSlurTouchMove, { passive: false });
  tgt.addEventListener('touchend', end); tgt.addEventListener('touchcancel', end);
}
/* ---------- 마디 편집 → 직접 수정: 손가락(휴대폰·태블릿)으로 파란 마디선 끌기 ----------
 * 마우스와 달리 손가락은 끌면 화면이 밀려서, 마디선 근처를 누르면 화면 밀기를 막고 마디선을 끌어요
 * 손가락은 굵어서 화면에서 22px 안이면 잡혀요 (가장 가까운 마디선) */
function widthBarNear(p, px) {
  const lay = App.lay, sys = lay.systems.find(s => s.page === p.page && p.y >= s.top && p.y < s.bottom); if (!sys) return null;
  const tops = sys.staffTops || [sys.staffTop], tol = px / UZ();
  if (p.y < tops[0] - tol || p.y > (sys.staffBottom || tops[tops.length - 1] + 4 * L.SP) + tol) return null;
  let best = null, bd = tol;
  sys.idxs.forEach(i => { const m = lay.meas[i]; const d = Math.abs(p.x - (m.x + m.w)); if (d < bd) { bd = d; best = i; } });
  return best;
}
function onWidthTouchStart(e) {
  if (App.mode !== 'measure' || !App.widthEdit || App.blank || App.ink || e.touches.length !== 1) return;
  const t = e.touches[0];
  const pg = t.target && t.target.closest && t.target.closest('.page[data-page]'); if (!pg) return;
  const p = pagePointAt(+pg.dataset.page, t.clientX, t.clientY);
  const bar = widthBarNear(p, 22); if (bar === null) return;
  e.preventDefault();   // 화면이 밀리지 않게 (그리고 마우스 흉내 클릭도 안 와요)
  closePop(); closeEditors();
  App.selBar = bar;
  const ln = lineOf(bar);
  if (bar >= ln.start + ln.count - 1) { toast(LG('줄 끝 마디선은 옮길 수 없어요 · 줄 가운데 파란 마디선을 끌어요', 'The bar line at the end of a line cannot move · drag a blue bar line inside the line', '行末の小節線は動かせません')); render(); return; }
  App.drag = { type: 'width', touch: true, bar, li: ln.li, p0: p, x0: p.x, pushed: false, moved: false };
  render();
  // 끄는 동안 악보를 다시 그려서 처음 누른 그림 조각이 사라져도 터치는 그 조각으로 계속 와요 → 조각에 직접 귀를 달아요
  const tgt = e.target;
  const off = () => { tgt.removeEventListener('touchmove', mv); tgt.removeEventListener('touchend', end); tgt.removeEventListener('touchcancel', end); };
  const mv = ev => {
    const d = App.drag; if (!d || d.type !== 'width' || !d.touch) return off();
    if (ev.cancelable) ev.preventDefault();
    const tt = ev.touches[0]; if (!tt) return;
    const q = pagePointAt(d.p0.page, tt.clientX, tt.clientY), dx = q.x - d.x0;
    if (!d.pushed) {
      if (Math.abs(dx) * UZ() < 3) return;    // 살짝 떨린 것은 무시
      History.push(S()); freezeLineWidths(d.li); d.wa = S().measures[d.bar].width; d.wb = S().measures[d.bar + 1].width; d.pushed = true;
    }
    const a = S().measures[d.bar], b = S().measures[d.bar + 1];
    const dd = Math.max(40 - d.wa, Math.min(d.wb - 40, dx));
    a.width = d.wa + dd; b.width = d.wb - dd; d.moved = true;
    render();
  };
  const end = () => { off(); const d = App.drag; if (d && d.type === 'width' && d.touch) { App.drag = null; if (d.moved) changed(); else render(); } };
  tgt.addEventListener('touchmove', mv, { passive: false });
  tgt.addEventListener('touchend', end); tgt.addEventListener('touchcancel', end);
}
/** 악상기호 탭: 음표를 누르고 뗀 것 = 그 음표 고르기 (add = Shift·Ctrl 더하기·빼기) */
function slurModePick(id, add) {
  App.sel = add ? (App.sel.includes(id) ? App.sel.filter(x => x !== id) : App.sel.concat(id)) : [id];
  const key = x => { const f = findNote(x); return f ? f.mi * 1e6 + noteStartT(f) + (f.ov ? .5 : 0) : 1e12; };
  App.sel.sort((x, y) => key(x) - key(y));
  App.anchor = id; App.head = null; App.selSlur = null;
  const f = findNote(id); if (f) { App.staff = f.si; setPlayStart(f.mi, noteStartT(f)); }
  render();
}
/** 손가락·펜 가까이의 음표 (머리 중심에서 화면 px 안 · 쉼표 빼고) */
function noteNear(p, px) {
  const h = hit(p);
  if (h.note && !h.note.rest) return h.note;
  if (!h.sys) return null;
  const tol = px / UZ(); let best = null, bd = tol;
  for (const i of h.sys.idxs) (App.lay.meas[i].notesGeo || []).forEach(n => {
    if (n.rest || !n.heads) return;
    n.heads.forEach(q => { if (q.ovId) return; const d = Math.hypot(n.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = n; } });
  });
  return best;
}
/** 터치(손가락·S펜) · 악상기호 탭: 음표를 누른 채 다른 음표로 끌면 이음줄 (같은 높이 바로 옆 음 = 붙임줄)
 *  그냥 톡 누르면 그 음표 고르기 · 음표가 아닌 곳에서 시작하면 화면이 그대로 밀려요
 *  (마우스와 달리 손가락은 끌면 화면이 밀려서, 음표 위에서 시작한 끌기는 화면 밀기를 막고 받아요) */
function onSlurMakeTouchStart(e) {
  if (e.defaultPrevented || App.mode !== 'slur' || App.blank || App.ink || App.dynPick || App.tmpPick || App.clefPick || App.chordListen || e.touches.length !== 1) return;
  const t = e.touches[0];
  const pg = t.target && t.target.closest && t.target.closest('.page[data-page]'); if (!pg) return;
  if (t.target.closest('[data-vh]')) return;
  const p = pagePointAt(+pg.dataset.page, t.clientX, t.clientY);
  const h = hit(p);
  if (!h.note && (slurGrab(p) || ottGrab(p))) return;   // 이음줄 위 = 그 이음줄 고르기 (아래 마우스 흉내 처리로)
  const from = noteNear(p, 16); if (!from) return;
  e.preventDefault();   // 화면 밀기 막기 (마우스 흉내 클릭도 안 와요)
  closePop();
  App.drag = { type: 'slur', from, p0: p, touch: true, moved: false };
  const tgt = e.target;
  const off = () => { tgt.removeEventListener('touchmove', mv); tgt.removeEventListener('touchend', end); tgt.removeEventListener('touchcancel', cancel); };
  const mv = ev => {
    const d = App.drag; if (!d || d.type !== 'slur' || !d.touch) return off();
    if (ev.cancelable) ev.preventDefault();
    const tt = ev.touches[0]; if (!tt) return;
    d.last = { x: tt.clientX, y: tt.clientY };
    const q = pagePointAt(d.p0.page, tt.clientX, tt.clientY);
    if (!d.moved && Math.hypot(q.x - d.p0.x, q.y - d.p0.y) * UZ() > 8) d.moved = true;
    if (d.moved) showSlurLine(d.from, q);
  };
  const finish = ok => {
    off();
    const d = App.drag; if (!d || d.type !== 'slur' || !d.touch) return;
    App.drag = null; hideOverlays();
    if (!ok) { render(); return; }
    if (!d.moved) { slurModePick(d.from.id, false); return; }
    let to = null;
    if (d.last) {
      const el = document.elementFromPoint(d.last.x, d.last.y);
      const pg2 = el && el.closest && el.closest('.page[data-page]');
      if (pg2) to = noteNear(pagePointAt(+pg2.dataset.page, d.last.x, d.last.y), 28);
    }
    if (to && to.id !== d.from.id) { App.selSlur = null; App.sel = []; slurByDrag(d.from.id, to.id); render(); }
    else { toast(LG('다른 음표 위에서 손을 떼면 이어져요', 'Lift your finger on another note to join them', '別の音符の上で指を離すとつながります'), 1800); render(); }
  };
  const end = () => finish(true), cancel = () => finish(false);
  tgt.addEventListener('touchmove', mv, { passive: false });
  tgt.addEventListener('touchend', end); tgt.addEventListener('touchcancel', cancel);
}
function onSlurTouchMove(e) {
  const d = App.drag; if (!d || d.type !== 'slurMove' || !d.touch) return;
  e.preventDefault();
  const t = e.touches[0]; if (t) moveSlurDrag(t.clientX, t.clientY);
}
function onSlurTouchEnd() { const d = App.drag; if (d && d.type === 'slurMove' && d.touch) endSlurDrag(); }
function clientOf(page, x, y) { const pg = $(`.page[data-page="${page}"]`); const r = pg.getBoundingClientRect(); return { x: r.left + x * UZ(), y: r.top + y * UZ() }; }
function scrollToNote(id) {
  const g = App.lay.notes[id]; if (!g) return;
  const c = clientOf(g.page, g.x, g.y), sr = $('#scroller').getBoundingClientRect();
  if (c.y < sr.top + 40 || c.y > sr.bottom - 40) $('#scroller').scrollBy({ top: c.y - sr.top - sr.height / 2, behavior: 'smooth' });
}
function scrollToMeasure(mi) {
  const g = App.lay.meas[mi]; if (!g) return;
  const c = clientOf(g.page, g.x, g.staffTop), sr = $('#scroller').getBoundingClientRect();
  $('#scroller').scrollBy({ top: c.y - sr.top - sr.height / 3, behavior: 'smooth' });
}

/* ---------- 마우스 ---------- */
function onMouseDown(e) {
  e.__bflat = true;
  if (e.button !== 0) return;
  if (App.tapMenuAt && Date.now() - App.tapMenuAt < 700) return;   // 두 번 탭으로 연 마디 메뉴를 바로 닫지 않게
  const p = pagePoint(e);
  closePop();
  // 가사 칸이 열려 있으면 빈 곳을 눌러도 안 닫혀요 (Enter·[입력]으로 닫기 · 다른 마디를 누르면 저장하고 그 마디로)
  const lyr = $('#pages .lyric-ed');
  if (lyr && !e.target.closest('.editor') && (!p || !hit(p).g)) { const i = lyr.querySelector('input'); if (i) setTimeout(() => i.focus({ preventScroll: true }), 0); return; }
  if (!p) { if (e.target.closest('#scroller') && !e.target.closest('.editor')) { closeEditors(); if (App.mode === 'note' && App.sel.length) { App.sel = []; render(); } } return; }
  if (e.target.closest('.editor')) return;
  e.preventDefault();
  closeEditors();
  const h = hit(p);
  // 1·2번 괄호 누르기 (어느 탭에서나) = 번호 바꾸기 · 지우기 · 길이 메뉴 (Delete = 지우기)
  if (h.volta && App.mode !== 'harm') { voltaMenu(h.volta, e.clientX, e.clientY); return; }
  if (App.selVolta) { App.selVolta = null; render(); }
  // 셈여림 넣기 중 (악상기호 탭에서 셈여림을 고른 뒤): 누른 자리 음표에 넣기 · 지우개면 지우기
  if (App.dynPick && App.mode === 'slur' && (h.dyn || h.sys)) { dynAt(h, p); return; }
  // 빠르기 넣기 중 (악상기호 탭에서 빠르기말을 고른 뒤): 누른 자리 음표에 넣기 · 지우개면 지우기
  if (App.tmpPick && App.mode === 'slur' && (h.txt || h.dyn || h.sys)) { tmpAt(h, p); return; }
  if (App.clefPick && App.mode === 'slur') { if (h.sys) clefPickAt(h, p); return; }
  if (App.selClef || App.selOtt) { App.selClef = null; if (App.mode !== 'slur') App.selOtt = null; }
  // 곡 중간의 작은 음자리표 누르기 = 바꾸기 · 지우기
  if (h.midClef && !h.note && (App.mode === 'note' || App.mode === 'slur' || App.mode === 'bar' || App.mode === 'measure')) { midClefMenu(h.midClef, e.clientX, e.clientY); return; }
  // 빠르기·표현 글자(rit., a tempo …) 누르기 = 그 음표 고르기 + 바꾸기·지우기 메뉴 (Delete = 지우기)
  if (h.txt && !h.dyn && (App.mode === 'note' || App.mode === 'slur') && !(App.mode === 'note' && App.write && h.note)) { tmpMenu(h.txt, e.clientX, e.clientY); return; }
  // 셈여림 글자(f, mp, cresc. …) 누르기 = 그 음표 고르기 + 바꾸기·지우기 메뉴 (Delete = 지우기)
  if (h.dyn && (App.mode === 'note' || App.mode === 'slur') && !(App.mode === 'note' && App.write && h.note)) { dynMenu(h.dyn, e.clientX, e.clientY); return; }
  if (App.selDyn) App.selDyn = null;
  if (App.selTxt) App.selTxt = null;
  // 줄 맨 앞 음자리표를 누르면 음자리표 바꾸기 (가온음자리표는 줄 위치 옮기기)
  if (h.sys && h.header && p.x < h.sys.x0 + 36 && h.zone === 'staff') { clefMenu(h.si || 0, e.clientX, e.clientY, h.sys.idxs[0]); return; }
  // 악상기호 탭: 크레셴도·데크레셴도 잡기 (끝 ○ = 길이 · 가운데 = 통째로 옮기기)
  if (App.mode === 'slur') { const hg = hpGrab(p); if (hg) { App.selOtt = null; startHpDrag(hg, p); return; } const og = ottGrab(p); if (og) { startOttDrag(og, p, e); return; } }
  if (App.selOtt) { App.selOtt = null; render(); }
  if (App.selHp) { App.selHp = null; updateStatus(); }
  // 이음줄·붙임줄 잡기 (이음줄 모드 · 음표 모드 쓰기 끔): 누른 채 끌면 다른 음표·다른 마디로 옮겨요
  //  (터치 화면은 쓰기 모드에서도 이음줄을 누르면 골라요 · 음표 넣기와 헷갈리지 않게 줄 가까이만)
  if (App.mode === 'slur' || (App.mode === 'note' && (!App.write || isTouchUI()))) {
    const g = slurGrab(p, App.mode === 'note' && App.write ? 10 : 0);
    // 음표 머리 위면 음표가 먼저 · 다만 고른 이음줄의 끝 손잡이(○)는 머리 옆에 있어서 손잡이가 먼저
    if (g && (!h.note || (g.id === App.selSlur && g.end !== 'both'))) { App.selSlur = g.id; App.sel = []; startSlurDrag(g, p, false); render(); return; }
  }
  if (App.selSlur) { App.selSlur = null; App.slurEdit = false; updateSlurBar(); }
  if (h.note) setPlayStart(h.note.mi, h.note.t);
  const m = App.mode;
  if (m === 'note') return downNote(e, p, h);
  if (m === 'harm') {
    // 화음 탭: 클릭한 곳으로 화음 넣을 자리 옮기기 (멜로디는 끌거나 바꿀 수 없어요)
    if (h.note) {
      const t = h.note.ov ? (h.note.n.t || 0) : h.note.t;
      App.head = (h.note.ov && h.note.n.ps && h.note.n.ps.length && h.headK !== undefined) ? { id: h.note.id, k: h.headK } : null;
      setHC(h.note.mi, h.note.si, t, { keepHead: true });
    } else if (h.g && !h.header) {
      const st = harmStops(h.mi, h.si || 0); let best = st[0];
      st.forEach(t => { if (Math.abs(t - h.t) < Math.abs(best - h.t)) best = t; });
      setHC(h.mi, h.si || 0, best);
    }
    return;
  }
  if (m === 'slur') {
    // 음표: 누르고 떼면 고르기 · 다른 음표로 끌어 놓으면 이음줄
    if (h.note) { App.drag = { type: 'slur', from: h.note, p0: p, add: e.shiftKey || e.ctrlKey }; return; }
    const sl = hitSlur(p); if (sl) { App.selSlur = sl; render(); return; }
    // 빈 곳 끌기 = 여러 음표 한꺼번에 고르기
    App.drag = { type: 'rubber', p0: p, mi: null, moved: false, add: e.shiftKey || e.ctrlKey, client: { x: e.clientX, y: e.clientY } };
    return;
  }
  if (m === 'bar') {
    if (h.bar !== null) { App.selMeasures = [h.bar]; render(); barMenu(h.bar, e.clientX, e.clientY); return; }
    if (h.g) { selectMeasureClick(h.mi, e); App.drag = { type: 'msel', from: h.mi, menuAt: { x: e.clientX, y: e.clientY } }; render(); }
    return;
  }
  if (m === 'chord') { if (h.g) { const c = App.ctxs[h.mi]; const half = (isCompound(c) ? 72 : c.beat) / 2; let t = Math.round(h.t / half) * half; if (t >= c.cap) t = c.cap - half; openChordEditor(h.mi, Math.max(0, t)); } return; }
  if (m === 'lyric') {
    if (!h.g) return;
    // 후렴 가사 통일: 마디 고르기 (끌기 · 또는 처음/끝 마디 차례로 누르기)
    if (App.lyrPick) {
      if (App.lyrPickFrom === null || App.lyrPickFrom === undefined) App.selMeasures = [h.mi];
      else { const a = Math.min(App.lyrPickFrom, h.mi), b = Math.max(App.lyrPickFrom, h.mi); App.selMeasures = Array.from({ length: b - a + 1 }, (_, k) => a + k); }
      App.drag = { type: 'msel', from: h.mi, lyrPick: true };
      render(); return;
    }
    // 아래 성부 가사: 아래 오선 바로 밑을 누르면 그 오선 가사 · 아래 성부를 골라 둔 채 마디를 누르면 그 오선 가사 · 맨 윗줄(절 칸)을 누르면 다시 절 가사
    const sk = slyrStaffAt(h.sys, p.y);
    if (sk > 0 || (sk < 0 && App.lyrStaff > 0)) {
      const si = sk > 0 ? sk : App.lyrStaff;
      if (App.lyrStaff !== si) { App.lyrStaff = si; App.lyrSel = []; render(); }
      openStaffLyricEditor(h.mi, si); return;
    }
    if (App.lyrStaff) { App.lyrStaff = 0; App.lyrSel = []; render(); }
    // 음절 고르기 (색·굵기 넣을 곳): Shift·Ctrl+클릭 = 하나씩 더하기·빼기 · 음절에서 옆 음절로 끌기 = 그 사이 전부
    const sy = lyrSylAt(p);
    if (sy && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      const cur = (App.lyrSel || []).filter(q => q.v === sy.v);
      const has = cur.some(q => q.mi === sy.mi && q.k === sy.k);
      App.lyrSel = has ? cur.filter(q => !(q.mi === sy.mi && q.k === sy.k)) : cur.concat({ mi: sy.mi, v: sy.v, k: sy.k });
      lyrSelChanged(); return;
    }
    if ((App.lyrSel || []).length) { App.lyrSel = []; render(); }
    if (sy) App.drag = { type: 'lsel', from: sy, p0: p, moved: false };
    // 오선 아래 절 칸을 누르면 그 절로 바꿔요 (오선 위를 누르면 지금 고른 절 그대로)
    const row = lyrRowAt(h.sys, p.y);
    if (row >= 0 && App.verse !== h.sys.verses[row]) { App.verse = h.sys.verses[row]; render(); }
    openLyricEditor(h.mi); return;
  }
  if (m === 'form') { if (h.g) formMenu(h.mi, e.clientX, e.clientY); return; }
  if (m === 'measure') {
    if (App.widthEdit && h.bar !== null) {
      const ln = lineOf(h.bar);
      App.selBar = h.bar;
      if (h.bar < ln.start + ln.count - 1) { History.push(S()); freezeLineWidths(ln.li); App.drag = { type: 'width', bar: h.bar, p0: p, x0: p.x, wa: S().measures[h.bar].width, wb: S().measures[h.bar + 1].width }; }
      else toast(LG('줄 끝 마디선은 옮길 수 없어요 · 줄 가운데 파란 마디선을 끌어요', 'The bar line at the end of a line cannot move · drag a blue bar line inside the line', '行末の小節線は動かせません'));
      render(); return;
    }
    if (h.g) {
      if (App.selMeasures.includes(h.mi) && !e.shiftKey && !e.ctrlKey) { App.drag = { type: 'mmove', from: h.mi, p0: p, moved: false }; return; }
      selectMeasureClick(h.mi, e);
      App.drag = { type: 'msel', from: h.mi };
      render();
    } else { App.selMeasures = []; render(); }
  }
}
function selectMeasureClick(mi, e) {
  if (e.shiftKey && App.mAnchor !== null) { const a = Math.min(App.mAnchor, mi), b = Math.max(App.mAnchor, mi); App.selMeasures = Array.from({ length: b - a + 1 }, (_, k) => a + k); }
  else if (e.ctrlKey) { App.selMeasures = App.selMeasures.includes(mi) ? App.selMeasures.filter(x => x !== mi) : App.selMeasures.concat(mi); App.mAnchor = mi; }
  else { App.selMeasures = [mi]; App.mAnchor = mi; }
}
function downNote(e, p, h) {
  if (h.note) {
    const id = h.note.id;
    App.selMeasures = []; App.staff = h.note.si;
    // 화음의 한 머리를 누르면 그 음만 고른 상태 (↑↓·Delete가 그 음에만)
    App.head = (h.headK !== undefined && (h.headK <= -2 || (h.note.n.ps && h.note.n.ps.length))) ? { id, k: h.headK } : null;
    if (e.ctrlKey) App.sel = App.sel.includes(id) ? App.sel.filter(x => x !== id) : App.sel.concat(id);
    else if (e.shiftKey && App.anchor) {
      const a = allNotes(h.note.si); const i1 = a.findIndex(x => x.n.id === App.anchor), i2 = a.findIndex(x => x.n.id === id);
      const [lo, hi] = [Math.min(i1, i2), Math.max(i1, i2)];
      App.sel = a.slice(lo, hi + 1).map(x => x.n.id);
    } else if (!App.sel.includes(id)) App.sel = [id];
    if (!e.shiftKey) App.anchor = id;
    render(); previewSel();
    const orig = selNotes().map(x => ({ id: x.n.id, p: x.n.p ? clone(x.n.p) : null, ps: clone(x.n.ps || []), gr: x.n.gr ? clone(x.n.gr) : null }));
    App.drag = { type: App.write ? 'pitch' : 'nmove', p0: p, orig, moved: false, pushed: false, head: App.head };
    return;
  }
  if (h.g && !h.header) {
    if (App.write && h.zone !== 'below' || (App.write && h.pos >= -8)) {
      const si = h.si || 0;
      App.staff = si; App.head = null;
      const arr = SN(S().measures[h.mi], si);
      const geos = (h.g.geoSt && h.g.geoSt[si]) || [];
      const near = geos.find(n => Math.abs(n.x - p.x) < 7);
      const pitch = pitchAtPos(h.mi, h.pos, si, near ? near.x : p.x);
      let id;
      if (near && e.shiftKey && !near.rest) {
        // Shift+클릭 = 그 음표에 화음 얹기
        const n = arr[near.ni];
        commit(() => { n.ps = (n.ps || []).concat([pitch]); n.edited = true; }, true);
        id = near.id; App.head = { id, k: n.ps.length - 1 };
      } else if (near) {
        commit(() => { const n = arr[near.ni]; n.p = pitch; n.rest = false; n.full = false; n.edited = true; }, true);
        id = near.id;
      } else {
        const idx = geos.filter(n => n.x < p.x).length;
        const n = newNote(App.curDur, pitch); n.edited = true;
        commit(() => arr.splice(idx, 0, n), true);
        id = n.id;
      }
      App.sel = [id]; App.anchor = id; render(); previewSel();
      const f = findNote(id);
      App.drag = { type: 'pitch', p0: p, orig: [{ id, p: clone(f.n.p) }], moved: false, pushed: true };
      return;
    }
    App.staff = h.si || 0;
    App.drag = { type: 'rubber', p0: p, mi: h.mi, moved: false, add: e.ctrlKey || e.shiftKey, client: { x: e.clientX, y: e.clientY } };
    return;
  }
  App.drag = { type: 'rubber', p0: p, mi: null, moved: false, add: e.ctrlKey || e.shiftKey, client: { x: e.clientX, y: e.clientY } };
}
function onMouseMove(e) {
  const d = App.drag;
  if (!d) {
    if (e.target.closest && e.target.closest('.count-btn, .editor')) return;   // 작은 버튼·입력칸 위에서는 그대로
    const p = pagePoint(e);
    const h = p ? hit(p) : null;
    const hm = h && h.g ? h.mi : null;
    if (hm !== App.hoverMeasure && (App.mode === 'lyric' || App.mode === 'bar' || App.mode === 'measure' || (App.mode === 'note' && !App.write))) { App.hoverMeasure = hm; render(); }
    $('#pages').style.cursor = h && h.bar !== null && (App.mode === 'bar' || App.widthEdit) ? 'col-resize' : (h && h.note ? 'pointer' : (App.mode === 'note' && App.write && h && h.g ? 'crosshair' : ''));
    return;
  }
  const p = d.p0 ? pagePointAt(d.p0.page, e.clientX, e.clientY) : null;
  if (d.type === 'pitch') {
    const steps = Math.round((d.p0.y - p.y) / (L.SP / 2));
    if (!steps && !d.moved) return;
    if (!d.pushed) { History.push(S()); d.pushed = true; }
    d.moved = true;
    d.orig.forEach(o => {
      const f = findNote(o.id); if (!f || !o.p) return;
      const key = keyAt(f.mi, f.si);
      const mv = q => { const nd = Math.max(7, Math.min(63, q.d + steps)); return { d: nd, a: keyAlter(key, mod(nd, 7)) }; };
      if (d.head && d.head.id === o.id && d.head.k >= 0) { f.n.ps[d.head.k] = mv(o.ps[d.head.k]); }
      else if (d.head && d.head.id === o.id && d.head.k <= -2) { if (o.gr && f.n.gr) f.n.gr[-2 - d.head.k] = mv(o.gr[-2 - d.head.k]); }
      else if (d.head && d.head.id === o.id) { f.n.p = mv(o.p); }
      else { f.n.p = mv(o.p); f.n.ps = (o.ps || []).map(mv); if (o.gr) f.n.gr = o.gr.map(mv); }
      f.n.rest = false; f.n.edited = true;
    });
    if (steps !== d.lastSteps) { d.lastSteps = steps; render(); previewSel(); }
  } else if (d.type === 'nmove') {
    if (Math.hypot(p.x - d.p0.x, p.y - d.p0.y) > 6) d.moved = true;
    if (d.moved) { const pp = pagePoint(e); const h = pp ? hit(pp) : null; showDropHint(h && h.g ? h : null); }
  } else if (d.type === 'rubber') {
    if (Math.hypot(p.x - d.p0.x, p.y - d.p0.y) > 5) d.moved = true;
    if (d.moved) showRubber(d.p0, p);
  } else if (d.type === 'slurMove') {
    if (!d.touch) moveSlurDrag(e.clientX, e.clientY);
  } else if (d.type === 'ott') {
    moveOttDrag(p);
  } else if (d.type === 'hp') {
    moveHpDrag(p);
  } else if (d.type === 'slur') {
    if (Math.hypot(p.x - d.p0.x, p.y - d.p0.y) > 4) showSlurLine(d.from, p);
  } else if (d.type === 'msel' || d.type === 'mmove') {
    const pp = pagePoint(e); const h = pp ? hit(pp) : null;
    if (d.type === 'msel' && h && h.g) { const a = Math.min(d.from, h.mi), b = Math.max(d.from, h.mi); const ns = Array.from({ length: b - a + 1 }, (_, k) => a + k); if (ns.length !== App.selMeasures.length || ns[0] !== App.selMeasures[0]) { App.selMeasures = ns; d.moved = true; render(); } }
    if (d.type === 'mmove') { if (Math.hypot(p.x - d.p0.x, p.y - d.p0.y) > 6) d.moved = true; if (d.moved) showDropHint(h && h.g ? h : null, true); }
  } else if (d.type === 'lsel') {
    const pp = pagePoint(e), sy = pp ? lyrSylAt(pp, d.from.v) : null;
    if (!sy || (sy.mi === d.from.mi && sy.k === d.from.k)) return;
    if (!d.moved) { d.moved = true; closeEditors(); }
    const key = q => q.mi * 1000 + q.k, a = Math.min(key(d.from), key(sy)), b = Math.max(key(d.from), key(sy));
    const sel = App.lay.lyr.filter(q => q.v === d.from.v && key(q) >= a && key(q) <= b).map(q => ({ mi: q.mi, v: q.v, k: q.k }));
    if (sel.length !== (App.lyrSel || []).length) { App.lyrSel = sel; lyrSelChanged(); }
  } else if (d.type === 'width') {
    const dx = p.x - d.x0;
    const a = S().measures[d.bar], b = S().measures[d.bar + 1];
    const dd = Math.max(40 - d.wa, Math.min(d.wb - 40, dx));
    a.width = d.wa + dd; b.width = d.wb - dd; d.moved = true;
    render();
  }
}
function onMouseUp(e) {
  const d = App.drag;
  App.drag = null;
  // 드래그 표시(점선 등)를 지우기 전에 마우스를 놓은 곳을 먼저 알아내요
  const hitEl = document.elementFromPoint(e.clientX, e.clientY);
  hideOverlays();
  if (hitEl && hitEl.closest && hitEl.closest('.page[data-page]')) e = { clientX: e.clientX, clientY: e.clientY, target: hitEl.closest('.page[data-page]'), button: e.button, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey };
  if (!d) return;
  if (d.type === 'slurMove') { App.drag = d; if (!d.touch) endSlurDrag(); return; }
  if (d.type === 'pitch') { if (d.moved) changed(); return; }
  if (d.type === 'nmove') {
    if (!d.moved) return;
    const pp = pagePoint(e); const h = pp ? hit(pp) : null;
    if (!h || !h.g) return;
    const ns = selNotes();
    const tsi = h.si || 0;
    if (ns.every(x => x.mi === h.mi && x.si === tsi)) return;
    commit(() => {
      const ids = ns.map(x => x.n.id);
      const moving = ns.map(x => x.n);
      filterAllNotes(n => !ids.includes(n.id));
      const geo = ((h.g.geoSt && h.g.geoSt[tsi]) || []).filter(n => !ids.includes(n.id) && n.x < pp.x).length;
      SN(S().measures[h.mi], tsi).splice(geo, 0, ...moving);
    });
    App.staff = tsi;
    toast(`${ns.length}개 음표를 ${h.mi + 1}마디로 옮겼어요`);
    return;
  }
  if (d.type === 'rubber') {
    if (!d.moved) {
      // 마디 클릭 = 그 마디 고르기만 (개수 창은 마디 오른쪽 위 작은 버튼 / Caps Lock 으로)
      if (d.mi !== null && !App.write) { if (!d.add) App.sel = []; App.selMeasures = [d.mi]; App.mAnchor = d.mi; App.head = null; render(); }
      else if (!d.add) { App.sel = []; render(); }
      return;
    }
    const p = pagePointAt(d.p0.page, e.clientX, e.clientY);
    const x1 = Math.min(p.x, d.p0.x), x2 = Math.max(p.x, d.p0.x), y1 = Math.min(p.y, d.p0.y), y2 = Math.max(p.y, d.p0.y);
    const got = Object.values(App.lay.notes).filter(n => n.page === d.p0.page && n.x >= x1 && n.x <= x2 && n.y >= y1 - 4 && n.y <= y2 + 4).map(n => n.id);
    const order = allNotes().map(x => x.n.id);
    App.sel = [...new Set((d.add ? App.sel : []).concat(got))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    App.anchor = App.sel[0] || null;
    // 음표 탭: 끌어서 덮은 마디들도 골라 둬요 (우클릭·Ctrl+C = 마디 복사)
    if (App.mode === 'note' && !d.add) {
      const mis = [];
      App.lay.systems.forEach(sy => { if (sy.page !== d.p0.page || sy.bottom < y1 || sy.top > y2) return; sy.idxs.forEach(i => { const g = App.lay.meas[i]; if (g.x + g.w > x1 && g.x < x2) mis.push(i); }); });
      if (mis.length) { const a = Math.min(...mis), b = Math.max(...mis); App.selMeasures = Array.from({ length: b - a + 1 }, (_, k) => a + k); App.mAnchor = a; }
    }
    render(); return;
  }
  if (d.type === 'slur') {
    const pp = pagePoint(e); const h = pp ? hit(pp) : null;
    if (h && h.note && h.note.id !== d.from.id) {
      slurByDrag(d.from.id, h.note.id);
      App.selSlur = null; render();
    } else if (App.mode === 'slur' && (!h || !h.note || h.note.id === d.from.id)) slurModePick(d.from.id, d.add);
    return;
  }
  if (d.type === 'hp') { if (d.moved) changed(); else render(); return; }
  if (d.type === 'ott') { if (d.moved) changed(); else { render(); if (d.end === 'both') ottMenu(d.id, d.client.x, d.client.y + 6); } return; }
  if (d.type === 'msel' && d.lyrPick) {
    // 끌어서 골랐으면 바로 · 한 번 누른 것이면 처음 마디로 기억해 두고 끝 마디를 기다려요 (두 번째로 누르면 그 사이 전부)
    if (d.moved || (App.lyrPickFrom !== null && App.lyrPickFrom !== undefined)) return refrainUnifyDialog(App.selMeasures.slice());
    App.lyrPickFrom = d.from;
    toast(LG('끝 마디를 누르세요 (같은 마디를 한 번 더 누르면 그 마디만)', 'Now tap the last measure (same one again = just that measure)', '最後の小節を押してください'), 2600);
    return;
  }
  if (d.type === 'msel') { if (App.mode === 'bar' && d.menuAt) measureMenu(App.selMeasures, d.menuAt.x, d.menuAt.y); return; }
  if (d.type === 'mmove') {
    if (!d.moved) { App.selMeasures = [d.from]; App.mAnchor = d.from; render(); return; }
    const pp = pagePoint(e); const h = pp ? hit(pp) : null;
    if (h && h.g) { moveMeasures(h.mi); render(); }
    return;
  }
  if (d.type === 'width') { if (d.moved) changed(); }
  if (d.type === 'lsel' && d.moved && (App.lyrSel || []).length) toast(LG(`음절 ${App.lyrSel.length}개 고름 — 강조색 점 · Aa 자세히 로 꾸미세요`, `${App.lyrSel.length} syllables selected — use a highlight color or Aa`, `${App.lyrSel.length}音節を選択 — 強調色・Aa で装飾`), 2600);
}
function onDblClick(e) {
  if (App.tapMenuAt && Date.now() - App.tapMenuAt < 700) return;   // 휴대폰 두 번 탭 = 마디 메뉴
  const p = pagePoint(e); if (!p) return;
  const firstSys = App.lay.systems[0];
  if (p.page === 0 && firstSys && p.y < firstSys.top && p.y > App.lay.headH - 10 && p.x < 320) { infoDialog(); return; }
  if (p.page === 0 && firstSys && p.y < App.lay.headH) { infoDialog(); return; }
  const h = hit(p);
  if (App.mode === 'note' && h.g && !h.note && !App.write) { App.write = true; render(); toast('쓰기 모드 켬 — 빈 곳 클릭 = 음표 추가'); }
}
/** 우클릭 (휴대폰은 꾹 누르기):
 *  이음줄 위 = 이음줄 메뉴 · 음표·쉼표 위 = 그 음만 지우는 메뉴 · 마디 = 우클릭 두 번 (휴대폰은 두 번 탭) */
function onContext(e) {
  const p = pagePoint(e); if (!p) return;
  e.preventDefault();
  // 이음줄·붙임줄 위 우클릭 = 지우기 메뉴 (어느 모드에서나)
  const sg = slurGrab(p); if (sg) { slurMenu(sg.id, e.clientX, e.clientY); return; }
  const h = hit(p);
  if (h.volta) { voltaMenu(h.volta, e.clientX, e.clientY); return; }   // 1·2번 괄호 위
  if (h.keySig) { keySigMenu(h.keySig.mi, h.keySig.si, e.clientX, e.clientY); return; }   // 조표 위 = 그 줄 조표 바꾸기
  if (h.dyn && App.mode !== 'harm') { dynMenu(h.dyn, e.clientX, e.clientY); return; }   // 셈여림 글자 위 = 바꾸기·지우기
  if (h.txt && App.mode !== 'harm') { tmpMenu(h.txt, e.clientX, e.clientY); return; }   // 빠르기 글자 위 = 바꾸기·지우기
  if (!h.g) { App.lastCtx = null; clipMenuEmpty(p, e.clientX, e.clientY); return; }   // 악보 빈 곳 = 마디 붙여넣기
  // 끌어서 고른 음표들 위 우클릭 = 그 마디들 복사 메뉴 (음표 하나만 고른 것이면 음표 메뉴)
  const range = clipRange();
  if (h.note && (isTouchUI() || !(App.sel.length > 1 && App.sel.includes(h.note.id)))) { App.lastCtx = null; noteMenu(h, e.clientX, e.clientY); return; }
  if (isTouchUI()) return;   // 휴대폰·태블릿: 마디 메뉴는 두 번 탭으로
  // 마디 우클릭 = 복사·붙여넣기 메뉴 · 같은 마디를 한 번 더 우클릭 = 마디 메뉴 전체
  const now = Date.now(), lc = App.lastCtx;
  if (lc && now - lc.t < 700 && lc.mi === h.mi) { App.lastCtx = null; contextMenu(h.mi, e.clientX, e.clientY); return; }
  App.lastCtx = { t: now, mi: h.mi };
  let idx = range;
  if (!range.includes(h.mi)) { idx = [h.mi]; App.sel = []; App.head = null; App.selMeasures = [h.mi]; App.mAnchor = h.mi; render(); }
  clipMenu(idx, h.mi, e.clientX, e.clientY);
}
/** 휴대폰·태블릿: 마디를 두 번 탭 = 마디 메뉴 */
function onTapStart(e) {
  if (e.touches.length !== 1) { App.tap0 = null; return; }
  const t = e.touches[0]; App.tap0 = { x: t.clientX, y: t.clientY, t: Date.now() };
}
function onTapEnd(e) {
  const t0 = App.tap0; App.tap0 = null;
  if (!t0 || e.touches.length || e.changedTouches.length !== 1) return;
  const t = e.changedTouches[0];
  if (Math.hypot(t.clientX - t0.x, t.clientY - t0.y) > 12 || Date.now() - t0.t > 400) { App.lastTap = null; return; }   // 밀기·꾹 누르기는 탭이 아니에요
  const pg = t.target && t.target.closest && t.target.closest('.page[data-page]'); if (!pg) return;
  const p = pagePointAt(+pg.dataset.page, t.clientX, t.clientY);
  const h = hit(p);
  if (!h.g || h.note || (App.mode === 'note' && App.write)) { App.lastTap = null; return; }
  const now = Date.now(), lt = App.lastTap;
  if (lt && now - lt.t < 450 && lt.mi === h.mi && Math.hypot(lt.x - t.clientX, lt.y - t.clientY) < 40) {
    App.lastTap = null; App.tapMenuAt = now;
    if (e.cancelable) e.preventDefault();
    closeEditors();
    contextMenu(h.mi, t.clientX, t.clientY);
    return;
  }
  App.lastTap = { t: now, mi: h.mi, x: t.clientX, y: t.clientY };
}
/** 음표·쉼표 우클릭 메뉴: 누른 그 음만 지워요
 *  (멜로디 음을 지워도 화음 탭 음은 그대로 · 화음 탭 음을 지워도 멜로디는 그대로 · 화음 탭에서는 멜로디가 잠겨요) */
function noteMenu(h, x, y) {
  const g = h.note, n = g.n, isOv = !!g.ov, k = h.headK === undefined ? -1 : h.headK;
  // 화음 재생 켜기·끄기 (방향키·버튼까지 안 가도 되게 · 켜면 누른 그 자리 화음도 바로 들려줘요)
  const chordItem = { v: 'chordListen', on: !!App.chordListen, label: '♬ ' + (App.chordListen ? LG('화음 재생 끄기', 'Turn off chord play', '和音再生をオフ') : LG('화음 재생 켜기', 'Turn on chord play', '和音再生をオン')) };
  const chordPick = () => { toggleChordListen(); if (App.chordListen) { const g2 = App.lay.notes[g.id]; if (g2) playChordAtGeo(g2); } };
  if (App.mode === 'harm' && !isOv) {
    // 화음 탭의 멜로디: 지우기는 잠겨 있고 화음 재생만
    popMenu(x, y, [chordItem], chordPick, `${g.mi + 1}${LG('마디', ' · m', '小節')} · ${LG('멜로디 (잠김)', 'melody (locked)', 'メロディ (ロック)')}`);
    return;
  }
  const isRest = !!(n.rest || !n.p);
  const multi = !isRest && k > -2 && (n.ps || []).length > 0;
  const items = isRest ? [{ v: 'del', label: LG('쉼표 삭제', 'Delete rest', '休符を削除') }]
    : k <= -2 ? [{ v: 'del', label: LG('이 꾸밈음 삭제', 'Delete this grace note', 'この装飾音を削除') }]
      : multi ? [{ v: 'del', label: LG('이 음만 삭제', 'Delete this note only', 'この音だけ削除') }, { v: 'delAll', label: LG('이 화음 머리 모두 삭제', 'Delete the whole chord', '和音ごと削除') }]
        : [{ v: 'del', label: LG('음표 삭제', 'Delete note', '音符を削除') }];
  const where = isOv ? LG('화음 음', 'harmony note', '和音の音') : LG('멜로디', 'melody', 'メロディ');
  // 고른 마디 위 음표를 우클릭 = 옥타브는 그 마디들 음표 전부 · 끌어서 여러 음표를 고른 채면 그 음표들 전부
  const fn = findNote(g.id);
  const tg = octTargets(g.mi, fn ? fn.si : null, g.id), group = tg.ids;
  if (group.length === 1) { App.sel = [g.id]; App.head = k !== -1 ? { id: g.id, k } : null; render(); }
  const nOct = group.map(findNote).filter(x => x && !x.n.rest && x.n.p).length;
  const oct = nOct ? octItems(nOct) : [];
  const keepM = tg.measures ? App.selMeasures.slice() : null;
  popMenu(x, y, items.concat(oct, ['-', chordItem]), v => {
    if (v === 'chordListen') chordPick();
    else if (v === 'octUp' || v === 'octDown') { octaveNotes(group, v === 'octUp' ? 1 : -1); if (keepM) { App.sel = []; App.selMeasures = keepM; render(); } }
    else deleteNoteHead(g.id, v === 'delAll' ? null : k);
  }, `${g.mi + 1}${LG('마디', ' · m', '小節')} · ${where}${tg.measures ? ' · ' + LG(`고른 마디 ${mRangeLabel(App.selMeasures)}`, `selected ${mRangeLabel(App.selMeasures)}`, `選んだ小節 ${mRangeLabel(App.selMeasures)}`) : group.length > 1 ? ' · ' + LG(`${group.length}개 고름`, `${group.length} selected`, `${group.length}個選択`) : ''}`);
}
/** 음 하나 지우기: k = -1 원래 음 · 0.. 화음 머리 · -2.. 꾸밈음 · null = 그 음표 통째로 (다른 음표·성부는 건드리지 않아요) */
function deleteNoteHead(id, k) {
  const f = findNote(id); if (!f) return;
  const n = f.n;
  commit(() => {
    if (k !== null && k <= -2 && n.gr) { n.gr.splice(-2 - k, 1); if (!n.gr.length) delete n.gr; return; }
    if (k !== null && k >= 0 && n.ps && n.ps[k]) { n.ps.splice(k, 1); return; }
    if (k === -1 && !n.rest && n.p && n.ps && n.ps.length) {
      // 원래 음만 지우기: 남은 화음 머리 중 하나가 원래 음 자리로
      const all = n.ps.slice().sort((a, b) => b.d - a.d);
      n.p = all[0]; n.ps = all.slice(1); return;
    }
    removeSlursFor([id]);
    filterAllNotes(x => x.id !== id);
  });
  App.sel = App.sel.filter(x => findNote(x)); App.head = null;
  render();
}

/* 드래그 표시 */
function overlayEl(id, page) {
  let el = $('#' + id);
  if (!el) { el = document.createElement('div'); el.id = id; el.className = 'ovl ' + id; }
  const pg = $(`.page[data-page="${page}"]`);
  if (el.parentNode !== pg) pg.appendChild(el);
  return el;
}
function showRubber(a, b) {
  const el = overlayEl('rubber', a.page), z = UZ();
  Object.assign(el.style, { left: Math.min(a.x, b.x) * z + 'px', top: Math.min(a.y, b.y) * z + 'px', width: Math.abs(a.x - b.x) * z + 'px', height: Math.abs(a.y - b.y) * z + 'px', display: 'block' });
}
function showDropHint(h, measure) {
  if (!h) { const el = $('#dropHint'); if (el) el.style.display = 'none'; return; }
  const el = overlayEl('dropHint', h.g.page), z = UZ();
  if (measure) Object.assign(el.style, { left: h.g.x * z + 'px', top: (h.g.staffTop - 12) * z + 'px', width: '4px', height: (4 * L.SP + 24) * z + 'px', display: 'block' });
  else Object.assign(el.style, { left: h.g.x * z + 'px', top: (h.g.staffTop - 8) * z + 'px', width: h.g.w * z + 'px', height: (4 * L.SP + 16) * z + 'px', display: 'block' });
}
function showSlurLine(from, p) {
  let el = $('#slurLine');
  const pg = $(`.page[data-page="${from.page}"]`);
  if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'line'); el.id = 'slurLine'; el.setAttribute('stroke', '#2563eb'); el.setAttribute('stroke-width', '2'); el.setAttribute('stroke-dasharray', '4 3'); el.setAttribute('pointer-events', 'none'); }
  const svg = pg.querySelector('svg'); if (el.parentNode !== svg) svg.appendChild(el);
  el.setAttribute('x1', from.x); el.setAttribute('y1', from.y); el.setAttribute('x2', p.x); el.setAttribute('y2', p.y);
}
function hideOverlays() { ['rubber', 'dropHint'].forEach(id => { const el = $('#' + id); if (el) el.style.display = 'none'; }); const sl = $('#slurLine'); if (sl) sl.remove(); }

/* ---------- 팝업 메뉴 ---------- */
function closePop() { $('#popRoot').innerHTML = ''; }
function popMenu(x, y, items, onPick, title) {
  const root = $('#popRoot');
  root.innerHTML = `<div class="pop" style="left:${x}px;top:${y}px">${title ? `<div class="pop-title">${title}</div>` : ''}${items.map(it => it === '-' ? '<div class="pop-sep"></div>' : `<button class="pop-item${it.on ? ' on' : ''}" data-v="${esc(it.v)}"${it.disabled ? ' disabled' : ''}>${it.html || esc(it.label)}</button>`).join('')}</div>`;
  const pop = root.firstChild;
  const r = pop.getBoundingClientRect();
  if (r.right > innerWidth - 8) pop.style.left = (innerWidth - r.width - 8) + 'px';
  if (r.bottom > innerHeight - 8) pop.style.top = Math.max(8, y - r.height) + 'px';
  pop.addEventListener('mousedown', e => e.stopPropagation());
  pop.addEventListener('click', e => { const b = e.target.closest('.pop-item'); if (!b) return; closePop(); onPick(b.dataset.v); });
  return pop;
}
/** 마디 클릭 → 개수 정하기 창 */
let _countKind = 'note';
function countMenu(mi, x, y) {
  const si = curStaff();
  const c = App.ctxs[mi], arr = SNr(S().measures[mi], si);
  const m = { notes: arr };                       // 아래 코드는 이 줄의 음표만 봐요
  const maxN = Math.floor(c.full / 6);           // 32분음표까지
  const nNotes = m.notes.filter(n => !n.rest).length, nRests = m.notes.filter(n => n.rest).length;
  const stName = nStaves() > 1 ? ` · ${staffLabel(si)}` : '';
  const root = $('#popRoot');
  root.innerHTML = `<div class="pop count-pop2" style="left:${x + 6}px;top:${y + 6}px">
    <div class="cp-title">${mi + 1}마디${stName} 개수 정하기</div>
    <div class="cp-kind">
      <button data-kind="note" class="${_countKind === 'note' ? 'on' : ''}"><i class="cp-head"></i>음표 ${nNotes}개</button>
      <button data-kind="rest" class="${_countKind === 'rest' ? 'on' : ''}"><i class="cp-dot"></i>쉼표 ${nRests}개</button>
    </div>
    <div class="cp-grid">${Array.from({ length: 16 }, (_, k) => k + 1).map(n => `<button data-n="${n}"${n > maxN ? ' disabled' : ''}${m.notes.length === n ? ' class="cur"' : ''}>${n}</button>`).join('')}</div>
    <div class="cp-row"><button class="cp-fill" data-fill="1">쉼표로 채움</button><span class="cp-note">이 마디 빈칸만</span></div>
  </div>`;
  const pop = root.firstChild;
  const r = pop.getBoundingClientRect();
  if (r.right > innerWidth - 8) pop.style.left = (innerWidth - r.width - 8) + 'px';
  if (r.bottom > innerHeight - 8) pop.style.top = Math.max(8, y - r.height) + 'px';
  pop.addEventListener('mousedown', e => e.stopPropagation());
  const apply = n => {
    n = parseInt(n, 10);
    if (!n || n < 1) return;
    if (n > maxN) { toast(`이 마디에는 ${maxN}개까지 넣을 수 있어요 (32분음표 기준)`); return; }
    closePop();
    setMeasureCount(mi, n, _countKind === 'rest', si);
  };
  pop.addEventListener('click', e => {
    const k = e.target.closest('[data-kind]');
    if (k) { _countKind = k.dataset.kind; $$('[data-kind]', pop).forEach(b => b.classList.toggle('on', b === k)); return; }
    const nb = e.target.closest('[data-n]'); if (nb && !nb.disabled) return apply(nb.dataset.n);
    if (e.target.closest('[data-fill]')) { closePop(); fillMeasureRests(mi, si); return; }
  });
  // 키보드로 고르기: 처음엔 지금 개수(없으면 1)에 표시
  const start = $(`[data-n="${m.notes.length}"]:not(:disabled)`, pop) || $('[data-n="1"]', pop);
  if (start) start.classList.add('kfocus');
  pop.addEventListener('mouseover', e => {
    const b = e.target.closest('.cp-kind button, .cp-grid button:not(:disabled), .cp-fill');
    if (b) { $$('.kfocus', pop).forEach(x => x.classList.remove('kfocus')); b.classList.add('kfocus'); }
  });
}
/** 음표 모드: 고른 마디 · 고른 음표의 마디 · 마우스가 올라간 마디의 오른쪽 위에 작은 개수 버튼 (누르면 개수 창) */
function drawCountButtons() {
  if (App.mode !== 'note' || App.write || !App.lay) return;
  const mis = new Set();
  if (App.hoverMeasure !== null && App.hoverMeasure !== undefined) mis.add(App.hoverMeasure);
  if (App.selMeasures.length) mis.add(App.selMeasures[0]);
  const f = App.sel.length ? findNote(App.sel[0]) : null;
  if (f) mis.add(f.mi);
  const z = UZ(), ns = nStaves();
  mis.forEach(mi => {
    const g = App.lay.meas[mi]; if (!g) return;
    const pg = $(`.page[data-page="${g.page}"]`); if (!pg) return;
    const tops = g.staffTops || [g.staffTop];
    for (let si = 0; si < Math.min(ns, tops.length); si++) {
      const n = SNr(S().measures[mi], si).length;
      const b = document.createElement('button');
      b.className = 'count-btn';
      b.textContent = n ? `♩${n}` : '♩+';
      b.title = LG(`${mi + 1}마디 음표 개수 정하기 (Caps Lock)`, `Measure ${mi + 1} — how many notes (Caps Lock)`, `${mi + 1}小節の音符の数 (Caps Lock)`);
      b.style.left = ((g.x + g.w) * z - 34) + 'px';
      b.style.top = (tops[si] * z - 21) + 'px';
      b.addEventListener('mousedown', e => {
        e.__bflat = true; e.preventDefault(); e.stopPropagation();
        if (e.button !== 0) return;
        closeEditors();
        const r = b.getBoundingClientRect();
        App.staff = si; App.selMeasures = [mi]; App.mAnchor = mi;
        if (!f || f.mi !== mi) App.sel = [];
        render();
        countMenu(mi, r.left - 6, r.bottom - 4);
      });
      pg.appendChild(b);
    }
  });
}
/** 개수 창이 떠 있을 때: 방향키 = 창 안에서 이동, Enter = 고르기, Esc/Caps Lock = 닫기 */
function countPopKey(e) {
  const pop = $('.count-pop2');
  if (!pop) return false;
  const k = e.key;
  if (k === 'Escape' || e.code === 'CapsLock') { e.preventDefault(); closePop(); return true; }
  const items = $$('.cp-kind button, .cp-grid button:not(:disabled), .cp-fill:not(:disabled)', pop);
  let cur = $('.kfocus', pop) || items[0];
  if (k === 'Enter' || k === ' ') { e.preventDefault(); if (cur) cur.click(); return true; }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (!dir) { e.preventDefault(); return true; }   // 창이 떠 있는 동안 다른 단축키는 쉬어요
  e.preventDefault();
  const rc = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const c = rc(cur);
  let best = null, bestScore = Infinity;
  items.forEach(el => {
    if (el === cur) return;
    const p = rc(el), dx = p.x - c.x, dy = p.y - c.y;
    const along = dir[0] ? dx * dir[0] : dy * dir[1];
    const side = dir[0] ? Math.abs(dy) : Math.abs(dx);
    if (along <= 4) return;
    if (dir[0] && side > 12) return;              // 좌우는 같은 줄 안에서만
    const score = along + side * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  if (!best && dir[0]) {                           // 줄 끝이면 다음/이전 줄로 이어서
    const i = items.indexOf(cur), j = i + dir[0];
    if (j >= 0 && j < items.length) best = items[j];
  }
  if (best) { cur.classList.remove('kfocus'); best.classList.add('kfocus'); }
  return true;
}
/** Caps Lock: 지금 마디의 개수 창 열기 (마우스 좌클릭과 같은 창) */
function countMenuForCurrent() {
  const f = App.sel.length ? findNote(App.sel[0]) : null;
  if (f) App.staff = f.si;
  let mi = App.selMeasures.length ? App.selMeasures[0] : (f ? f.mi : App.playStart.m);
  mi = Math.max(0, Math.min(S().measures.length - 1, mi || 0));
  if (!App.sel.length) App.selMeasures = [mi];
  render();
  scrollToMeasureIfHidden(mi);
  // 스크롤이 끝난 뒤 그 마디·그 줄 아래에 창 띄우기
  setTimeout(() => { const g = App.lay.meas[mi]; const t = (g.staffTops || [g.staffTop])[curStaff()]; const c = clientOf(g.page, g.x + 8, t + 4 * L.SP + 6); countMenu(mi, c.x, c.y); }, 220);
}
const C_CLEF_NAMES = { 1: '소프라노', 2: '메조소프라노', 3: '알토 (가운데)', 4: '테너', 5: '바리톤' };
/** 음자리표 바꾸기 메뉴 (악보에서 음자리표 클릭) — 음 높이는 그대로, 그리는 자리만 바뀌어요 */
function clefMenu(si, x, y, mi) {
  // 둘째 줄부터는 그 줄에 쓰이는 음자리표가 바뀐 자리(곡 중간)를 찾아 그것을 바꿔요 · 없으면 줄의 첫 음자리표
  let ev = null;
  for (let i = mi || 0; i >= 0 && !ev; i--) {
    const c = App.ctxs[i], me = i < (mi || 0) && c.clefEv && c.clefEv[si];
    if (me && me.length) ev = { mi: i, t: me[me.length - 1].t };
    else if (i > 0 && App.ctxs[i - 1].clefTail && App.ctxs[i - 1].clefTail[si]) ev = { mi: i, t: 0 };
  }
  const cur = ev ? App.ctxs[mi].clefs[si] : staffClef(S(), si);
  const items = [{ v: 'treble', html: '<span class="mus">𝄞</span> 높은음자리표', on: cur === 'treble' }, { v: 'bass', html: '<span class="mus">𝄢</span> 낮은음자리표', on: cur === 'bass' }, '-'];
  for (let n = 1; n <= 5; n++) items.push({ v: 'c' + n, html: `<span class="mus">𝄡</span> 가온음자리표 · 아래에서 ${n}번째 줄 <span class="muted">${C_CLEF_NAMES[n]}</span>`, on: cur === 'c' + n });
  popMenu(x, y, items, v => {
    commit(() => { if (ev) setClefAt(S(), ev.mi, si, ev.t, v); else { S().staves[si].clef = v; if (si === 0) S().clef = v; tidyClefs(S()); } });
    toast(isCClef(v) ? `가온음자리표를 ${v[1]}번째 줄로 옮겼어요 (음 높이는 그대로)` : '음자리표를 바꿨어요 (음 높이는 그대로)');
  }, `${nStaves() > 1 ? staffLabel(si) + ' · ' : ''}음자리표`);
}
/** 조표 차이(5도 수) off 가 되는 조옮김 (지금 것이 맞으면 그대로 · 아니면 흔한 악기 → 가장 가까운 반음 수) */
function trForOff(off, cur) {
  if (trKeyOff(cur) === off) return cur || 0;
  const it = TRANSP_LIST.find(x => trKeyOff(x[0]) === off);
  if (it) return it[0];
  const r = mod(off * 7, 12);
  return r <= 12 - r ? -r : 12 - r;
}
/** 조표 우클릭: 그 줄(악기)만 조표 바꾸기 (곡 전체) · 음표는 적힌 그대로(기본) 또는 소리 높이 그대로 옮기기 */
function keySigMenu(mi, si, x, y) {
  const s = S(), c = App.ctxs[mi], cur = ctxKey(c, si), tr0 = staffTr(s, si), mv = !!App.keyMv;
  const items = [
    { v: 'mv', html: `${mv ? '☑' : '☐'} ${esc(LG('음표도 옮기기 (소리 높이 그대로)', 'Also move the notes (keep the sound)', '音符も移動 (実音を保つ)'))}` },
    { v: 'info', html: `<span class="muted">${esc(mv ? LG('조표에 맞춰 이 줄 음표를 옮겨요', 'Notes on this line are moved with the key', 'この段の音符を調号に合わせて移動')
      : LG('적힌 음표는 그대로 · 조표와 소리만 바뀌어요', 'Written notes stay · only the key and sound change', '書かれた音符はそのまま · 調号と音だけ変わります'))}</span>`, disabled: true }, '-'];
  for (let k = -6; k <= 6; k++) {
    const nm = KEY_NAMES[k].split(' / ');
    items.push({ v: 'k' + k, html: `<b class="key-g">${k ? (k > 0 ? '♯' : '♭') + Math.abs(k) : '♮'}</b><span>${esc(nm[0])}${LG('장조', ' major', '長調')} <small class="muted">${esc(nm[1])}</small></span>`, on: k === cur });
  }
  items.push('-');
  if (tr0) items.push({ v: 'concert', label: LG('곡 조와 같게 (조옮김 없애기)', 'Same as the song key (no transposition)', '曲の調と同じに (移調なし)') });
  items.push({ v: 'all', label: LG(`${mi + 1}마디부터 모든 줄의 조 바꾸기…`, `Change the key of all lines from m.${mi + 1}…`, `${mi + 1}小節から全段の調を変える…`) });
  if (curType(s) === 'ensemble') items.push({ v: 'ens', label: LG('편성 · 조옮김 창 열기…', 'Instruments & transposition…', '編成 · 移調…') });
  const pop = popMenu(x, y, items, v => {
    if (v === 'mv') { App.keyMv = !mv; return keySigMenu(mi, si, x, y); }
    if (v === 'all') return keyChangeDialog(mi);
    if (v === 'ens') return ensembleDialog(false, true);
    let tr;
    if (v === 'concert') tr = 0;
    else {
      const k = +v.slice(1);
      let off = mod(k - c.key, 12); if (off > 6) off -= 12;
      tr = trForOff(off, tr0);
    }
    if (tr === tr0) return;
    commit(() => {
      const st = s.staves[si];
      if (tr) st.tr = tr; else delete st.tr;
      if (mv) transposeStaff(si, tr0 - tr);
    });
    const nk = ctxKey(App.ctxs[mi], si), want = v === 'concert' ? nk : +v.slice(1);
    toast(nk !== want
      ? LG(`${staffLabel(si)} 조표를 ${KEY_NAMES[nk].split(' / ')[0]}장조로 바꿨어요 (같은 소리의 다른 이름)`, `${staffLabel(si)} key set to ${KEY_NAMES[nk].split(' / ')[0]} major (enharmonic)`, `${staffLabel(si)} の調号を ${KEY_NAMES[nk].split(' / ')[0]} に変えました`)
      : LG(`${staffLabel(si)} 조표를 ${KEY_NAMES[nk].split(' / ')[0]}장조로 바꿨어요${tr ? ` · 조옮김 ${trLabel(tr, 'ko').split(' (')[0]}` : ''}`, `${staffLabel(si)} key: ${KEY_NAMES[nk].split(' / ')[0]} major`, `${staffLabel(si)} の調号: ${KEY_NAMES[nk].split(' / ')[0]}`), 3200);
  }, `${esc(staffLabel(si))} · ${esc(LG('조표 (이 줄만 · 곡 전체)', 'Key signature (this line only · whole score)', '調号 (この段だけ · 曲全体)'))}`);
  pop.classList.add('key-pop');
}
function staffLabel(si) {
  const st = S().staves[si] || {};
  if (st.name) return st.name;
  if (isPianoStaff(st)) return st.clef === 'bass' ? '피아노 왼손' : '피아노 오른손';
  return `${si + 1}번째 줄`;
}
/** 이 마디(그 줄) 빈칸만 쉼표로 */
function fillMeasureRests(mi, si) {
  si = si === undefined ? curStaff() : si;
  const m = S().measures[mi], c = App.ctxs[mi], stt = c.st[si];
  if (stt.status === 'ok' || stt.status === 'over') { toast('이 마디는 빈칸이 없어요'); return; }
  commit(() => {
    if (stt.status === 'empty') { const r = newNote('w', null, true); r.full = true; SN(m, si).push(r); }
    else restsFor(stt.sum, c.cap - stt.sum).forEach(d => { const r = newNote(d.dur, null, true); r.dots = d.dots; SN(m, si).push(r); });
  });
}
function barMenu(i, x, y) {
  const m = S().measures[i], nx = S().measures[i + 1];
  const items = [
    { v: 'single', label: '│  보통 세로줄', on: !m.end },
    { v: 'double', label: '‖  겹세로줄', on: m.end === 'double' },
    { v: 'final', label: '‖▌ 끝세로줄', on: m.end === 'final' },
    { v: 'repeatEnd', label: ':‖  도돌이표 (여기까지 돌아가기)', on: m.end === 'repeatEnd' }];
  if (nx) items.push({ v: 'repeatStart', label: '‖:  다음 마디부터 도돌이 시작', on: nx.start === 'repeatStart' });
  items.push({ v: 'repeatStartHere', label: '‖:  이 마디부터 도돌이 시작', on: m.start === 'repeatStart' });
  if (nx) items.push('-', { v: 'key', label: '여기서 조 바꾸기…' }, { v: 'time', label: '여기서 박자 바꾸기…' });
  popMenu(x, y + 8, items, v => {
    if (v === 'key') return keyChangeDialog(i + 1);
    if (v === 'time') return timeChangeDialog(i + 1);
    commit(() => {
      if (v === 'repeatStart') nx.start = nx.start === 'repeatStart' ? '' : 'repeatStart';
      else if (v === 'repeatStartHere') m.start = m.start === 'repeatStart' ? '' : 'repeatStart';
      else m.end = v === 'single' ? '' : v;
    });
  }, `${i + 1}마디 끝 마디선`);
}
function measureMenu(idxs, x, y) {
  if (!idxs.length) return;
  const m0 = S().measures[idxs[0]];
  const has = k => (m0.marks || []).includes(k);
  const items = [
    { v: 'v1', label: '1번 괄호 (1.)', on: m0.volta === 1 }, { v: 'v2', label: '2번 괄호 (2.)', on: m0.volta === 2 }, { v: 'v3', label: '3번 괄호 (3.)', on: m0.volta === 3 }, { v: 'v0', label: '괄호 없음' }, '-',
    { v: 'segno', html: `<span class="mus">𝄋</span> Segno (D.S.가 돌아올 곳)`, on: has('segno') },
    { v: 'coda', html: `<span class="mus">𝄌</span> Coda (여기로 건너뛰기)`, on: has('coda') },
    { v: 'tocoda', label: 'To Coda (여기서 Coda로)', on: has('tocoda') },
    { v: 'dsalcoda', label: 'D.S. al Coda', on: has('dsalcoda') }, { v: 'dsalfine', label: 'D.S. al Fine', on: has('dsalfine') }, { v: 'ds', label: 'D.S.', on: has('ds') },
    { v: 'dc', label: 'D.C.', on: has('dc') }, { v: 'dcalfine', label: 'D.C. al Fine', on: has('dcalfine') }, { v: 'dcalcoda', label: 'D.C. al Coda', on: has('dcalcoda') },
    { v: 'fine', label: 'Fine (끝)', on: has('fine') }, { v: 'clearMarks', label: '기호 지우기' }];
  popMenu(x, y + 8, items, v => {
    // 괄호 없음 = 고른 마디가 걸친 괄호를 통째로 (여러 마디 괄호가 반만 남지 않게)
    const spans = v === 'v0' ? idxs.map(voltaSpan).filter(Boolean) : [];
    commit(() => idxs.forEach(i => {
      const m = S().measures[i];
      if (v === 'v0') { m.volta = 0; spans.forEach(([a, b]) => { for (let j = a; j <= b; j++) S().measures[j].volta = 0; }); }
      else if (v[0] === 'v' && v.length === 2) m.volta = +v[1];
      else if (v === 'clearMarks') m.marks = [];
      else { m.marks = m.marks || []; if (m.marks.includes(v)) m.marks = m.marks.filter(k => k !== v); else { if (/^d[sc]/.test(v)) m.marks = m.marks.filter(k => !/^d[sc]/.test(k)); m.marks.push(v); } }
    }));
  }, idxs.length > 1 ? `${idxs[0] + 1}–${idxs[idxs.length - 1] + 1}마디` : `${idxs[0] + 1}마디`);
}
/** 괄호 하나(같은 번호가 이어진 마디들 · 줄이 바뀌어도 한 괄호) → [처음, 끝] 마디 */
function voltaSpan(a) {
  const ms = S().measures, v = ms[a] && ms[a].volta;
  if (!v) return null;
  let i = a, j = a;
  while (i > 0 && ms[i - 1].volta === v) i--;
  while (j + 1 < ms.length && ms[j + 1].volta === v) j++;
  return [i, j];
}
function deleteVolta(a) {
  const sp = voltaSpan(a); if (!sp) return;
  commit(() => { for (let i = sp[0]; i <= sp[1]; i++) S().measures[i].volta = 0; });
  App.selVolta = null; render();
  toast(LG('괄호를 지웠어요', 'Ending bracket removed', '括弧を削除しました'));
}
/** 괄호(1. 2.)를 눌렀을 때: 번호 바꾸기 · 지우기 · 한 마디 늘리기/줄이기 */
function voltaMenu(vt, x, y) {
  const sp = voltaSpan(vt.a); if (!sp) return;
  const [a, b] = sp, ms = S().measures, v = ms[a].volta;
  App.selVolta = { a: vt.a }; App.sel = []; App.selSlur = null; App.selHp = null; App.selDyn = null; App.selTxt = null;
  render();
  const items = [
    { v: 'del', html: `🗑 ${esc(LG('괄호 지우기', 'Remove bracket', '括弧を削除'))} <kbd>Delete</kbd>` }, '-',
    { v: 'n1', label: LG('1번 괄호 (1.)', '1st ending (1.)', '1番括弧 (1.)'), on: v === 1 },
    { v: 'n2', label: LG('2번 괄호 (2.)', '2nd ending (2.)', '2番括弧 (2.)'), on: v === 2 },
    { v: 'n3', label: LG('3번 괄호 (3.)', '3rd ending (3.)', '3番括弧 (3.)'), on: v === 3 }, '-',
    { v: 'grow', label: LG('오른쪽으로 한 마디 늘리기', 'Extend by one measure', '右へ1小節のばす'), disabled: b + 1 >= ms.length || !!ms[b + 1].volta },
    { v: 'shrink', label: LG('끝에서 한 마디 줄이기', 'Shorten by one measure', '最後の1小節を外す'), disabled: b === a }];
  popMenu(x, y + 8, items, k => {
    if (k === 'del') return deleteVolta(a);
    commit(() => {
      if (k[0] === 'n') for (let i = a; i <= b; i++) ms[i].volta = +k[1];
      else if (k === 'grow') ms[b + 1].volta = v;
      else if (k === 'shrink') ms[b].volta = 0;
    });
  }, `${a + 1}${b > a ? '–' + (b + 1) : ''}${LG('마디', ' · m', '小節')} · ${LG('괄호', 'Ending', '括弧')} ${v}.`);
}
function formMenu(mi, x, y) {
  const cur = S().measures[mi].form;
  popMenu(x, y + 8, FORMS.map(f => ({ v: f, label: f, on: cur === f })).concat(['-', { v: '__custom', label: '직접 입력…' }, { v: '__clear', label: '지우기' }]), v => {
    if (v === '__custom') return askText('송폼 이름', '예) Verse 2, 후렴, 간주', cur, t => commit(() => S().measures[mi].form = t.trim()));
    commit(() => S().measures[mi].form = v === '__clear' ? '' : v);
  }, `${mi + 1}마디 송폼`);
}
/** 박자 자유 마디: 박자표와 달라도 적힌 대로 그리고, 재생은 기본으로 박자표 길이에 맞춰요 (m.freePlay = 'stretch' 면 적힌 길이대로) */
function toggleFreeMeasure(mi) {
  const m = S().measures[mi];
  commit(() => { if (m.free) { delete m.free; delete m.freePlay; } else { m.free = true; m.pickup = false; } });
  if (m.free) toast(LG('박자 자유 마디 · 박자표와 달라도 적힌 대로 그려요 · 재생은 박자표 길이에 맞춰요 (마디 메뉴에서 바꿀 수 있어요)', 'Free measure · drawn as written · playback fits the time signature (change it in the measure menu)', '自由拍子の小節 · 書いたまま描きます · 再生は拍子の長さに合わせます'), 3500);
}
function contextMenu(mi, x, y) {
  const m = S().measures[mi];
  popMenu(x, y, [
    { v: 'before', label: '앞에 마디 넣기' }, { v: 'after', label: '뒤에 마디 넣기' }, { v: 'del', label: '이 마디 지우기' }, '-',
    { v: 'time', label: '박자 바꾸기 (여기부터)…' }, { v: 'key', label: '여기서 조 바꾸기…' },
    { v: 'pickup', label: m.pickup ? '못갖춘마디 해제' : '못갖춘마디로 (모자란 박자 그대로)', on: m.pickup },
    { v: 'free', label: m.free ? LG('박자 자유 해제', 'Turn off free measure', '自由拍子を解除') : LG('박자 자유 마디 (박자 무시하고 적힌 대로)', 'Free measure (ignore the time signature)', '自由拍子の小節 (拍子を無視して書いたまま)'), on: !!m.free },
    ...(m.free ? [
      { v: 'freeFit', label: LG('　재생: 박자표 길이에 맞춰 줄이기', '　Playback: fit to the time signature', '　再生: 拍子の長さに合わせる'), on: m.freePlay !== 'stretch' },
      { v: 'freeStretch', label: LG('　재생: 적힌 길이대로 (늘리기)', '　Playback: as written (longer)', '　再生: 書いた長さのまま'), on: m.freePlay === 'stretch' }] : []), '-',
    { v: 'clear', label: '마디 비우기' }, '-',
    { v: 'mcopy', label: LG('이 마디 복사', 'Copy this measure', 'この小節をコピー') + (clipRange().length > 1 && clipRange().includes(mi) ? ` (${mRangeLabel(clipRange())})` : '') },
    ...(App.clipboard ? [{ v: 'mover', label: LG(`여기에 붙여넣기 (${App.clipboard.measures.length}마디)`, `Paste here (${App.clipboard.measures.length})`, `ここに貼り付け`) }, { v: 'mafter', label: LG('뒤에 끼워 붙여넣기', 'Insert copied after', '後に挿入') }] : [])], v => {
      if (v === 'mcopy') copyMeasures(false, clipRange().includes(mi) ? clipRange() : [mi]);
      else if (v === 'mover') pasteMeasures('over', mi);
      else if (v === 'mafter') pasteMeasures('after', mi);
      else if (v === 'before') addMeasureAfter(mi, true);
      else if (v === 'after') addMeasureAfter(mi, false);
      else if (v === 'del') { commit(() => deleteMeasures([mi])); App.selMeasures = []; render(); }
      else if (v === 'time') timeChangeDialog(mi);
      else if (v === 'key') keyChangeDialog(mi);
      else if (v === 'pickup') commit(() => m.pickup = !m.pickup);
      else if (v === 'free') toggleFreeMeasure(mi);
      else if (v === 'freeFit') commit(() => delete m.freePlay);
      else if (v === 'freeStretch') commit(() => m.freePlay = 'stretch');
      else if (v === 'clear') commit(() => { removeSlursFor(measureAllNotes(m).map(n => n.id)); m.notes = []; m.sn = {}; m.ov = {}; });
    }, `${mi + 1}마디`);
}

/* ---------- 코드 / 가사 입력칸 ---------- */
function closeEditors() {
  const ed = $('.editor');
  if (ed && ed._save) ed._save();
  $$('.editor').forEach(e => e.remove());
  if (App.chordEdit) { App.chordEdit = null; }
}
function beatLabel(mi, t) {
  const c = App.ctxs[mi];
  const beat = isCompound(c) ? 72 : c.beat;
  const b = Math.floor(t / beat) + 1, half = (t % beat) >= beat / 2;
  return `${mi + 1}마디 · ${b}박${half ? ' 반' : ''}`;
}
function openChordEditor(mi, t) {
  closeEditors();
  App.chordEdit = { mi, t };
  render();
  const g = App.lay.meas[mi];
  const m = S().measures[mi];
  const ex = m.chords.find(c => c.t === t);
  const box = document.createElement('div');
  box.className = 'editor chord-ed';
  // 자주 쓰는 기호만 작게 (나머지는 직접 입력)
  const KEYS = ['b', '#', 'm', 'M', 'sus4', '2', '7'];
  box.innerHTML = `<div class="ed-label">${beatLabel(mi, t)}</div><div class="ed-row"><button class="ed-nav" data-d="-2" title="${esc(LG('한 박(코드 한 칸) 뒤로 · ←', 'One beat back · ←', '1拍戻る · ←'))}">&lt;&lt;</button><button class="ed-nav" data-d="-1" title="${esc(LG('반 박 뒤로 · ↓', 'Half a beat back · ↓', '半拍戻る · ↓'))}">◀</button><input value="${esc(ex ? ex.name : '')}" placeholder="C, Am7, G/B" spellcheck="false" autocapitalize="off" autocomplete="off"><button class="ed-nav" data-d="1" title="${esc(LG('반 박 앞으로 · ↑', 'Half a beat forward · ↑', '半拍進む · ↑'))}">▶</button><button class="ed-nav" data-d="2" title="${esc(LG('한 박(코드 한 칸) 앞으로 · →', 'One beat forward · →', '1拍進む · →'))}">&gt;&gt;</button></div><div class="ed-keys">${KEYS.map(k => `<button class="ed-key" data-k="${esc(k)}" tabindex="-1">${esc(k)}</button>`).join('')}</div>`;
  box._place = () => {
    const g = App.lay.meas[mi]; if (!g) return false;
    const pg = $(`.page[data-page="${g.page}"]`); if (!pg) return false;
    if (box.parentNode !== pg) pg.appendChild(box);
    box.style.left = (tickX(g, t) - 8) * UZ() + 'px';
    box.style.top = (g.staffTop - 64) * UZ() - (box.querySelector('.ed-keys').offsetHeight + 4) + 'px';
    return true;
  };
  box._place();
  const inp = box.querySelector('input');
  box.querySelectorAll('.ed-key').forEach(b => b.addEventListener('mousedown', e => {
    e.preventDefault();   // 입력칸 포커스 그대로
    const s = inp.selectionStart == null ? inp.value.length : inp.selectionStart, en = inp.selectionEnd == null ? s : inp.selectionEnd;
    inp.setRangeText(b.dataset.k, s, en, 'end');
    inp.focus();
  }));
  inp.focus(); inp.select();
  let saved = false;
  const save = () => {
    if (saved) return; saved = true;
    const v = inp.value.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
    const old = m.chords.find(c => c.t === t);
    if ((old ? old.name : '') === v) return;
    if (v && !parseChord(v)) toast('코드 이름을 확인하세요 (예: C, Am7, F#m7b5, G/B)');
    History.push(S());
    m.chords = m.chords.filter(c => c.t !== t);
    if (v) m.chords.push({ t, name: v });
    m.chords.sort((a, b) => a.t - b.t);
    changed(true);
  };
  box._save = save;
  const c = App.ctxs[mi];
  const beat = isCompound(c) ? 72 : c.beat;
  const move = (dt) => {
    save();
    let nmi = mi, nt = t + dt;
    if (nt >= c.cap) { nmi = mi + 1; nt = 0; }
    if (nt < 0) { nmi = mi - 1; if (nmi < 0) { nmi = 0; nt = 0; } else { const pc = App.ctxs[nmi]; nt = pc.cap - (dt === -beat ? (isCompound(pc) ? 72 : pc.beat) : (isCompound(pc) ? 36 : pc.beat / 2)); } }
    if (nmi >= S().measures.length) { box.remove(); App.chordEdit = null; render(); return; }
    box._save = null; box.remove();
    openChordEditor(nmi, Math.max(0, nt));
    scrollToMeasure(nmi);
  };
  box.querySelectorAll('.ed-nav').forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); move(+b.dataset.d * beat / 2); }));
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { save(); box._save = null; box.remove(); App.chordEdit = null; render(); }
    else if (e.key === 'Escape') { saved = true; box.remove(); App.chordEdit = null; render(); }
    else if (e.key === ' ') { e.preventDefault(); move(e.shiftKey ? -beat / 2 : beat / 2); }
    // 방향키: → 한 박 앞 · ← 한 박 뒤 · ↑ 반 박 앞 · ↓ 반 박 뒤 (코드를 쓴 채 누르면 저장하고 옮겨요)
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(beat); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-beat); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(beat / 2); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(-beat / 2); }
    else if (e.key === 'Tab') { e.preventDefault(); const next = e.shiftKey ? (t % beat ? -(t % beat) : -beat) : (beat - (t % beat)); move(next); }
  });
}
/** 가사 칸 줄(row) 찾기: y 가 몇 번째 절 칸인지 (-1 = 칸 밖 · 오선 위 등) */
function lyrRowAt(sys, y) {
  if (!sys || !sys.verses.length) return -1;
  const rh = sys.lyrRH || 21;
  const row = Math.floor((y - (lyrRowY(sys, 0) - Math.round(rh * 0.72))) / rh);
  return row >= 0 && row < sys.verses.length ? row : -1;
}
/** 절 추가 · 지우기 (절은 마디마다 m.lyrics[절] 에 따로 있어요 · 빈 절 칸은 악보에 안 나와요) */
/** 절(또는 후렴 줄) 추가 · refrain = 후렴 줄 · "고른 줄에만"이 켜져 있으면 마지막으로 누른 마디의 줄에만 칸 */
function verseAdd(refrain) {
  const s = S(), n = s.lyricLines || 1;
  if (n >= MAX_VERSES) return toast(LG(`가사는 ${MAX_VERSES}줄까지 넣을 수 있어요`, `Up to ${MAX_VERSES} lyric lines`, `歌詞は${MAX_VERSES}行まで`));
  let only = null;
  if (App.lyrLineOnly) {
    const g = App.lyrMi !== undefined && App.lyrMi !== null && App.lay.meas[App.lyrMi];
    if (!g) return toast(LG('"고른 줄에만": 먼저 그 줄의 마디를 눌러 고르세요', '"Chosen line only": click a measure on that line first', '「選んだ段だけ」: 先にその段の小節を押してください'));
    only = g.sys.idxs.map(i => S().measures[i].id);
  }
  closeEditors();
  commit(() => {
    s.lyricLines = n + 1;
    const meta = {}; if (refrain) meta.refrain = true; if (only) meta.only = only;
    if (refrain || only) { s.verseMeta = s.verseMeta || []; s.verseMeta[n] = meta; }
    else if (s.verseMeta) s.verseMeta[n] = {};
  });
  App.verse = n;
  buildSubbar(); render();
  const name = verseLabel(s, n);
  toast(only ? LG(`${name} 칸을 이 줄에만 만들었어요`, `Added ${name} on this line only`, `${name}をこの段だけに追加しました`)
    : LG(`${name} 칸을 만들었어요 · 줄마다 ${name} 칸을 눌러 쓰세요 (안 쓴 줄은 악보에 안 나와요)`, `Added ${name} · click its row on each line (rows left empty are not printed)`, `${name}を追加しました · 各段の欄をクリック (空の段は表示されません)`), 3200);
}
/** 후렴 가사 통일: 마디를 고르고 → 절 체크 → 지금 절 가사를 복사 */
function refrainUnifyStart() {
  if ((S().lyricLines || 1) < 2) return toast(LG('절이 둘 이상일 때 쓸 수 있어요 (＋ 절 추가)', 'Needs two or more verses', '2番以上のときに使えます'));
  closeEditors();
  App.lyrPick = !App.lyrPick; App.lyrPickFrom = null; App.selMeasures = [];
  buildSubbar(); render();
  if (App.lyrPick) toast(LG('후렴 마디를 드래그해서 고르세요 (휴대폰: 처음 마디 → 끝 마디를 차례로 탭) · Esc = 그만', 'Drag over the refrain measures (phone: tap the first, then the last) · Esc = cancel', 'リフレインの小節をドラッグ (スマホ: 最初→最後の小節をタップ) · Esc = 中止'), 4000);
}
function refrainUnifyDialog(idxs) {
  App.lyrPick = false; App.lyrPickFrom = null; buildSubbar();
  if (!idxs.length) return;
  const s = S(), n = s.lyricLines || 1, src = Math.min(App.verse, n - 1);
  const a = idxs[0] + 1, b = idxs[idxs.length - 1] + 1;
  modal(`<h2>${LG('후렴 가사 통일', 'Unify refrain lyrics', 'リフレインの歌詞を統一')}</h2>
    <p class="muted">${LG(`${a === b ? a : a + '–' + b}마디의 가사를 골라 둔 절과 똑같이 맞춰요.`, `Makes the lyrics of m.${a}${a === b ? '' : '–' + b} the same as the source verse.`, `${a}${a === b ? '' : '–' + b}小節の歌詞を同じにします。`)}</p>
    <label class="fld">${LG('이 절의 가사를', 'Copy from', 'この番の歌詞を')}<select class="inp" id="ruSrc">${Array.from({ length: n }, (_, k) => `<option value="${k}"${k === src ? ' selected' : ''}>${esc(verseLabel(s, k))}</option>`).join('')}</select></label>
    <div class="fld">${LG('아래 절에 똑같이 (체크)', 'To these verses', '下の番に同じく')}</div>
    <div class="chips" id="ruDst">${Array.from({ length: n }, (_, k) => `<label class="chip"><input type="checkbox" value="${k}"${k !== src ? ' checked' : ''}> ${esc(verseLabel(s, k))}</label>`).join('')}</div>
    <p class="warn">${LG('체크한 절의 이 마디 가사는 바뀌어요 (Ctrl+Z = 되돌리기)', 'Lyrics of the ticked verses in these measures are replaced (Ctrl+Z = undo)', 'チェックした番の歌詞は置き換わります (Ctrl+Z = 元に戻す)')}</p>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" data-ok>${LG('통일하기', 'Unify', '統一')}</button></div>`, md => {
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const from = +$('#ruSrc', md).value;
      const to = $$('#ruDst input:checked', md).map(x => +x.value).filter(v => v !== from);
      closeModal();
      if (!to.length) return toast(LG('통일할 절을 체크하세요', 'Tick at least one verse', '番をチェックしてください'));
      commit(() => idxs.forEach(i => {
        const m = s.measures[i]; const t = m.lyrics[from] || '';
        to.forEach(v => {
          if (t) m.lyrics[v] = t; else delete m.lyrics[v];
          // 음절 모양(색·굵기)도 똑같이
          const src = m.lyrSty && m.lyrSty[from];
          if (src && t) { m.lyrSty[v] = clone(src); } else if (m.lyrSty) { delete m.lyrSty[v]; if (!Object.keys(m.lyrSty).length) delete m.lyrSty; }
        });
      }));
      App.selMeasures = []; render();
      toast(LG(`${to.map(v => verseLabel(s, v)).join('·')} 가사를 ${verseLabel(s, from)}와 똑같이 맞췄어요`, `Copied ${verseLabel(s, from)} to ${to.map(v => verseLabel(s, v)).join(', ')}`, `${verseLabel(s, from)}を${to.map(v => verseLabel(s, v)).join('・')}にコピーしました`), 3200);
    });
  });
}
function verseDel() {
  const s = S(), n = s.lyricLines || 1, v = App.verse;
  if (n <= 1) return;
  closeEditors();
  commit(() => {
    s.measures.forEach(m => {
      const L2 = {};
      Object.keys(m.lyrics || {}).forEach(k => { const kk = +k; if (kk < v) L2[kk] = m.lyrics[k]; else if (kk > v) L2[kk - 1] = m.lyrics[k]; });
      m.lyrics = L2;
      if (m.lyrSty) {   // 음절 모양도 한 칸씩 앞으로
        const S2 = {};
        Object.keys(m.lyrSty).forEach(k => { const kk = +k; if (kk < v) S2[kk] = m.lyrSty[k]; else if (kk > v) S2[kk - 1] = m.lyrSty[k]; });
        if (Object.keys(S2).length) m.lyrSty = S2; else delete m.lyrSty;
      }
    });
    if (s.verseMeta) s.verseMeta.splice(v, 1);
    s.lyricLines = n - 1;
  });
  App.verse = Math.min(v, n - 2);
  buildSubbar(); render();
  toast(LG(`${v + 1}절을 지웠어요 (뒤 절은 한 칸씩 앞으로) · Ctrl+Z = 되돌리기`, `Deleted verse ${v + 1} (later verses moved up) · Ctrl+Z = undo`, `${v + 1}番を削除しました · Ctrl+Z = 元に戻す`));
}
/** 줄 단위 가사: 한 줄 글 → 마디마다 나누기
 *  - | 가 있으면 | 로 마디를 나눠요 (마디 하나씩 그대로)
 *  - 없으면 음표·쉼표 자리 수대로 앞 마디부터 채우고 남는 건 마지막 마디로 */
function splitLineLyrics(text, slots) {
  const n = slots.length;
  if (text.includes('|')) {
    const seg = text.split('|').map(x => x.replace(/^ /, '').trimEnd());
    const out = seg.slice(0, n);
    if (seg.length > n) out[n - 1] = [out[n - 1], ...seg.slice(n)].filter(Boolean).join(' ');
    while (out.length < n) out.push('');
    return out;
  }
  const toks = parseLyrics(text), out = [];
  let k = 0;
  slots.forEach((c, j) => { const take = j === n - 1 ? toks.slice(k) : toks.slice(k, k + c); k += take.length; out.push(take.length ? lyrTokensText(take) : ''); });
  return out;
}
/** 한 줄의 가사 글 (마디 사이 = ' | ' · 뒤쪽 빈 마디는 빼요) — splitLineLyrics 로 다시 나누면 똑같이 나와요 */
function lineLyricsText(idxs, v) {
  const seg = idxs.map(i => S().measures[i].lyrics[v] || '');
  while (seg.length && !seg[seg.length - 1].trim()) seg.pop();
  return seg.join(' | ');
}
/** 줄 단위 가사 칸: 한 줄(여러 마디)을 한 번에 · Enter = 다음 줄 */
function openLyricLineEditor(mi) {
  closeEditors();
  const g0 = App.lay.meas[mi]; if (!g0) return;
  const sys0 = g0.sys, idxs = sys0.idxs.slice(), v = App.verse;
  const sysNo = App.lay.systems.indexOf(sys0);
  App.lyrMi = mi;
  const vl = verseLabel(S(), v);
  const slots = idxs.map(i => S().measures[i].notes.filter(n => lyrSlot(n, App.lay.tied.noSyl)).length);
  const total = slots.reduce((a, b) => a + b, 0);
  const a = idxs[0] + 1, b = idxs[idxs.length - 1] + 1;
  const box = document.createElement('div');
  box.className = 'editor lyric-ed line';
  box.innerHTML = `<div class="ed-label">${LG(`${sysNo + 1}번째 줄 (${a}–${b}마디) · ${vl} · 음표·쉼표 ${total}개`, `Line ${sysNo + 1} (m.${a}–${b}) · ${vl} · ${total} notes/rests`, `${sysNo + 1}段目 (${a}–${b}小節) · ${vl} · 音符・休符 ${total}個`)} <span class="cnt"></span> <span class="muted">${LG('· | = 다음 마디로', '· | = next measure', '· | = 次の小節へ')}</span></div><div class="ed-row"><input value="${esc(lineLyricsText(idxs, v))}" placeholder="${LG('이 줄 가사를 한꺼번에 (예: 참 반 가 운 신 앙 소 식)', 'Lyrics for the whole line (e.g. a-ma-zing grace how sweet)', 'この段の歌詞をまとめて')}" spellcheck="false"><button class="ed-ok" tabindex="-1">${LG('입력', 'OK', '入力')}</button></div>`;
  box._place = () => {
    const g = App.lay.meas[idxs[0]]; if (!g) return false;
    const pg = $(`.page[data-page="${g.page}"]`); if (!pg) return false;
    if (box.parentNode !== pg) pg.appendChild(box);
    const z = UZ(), rowIdx = Math.max(0, g.sys.verses.indexOf(v));
    box.style.left = (g.x + 2) * z + 'px';
    box.style.top = (lyrRowY(g.sys, rowIdx) - 15) * z + 'px';
    box.style.width = Math.max(320, (g.sys.x1 - g.x - 4) * z) + 'px';
    return true;
  };
  box._place();
  const inp = box.querySelector('input'), cnt = box.querySelector('.cnt');
  lyrMergeUI(box, inp);
  box.querySelector('.ed-ok').addEventListener('mousedown', e => { e.preventDefault(); save(); box._save = null; box.remove(); render(); });
  const upd = () => {
    const parts = splitLineLyrics(inp.value, slots);
    const over = parts.some((t, j) => parseLyrics(t).length > slots[j]);
    const k = parts.reduce((acc, t) => acc + parseLyrics(t).length, 0);
    cnt.textContent = LG(`· 음절 ${k}개`, `· ${k} syllables`, `· 音節 ${k}個`); cnt.style.color = over ? '#dc2626' : '';
  };
  upd(); inp.addEventListener('input', upd);
  inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  let saved = false;
  const save = () => {
    if (saved) return; saved = true;
    const parts = splitLineLyrics(inp.value.trimEnd(), slots);
    if (idxs.every((i, j) => (S().measures[i].lyrics[v] || '') === parts[j])) return;
    History.push(S());
    idxs.forEach((i, j) => lyrSetText(S().measures[i], v, parts[j]));
    changed(true);
  };
  // 글자를 드래그해 고르면 → 그 음절들이 "고른 음절" (색·굵기 단추가 거기에 적용돼요)
  lyrSelTrack(inp, () => {
    const val = inp.value, a = inp.selectionStart, b = inp.selectionEnd, out = [];
    if (val.includes('|')) {
      let off = 0;
      val.split('|').forEach((seg, j) => {
        const lead = seg.startsWith(' ') ? 1 : 0;
        if (j < idxs.length) parseLyricsPos(seg.slice(lead).trimEnd()).forEach((tk, k) => { if (lyrRealTok(tk.t) && tk.a + off + lead < b && tk.b + off + lead > a) out.push({ mi: idxs[j], v, k }); });
        off += seg.length + 1;
      });
    } else {
      let j = 0, used = 0;
      parseLyricsPos(val).forEach(tk => {
        while (j < idxs.length - 1 && used >= slots[j]) { j++; used = 0; }
        if (lyrRealTok(tk.t) && tk.a < b && tk.b > a) out.push({ mi: idxs[j], v, k: used });
        used++;
      });
    }
    return out;
  });
  box._save = save;
  const go = d => {
    save(); box._save = null; box.remove(); render();
    const ns = App.lay.systems[sysNo + d];
    if (ns) { openLyricLineEditor(ns.idxs[0]); scrollToMeasure(ns.idxs[0]); }
  };
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); go(1); }
    else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') { saved = true; box.remove(); render(); }
  });
}
/** 곡 전체 가사 붙여넣기: 가사 글 → 음절 → start 마디부터 첫 줄 음표마다 한 음절
 *  - 쉼표 = 빈 음절 ('') · 붙임줄로 이어 받은 음·이음줄 안의 음 = '_' (늘임줄, 글자를 이어 불러요)
 *  - 줄바꿈·띄어쓰기 여러 칸은 한 칸으로 (붙여 넣은 글의 빈 줄이 빈 음이 되지 않게) · [두근] = 한 음에 묶음은 그대로
 *  - 음절이 다 떨어진 뒤의 마디는 건드리지 않아요 · 음표가 모자라면 남은 음절 수를 알려 줘요
 *  → { placed, first, last, left } (마디 번호는 0부터) */
function fillLyricsFrom(s, start, v, text, noSyl) {
  const syl = parseLyrics(String(text || '').replace(/\s+/g, ' ').trim()).filter(t => t !== '');
  let k = 0, first = -1, last = -1, started = false;
  for (let i = Math.max(0, start); i < s.measures.length && k < syl.length; i++) {
    const m = s.measures[i];
    const slots = m.notes.filter(n => lyrSlot(n, noSyl));
    if (!slots.length) continue;
    const toks = [];
    slots.forEach(n => {
      if (k >= syl.length) return;
      if (n.rest) toks.push('');
      else if (noSyl && noSyl.has(n.id)) toks.push(started ? '_' : '');   // 이어 부르는 음 (첫 글자 앞이면 그냥 비워요)
      else { toks.push(syl[k++]); started = true; }
    });
    if (!toks.some(t => t && t !== '_')) continue;
    lyrSetText(m, v, lyrTokensText(toks));
    if (first < 0) first = i;
    last = i;
  }
  return { placed: k, first, last, left: syl.length - k };
}
function lyricPasteDialog() {
  const s = S(), v = App.verse;
  const start0 = (App.selMeasures && App.selMeasures.length ? Math.min(...App.selMeasures) : (App.lyrMi != null ? App.lyrMi : 0)) + 1;
  modal(`<h2>📋 ${LG('가사 곡 전체 붙여넣기', 'Paste whole lyrics', '歌詞をまとめて貼り付け')}</h2>
    <p class="muted small">${LG('인터넷·찬송가 앱 등에서 복사한 가사를 그대로 붙여 넣으세요. 음표마다 한 글자씩 채워요 (쉼표는 건너뛰고, 붙임줄·이음줄로 이어진 음은 늘임줄로). 한 음에 두 글자는 [두근] 처럼 묶어요.', 'Paste the lyrics as they are. One syllable per note (rests skipped, tied/slurred notes extended). Group syllables on one note with [ ].', '歌詞をそのまま貼り付けてください。音符ごとに1音節ずつ入れます。')}</p>
    <div class="row2"><label class="fld">${LG('시작 마디', 'Start measure', '開始小節')}<input class="inp" id="lpStart" type="number" min="1" max="${s.measures.length}" value="${start0}"></label>
    <label class="fld">${LG('넣을 줄', 'Verse', '段')}<input class="inp" value="${esc(verseLabel(s, v))}" disabled></label></div>
    <textarea class="inp wide" id="lpText" rows="7" style="width:100%;resize:vertical" placeholder="${LG('예: 기쁘다 구주 오셨네 만백성 맞으라', 'e.g. Joy to the world the Lord is come', '例: もろびとこぞりて')}"></textarea>
    <p class="small" id="lpInfo"></p>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" data-ok>${LG('넣기', 'Insert', '入れる')}</button></div>`, md => {
    const ta = $('#lpText', md), st = $('#lpStart', md), info = $('#lpInfo', md);
    const noSyl = (App.lay && App.lay.tied && App.lay.tied.noSyl) || new Set();
    const upd = () => {
      const test = JSON.parse(JSON.stringify({ measures: s.measures.map(m => ({ notes: m.notes, lyrics: {} })) }));
      const r = fillLyricsFrom(test, (+st.value || 1) - 1, v, ta.value, noSyl);
      if (!ta.value.trim()) { info.textContent = ''; return; }
      info.style.color = r.left ? '#dc2626' : '';
      info.textContent = r.first < 0 ? LG('넣을 음표가 없어요', 'No notes to fill', '入れる音符がありません')
        : LG(`${r.placed}음절 → ${r.first + 1}~${r.last + 1}마디`, `${r.placed} syllables → m.${r.first + 1}–${r.last + 1}`, `${r.placed}音節 → ${r.first + 1}〜${r.last + 1}小節`)
          + (r.left ? LG(` · 음표가 모자라서 ${r.left}음절이 남아요`, ` · ${r.left} syllables left over`, ` · ${r.left}音節が余ります`) : '');
    };
    ta.addEventListener('input', upd); st.addEventListener('input', upd);
    setTimeout(() => ta.focus(), 0);
    md.querySelector('[data-ok]').addEventListener('click', () => {
      if (!ta.value.trim()) { info.style.color = '#dc2626'; info.textContent = LG('가사를 붙여 넣어 주세요', 'Paste the lyrics first', '歌詞を貼り付けてください'); return; }
      History.push(S());
      const r = fillLyricsFrom(S(), (+st.value || 1) - 1, v, ta.value, noSyl);
      closeModal(); changed(true); render();
      toast(r.first < 0 ? LG('넣을 음표가 없어요', 'No notes to fill', '入れる音符がありません')
        : LG(`가사 ${r.placed}음절을 ${r.first + 1}~${r.last + 1}마디에 넣었어요${r.left ? ` · ${r.left}음절 남음` : ''} · Ctrl+Z = 되돌리기`, `Inserted ${r.placed} syllables in m.${r.first + 1}–${r.last + 1} · Ctrl+Z = undo`, `${r.placed}音節を入れました · Ctrl+Z = 元に戻す`));
    });
  }, 'wide');
}
/* ---------- 아래 성부 가사 (합창: 성부끼리 가사를 주고받는 부분) ----------
 *  맨 윗줄 = 절 가사(m.lyrics) · 아래 오선 = m.slyr[오선] 한 줄 · 쓰고 싶은 마디에만 쓰면 돼요 (안 쓴 곳은 안 나와요) */
function lyrStaffName(si) {
  const st = (S().staves || [])[si] || {};
  return st.short || shortInstName(st.name) || LG(`${si + 1}번째 줄`, `Staff ${si + 1}`, `${si + 1}段目`);
}
function lyrStaffBtns() {
  const n = staffCount(S());
  if (n < 2) return '';
  const tip = esc(LG('이 오선 아래에 따로 가사 쓰기 (합창에서 성부끼리 가사를 주고받는 부분만) · 쓴 마디에만 나와요 · 다시 누르면 맨 윗줄 절 가사로', 'Separate lyrics under this staff (only where parts answer each other) · shown only where written · click again = back to the top verses', 'この段の下に別の歌詞 (掛け合いの部分だけ) · 書いた所だけ表示 · もう一度押すと上の歌詞へ'));
  return `<span class="sep"></span><span class="mini">${LG('아래 성부 가사', 'Part lyrics', 'パート歌詞')}</span><div class="seg">${Array.from({ length: n - 1 }, (_, k) => `<button class="btn" data-lyrstaff="${k + 1}" title="${tip}">${k + 2}. ${esc(lyrStaffName(k + 1))}</button>`).join('')}</div>`;
}
/** 가사 모드에서 누른 높이 → 어느 오선의 가사인지: 1~ = 그 오선 바로 아래(가사 줄) · 0 = 맨 윗줄과 절 칸 · -1 = 그 밖 (오선 위 등) */
function slyrStaffAt(sys, y) {
  if (!sys || !sys.staffTops || sys.staffTops.length < 2) return -1;
  for (let si = 1; si < sys.staffTops.length; si++) if (y > sys.staffTops[si] + 4 * L.SP + 2 && y < slyrRowY(sys, si) + 8) return si;
  const lastRow = sys.verses.length ? lyrRowY(sys, sys.verses.length - 1) : sys.staffTops[0] + 4 * L.SP;
  return y < Math.min(lastRow + 8, sys.staffTops[1] - 6) ? 0 : -1;
}
/** 아래 성부 가사 칸: 마디씩 / 줄씩 (입력 칸 단위를 따라가요) · Enter = 다음 마디(줄) · 비우면 그 마디 가사 없음 */
function openStaffLyricEditor(mi, si) {
  closeEditors();
  const g0 = App.lay.meas[mi]; if (!g0 || !(si > 0)) return;
  const s = S(), line = App.lyrUnit === 'line';
  const idxs = line ? g0.sys.idxs.slice() : [mi];
  const sysNo = App.lay.systems.indexOf(g0.sys);
  App.lyrMi = mi;
  const slots = idxs.map(i => slyrSlots(s.measures[i], si));
  const total = slots.reduce((a, b) => a + b, 0);
  const a = idxs[0] + 1, b = idxs[idxs.length - 1] + 1;
  let cur;
  if (line) { const seg = idxs.map(i => slyrOf(s.measures[i], si)); while (seg.length && !seg[seg.length - 1].trim()) seg.pop(); cur = seg.join(' | '); }
  else cur = slyrOf(s.measures[mi], si);
  const where = line ? LG(`${sysNo + 1}번째 줄 (${a}–${b}마디)`, `Line ${sysNo + 1} (m.${a}–${b})`, `${sysNo + 1}段目 (${a}–${b}小節)`) : LG(`${mi + 1}마디`, `m.${mi + 1}`, `${mi + 1}小節`);
  const box = document.createElement('div');
  box.className = 'editor lyric-ed' + (line ? ' line' : '');
  box.innerHTML = `<div class="ed-label">${where} · <b style="color:#7c3aed">${esc(lyrStaffName(si))} ${LG('가사', 'lyrics', '歌詞')}</b> · ${LG(`음표·쉼표 ${total}개`, `${total} notes/rests`, `音符・休符 ${total}個`)} <span class="cnt"></span>${line ? ` <span class="muted">${LG('· | = 다음 마디로', '· | = next measure', '· | = 次の小節へ')}</span>` : ''}</div><div class="ed-row"><input value="${esc(cur)}" placeholder="${esc(LG('이 성부만 따로 부르는 가사 (예: 사 랑 의 왕) · 비우면 안 나와요', 'Lyrics only this part sings · empty = none', 'このパートだけの歌詞 · 空 = なし'))}" spellcheck="false"><button class="ed-ok" tabindex="-1">${LG('입력', 'OK', '入力')}</button></div>`;
  box._place = () => {
    const g = App.lay.meas[idxs[0]]; if (!g || !g.sys.staffTops[si]) return false;
    const pg = $(`.page[data-page="${g.page}"]`); if (!pg) return false;
    if (box.parentNode !== pg) pg.appendChild(box);
    const z = UZ();
    box.style.left = (g.x + 2) * z + 'px';
    box.style.top = (slyrRowY(g.sys, si) - 15) * z + 'px';
    box.style.width = Math.max(line ? 320 : 220, ((line ? g.sys.x1 - g.x : g.w) - 4) * z) + 'px';
    return true;
  };
  box._place();
  const inp = box.querySelector('input'), cnt = box.querySelector('.cnt');
  lyrMergeUI(box, inp);
  const parts = () => line ? splitLineLyrics(inp.value.trimEnd(), slots) : [inp.value.trimEnd()];
  const upd = () => {
    const ps = parts(), k = ps.reduce((acc, t) => acc + parseLyrics(t).length, 0);
    cnt.textContent = LG(`· 음절 ${k}개`, `· ${k} syllables`, `· 音節 ${k}個`);
    cnt.style.color = ps.some((t, j) => parseLyrics(t).length > slots[j]) ? '#dc2626' : '';
  };
  upd(); inp.addEventListener('input', upd);
  inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  let saved = false;
  const save = () => {
    if (saved) return; saved = true;
    const ps = parts(), norm = t => (t && t.trim()) ? t : '';
    if (idxs.every((i, j) => slyrOf(S().measures[i], si) === norm(ps[j]))) return;
    History.push(S());
    idxs.forEach((i, j) => slyrSet(S().measures[i], si, norm(ps[j])));
    changed(true);
  };
  box._save = save;
  box.querySelector('.ed-ok').addEventListener('mousedown', e => { e.preventDefault(); save(); box._save = null; box.remove(); render(); });
  const go = d => {
    save(); box._save = null; box.remove(); render();
    const nx = line ? (App.lay.systems[sysNo + d] || {}).idxs : [mi + d];
    const ni = nx && nx[0];
    if (ni !== undefined && ni >= 0 && ni < S().measures.length) { openStaffLyricEditor(ni, si); scrollToMeasure(ni); }
  };
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); go(1); }
    else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') { saved = true; box.remove(); render(); }
  });
}
function openLyricEditor(mi) {
  if (App.lyrStaff > 0) return openStaffLyricEditor(mi, App.lyrStaff);
  if (App.lyrUnit === 'line') return openLyricLineEditor(mi);
  closeEditors();
  const g = App.lay.meas[mi];
  const m = S().measures[mi];
  const v = App.verse;
  const box = document.createElement('div');
  box.className = 'editor lyric-ed';
  const notes = m.notes.filter(n => lyrSlot(n, App.lay.tied.noSyl)).length;   // 쉼표도 한 자리
  App.lyrMi = mi;
  box.innerHTML = `<div class="ed-label">${mi + 1}마디 · ${esc(verseLabel(S(), v))} · 음표·쉼표 ${notes}개 <span class="cnt"></span></div><div class="ed-row"><input value="${esc(m.lyrics[v] || '')}" placeholder="가사 (예: 참 반 가 운)" spellcheck="false"><button class="ed-ok" tabindex="-1">${LG('입력', 'OK', '入力')}</button></div>`;
  // 다시 그려도(마우스가 다른 마디로 가도) 같은 자리에 그대로 · Enter 나 [입력]을 눌러야 닫혀요
  box._place = () => {
    const g = App.lay.meas[mi]; if (!g) return false;
    const pg = $(`.page[data-page="${g.page}"]`); if (!pg) return false;
    if (box.parentNode !== pg) pg.appendChild(box);
    const z = UZ(), rowIdx = Math.max(0, g.sys.verses.indexOf(v));
    box.style.left = (g.x + 2) * z + 'px';
    box.style.top = (lyrRowY(g.sys, rowIdx) - 15) * z + 'px';
    box.style.width = Math.max(220, (g.w - 4) * z) + 'px';
    return true;
  };
  box._place();
  const inp = box.querySelector('input'), cnt = box.querySelector('.cnt');
  lyrMergeUI(box, inp);
  box.querySelector('.ed-ok').addEventListener('mousedown', e => { e.preventDefault(); save(); box._save = null; box.remove(); render(); });
  const upd = () => { const k = parseLyrics(inp.value).length; cnt.textContent = `· 음절 ${k}개`; cnt.style.color = k > notes ? '#dc2626' : ''; };
  upd(); inp.addEventListener('input', upd);
  inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  let saved = false;
  const save = () => {
    if (saved) return; saved = true;
    const val = inp.value.trimEnd();   // 앞 띄어쓰기는 남겨요 (두 칸부터 빈 음)
    if ((m.lyrics[v] || '') === val) return;
    History.push(S());
    lyrStyRemap(m, v, m.lyrics[v] || '', val);
    m.lyrics[v] = val;
    changed(true);
  };
  box._save = save;
  lyrSelTrack(inp, () => {
    const a = inp.selectionStart, b = inp.selectionEnd;
    return parseLyricsPos(inp.value).map((tk, k) => ({ tk, k })).filter(({ tk }) => lyrRealTok(tk.t) && tk.a < b && tk.b > a).map(({ k }) => ({ mi, v, k }));
  });
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); save(); box._save = null; box.remove(); render(); if (mi + 1 < S().measures.length) { openLyricEditor(mi + 1); scrollToMeasure(mi + 1); } }
    else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); save(); box._save = null; box.remove(); render(); if (mi > 0) openLyricEditor(mi - 1); }
    else if (e.key === 'Escape') { saved = true; box.remove(); render(); }
  });
}
/* ---------- 가사 모양 (크기 · 굵기 · 색) ----------
 *  도구막대: 곡 전체 크기·굵기 + 고른 음절 강조색 · "Aa 자세히" 카드: 범위(곡 전체/이 절/고른 음절) · 크기 · 굵기 4단계 · 직접 색 · 미리보기 */
const LYR_COLORS = ['#111111', '#dc2626', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#db2777'];
const LYR_WEIGHTS = [[300, '얇게', 'Light', '細く'], [400, '보통', 'Normal', '普通'], [700, '굵게', 'Bold', '太く'], [900, '아주 굵게', 'Heavy', '極太']];
function lyrRealTok(t) { return !!t && t !== '_' && t !== '-'; }
/** 악보에서 누른 자리의 음절 (v 를 주면 그 절에서만) */
function lyrSylAt(p, v) {
  if (!p || !App.lay) return null;
  let best = null, bd = 1e9;
  App.lay.lyr.forEach(q => {
    if (q.page !== p.page || (v !== undefined && q.v !== v)) return;
    const z = lyrStyleOf(S(), S().measures[q.mi], q.v, q.k).z;
    if (p.y < q.y - z - 3 || p.y > q.y + 6) return;
    const dx = Math.abs(p.x - q.x);
    if (dx > q.w / 2 + 6) return;
    if (dx < bd) { bd = dx; best = q; }
  });
  return best;
}
/** 가사 칸에서 고른 글자 → App.lyrSel (calc 가 [{mi, v, k}] 를 돌려줘요) */
function lyrSelTrack(inp, calc) {
  const key = x => x.map(q => `${q.mi}:${q.v}:${q.k}`).join(',');
  const on = () => {
    if (!inp.isConnected) { document.removeEventListener('selectionchange', on); return; }
    if (document.activeElement !== inp) return;
    const sel = inp.selectionEnd > inp.selectionStart ? calc() : [];
    if (key(sel) === key(App.lyrSel || [])) return;
    App.lyrSel = sel; lyrSelChanged(true);
  };
  document.addEventListener('selectionchange', on);
}
let _lyrSelT = 0;
function lyrSelChanged(fromInput) {
  updateLyrStyBar();
  // 가사 칸에서 고르는 중에는 조금 기다렸다가 다시 그려요 (드래그 중에 깜빡이지 않게)
  clearTimeout(_lyrSelT);
  if (fromInput) _lyrSelT = setTimeout(render, 120); else render();
}
function lyrStyBarHtml() {
  const dot = c => `<button class="ink-dot lyr-dot" data-act="lyrC" data-c="${c}" style="background:${c}" title="${esc(LG('고른 음절에 이 색', 'Color the selected syllables', '選んだ音節をこの色に'))}"></button>`;
  return `<span class="sep"></span>
    <span class="lyr-grp"><span class="mini">${LG('가사 글자', 'Lyrics', '歌詞の文字')}</span>
    <button class="btn icon" data-act="lyrZ" data-d="-1" title="${esc(LG('곡 전체 가사 글자 작게', 'Smaller lyrics (whole song)', '歌詞を小さく (曲全体)'))}">−</button><span class="lyr-z" id="lyrZ">14</span><button class="btn icon" data-act="lyrZ" data-d="1" title="${esc(LG('곡 전체 가사 글자 크게', 'Larger lyrics (whole song)', '歌詞を大きく (曲全体)'))}">＋</button>
    <div class="seg"><button class="btn" data-act="lyrW" data-w="400">${LG('가 보통', 'Normal', '普通')}</button><button class="btn" data-act="lyrW" data-w="700"><b>${LG('가 굵게', 'Bold', '太字')}</b></button></div></span>
    <span class="sep"></span>
    <span class="lyr-grp"><span class="mini" id="lyrSelLbl">${LG('강조색', 'Highlight', '強調色')}</span>${LYR_COLORS.slice(0, 5).map(dot).join('')}
    <button class="btn" data-act="lyrC" data-c="" title="${esc(LG('고른 음절의 색을 원래대로', 'Remove color from the selected syllables', '選んだ音節の色を元に戻す'))}">✕ ${LG('색 빼기', 'No color', '色を外す')}</button></span>
    <span class="sep"></span>
    <button class="btn" data-act="lyrPop" id="bLyrPop" title="${esc(LG('적용 범위 · 크기 · 굵기 · 직접 색 · 미리보기', 'Scope · size · weight · custom color · preview', '範囲・サイズ・太さ・色・プレビュー'))}"><b>Aa</b> ${LG('자세히', 'More', '詳しく')} ▾</button>`;
}
function updateLyrStyBar() {
  const zEl = $('#lyrZ'); if (!zEl) return;
  const g = lyrStyleOf(S(), null, -1, -1), n = (App.lyrSel || []).length;
  zEl.textContent = g.z;
  $$('[data-act="lyrW"]').forEach(b => b.classList.toggle('on', +b.dataset.w === (g.w >= 600 ? 700 : 400)));
  const lbl = $('#lyrSelLbl'); if (lbl) { lbl.textContent = n ? LG(`강조색 (${n}음절)`, `Highlight (${n})`, `強調色 (${n}音節)`) : LG('강조색', 'Highlight', '強調色'); lbl.classList.toggle('lyr-has', !!n); }
  const s0 = n && lyrSelStyle();
  $$('.lyr-dot').forEach(b => b.classList.toggle('on', !!s0 && s0.c === b.dataset.c));
}
/** 고른 음절의 첫 음절 모양 (없으면 null) */
function lyrSelStyle() { const q = (App.lyrSel || [])[0]; return q ? lyrStyleOf(S(), S().measures[q.mi], q.v, q.k) : null; }
/** 고른 음절이 쓸 수 있는지 (마디가 바뀌었으면 버려요) */
function lyrSelValid() {
  App.lyrSel = (App.lyrSel || []).filter(q => { const m = S().measures[q.mi]; return m && lyrRealTok(parseLyrics(m.lyrics[q.v] || '')[q.k]); });
  return App.lyrSel;
}
/** 범위에 모양 넣기 · scope = 'all' | 'verse' | 'sel' · vals = { z?, w?, c? } (null 값 = 그 항목 빼기) · reset = 그 범위 모양 다 지우기 */
function lyrApplyStyle(scope, vals, reset) {
  const s = S(), v = App.verse;
  const merge = (o, rst) => rst ? null : lyrStyClean(Object.assign({}, o || {}, vals));
  if (scope === 'all') { const r = merge(s.lyrFont, reset); if (r) s.lyrFont = r; else delete s.lyrFont; }
  else if (scope === 'verse') {
    s.verseMeta = s.verseMeta || [];
    for (let q = 0; q < v; q++) if (!s.verseMeta[q]) s.verseMeta[q] = {};   // 빈 자리 없이
    const vm = s.verseMeta[v] = s.verseMeta[v] || {};
    const r = merge(vm.sty, reset); if (r) vm.sty = r; else delete vm.sty;
  } else lyrSelValid().forEach(q => {
    const m = s.measures[q.mi];
    m.lyrSty = m.lyrSty || {}; const row = m.lyrSty[q.v] = m.lyrSty[q.v] || {};
    const r = merge(row[q.k], reset); if (r) row[q.k] = r; else delete row[q.k];
    if (!Object.keys(row).length) delete m.lyrSty[q.v];
    if (!Object.keys(m.lyrSty).length) delete m.lyrSty;
  });
}
/** 도구막대 크기·굵기 = 곡 전체 */
function lyrQuick(vals) {
  closeEditors();
  if (vals.z !== undefined) vals.z = Math.max(LYR_Z[0], Math.min(LYR_Z[1], vals.z));
  const g = lyrStyleOf(S(), null, -1, -1);
  if ((vals.z === undefined || vals.z === g.z) && (vals.w === undefined || vals.w === g.w)) return;
  commit(() => lyrApplyStyle('all', vals));
}
/** 도구막대 강조색 = 고른 음절 · '' = 색 빼기 */
function lyrColorSel(c) {
  closeEditors();
  if (!lyrSelValid().length) { render(); return toast(LG('먼저 음절을 고르세요 — 가사 칸에서 글자를 드래그하거나, 악보에서 음절을 끌기 · Shift+클릭', 'Select syllables first — drag over letters in the lyric box, or drag / Shift+click syllables on the score', '先に音節を選んでください — 歌詞欄で文字をドラッグ、または楽譜で音節をドラッグ・Shift+クリック'), 4200); }
  commit(() => lyrApplyStyle('sel', { c: c || null }));
}
function lyrRecent(add) {
  let r = []; try { r = JSON.parse(localStorage.getItem('bflat.lyrRecent') || '[]'); } catch (_) { }
  if (add && !LYR_COLORS.includes(add)) { r = [add].concat(r.filter(x => x !== add)).slice(0, 5); try { localStorage.setItem('bflat.lyrRecent', JSON.stringify(r)); } catch (_) { } }
  return r;
}
/** "Aa 자세히" 카드 */
function lyrStyPop(btn) {
  closeEditors();
  const s = S(), v = App.verse, nSel = lyrSelValid().length;
  const r = btn.getBoundingClientRect();
  const root = $('#popRoot');
  let scope = nSel ? 'sel' : 'all', val, touched;
  const base = () => scope === 'all' ? lyrStyleOf(s, null, -1, -1) : scope === 'verse' ? lyrStyleOf(s, null, v, -1) : lyrSelStyle();
  const reset = () => { val = Object.assign({}, base()); touched = {}; };
  reset();
  const vl = esc(verseLabel(s, v));
  root.innerHTML = `<div class="pop lyr-pop" style="left:${r.left}px;top:${r.bottom + 6}px">
    <div class="lp-head"><b><b>Aa</b> ${LG('가사 모양', 'Lyric style', '歌詞のスタイル')}</b><button class="lp-x" data-x title="${esc(LG('닫기', 'Close', '閉じる'))}">✕</button></div>
    <div class="lp-row"><span>${LG('적용 범위', 'Apply to', '範囲')}</span><div class="seg lp-scope">
      <button class="btn" data-scope="all">${LG('곡 전체', 'Whole song', '曲全体')}</button><button class="btn" data-scope="verse">${LG(`${vl}만`, `${vl} only`, `${vl}だけ`)}</button><button class="btn" data-scope="sel"${nSel ? '' : ' disabled'}>${LG(`고른 음절 ${nSel}개`, `${nSel} selected`, `選んだ音節 ${nSel}`)}</button></div></div>
    <div class="lp-row"><span>${LG('크기', 'Size', 'サイズ')}</span><input type="range" min="${LYR_Z[0]}" max="${LYR_Z[1]}" step="1" class="lp-z"><output class="lp-zn"></output></div>
    <div class="lp-row"><span>${LG('굵기', 'Weight', '太さ')}</span><div class="seg lp-w">${LYR_WEIGHTS.map(([w, ko, en, ja]) => `<button class="btn" data-w="${w}" style="font-weight:${w}">${LG(ko, en, ja)}</button>`).join('')}</div></div>
    <div class="lp-row"><span>${LG('색', 'Color', '色')}</span><div class="lp-dots">${LYR_COLORS.map(c => `<button class="ink-dot" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
    <div class="lp-row"><span>${LG('직접 색', 'Custom', 'カスタム')}</span><label class="ink-dot lp-any" title="${esc(LG('색상표에서 고르기', 'Pick any color', '色を選ぶ'))}"><input type="color" class="lp-pick"></label><input class="lp-hex" maxlength="7" spellcheck="false"><span class="lp-recent"></span></div>
    <div class="lp-prev"></div>
    <div class="lp-btns"><button class="btn" data-reset>↺ ${LG('기본으로', 'Reset', 'リセット')}</button><span class="grow"></span><button class="btn" data-x>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" data-ok>${LG('적용', 'Apply', '適用')}</button></div>
  </div>`;
  const pop = root.firstChild;
  const pr = pop.getBoundingClientRect();
  if (pr.right > innerWidth - 8) pop.style.left = Math.max(8, innerWidth - pr.width - 8) + 'px';
  if (pr.bottom > innerHeight - 8) pop.style.top = Math.max(8, innerHeight - pr.height - 8) + 'px';
  pop.addEventListener('mousedown', e => e.stopPropagation());
  const $p = q => pop.querySelector(q);
  // 미리보기 글: 고른 음절이 있는 마디들 / 없으면 지금 절의 앞부분
  const prevToks = () => {
    const sel = scope === 'sel' ? (App.lyrSel || []) : [];
    const mis = sel.length ? [...new Set(sel.map(q => q.mi))].sort((a, b) => a - b) : s.measures.map((m, i) => i).filter(i => (s.measures[i].lyrics[v] || '').trim()).slice(0, 3);
    const out = [];
    mis.forEach(i => parseLyrics(s.measures[i].lyrics[sel.length ? sel[0].v : v] || '').forEach((t, k) => { if (lyrRealTok(t) && out.length < 14) out.push({ t, on: sel.some(q => q.mi === i && q.k === k) }); }));
    return out.length ? out : [{ t: LG('가사', 'lyrics', '歌詞'), on: true }];
  };
  const paint = () => {
    $$('.lp-scope .btn', pop).forEach(b => b.classList.toggle('on', b.dataset.scope === scope));
    $p('.lp-z').value = val.z; $p('.lp-zn').textContent = val.z;
    $$('.lp-w .btn', pop).forEach(b => b.classList.toggle('on', +b.dataset.w === val.w));
    $$('.lp-dots .ink-dot', pop).forEach(b => b.classList.toggle('on', b.dataset.c === val.c));
    $p('.lp-pick').value = /^#[0-9a-f]{6}$/i.test(val.c) ? val.c : '#111111';
    if (document.activeElement !== $p('.lp-hex')) $p('.lp-hex').value = (val.c || '').toUpperCase();
    $p('.lp-recent').innerHTML = lyrRecent().map(c => `<button class="ink-dot" data-c="${c}" style="background:${c}"></button>`).join('');
    const g = lyrStyleOf(s, null, scope === 'all' ? -1 : v, -1);
    const sty = o => `font-size:${o.z}px;font-weight:${o.w};color:${o.c}`;
    $p('.lp-prev').innerHTML = prevToks().map(x => `<span style="${sty(scope === 'sel' && !x.on ? g : val)}">${esc(x.t)}</span>`).join(' ');
  };
  const set = (k, x) => { val[k] = x; touched[k] = true; paint(); };
  pop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.scope) { scope = b.dataset.scope; reset(); paint(); return; }
    if (b.dataset.w) return set('w', +b.dataset.w);
    if (b.dataset.c) return set('c', b.dataset.c);
    if (b.hasAttribute('data-x')) return closePop();
    if (b.hasAttribute('data-reset')) { closePop(); commit(() => lyrApplyStyle(scope, {}, true)); toast(LG('가사 모양을 기본으로 돌렸어요 · Ctrl+Z = 되돌리기', 'Lyric style reset · Ctrl+Z = undo', 'リセットしました · Ctrl+Z = 元に戻す')); return; }
    if (b.hasAttribute('data-ok')) {
      const vals = {}; Object.keys(touched).forEach(k => vals[k] = val[k]);
      closePop();
      if (!Object.keys(vals).length) return;
      if (vals.c) lyrRecent(vals.c);
      commit(() => lyrApplyStyle(scope, vals));
    }
  });
  $p('.lp-z').addEventListener('input', e => set('z', +e.target.value));
  $p('.lp-pick').addEventListener('input', e => set('c', e.target.value.toLowerCase()));
  $p('.lp-hex').addEventListener('input', e => { let h = e.target.value.trim(); if (h && h[0] !== '#') h = '#' + h; if (/^#[0-9a-f]{6}$/i.test(h)) set('c', h.toLowerCase()); });
  paint();
}
/** 가사 칸에서 글자를 드래그해 고르면 "✓ 한 음절로" 단추가 떠요 → [크리스] (대괄호 = 한 음에 여러 글자)
 *  고른 곳이 이미 묶인 [ ] 안이면 "나누기" 단추 (대괄호를 풀어요) */
function lyrMergeUI(box, inp) {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'lyr-merge'; btn.tabIndex = -1; btn.hidden = true;
  box.appendChild(btn);
  let act = null;
  const groups = v => { const out = []; let o = v.indexOf('['); while (o >= 0) { let c = v.indexOf(']', o); if (c < 0) c = v.length; out.push({ o, c }); o = v.indexOf('[', c); } return out; };
  const real = t => t && t !== '_' && t !== '-';
  const measure = (() => { const cv = document.createElement('canvas').getContext('2d'); return t => { cv.font = getComputedStyle(inp).font; return cv.measureText(t).width; }; })();
  const check = () => {
    if (!box.isConnected) { document.removeEventListener('selectionchange', onSel); return; }
    act = null;
    const v = inp.value; let a = inp.selectionStart, b = inp.selectionEnd;
    if (document.activeElement === inp && a !== null && b > a) {
      const gs = groups(v);
      const inside = gs.find(g => a >= g.o && b <= g.c + 1 && (a > g.o || b > g.o + 1));
      const inner = inside && v.slice(inside.o + 1, inside.c);
      if (inside && parseLyrics(inner).filter(real).length >= 2) {
        act = { kind: 'split', a: inside.o, b: Math.min(v.length, inside.c + 1), text: inner };
      } else if (!v.slice(a, b).includes('|')) {
        gs.forEach(g => { if (g.o < b && g.c + 1 > a) { a = Math.min(a, g.o); b = Math.max(b, Math.min(v.length, g.c + 1)); } });   // 걸친 [ ] 은 통째로
        const txt = v.slice(a, b).replace(/[\s\[\]_-]/g, '');
        if (txt.length >= 2 && parseLyrics(v.slice(a, b)).filter(real).length >= 2) act = { kind: 'merge', a, b, text: `[${txt}]` };
      }
    }
    btn.hidden = !act;
    if (!act) return;
    btn.textContent = act.kind === 'merge' ? LG('✓ 한 음절로', '✓ One syllable', '✓ 1音節に') : LG('↔ 나누기', '↔ Split', '↔ 分ける');
    btn.title = act.kind === 'merge'
      ? LG('고른 글자들을 음표 하나에 붙여요 (예: [크리스])', 'Put the selected letters on one note (e.g. [Christ])', '選んだ文字を1つの音符に (例: [クリス])')
      : LG('묶은 글자를 다시 한 글자씩 나눠요', 'Split the grouped letters back to one per note', 'まとめた文字を1文字ずつに戻す');
    const cs = getComputedStyle(inp);
    const x0 = inp.offsetLeft + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) - inp.scrollLeft;
    const mid = x0 + (measure(v.slice(0, inp.selectionStart)) + measure(v.slice(0, inp.selectionEnd))) / 2;
    btn.style.left = Math.max(0, Math.min(box.clientWidth - btn.offsetWidth, mid - btn.offsetWidth / 2)) + 'px';
    btn.style.top = (inp.offsetTop - btn.offsetHeight - 3) + 'px';
  };
  const onSel = () => { if (document.activeElement === inp || btn.hidden === false) check(); };
  ['select', 'mouseup', 'keyup', 'input', 'blur', 'scroll'].forEach(ev => inp.addEventListener(ev, () => setTimeout(check, 0)));
  document.addEventListener('selectionchange', onSel);
  btn.addEventListener('pointerdown', e => e.preventDefault());
  btn.addEventListener('mousedown', e => e.preventDefault());
  btn.addEventListener('click', e => {
    e.preventDefault();
    if (!act) return;
    const v = inp.value, { a, b, text } = act;
    inp.value = v.slice(0, a) + text + v.slice(b);
    inp.focus({ preventScroll: true });
    inp.setSelectionRange(a + text.length, a + text.length);
    inp.dispatchEvent(new Event('input'));   // 음절 수 다시 세기
    btn.hidden = true; act = null;
  });
}

/* ---------- 대화상자 ---------- */
function modal(html, onReady, cls, locked) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-back"><div class="modal ${cls || ''}">${html}</div></div>`;
  const md = root.querySelector('.modal');
  root.querySelector('.modal-back').addEventListener('mousedown', e => { if (!locked && e.target.classList.contains('modal-back')) closeModal(); });
  md.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && !locked) closeModal(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const ok = md.querySelector('[data-ok]'); if (ok) ok.click(); } });
  $$('[data-close]', md).forEach(b => b.addEventListener('click', closeModal));
  onReady && onReady(md);
  const f = md.querySelector('input,select'); if (f) f.focus();
  return md;
}
function closeModal() {
  const root = $('#modalRoot');
  // 악보 보기 화면: 그 위에 뜬 창이 없으면 "뒤로" = 필기 끝내기 / 보기 닫기 (안드로이드 뒤로 가기도 이 길로 와요)
  if (Viewer.on && !root.querySelector('.modal')) return Viewer.back();
  const wasType = App.blank && !!root.querySelector('.type-modal');
  root.innerHTML = '';
  Viewer.mark();
  if (Home.on) Home.shelf();               // 내 악보함에서 지우거나 이름을 바꿨으면 처음 화면에도
  if (App.onModalClose) { const f = App.onModalClose; App.onModalClose = null; f(); }
  // 백지에서 사용법 등을 닫으면 다시 새 악보 창으로 · 새 악보 창 자체를 닫으면(뒤로 가기) 처음 화면으로
  setTimeout(() => { if (App.blank && !App.pdfOnly && !Home.on && !Viewer.on && !$('#modalRoot').innerHTML) { if (wasType) Home.show(); else scoreTypeDialog(true); } }, 0);
}
/** 첫 화면(백지)에서 벗어나기 */
function leaveBlank() { Home.hide(); App.blank = false; document.body.classList.remove('blank'); }
function askText(title, hint, value, cb) {
  modal(`<h2>${esc(title)}</h2><p class="muted">${esc(hint)}</p><input class="inp wide" id="askInp" value="${esc(value || '')}"><div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>확인</button></div>`, md => {
    md.querySelector('[data-ok]').addEventListener('click', () => { const v = md.querySelector('#askInp').value; closeModal(); cb(v); });
    const i = md.querySelector('#askInp'); setTimeout(() => i.select(), 0);
  });
}
function keyOptions(sel) { return Object.keys(KEY_NAMES).map(Number).sort((a, b) => a - b).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${KEY_NAMES[k]}${k === 0 ? ' (조표 없음)' : ` (${k > 0 ? '♯' : '♭'}${Math.abs(k)})`}</option>`).join(''); }
/** 빠르기말 칸: BPM을 바꾸면 자동으로 채움 (직접 고친 글자는 그대로 둠) */
function tempoTermField(id, value) {
  return `<label class="fld">빠르기말 <span class="muted small">BPM을 넣으면 자동으로 채워져요 · 직접 고쳐 써도 돼요</span><input class="inp" id="${id}" list="tempoTermList" value="${esc(value || '')}" placeholder="(선택) 예: Moderato">` +
    `<datalist id="tempoTermList">${TEMPO_TERMS.map(t => `<option value="${t[0]}">${tempoRangeText(t)}</option>`).join('')}</datalist></label>`;
}
/** 템포 칸 → 숫자 (빈칸이면 null = 미정) */
function tempoInput(v) { const n = parseInt(v, 10); return n ? Math.max(10, Math.min(400, n)) : null; }
function wireTempoTerm(md, bpmSel, termSel) {
  const bpm = $(bpmSel, md), term = $(termSel, md);
  let lastAuto = tempoTerm(bpm.value);
  bpm.addEventListener('input', () => {
    const next = tempoTerm(bpm.value);
    if (!term.value.trim() || term.value === lastAuto) term.value = next;
    lastAuto = next;
  });
}
/** 악보 종류 미리보기 그림 */
function typePreview(type) {
  const staff = (y, clef) => { let o = ''; for (let k = 0; k < 5; k++) o += `<line x1="14" x2="150" y1="${y + k * 4}" y2="${y + k * 4}" stroke="currentColor" stroke-width=".8"/>`; return o + `<text x="16" y="${y + (clef === 'bass' ? 12 : 17)}" font-size="${clef === 'bass' ? 15 : 22}" font-family="${MUSIC_FONT}" fill="currentColor">${clef === 'bass' ? '𝄢' : '𝄞'}</text>`; };
  const brace = (y1, y2) => `<path d="M10 ${y1} q-5 ${(y2 - y1) / 4} 0 ${(y2 - y1) / 2} q-5 ${(y2 - y1) / 4} 0 ${(y2 - y1) / 2}" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  let o = '';
  if (type === 'single') o = staff(30, 'treble') + '<line x1="14" x2="14" y1="30" y2="46" stroke="currentColor"/>';
  else if (type === 'grand') o = staff(16, 'treble') + staff(48, 'bass') + brace(16, 64) + '<line x1="14" x2="14" y1="16" y2="64" stroke="currentColor"/>';
  else if (type === 'ensemble') {
    // 앙상블: 오선 넷 + 꺾쇠괄호 (높은음 · 높은음 · 가온음 · 낮은음)
    const st2 = (y, g) => { let s2 = ''; for (let k = 0; k < 5; k++) s2 += `<line x1="14" x2="150" y1="${y + k * 3}" y2="${y + k * 3}" stroke="currentColor" stroke-width=".7"/>`; return s2 + `<text x="16" y="${y + 11}" font-size="${g === '𝄞' ? 16 : 12}" font-family="${MUSIC_FONT}" fill="currentColor">${g}</text>`; };
    o = st2(4, '𝄞') + st2(23, '𝄞') + st2(42, '𝄡') + st2(61, '𝄢') + '<rect x="8" y="3" width="2.6" height="72" fill="currentColor"/><path d="M8 3 q5 -1 8 -3 M8 75 q5 1 8 3" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="14" x2="14" y1="4" y2="73" stroke="currentColor"/>';
  }
  else o = staff(6, 'treble') + staff(34, 'treble') + staff(60, 'bass') + brace(34, 76) + '<line x1="14" x2="14" y1="6" y2="76" stroke="currentColor"/>';
  return `<svg viewBox="0 0 160 82" width="160" height="82">${o}</svg>`;
}
/** 지금 악보의 종류 (불러온 악보는 줄 수로 짐작) */
function curType(s) {
  if (SCORE_TYPES[s.type]) return s.type;
  const n = staffCount(s);
  // 악기마다 한 줄씩(피아노 묶음 없음)인 여러 줄 악보 = 앙상블
  if (n >= 2 && (s.staves || []).every(st => !isPianoStaff(st))) return 'ensemble';
  return n === 1 ? 'single' : n === 2 ? 'grand' : 'voicePiano';
}
/** 종류마다 줄의 역할: 멜로디 · 오른손 · 왼손 (앙상블 = 첫 줄 멜로디 + 악기 줄들) */
function typeRoles(t, n) { return t === 'single' ? ['mel'] : t === 'grand' ? ['rh', 'lh'] : t === 'ensemble' ? Array.from({ length: n || 2 }, (_, k) => k ? 'e' + k : 'mel') : ['mel', 'rh', 'lh']; }
/** 새 종류의 줄마다, 옛 악보의 어느 줄 음표를 가져올지 (앙상블이 끼면 위에서부터 차례대로) */
function typeMapping(oldT, newT, oldN, newN) {
  if (oldT === 'ensemble' || newT === 'ensemble') return Array.from({ length: newN }, (_, k) => k < oldN ? k : -1);
  const o = typeRoles(oldT), n = typeRoles(newT);
  return n.map(r => {
    let k = o.indexOf(r);
    if (k < 0 && r === 'rh' && !n.includes('mel')) k = o.indexOf('mel');   // 오선 → 큰보표: 멜로디를 오른손으로
    if (k < 0 && r === 'mel' && !n.includes('rh')) k = o.indexOf('rh');    // 큰보표 → 오선: 오른손을 멜로디로
    return k;
  });
}
/** 종류를 바꾸면 사라지는 음표 수 */
function typeLoss(s, newT, newN) {
  const map = typeMapping(curType(s), newT, staffCount(s), newN || typeRoles(newT).length), used = new Set(map.filter(k => k >= 0));
  let n = 0;
  for (let si = 0; si < staffCount(s); si++) if (!used.has(si)) s.measures.forEach(m => n += SNr(m, si).length + OVr(m, si).length);
  return n;
}
function convertType(s, newT, staves) {
  const map = typeMapping(curType(s), newT, staffCount(s), staves.length), used = new Set(map.filter(k => k >= 0));
  const lost = [];
  s.measures.forEach(m => {
    const old = [], oldOv = [];
    for (let si = 0; si < staffCount(s); si++) { old[si] = SNr(m, si).slice(); oldOv[si] = OVr(m, si).slice(); if (!used.has(si)) lost.push(...old[si], ...oldOv[si]); }
    m.notes = map[0] >= 0 ? old[map[0]] : [];
    m.sn = {}; m.ov = {};
    map.forEach((k, ni) => { if (ni > 0) m.sn[ni] = k >= 0 ? old[k] : []; if (k >= 0 && oldOv[k].length) m.ov[ni] = oldOv[k]; });
    // 아래 성부 가사도 새 줄 차례로 (맨 윗줄로 가면 버려요 — 맨 윗줄은 절 가사)
    if (m.slyr) { const o = m.slyr; delete m.slyr; map.forEach((k, ni) => { if (ni > 0 && k > 0 && o[k]) slyrSet(m, ni, o[k]); }); }
  });
  removeSlursFor(lost.map(n => n.id));
  // 곡 중간 음자리표 · 8va 도 새 줄 차례로
  s.measures.forEach(m => { if (!m.clefs) return; const o = m.clefs; m.clefs = {}; map.forEach((k, ni) => { if (k >= 0 && o[k]) m.clefs[ni] = clone(o[k]); }); });
  if (s.ottavas) { const o = s.ottavas; s.ottavas = []; map.forEach((k, ni) => { if (k >= 0) o.filter(x => (x.si || 0) === k).forEach(x => s.ottavas.push(Object.assign(clone(x), { id: uid(), si: ni }))); }); if (!s.ottavas.length) delete s.ottavas; }
  s.type = newT; s.staves = staves; s.clef = staves[0].clef; tidyClefs(s);
  // 줄마다 켠 계이름도 새 줄 차례로
  if (s.solfa && s.solfa.staves) { const old = s.solfa.staves; s.solfa.staves = map.map(k => k >= 0 ? !!old[k] : false); }
}
const TYPE_LIST = [['single', '오선', '한 줄 악보 · 멜로디·리드시트'], ['grand', '큰보표', '피아노 악보 (높은음 + 낮은음)'], ['voicePiano', '피아노 + 노래', '3단: 노래 한 줄 + 피아노 큰보표'], ['instPiano', '피아노 + 악기', '3단: 악기 한 줄 + 피아노 큰보표'], ['hymn', '찬송가', '큰보표 (높은음 + 낮은음) · 4절 가사 · 웬만하면 한 장에'], ['ensemble', '앙상블 (2~5중주)', '듀오 · 트리오 · 콰르텟 · 퀸텟 — 악기마다 한 줄']];
/** 1단계: 악보 종류 고르기 (오선 / 큰보표 / 피아노+노래 / 피아노+악기) · edit = 곡 정보 */
function scoreTypeDialog(startup, edit) {
  const cur = edit ? (S().preset === 'hymn' ? 'hymn' : curType(S())) : null;
  const btns = startup
    ? `<button class="btn" id="tHome">← ${LG('처음 화면', 'Home', '最初の画面')}</button><button class="btn" id="tOpen">열기…</button><button class="btn" id="tLib">내 악보함</button><button class="btn" id="tPhoto">${LG('사진 → PDF', 'Photo → PDF', '写真 → PDF')}</button>${App.saved ? '<button class="btn" id="tCont">이전 작업 이어서</button>' : ''}<span class="grow"></span>`
    : `<span class="grow"></span>${edit ? `<button class="btn primary" id="tKeep">이 종류 그대로 →</button>` : ''}<button class="btn" data-close>취소</button>`;
  modal(`<h2>${edit ? '곡 정보 · 악보 종류' : '어떤 악보를 만들까요?'}</h2>${edit && !startup ? bookTargetHtml('') : ''}
  ${edit ? '<p class="muted small">지금 종류(파란 테두리)를 그대로 고르거나, 다른 종류로 바꿀 수 있어요. 써 둔 음표는 맞는 줄로 옮겨져요.</p>' : ''}
  <div class="type-grid">${TYPE_LIST.map(([k, t, d]) => `<button class="type-card${k === cur ? ' cur' : ''}${k === 'ensemble' || k === 'hymn' ? ' wide' : ''}${k === 'hymn' ? ' hymn' : ''}" data-type="${k}">${typePreview(k === 'hymn' ? 'grand' : k)}<b>${LG(t, k === 'hymn' ? 'Hymn' : t, k === 'hymn' ? '賛美歌' : t)}${k === cur ? ' <small>· 지금</small>' : ''}</b><span>${k === 'hymn' ? LG(d, 'Grand staff (treble + bass) · 4 verses · fits on one page', '大譜表 (ト音 + ヘ音) · 4番まで · なるべく1ページに') : d}</span></button>`).join('')}</div>
  <div class="modal-btns">${btns}</div>`, md => {
    // 앙상블은 먼저 편성(악기·음자리표)을 고르는 창으로 · 찬송가는 찬송가 전용 창으로
    if (edit && !startup) bookTargetWire(md, () => scoreTypeDialog(false, true));
    const go = (k, ed) => k === 'ensemble' ? ensembleDialog(startup, ed) : k === 'hymn' ? hymnDialog(startup, ed) : newScoreDialog(startup, k, ed);
    $$('[data-type]', md).forEach(b => b.addEventListener('click', () => go(b.dataset.type, edit)));
    const keep = $('#tKeep', md); if (keep) keep.addEventListener('click', () => cur === 'ensemble' ? ensembleDialog(false, true) : cur === 'hymn' ? hymnDialog(false, true) : newScoreDialog(false, cur, true));
    if (startup) {
      $('#tHome', md).addEventListener('click', () => Home.show());
      $('#tOpen', md).addEventListener('click', () => openDialog());
      $('#tLib', md).addEventListener('click', () => libraryDialog());   // 닫으면 다시 이 창으로 (closeModal)
      $('#tPhoto', md).addEventListener('click', () => photoPdfDialog());
      const cont = $('#tCont', md);
      if (cont) cont.addEventListener('click', () => {
        App.s = App.saved; App.saved = null; leaveBlank(); closeModal();
        if (Native()) Native().set_title(App.s.title);
        buildSubbar(); render();
      });
    }
  }, 'type-modal', startup);
}
/**
 * 앙상블 편성 창 (2중주 ~ 5중주): 몇 중주 · 미리 정한 편성 · 악기마다 이름과 음자리표(높은음 · 낮은음 · 가온음 1~5줄)
 * → 다음 단계(제목·박자·조 …)는 다른 악보와 같은 창
 * edit = 곡 정보에서 편성 바꾸기 (써 둔 음표는 위에서부터 차례대로 옮겨요)
 */
function ensembleDialog(startup, edit, keepParts) {
  const s0 = edit ? S() : null;
  const fromScore = edit && curType(s0) === 'ensemble' ? ensembleParts(s0.staves) : null;
  let parts = clone(keepParts || fromScore || ENSEMBLE_PRESETS[0].parts);
  const clefBtns = (k, clef) => {
    const base = isCClef(clef) ? 'c' : clef;
    return `<div class="seg ens-clefs">${[['treble', '𝄞', '높은음', '높은음자리표'], ['bass', '𝄢', '낮은음', '낮은음자리표'], ['c', '𝄡', '가온음', '가온음자리표'], ['grand', '𝄞𝄢', '큰보표', '피아노·하프: 높은음 + 낮은음 두 줄']].map(([v, g, t, tip]) => `<button type="button" class="chip${base === v ? ' on' : ''}" data-eclef="${k}:${v}" title="${tip}"><span class="mus">${g}</span> ${t}</button>`).join('')}` +
      `<select class="inp ens-cline" data-ecline="${k}" title="가온음자리표가 놓이는 줄 (아래에서부터)"${base === 'c' ? '' : ' hidden'}>${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${isCClef(clef) && cLineOf(clef) === n ? ' selected' : (!isCClef(clef) && n === 3 ? ' selected' : '')}>${n}번째 줄 · ${C_CLEF_NAMES[n].replace(' (가운데)', '')}</option>`).join('')}</select></div>`;
  };
  const lang = (typeof I18N !== 'undefined' && I18N.lang) || 'ko';
  // 조옮김 고르기 (B♭ · E♭ · F …) — 큰보표(피아노·하프)는 조옮김 없음
  const trOpts = tr => {
    const list = TRANSP_LIST.slice();
    if (!list.some(x => x[0] === (+tr || 0))) list.push([+tr, `${tr > 0 ? '+' : ''}${tr}`, `${tr > 0 ? '+' : ''}${tr}`, `${tr > 0 ? '+' : ''}${tr}`]);
    return list.map(x => `<option value="${x[0]}"${x[0] === (+tr || 0) ? ' selected' : ''}>${esc(trLabel(x[0], lang) || x[1])}</option>`).join('');
  };
  const trNote = (p) => {
    if (p.clef === 'grand') return LG('큰보표 · 조옮김 없음', 'Grand staff · concert pitch', '大譜表 · 移調なし');
    const off = trKeyOff(p.tr);
    const keyTxt = !off ? LG('조표: 곡 조 그대로', 'Key: same as the song', '調号: 曲の調のまま')
      : off > 0 ? LG(`조표: 곡 조보다 ♯ ${off}개 더 (곡이 C장조면 ${KEY_NAMES[off].split(' / ')[0]}장조)`, `Key: ${off} more ♯ (C major → ${KEY_NAMES[off].split(' / ')[0]} major)`, `調号: ♯ ${off}つ多い (ハ長調 → ${KEY_NAMES[off].split(' / ')[0]})`)
        : LG(`조표: 곡 조보다 ♭ ${-off}개 더 (곡이 C장조면 ${KEY_NAMES[off].split(' / ')[0]}장조)`, `Key: ${-off} more ♭ (C major → ${KEY_NAMES[off].split(' / ')[0]} major)`, `調号: ♭ ${-off}つ多い (ハ長調 → ${KEY_NAMES[off].split(' / ')[0]})`);
    return keyTxt + (+p.tr ? ' · ' + LG(`소리는 적힌 음보다 반음 ${Math.abs(p.tr)}개 ${p.tr < 0 ? '낮게' : '높게'}`, `sounds ${Math.abs(p.tr)} semitones ${p.tr < 0 ? 'lower' : 'higher'} than written`, `実音は記譜より半音${Math.abs(p.tr)}つ${p.tr < 0 ? '低い' : '高い'}`) : '');
  };
  const rowsHtml = () => parts.map((p, k) => `<div class="ens-item"><div class="ens-row"><span class="ens-no">${k + 1}</span>
      <input class="inp ens-name" data-ename="${k}" value="${esc(p.name)}" placeholder="악기 이름 (예: Violin, 클라리넷)">
      ${clefBtns(k, p.clef)}</div>
      <div class="ens-tr"${p.clef === 'grand' ? ' hidden' : ''}><span class="mini">${LG('조옮김', 'Transposition', '移調')}</span><select class="inp" data-etr="${k}" title="${esc(LG('조옮김 악기 — 악기마다 조표가 달라져요 (B♭ 클라리넷 = 곡 조보다 ♯ 2개 더). 재생은 실제 소리로 해요.', 'Transposing instrument — each part gets its own key signature (B♭ clarinet = 2 more sharps). Playback uses the sounding pitch.', '移調楽器 — パートごとに調号が変わります。再生は実音です。'))}">${trOpts(p.tr)}</select><span class="muted small" data-etrnote="${k}">${esc(trNote(p))}</span></div></div>`).join('');
  const sizeOf = () => parts.length;
  const presetOpts = () => `<option value="">미리 정한 편성 고르기…</option>` + ENSEMBLE_PRESETS.filter(p => p.n === sizeOf()).map(p => `<option value="${ENSEMBLE_PRESETS.indexOf(p)}">${esc(p.label)}</option>`).join('');
  const loss = () => edit ? typeLoss(s0, 'ensemble', ensembleStaffN(parts)) : 0;
  modal(`<h2>앙상블 편성 <span class="type-tag">2중주 ~ 5중주</span></h2>
  <p class="muted small">악기마다 한 줄씩 만들어요. 줄마다 높은음자리표 · 낮은음자리표 · 가온음자리표(비올라 = 3번째 줄, 첼로·바순 높은 음역 = 4번째 줄)를 고를 수 있어요. 피아노·하프는 큰보표(높은음 + 낮은음 두 줄)로 들어가요.</p>
  <div class="fld">몇 중주인가요?</div>
  <div class="chips ens-size">${ENSEMBLE_SIZES.map(([n, a, b]) => `<button type="button" class="chip${n === parts.length ? ' on' : ''}" data-esize="${n}"><b>${a}</b> ${b}</button>`).join('')}</div>
  <label class="fld">편성<select class="inp" id="ePreset">${presetOpts()}</select></label>
  <div class="ens-list" id="eRows">${rowsHtml()}</div>
  <p class="muted small" style="margin:-4px 0 8px">${LG('조옮김 악기(B♭ 클라리넷 · E♭ 알토 색소폰 · F 호른 …)는 줄마다 조표가 달라져요. 다음 단계의 "조표"는 실제 소리(C 악기) 기준이에요. 재생도 실제 소리로 해요.', 'Transposing instruments (B♭ clarinet, E♭ alto sax, F horn …) get their own key signature. The "Key" on the next step is the sounding (concert) key, and playback uses the sounding pitch.', '移調楽器(B♭クラリネット · E♭アルトサックス · Fホルン …)はパートごとに調号が変わります。次の「調号」は実音(C楽器)基準です。')}</p>
  ${edit ? `<label class="chk" id="eMvRow" hidden><input type="checkbox" id="eMv"> ${LG('조옮김을 바꾼 줄의 음표도 함께 옮기기 (소리 높이 그대로) — 끄면 악보에 적힌 음은 그대로 두고 조표·소리만 바꿔요', 'Also move the notes of changed parts (keep the sounding pitch) — off = keep the written notes, change only key signature and sound', '移調を変えたパートの音符も移動 (実音を保つ) — オフ = 書かれた音はそのまま')}</label>` : ''}
  <p class="warn" id="eLoss" hidden></p>
  <div class="modal-btns"><button class="btn" id="eBack">← 종류 다시 고르기</button><span class="grow"></span>${startup ? '' : '<button class="btn" data-close>취소</button>'}<button class="btn primary" id="eNext">다음 → ${edit ? '곡 정보' : '제목·박자·조'}</button></div>`, md => {
    const redraw = () => {
      $('#eRows', md).innerHTML = rowsHtml();
      $('#ePreset', md).innerHTML = presetOpts();
      $$('[data-esize]', md).forEach(b => b.classList.toggle('on', +b.dataset.esize === parts.length));
      const l = loss(); const w = $('#eLoss', md); w.hidden = !l; w.textContent = l ? `줄이 줄어서 아래쪽 줄의 음표 ${l}개가 사라져요.` : '';
      wire(); updMv();
    };
    const showTr = k => {
      const p = parts[k], sel = $(`[data-etr="${k}"]`, md), note = $(`[data-etrnote="${k}"]`, md);
      if (sel) { sel.innerHTML = trOpts(p.tr); sel.closest('.ens-tr').hidden = p.clef === 'grand'; }
      if (note) note.textContent = trNote(p);
      updMv();
    };
    // 곡 정보에서 조옮김을 바꾼 줄이 있으면: 음표도 옮길지 (소리 높이 그대로) 묻기
    const trChanged = () => edit && fromScore && parts.some((p, k) => fromScore[k] && (+p.tr || 0) !== (+fromScore[k].tr || 0));
    const updMv = () => { const r = $('#eMvRow', md); if (r) r.hidden = !trChanged(); };
    const wire = () => {
      $$('[data-ename]', md).forEach(inp => inp.addEventListener('input', () => {
        const k = +inp.dataset.ename, p = parts[k];
        p.name = inp.value;
        // 조옮김을 직접 고르지 않았으면 이름으로 짐작 (Clarinet in B♭ → B♭ · Alto Sax → E♭ …)
        if (!p.trSet && p.clef !== 'grand') { const g = guessTr(p.name); if (g !== (+p.tr || 0)) { if (g) p.tr = g; else delete p.tr; showTr(k); } }
      }));
      $$('[data-etr]', md).forEach(sel => sel.addEventListener('change', () => {
        const k = +sel.dataset.etr, p = parts[k], v = +sel.value;
        if (v) p.tr = v; else delete p.tr;
        p.trSet = true; showTr(k);
      }));
      $$('[data-eclef]', md).forEach(b => b.addEventListener('click', () => {
        const [k, v] = b.dataset.eclef.split(':');
        const sel = $(`[data-ecline="${k}"]`, md);
        parts[+k].clef = v === 'c' ? 'c' + (sel ? sel.value : 3) : v;
        if (v === 'grand') delete parts[+k].tr;
        $$(`[data-eclef^="${k}:"]`, md).forEach(x => x.classList.toggle('on', x === b));
        if (sel) sel.hidden = v !== 'c';
        showTr(+k);
      }));
      $$('[data-ecline]', md).forEach(sel => sel.addEventListener('change', () => { parts[+sel.dataset.ecline].clef = 'c' + sel.value; }));
    };
    wire();
    $$('[data-esize]', md).forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.esize;
      if (n === parts.length) return;
      // 늘리면 아래에 같은 계열 악기를 더하고, 줄이면 아래 줄부터 빼요 · 그 인원의 첫 편성이 있으면 그걸로
      const pre = ENSEMBLE_PRESETS.find(p => p.n === n);
      if (!edit && pre) parts = clone(pre.parts);
      else if (n < parts.length) parts = parts.slice(0, n);
      else while (parts.length < n) parts.push({ name: `Part ${parts.length + 1}`, clef: 'treble' });
      redraw();
    }));
    $('#ePreset', md).addEventListener('change', e => { const p = ENSEMBLE_PRESETS[+e.target.value]; if (p) { parts = clone(p.parts); redraw(); } });
    $('#eBack', md).addEventListener('click', () => scoreTypeDialog(startup, edit));
    $('#eNext', md).addEventListener('click', () => {
      const mv = !!($('#eMv', md) && $('#eMv', md).checked && trChanged());
      parts = parts.map((p, k) => {
        const o = { name: (p.name || '').trim() || `Part ${k + 1}`, clef: p.clef || 'treble' };
        if (+p.tr && o.clef !== 'grand') o.tr = +p.tr;
        if (p.trSet) o.trSet = true;
        if (mv) o.keepSound = true;
        return o;
      });
      newScoreDialog(startup, 'ensemble', edit, parts);
    });
  }, 'ens-modal', startup);
}
/** 윗줄 음자리표 고르기 (노래 = 높은/낮은 · 악기·오선 = 높은/낮은/가온) */
function clefChooser(type, clef) {
  const withC = type === 'instPiano' || type === 'single';
  const base = isCClef(clef) ? 'c' : clef;
  const line = isCClef(clef) ? cLineOf(clef) : 3;
  const opt = (v, g, t) => `<button type="button" class="clef-opt${base === v ? ' on' : ''}" data-clef="${v}"><span class="mus">${g}</span><span>${t}</span></button>`;
  return `<div class="fld">${type === 'single' ? '음자리표' : type === 'voicePiano' ? '노래 줄 음자리표' : '악기 줄 음자리표'}</div>
    <div class="clef-row">${opt('treble', '𝄞', '높은음자리표')}${opt('bass', '𝄢', '낮은음자리표')}${withC ? opt('c', '𝄡', '가온음자리표') : ''}</div>
    ${withC ? `<div class="cline-row"${base === 'c' ? '' : ' hidden'}><span class="muted small">가온음자리표 위치 (처음엔 가운데 · 나중에 악보의 음자리표를 눌러 옮길 수 있어요)</span>
      <div class="seg cline">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip${n === line ? ' on' : ''}" data-cline="${n}">${n}번째 줄<small> ${C_CLEF_NAMES[n].replace(' (가운데)', '')}</small></button>`).join('')}</div></div>` : ''}`;
}
/** 곡 정보에서 조옮김만 바꿨을 때 (음표는 적힌 그대로): 모든 줄이 똑같이 바뀌면 곡(소리) 조를 그만큼 옮겨서
 *  줄마다 적힌 조표가 그대로 남게 해요 (예: 불러온 클라리넷 2중주를 두 줄 다 B♭ 로 → 조표 ♭2 그대로 · 소리는 A♭장조)
 *  → 옮길 5도 수 (0 = 그대로) */
function ensKeyShift(s0, parts) {
  if (!s0 || !parts || parts.some(p => p.keepSound)) return 0;
  const st = ensembleStaves(parts);
  if (st.length !== staffCount(s0)) return 0;
  const ds = st.map((x, si) => trKeyOff(x.tr) - trKeyOff(staffTr(s0, si)));
  return ds.every(d => d === ds[0]) ? ds[0] : 0;
}
function shiftKey(k, d) { k -= d; while (k > 7) k -= 12; while (k < -7) k += 12; return k; }
/** 줄마다 적힌 조표 미리 보기 (조옮김 악기가 있을 때) */
function ensKeyPreview(parts, key) {
  const st = ensembleStaves(parts);
  if (!st.some(x => +x.tr)) return '';
  const seen = new Set();
  return st.map((x, si) => {
    if (x.grp === 'piano' && !x.name) return '';
    const wk = writtenKey(key, x.tr), nm = x.name || `${si + 1}`;
    if (seen.has(nm)) return ''; seen.add(nm);
    const kn = KEY_NAMES[wk].split(' / ')[0] + LG('장조', ' major', '長調') + (wk ? ` (${wk > 0 ? '♯' : '♭'}${Math.abs(wk)})` : '');
    const lang = (typeof I18N !== 'undefined' && I18N.lang) || 'ko';
    return `<span><b>${esc(nm)}</b> ${esc(kn)}${+x.tr ? ` <small>· ${esc(trLabel(x.tr, lang).split(' (')[0])}</small>` : ''}</span>`;
  }).join('');
}
/** 2단계: 악보 설정 (새 악보 / 곡 정보 고치기 같은 화면) */
function newScoreDialog(startup, type, edit, parts) {
  type = type || 'single';
  const ens = type === 'ensemble';
  if (ens && !parts) return ensembleDialog(startup, edit);
  const s0 = edit ? S() : null, cur = edit ? curType(s0) : null;
  const v = edit ? {
    title: s0.title, comp: s0.composer, lyr: s0.lyricist, artist: s0.artist || '', hymn: s0.hymn || '', num: s0.time.num, den: s0.time.den, mpl: s0.lines[0] || 4, lines: s0.lines.length,
    key: s0.key, tempo: s0.tempo || '', term: s0.tempoText || '', swing: !!s0.swing, ll: s0.lyricLines || 1,
    clef: (cur !== 'grand' && type !== 'grand') ? (cur === 'grand' ? 'treble' : staffClef(s0, 0)) : 'treble',
    inst: (s0.staves[0] && s0.staves[0].name && cur !== 'grand') ? s0.staves[0].name : (type === 'voicePiano' ? 'Voice' : 'Instrument')
  } : { title: '', comp: '', lyr: '', artist: '', hymn: '', num: 4, den: 4, mpl: 4, lines: 4, key: 0, tempo: 90, term: tempoTerm(90), ll: 1, clef: 'treble', inst: type === 'voicePiano' ? 'Voice' : 'Instrument' };
  if (type === 'voicePiano' && isCClef(v.clef)) v.clef = 'treble';
  // 조옮김만 바꾼 경우 (음표는 적힌 그대로): 적힌 조표가 그대로 남도록 곡(소리) 조를 미리 옮겨 보여 줘요
  const kShift = edit && ens ? ensKeyShift(s0, parts) : 0;
  if (kShift) v.key = shiftKey(v.key, kShift);
  const anyTr = ens && parts.some(p => +p.tr);
  const loss = edit && (type !== cur || (ens && ensembleStaffN(parts) < staffCount(s0))) ? typeLoss(s0, type, ens ? ensembleStaffN(parts) : undefined) : 0;
  const okLabel = edit ? (loss ? `바꾸기 (음표 ${loss}개 사라져요)` : '저장') : '악보 만들기';
  const btns = `<button class="btn" id="nBack">${ens ? '← 편성 바꾸기' : '← 종류 다시 고르기'}</button><span class="grow"></span>${startup ? '' : '<button class="btn" data-close>취소</button>'}<button class="btn primary${loss ? ' danger' : ''}" data-ok>${okLabel}</button>`;
  const clefName = c => c === 'grand' ? '𝄞𝄢 큰보표' : c === 'bass' ? '𝄢 낮은음' : isCClef(c) ? `𝄡 가온음 ${cLineOf(c)}줄` : '𝄞 높은음';
  const nameField = (type === 'voicePiano' || type === 'instPiano') ? `<label class="fld">윗줄 이름 (악보 왼쪽)<input class="inp" id="nInst" value="${esc(v.inst)}" placeholder="예: Voice, 노래, Violin, Viola, Flute"></label>`
    : ens ? `<div class="fld">편성 · ${parts.length}중주</div><div class="ens-sum">${parts.map((p, k) => `<span><b>${k + 1}</b> ${esc(p.name)} <small class="mus">${clefName(p.clef)}</small>${+p.tr ? ` <small class="tr-tag">${esc(trLabel(p.tr, (typeof I18N !== 'undefined' && I18N.lang) || 'ko').split(' (')[0])}</small>` : ''}</span>`).join('')}</div>` : '';
  const head = edit ? `곡 정보` : `새 악보`;
  modal(`<h2>${head} <span class="type-tag">${SCORE_TYPES[type].label}</span>${edit && type !== cur ? ' <span class="type-tag warn-tag">종류 바꿈</span>' : ''}</h2>
  <label class="fld">제목<input class="inp" id="nTitle" placeholder="곡 제목" value="${esc(v.title)}"></label>
  <div class="row2"><label class="fld">${LG('작곡가', 'Composer', '作曲者')}<input class="inp" id="nComp" placeholder="${esc(LG('(선택) 예: 이빈 작곡', '(optional)', '(任意)'))}" value="${esc(v.comp)}"></label><label class="fld">${LG('작사가', 'Lyricist', '作詞者')}<input class="inp" id="nLyr" placeholder="${esc(LG('(선택) 예: 이빈 작사', '(optional)', '(任意)'))}" value="${esc(v.lyr)}"></label></div>
  <div class="row2"><label class="fld">${LG('아티스트', 'Artist', 'アーティスト')}<input class="inp" id="nArtist" placeholder="${esc(LG('(선택) 예: 소리엘', '(optional)', '(任意)'))}" value="${esc(v.artist)}"></label><label class="fld">${LG('찬송가', 'Hymn', '賛美歌')}<input class="inp" id="nHymn" placeholder="${esc(LG('(선택) 예: 새찬송가 23장', '(optional) e.g. Hymn 23', '(任意) 例: 聖歌 23番'))}" value="${esc(v.hymn)}"></label></div>
  <p class="muted small" style="margin:-4px 0 6px">${LG('네 칸 모두 악보 오른쪽 위에 위에서부터 차례로 적혀요', 'All four are printed at the top right, in this order', '4つとも楽譜の右上に上から順に表示されます')}</p>
  <div class="row3"><label class="fld">박자<span class="tsig"><input class="inp" id="nNum" type="number" min="1" max="16" value="${v.num}"> / <select class="inp" id="nDen">${[2, 4, 8, 16].map(d => `<option${d === v.den ? ' selected' : ''}>${d}</option>`).join('')}</select></span></label>
  <label class="fld">한 줄 마디 수<input class="inp" id="nMpl" type="number" min="1" max="12" value="${v.mpl}"></label>
  ${edit ? `<div class="fld"><span>줄 수</span><span class="muted small" style="padding-top:8px">${v.lines}줄 · ${s0.measures.length}마디 (늘리고 줄이기는 F7 마디 편집)</span></div>` : `<label class="fld">줄 수<input class="inp" id="nLines" type="number" min="1" max="60" value="${v.lines}"></label>`}</div>
  <div class="chips ts-row">${['4/4', '3/4', '6/8', '2/4', '12/8', '2/2'].map(t => `<button class="chip${t === v.num + '/' + v.den ? ' on' : ''}" data-ts="${t}">${t}</button>`).join('')}
    <label class="swing-chip" title="8분음표 둘을 &quot;한 박 + 반 박&quot;(셋잇단)처럼 연주해요"><input type="checkbox" id="nSwing"${v.swing ? ' checked' : ''}><svg width="66" height="24" viewBox="0 3 76 28">${svgSwing(2, 25)}</svg><b>스윙</b></label></div>
  ${nameField}
  ${type === 'grand' || ens ? '' : clefChooser(type, v.clef)}
  <div class="row4">
  <label class="fld">${anyTr ? LG('조표 <span class="muted small">(실제 소리 · C 악기)</span>', 'Key <span class="muted small">(concert)</span>', '調号 <span class="muted small">(実音)</span>') : edit ? '조표 <span class="muted small">(음 높이는 그대로)</span>' : '조표'}<select class="inp" id="nKey">${keyOptions(v.key)}</select></label>
  <label class="fld">템포 (♩=)<input class="inp" id="nTempo" type="number" min="10" max="400" value="${v.tempo}" placeholder="미정"></label>
  <label class="fld">가사 줄 수<select class="inp" id="nLL">${Array.from({ length: Math.max(MAX_VERSES, v.ll) }, (_, k) => k + 1).map(n =>`<option value="${n}"${n === v.ll ? ' selected' : ''}>${n}줄</option>`).join('')}</select></label></div>
  ${anyTr ? `<div class="fld">${LG('악기마다 적히는 조표', 'Key signature of each part', 'パートごとの調号')}</div><div class="ens-sum" id="nKeyPrev">${ensKeyPreview(parts, v.key)}</div>` : ''}
  ${kShift ? `<p class="muted small">${LG('조옮김만 바꿔서 악보에 적힌 음·조표는 그대로 두고, 곡(소리) 조를 그에 맞게 바꿨어요.', 'Only the transposition changed, so the written notes and key signatures stay and the concert key was adjusted.', '移調だけ変えたので、書かれた音と調号はそのままにして実音の調を合わせました。')}</p>` : ''}
  ${tempoTermField('nTerm', v.term)}
  ${loss ? `<p class="warn">이 종류에는 없는 줄의 음표 ${loss}개가 사라져요. 남기려면 먼저 저장하세요.</p>` : ''}
  ${!startup && !edit ? '<p class="warn">지금 악보 대신 새 악보를 열어요. 남기려면 먼저 저장하세요.</p>' : ''}
  ${edit ? '<p class="muted small">조와 음표를 함께 옮기려면 위 "조옮김"을 써요. 음자리표를 바꾸면 음 높이는 그대로, 그리는 자리만 바뀌어요.</p>' : '<p class="muted">처음이라면 <a href="#" id="nHelp">사진과 함께 보는 사용법 ↗</a></p>'}
  <div class="modal-btns">${btns}</div>`, md => {
    $$('.chip[data-ts]', md).forEach(c => c.addEventListener('click', () => { const [a, b] = c.dataset.ts.split('/'); $('#nNum', md).value = a; $('#nDen', md).value = b; $$('.chip[data-ts]', md).forEach(x => x.classList.toggle('on', x === c)); }));
    const help = $('#nHelp', md); if (help) help.addEventListener('click', e => { e.preventDefault(); closeModal(); helpDialog(); });
    wireTempoTerm(md, '#nTempo', '#nTerm');
    const kp = $('#nKeyPrev', md); if (kp) $('#nKey', md).addEventListener('change', () => { kp.innerHTML = ensKeyPreview(parts, +$('#nKey', md).value); });
    // 음자리표 고르기
    let clefBase = isCClef(v.clef) ? 'c' : v.clef, cLine = isCClef(v.clef) ? cLineOf(v.clef) : 3;
    $$('[data-clef]', md).forEach(b => b.addEventListener('click', () => {
      clefBase = b.dataset.clef;
      $$('[data-clef]', md).forEach(x => x.classList.toggle('on', x === b));
      const row = $('.cline-row', md); if (row) row.hidden = clefBase !== 'c';
    }));
    $$('[data-cline]', md).forEach(b => b.addEventListener('click', () => { cLine = +b.dataset.cline; $$('[data-cline]', md).forEach(x => x.classList.toggle('on', x === b)); }));
    $('#nBack', md).addEventListener('click', () => ens ? ensembleDialog(startup, edit, parts) : scoreTypeDialog(startup, edit));
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const clef = type === 'grand' ? 'treble' : ens ? ensembleStaves(parts)[0].clef : (clefBase === 'c' ? 'c' + cLine : clefBase);
      const inst = $('#nInst', md) ? $('#nInst', md).value.trim() : '';
      const vals = { title: $('#nTitle', md).value.trim(), composer: $('#nComp', md).value.trim(), lyricist: $('#nLyr', md).value.trim(), artist: $('#nArtist', md).value.trim(), hymn: $('#nHymn', md).value.trim(), num: +$('#nNum', md).value || 4, den: +$('#nDen', md).value, mpl: Math.max(1, +$('#nMpl', md).value || 4), key: +$('#nKey', md).value, tempo: tempoInput($('#nTempo', md).value), tempoText: $('#nTerm', md).value.trim(), swing: $('#nSwing', md).checked, lyricLines: +$('#nLL', md).value };
      if (edit) { delete S().preset; applyScoreEdit(type, vals, clef, inst, parts); closeModal(); return; }
      stopPlay();
      App.s = newScore(Object.assign({ type, instName: inst, clef, parts, lines: Math.max(1, +$('#nLines', md).value || 4) }, vals));
      if (type !== 'grand' && !ens) { App.s.staves[0].clef = clef; App.s.clef = clef; }
      App.s.vspace = vsNewFor(App.s);   // 마디 폭: 이 종류 기본값 (모든 쪽 같은 간격)
      History.clear(); App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.staff = 0; App.head = null; App.libId = null;
      if (Native()) Native().set_title(App.s.title);
      leaveBlank(); closeModal(); buildSubbar(); changed();
    });
  }, '', startup);
}
/* ---------- 찬송가 ----------
 * 찬송가 전용 새 악보 · 곡 정보 창: 큰보표(기본) · 높은음자리표 · 낮은음자리표 중에서
 * 빠르기말(한글) · 찬송가 몇 장 · 자주 쓰는 박자 칸 + 직접 정하는 박자 · 조표 · 한 줄 마디 수 · 줄 수 · 가사 줄 수(기본 4절)
 * 악보에는 s.preset = 'hymn' 으로 남아서 곡 정보를 열면 이 창으로 와요 */
const HYMN_TEMPI = [['아주 느리게', 'Very slowly', 'とても遅く', 50], ['느리게', 'Slowly', '遅く', 63], ['조금 느리게', 'Rather slowly', 'やや遅く', 76], ['보통 빠르게', 'Moderately', '中くらいの速さで', 92], ['조금 빠르게', 'Rather fast', 'やや速く', 108], ['빠르게', 'Fast', '速く', 120]];
// 2분의 2 → 8분의 12 (아래 숫자 작은 것부터, 같으면 위 숫자 작은 것부터)
const HYMN_TIMES = ['2/2', '3/2', '2/4', '3/4', '4/4', '6/4', '6/8', '9/8', '12/8'];
/** "찬송가 126장" · "새찬송가 23" · "126" → 126 (없으면 '') */
function hymnNo(t) { const m = String(t || '').match(/(\d+)/); return m ? m[1] : ''; }
function hymnDialog(startup, edit) {
  const s0 = edit ? S() : null, cur = edit ? curType(s0) : null;
  // 예전 악보는 작곡가 칸에 "찬송가 126"이라고 적어 둔 것도 있어요 → 장 칸으로 옮겨요
  const compIsHymn = s0 && !s0.hymn && /^\s*(새)?찬송가\s*\d+/.test(s0.composer || '');
  const v = edit ? {
    title: s0.title || '', no: hymnNo(s0.hymn || (compIsHymn ? s0.composer : '')), term: s0.tempoText || '', tempo: s0.tempo || '',
    num: s0.time.num, den: s0.time.den, key: s0.key, mpl: s0.lines[0] || 4, ll: s0.lyricLines || 4,
    staff: cur === 'single' ? (staffClef(s0, 0) === 'bass' ? 'bass' : 'treble') : 'grand'
  } : { title: '', no: '', term: '보통 빠르게', tempo: 92, num: 4, den: 4, key: 0, mpl: 4, lines: 4, ll: 4, staff: 'grand' };
  const staffType = st => st === 'grand' ? 'grand' : 'single';
  const lossOf = st => edit && staffType(st) !== cur ? typeLoss(s0, staffType(st)) : 0;
  const tsBox = t => { const [a, b] = t.split('/'); return `<button type="button" class="ts-box${t === v.num + '/' + v.den ? ' on' : ''}" data-hts="${t}" title="${esc(LG(`${b}분의 ${a}박자`, `${a}/${b} time`, `${b}分の${a}拍子`))}"><b>${a}</b><i></i><b>${b}</b></button>`; };
  const custom = !HYMN_TIMES.includes(v.num + '/' + v.den);
  modal(`<h2>${edit ? LG('곡 정보', 'Score info', '曲情報') : LG('새 악보', 'New score', '新しい楽譜')} <span class="type-tag">${LG('찬송가', 'Hymn', '賛美歌')}</span></h2>
  <label class="fld">${LG('제목', 'Title', 'タイトル')}<input class="inp" id="hTitle" placeholder="${esc(LG('예: 달고 오묘한 그 말씀', 'e.g. Wonderful Words of Life', '例: 命のみことば'))}" value="${esc(v.title)}"></label>
  <div class="row2 hymn-top">
    <div class="fld">${LG('빠르기말', 'Tempo', '速度')} <span class="muted small">${LG('악보 왼쪽 위', 'top left', '左上')}</span>
      <div class="chips h-tempi">${HYMN_TEMPI.map(t => `<button type="button" class="chip${v.term === t[0] ? ' on' : ''}" data-hterm="${t[0]}" data-bpm="${t[3]}">${LG(t[0], t[1], t[2])}</button>`).join('')}</div>
      <div class="h-term-row"><input class="inp" id="hTerm" value="${esc(v.term)}" placeholder="${esc(LG('직접 쓰기 (비우면 안 적어요)', 'Type your own (blank = none)', '直接入力 (空欄 = なし)'))}"><span class="muted small">♩=</span><input class="inp" id="hTempo" type="number" min="10" max="400" value="${v.tempo}" placeholder="${esc(LG('미정', '—', '未定'))}" title="${esc(LG('재생 빠르기 (비우면 악보에 숫자를 안 적어요)', 'Playback tempo (blank = not printed)', '再生テンポ (空欄 = 表示しない)'))}"></div>
    </div>
    <label class="fld">${LG('찬송가', 'Hymn', '賛美歌')} <span class="muted small">${LG('악보 오른쪽 위', 'top right', '右上')}</span>
      <span class="hymn-no">${LG('찬송가', 'Hymn', '賛美歌')} <input class="inp" id="hNo" inputmode="numeric" value="${esc(v.no)}" placeholder="200"> ${LG('장', '', '番')}</span></label>
  </div>
  <div class="fld">${LG('박자', 'Time signature', '拍子')}</div>
  <div class="ts-grid">${HYMN_TIMES.map(tsBox).join('')}<button type="button" class="ts-box ts-custom${custom ? ' on' : ''}" data-hts="custom"><span>${LG('직접', 'Custom', '指定')}</span></button></div>
  <div class="ts-own"${custom ? '' : ' hidden'}><span class="tsig"><input class="inp" id="hNum" type="number" min="1" max="16" value="${v.num}"> / <select class="inp" id="hDen">${[2, 4, 8, 16].map(d => `<option${d === v.den ? ' selected' : ''}>${d}</option>`).join('')}</select></span><span class="muted small">${LG('예: 5/4 · 7/8', 'e.g. 5/4 · 7/8', '例: 5/4 · 7/8')}</span></div>
  <div class="row4">
    <label class="fld">${LG('조표', 'Key', '調号')}<select class="inp" id="hKey">${keyOptions(v.key)}</select></label>
    <label class="fld">${LG('한 줄 마디 수', 'Measures per line', '1段の小節数')}<input class="inp" id="hMpl" type="number" min="1" max="12" value="${v.mpl}"></label>
    ${edit ? `<div class="fld"><span>${LG('줄 수', 'Lines', '段数')}</span><span class="muted small" style="padding-top:8px">${s0.lines.length}${LG('줄', '', '段')} · ${s0.measures.length}${LG('마디', ' meas.', '小節')}</span></div>` : `<label class="fld">${LG('줄 수', 'Lines', '段数')}<input class="inp" id="hLines" type="number" min="1" max="60" value="${v.lines}"></label>`}
    <label class="fld">${LG('가사 줄 수', 'Verses', '歌詞の段数')}<select class="inp" id="hLL">${Array.from({ length: Math.max(MAX_VERSES, v.ll) }, (_, k) => k + 1).map(n => `<option value="${n}"${n === v.ll ? ' selected' : ''}>${n}${LG('절', '', '番')}</option>`).join('')}</select></label>
  </div>
  <p class="muted small">${LG('엄청 긴 곡이 아니면 크기·간격·한 줄 마디 수를 알아서 맞춰 A4 한 장에 그려요.', 'Unless the song is very long, size, spacing and measures per line are adjusted to fit one A4 page.', 'とても長い曲でなければ、大きさ・間隔・1段の小節数を自動で合わせてA4 1ページに収めます。')}</p>
  <p class="warn" id="hLoss" hidden></p>
  ${!startup && !edit ? `<p class="warn">${LG('지금 악보 대신 새 악보를 열어요. 남기려면 먼저 저장하세요.', 'This replaces the current score. Save it first to keep it.', '今の楽譜の代わりに新しい楽譜を開きます。残すには先に保存してください。')}</p>` : ''}
  <div class="modal-btns"><button class="btn" id="hBack">← ${LG('종류 다시 고르기', 'Choose type again', '種類を選び直す')}</button><span class="grow"></span>${startup ? '' : `<button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button>`}<button class="btn primary" data-ok>${edit ? LG('저장', 'Save', '保存') : LG('악보 만들기', 'Create score', '楽譜を作る')}</button></div>`, md => {
    // 악보(큰보표 · 높은음 · 낮은음)는 새 찬송가 = 큰보표 · 곡 정보 = 지금 그대로 (바꾸려면 종류에서 오선·큰보표)
    const staff = v.staff;
    let ts = custom ? 'custom' : v.num + '/' + v.den;
    const showLoss = () => { const l = lossOf(staff), w = $('#hLoss', md); w.hidden = !l; w.textContent = l ? LG(`바꾸면 없어지는 줄의 음표 ${l}개가 사라져요.`, `${l} notes on the removed staff will be lost.`, `なくなる譜表の音符 ${l}個が消えます。`) : ''; };
    $$('[data-hts]', md).forEach(b => b.addEventListener('click', () => {
      ts = b.dataset.hts;
      $$('[data-hts]', md).forEach(x => x.classList.toggle('on', x === b));
      $('.ts-own', md).hidden = ts !== 'custom';
      if (ts !== 'custom') { const [a, d] = ts.split('/'); $('#hNum', md).value = a; $('#hDen', md).value = d; }
    }));
    // 빠르기말 칸: 누르면 글자와 재생 빠르기(♩=)를 같이 채워요 · 직접 써도 돼요
    $$('[data-hterm]', md).forEach(b => b.addEventListener('click', () => {
      $('#hTerm', md).value = b.dataset.hterm; $('#hTempo', md).value = b.dataset.bpm;
      $$('[data-hterm]', md).forEach(x => x.classList.toggle('on', x === b));
    }));
    $('#hTerm', md).addEventListener('input', e => $$('[data-hterm]', md).forEach(x => x.classList.toggle('on', x.dataset.hterm === e.target.value.trim())));
    $('#hBack', md).addEventListener('click', () => scoreTypeDialog(startup, edit));
    showLoss();
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const type = staffType(staff), clef = staff === 'bass' ? 'bass' : 'treble';
      const no = $('#hNo', md).value.trim();
      const vals = {
        title: $('#hTitle', md).value.trim(),
        composer: edit ? (compIsHymn ? '' : s0.composer) : '', lyricist: edit ? s0.lyricist : '', artist: edit ? (s0.artist || '') : '',
        hymn: !no ? '' : /^\d+$/.test(no) ? `찬송가 ${no}장` : no,
        num: Math.max(1, Math.min(16, +$('#hNum', md).value || 4)), den: +$('#hDen', md).value || 4,
        mpl: Math.max(1, +$('#hMpl', md).value || 4), key: +$('#hKey', md).value,
        tempo: tempoInput($('#hTempo', md).value), tempoText: $('#hTerm', md).value.trim(), swing: edit ? !!s0.swing : false, lyricLines: +$('#hLL', md).value
      };
      if (edit) { applyScoreEdit(type, vals, clef, '', null); S().preset = 'hymn'; vsSyncKind(S()); render(); closeModal(); return; }
      stopPlay();
      App.s = newScore(Object.assign({ type, clef, lines: Math.max(1, +$('#hLines', md).value || 4) }, vals));
      App.s.preset = 'hymn';
      if (type !== 'grand') { App.s.staves[0].clef = clef; App.s.clef = clef; }
      App.s.vspace = vsNewFor(App.s);   // 마디 폭: 찬송가 기본값
      History.clear(); App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.staff = 0; App.head = null; App.libId = null;
      if (Native()) Native().set_title(App.s.title);
      leaveBlank(); closeModal(); buildSubbar(); changed();
    });
  }, 'hymn-modal', startup);
}
/** 곡 정보 저장 (종류 바꾸기 포함) */
function applyScoreEdit(type, vals, clef, inst, parts) {
  const s = S(), cur = curType(s);
  const kShift = type === 'ensemble' ? ensKeyShift(s, parts) : 0;
  const oldTr = (s.staves || []).map((_, si) => staffTr(s, si));
  commit(() => {
    if (type === 'ensemble') {
      const st = SCORE_TYPES.ensemble.staves({ parts });
      if (cur !== 'ensemble' || st.length !== staffCount(s)) convertType(s, 'ensemble', st);
      else { s.type = 'ensemble'; s.staves = st; s.clef = st[0].clef; }   // 같은 수: 이름·음자리표만 (음표 그대로)
      // 조옮김을 바꾼 줄: "음표도 옮기기"면 소리 높이가 그대로 남게 적힌 음을 옮겨요 (B♭ 로 바꾸면 2도 위로)
      if (parts.some(p => p.keepSound)) s.staves.forEach((_, si) => { const d = (oldTr[si] || 0) - staffTr(s, si); if (d) transposeStaff(si, d); });
      // 조옮김만 바꾼 경우 (모든 줄 똑같이): 적힌 조표가 그대로 남게 중간 조 바꿈도 같이 옮겨요 (곡 조는 아래 vals.key 에 이미 반영)
      if (kShift) s.measures.forEach(m => { if (m.key !== null && m.key !== undefined) m.key = shiftKey(m.key, kShift); });
    } else if (type !== cur) {
      const st = SCORE_TYPES[type].staves({ clef: type === 'grand' ? 'treble' : clef, instName: inst });
      convertType(s, type, st);
    } else if (type !== 'grand') {
      s.staves[0].clef = clef; s.clef = clef;
      if (type === 'voicePiano' || type === 'instPiano') s.staves[0].name = inst || s.staves[0].name;
    }
    s.title = vals.title; s.composer = vals.composer; s.lyricist = vals.lyricist; s.artist = vals.artist; s.hymn = vals.hymn;
    s.time = { num: vals.num, den: vals.den }; s.key = vals.key;
    s.tempo = vals.tempo; s.tempoText = vals.tempoText; s.swing = !!vals.swing; s.lyricLines = vals.lyricLines;
    // 한 줄 마디 수를 바꾸면 줄을 다시 나눠요
    if (vals.mpl !== (s.lines[0] || 4) || s.lines.some(c => c !== vals.mpl)) {
      if (vals.mpl !== (s.lines[0] || 4)) { const total = s.measures.length; s.lines = []; for (let k = 0; k < total; k += vals.mpl) s.lines.push(Math.min(vals.mpl, total - k)); }
    }
  });
  vsSyncKind(s);   // 마디 폭: 종류가 바뀌면 그 종류 기본값
  if (App.verse >= s.lyricLines) App.verse = 0;
  App.staff = 0; App.sel = []; App.head = null;
  if (Native()) Native().set_title(s.title);
  buildSubbar(); render();
  toast(type !== cur ? `${SCORE_TYPES[type].label}(으)로 바꿨어요` : '곡 정보를 저장했어요');
}
/** 곡 정보 = 처음 창(악보 종류)부터 */
function infoDialog() { scoreTypeDialog(false, true); }
/** 곡 하나를 조 nk 로 (dir = near/up/down) · S() 가 그 곡이어야 해요 */
function transposeSong(s, nk, dir) {
  const iv = keyInterval(s.key, nk, dir), delta = nk - s.key;
  transposeMeasures(0, s.measures.length, iv.semis, iv.d);
  s.key = nk;
  s.measures.forEach(m => { if (m.key !== null && m.key !== undefined) { let k = m.key + delta; while (k > 7) k -= 12; while (k < -7) k += 12; m.key = k; } });
  respellTrStaves(s, 0, s.measures.length);
}
/** 조옮김 악기 줄(B♭ 악기 등): 적는 조표가 딴이름한조로 넘어가면(G♯장조 → A♭장조) 음 이름도 그 조표에 맞게
 *  (안 그러면 ♭4개 조표에 ♯ 음이 줄줄이 붙어 임시표 투성이) · 조표에 더 잘 맞는 이름이 있을 때만 바꿔요 */
function respellTrStaves(s, from, to) {
  const ctxs = computeContexts(s);
  for (let si = 0; si < staffCount(s); si++) {
    if (!trKeyOff(staffTr(s, si))) continue;
    for (let i = from; i < to; i++) {
      const wk = ctxKey(ctxs[i], si);
      const cost = q => Math.abs(q.a - keyAlter(wk, mod(q.d, 7)));
      const fit = p => {
        let best = p, bc = cost(p);
        [-1, 1].forEach(k => { const d = p.d + k, a = pitchMidi(p) - pitchMidi({ d, a: 0 }); if (Math.abs(a) <= 2 && cost({ d, a }) < bc) { best = Object.assign({}, p, { d, a }); bc = cost(best); } });
        return best;
      };
      const m = s.measures[i];
      SNr(m, si).concat(OVr(m, si)).forEach(n => { if (!n.p) return; n.p = fit(n.p); if (n.ps) n.ps = n.ps.map(fit); if (n.gr) n.gr = n.gr.map(fit); });
    }
  }
}
function transposeDialog() {
  const s = S(), bk = curBook();
  modal(`<h2>조옮김 (곡 전체)</h2>${bookTargetHtml(bk ? LG(`악보집의 모든 곡(${bk.songs.length}곡)을 같은 만큼 옮기기`, `Move all ${bk.songs.length} songs by the same interval`, `楽譜集の全${bk.songs.length}曲を同じだけ移調`) : '')}
  <p class="muted">음표 · 코드 · 조표를 함께 옮겨요. 지금 조: <b>${KEY_NAMES[s.key]}</b></p>
  <div class="row2"><label class="fld">새 조<select class="inp" id="tKey">${keyOptions(s.key)}</select></label>
  <label class="fld">방향<select class="inp" id="tDir"><option value="near">가까운 쪽</option><option value="up">위로</option><option value="down">아래로</option></select></label></div>
  <p class="muted" id="tInfo"></p>
  <div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>옮기기</button></div>`, md => {
    const allOn = bookTargetWire(md, transposeDialog);
    const info = () => { const iv = keyInterval(s.key, +$('#tKey', md).value, $('#tDir', md).value); $('#tInfo', md).textContent = `반음 ${iv.semis > 0 ? '+' : ''}${iv.semis}개 옮겨요`; };
    $('#tKey', md).addEventListener('change', info); $('#tDir', md).addEventListener('change', info); info();
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const nk = +$('#tKey', md).value, dir = $('#tDir', md).value, iv = keyInterval(s.key, nk, dir);
      if (allOn()) {
        // 다른 곡: 같은 5도 수만큼 · 같은 방향으로 (반음 수가 지금 곡과 같아요)
        const delta = nk - s.key, d2 = iv.semis > 0 ? 'up' : iv.semis < 0 ? 'down' : 'near';
        bookEach(so => { if (so === s) transposeSong(so, nk, dir); else if (iv.semis) transposeSong(so, shiftKey(so.key, -delta), d2); });
        closeModal(); toast(LG(`모든 곡을 반음 ${iv.semis > 0 ? '+' : ''}${iv.semis}개 옮겼어요`, `All songs moved ${iv.semis > 0 ? '+' : ''}${iv.semis} semitones`, `全曲を半音${iv.semis > 0 ? '+' : ''}${iv.semis}移調しました`));
        return;
      }
      commit(() => transposeSong(s, nk, dir));
      closeModal(); toast(bk ? LG(`${bk.cur + 1}번째 곡을 조옮김 했어요`, `Song ${bk.cur + 1} transposed`, `${bk.cur + 1}曲目を移調しました`) : '조옮김 했어요');
    });
  });
}
function keyChangeDialog(mi) {
  const c = App.ctxs[mi];
  modal(`<h2>${mi + 1}마디부터 조 바꾸기</h2><p class="muted">지금 조: <b>${KEY_NAMES[c.key]}</b> — 마지막 후렴 키 올리기는 "음표·코드도 옮기기"를 켜세요.</p>
  <label class="fld">새 조<select class="inp" id="kKey">${keyOptions(c.key)}</select></label>
  <label class="chk"><input type="checkbox" id="kMove" checked> 음표·코드도 옮기기 (다음 조 바뀜 전까지)</label>
  <label class="fld">방향<select class="inp" id="kDir"><option value="near">가까운 쪽</option><option value="up">위로</option><option value="down">아래로</option></select></label>
  <div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>바꾸기</button></div>`, md => {
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const nk = +$('#kKey', md).value;
      commit(() => {
        const s = S();
        let end = s.measures.findIndex((m, k) => k > mi && m.key !== null && m.key !== undefined);
        if (end < 0) end = s.measures.length;
        if ($('#kMove', md).checked) { const iv = keyInterval(c.key, nk, $('#kDir', md).value); transposeMeasures(mi, end, iv.semis, iv.d); }
        if (mi === 0) s.key = nk; else s.measures[mi].key = nk;
        if ($('#kMove', md).checked) respellTrStaves(s, mi, end);
      });
      closeModal();
    });
  });
}
function timeChangeDialog(mi) {
  const c = App.ctxs[mi];
  modal(`<h2>${mi + 1}마디부터 박자 바꾸기</h2>
  <label class="fld">박자<span class="tsig"><input class="inp" id="cNum" type="number" min="1" max="16" value="${c.num}"> / <select class="inp" id="cDen">${[2, 4, 8, 16].map(d => `<option${d === c.den ? ' selected' : ''}>${d}</option>`).join('')}</select></span></label>
  <div class="chips">${['4/4', '3/4', '6/8', '2/4', '12/8', '2/2'].map(t => `<button class="chip" data-ts="${t}">${t}</button>`).join('')}</div>
  <div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>바꾸기</button></div>`, md => {
    $$('.chip', md).forEach(ch => ch.addEventListener('click', () => { const [a, b] = ch.dataset.ts.split('/'); $('#cNum', md).value = a; $('#cDen', md).value = b; }));
    md.querySelector('[data-ok]').addEventListener('click', () => {
      const t = { num: +$('#cNum', md).value || 4, den: +$('#cDen', md).value };
      commit(() => { if (mi === 0) S().time = t; else S().measures[mi].time = t; });
      closeModal();
    });
  });
}
/** 화면 언어 적용 (설정의 언어) — 글자는 i18n.js 가 바꾸고, 다시 그려야 하는 것(계이름·상태줄·아래 막대)은 다시 그려요 */
function applyLang() {
  I18N.set(App.settings.lang || 'ko');
  if (!App.blank) { buildSubbar(); render(); } else updateStatus();
  if (Home.on) Home.draw();
}
/* ---------- 화면 (다크 모드 · 종이 · 투명도) ---------- */
const PAPER_RGB = { white: [255, 255, 255], cream: [250, 245, 229], dark: [52, 55, 61] };
const _darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme(st) {
  st = st || App.settings;
  const dark = st.theme === 'dark' || (st.theme === 'system' && _darkMQ && _darkMQ.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const paper = PAPER_RGB[st.paper] ? st.paper : 'white';
  const a = Math.max(0.3, Math.min(1, +st.paperAlpha || 1));
  const [r, g, b] = PAPER_RGB[paper];
  document.documentElement.style.setProperty('--paper', `rgba(${r},${g},${b},${a})`);
  document.body.classList.toggle('paper-dark', paper === 'dark');
  document.body.dataset.paper = paper;      // 처음 화면 색 (화면 모드 × 악보 종이)
  // 창 투명도: 바탕화면 프로그램(파이썬 창)에서만
  const api = Native();
  if (api && api.set_opacity) api.set_opacity(Math.max(0.5, Math.min(1, +st.winAlpha || 1)));
}
if (_darkMQ) _darkMQ.addEventListener('change', () => { if (App.settings.theme === 'system') applyTheme(); });

function settingsDialog(tab) {
  const st = App.settings;
  const before = { theme: st.theme, paper: st.paper, paperAlpha: st.paperAlpha, winAlpha: st.winAlpha, lang: st.lang || 'ko' };
  const winPct = Math.round((st.winAlpha || 1) * 100);
  const opt = (name, v, label, swatch) => `<button class="opt${st[name] === v ? ' on' : ''}" data-opt="${name}" data-v="${v}">${swatch}<span>${label}</span></button>`;
  modal(`<h2>설정</h2>
  <div class="tabs"><button data-tab="screen">화면 · 언어</button><button data-tab="general">소리 · 글꼴</button><button data-tab="photo">${LG('사진 → PDF', 'Photo → PDF', '写真 → PDF')}</button><button data-tab="phone">휴대폰 앱</button>${typeof Auth !== 'undefined' && Auth.on() ? `<button data-tab="account">${LG('계정', 'Account', 'アカウント')}</button>` : ''}</div>
  <div class="tab-pane" data-pane="phone" id="phonePane"></div>
  <div class="tab-pane" data-pane="account" id="accountPane"></div>
  <div class="tab-pane" data-pane="photo">
    <p class="muted small" style="margin-top:0">${LG('악보 사진(JPG · PNG · HEIC …)을 올리면 PDF로 바꿔요 (휴대폰 · 태블릿 · PC 모두). 바꾼 PDF는 바로 <b>PDF 저장</b> · <b>계이름 넣기</b> · <b>자동 인식 → 악보로</b>에 써요.', 'Score photos (JPG · PNG · HEIC …) are turned into a PDF (phone · tablet · PC). Use it right away for <b>Save PDF</b> · <b>Add solfège</b> · <b>Recognize → score</b>.', '楽譜の写真(JPG · PNG · HEIC …)をPDFに変換します (スマホ · タブレット · PC)。変換したPDFはすぐ <b>PDF保存</b> · <b>階名を入れる</b> · <b>自動認識 → 楽譜へ</b> に使えます。')}</p>
    ${photoPdfOptsHtml()}
    <button class="btn" id="sPhotoGo" style="margin-top:4px">${LG('사진 골라서 PDF 만들기…', 'Choose photos and make a PDF…', '写真を選んでPDFを作る…')}</button>
  </div>
  <div class="tab-pane" data-pane="general">
    <label class="chk"><input type="checkbox" id="sAcc"${st.chordAccomp ? ' checked' : ''}> 코드 반주 — 재생할 때 코드 이름으로 화음·베이스도 울려요</label>
    <div class="row2"><label class="fld">음색<select class="inp" id="sTim"><option value="piano">피아노</option><option value="organ">오르간</option><option value="sine">부드러운 소리</option></select></label>
    <label class="fld">소리 크기<input type="range" id="sVol" min="0" max="1" step=".05" value="${st.volume}"></label></div>
    <div class="fld">악보 글꼴 (제목·코드·가사)<input type="hidden" id="sFont">
      <div class="font-grid">${SCORE_FONTS.map(f => `<button type="button" class="font-card" data-font="${f.id}" style="font-family:${scoreFontCss(f.id).replace(/'/g, '&quot;')}"><b>${f.name}</b><span data-notr>주 하나님 지으신 모든 세계 · C G7 Am</span></button>`).join('')}</div></div>
  </div>
  <div class="tab-pane" data-pane="screen">
    <div class="fld">언어 · Language · 言語</div>
    <div class="opt-row lang-row">${LANGS.map(([k, nm]) => `<button class="opt${(st.lang || 'ko') === k ? ' on' : ''}" data-opt="lang" data-v="${k}" data-notr><span class="swatch lang-sw">${{ ko: '가', en: 'A', ja: 'あ' }[k]}</span><span>${nm}</span></button>`).join('')}</div>
    <p class="muted small" style="margin-top:-4px">언어를 바꾸면 화면 글자가 바로 바뀌어요. 악보에 쓴 제목·가사는 그대로예요. 계이름 글자는 언어에 맞춰 적어요 (도레미 · Do Re Mi · ドレミ).</p>
    <div class="fld">화면 모드</div>
    <div class="opt-row">
      ${opt('theme', 'light', '밝게', '<span class="swatch" style="background:#e7ebf1;color:#1f2937">☀</span>')}
      ${opt('theme', 'dark', '어둡게 (다크 모드)', '<span class="swatch" style="background:#2e3136;color:#eceef2">☾</span>')}
      ${opt('theme', 'system', '윈도우 설정 따라', '<span class="swatch" style="background:linear-gradient(90deg,#e7ebf1 50%,#2e3136 50%);color:#888">◐</span>')}
    </div>
    <div class="fld">악보 종이</div>
    <div class="opt-row">
      ${opt('paper', 'white', '흰 종이', '<span class="swatch" style="background:#fff;color:#111">♩♪</span>')}
      ${opt('paper', 'cream', '미색 종이 (눈 편함)', '<span class="swatch" style="background:#faf5e5;color:#111">♩♪</span>')}
      ${opt('paper', 'dark', '어두운 종이 (밝은 음표)', '<span class="swatch" style="background:#34373d;color:#eceef2">♩♪</span>')}
    </div>
    <div class="fld">종이 투명도 <span class="muted small">낮출수록 종이가 배경에 비쳐 덜 눈부셔요 · 음표·글씨는 그대로 진해요</span></div>
    <div class="range-row"><span class="muted small">흐리게</span><input type="range" id="sAlpha" min="30" max="100" step="5" value="${Math.round((st.paperAlpha || 1) * 100)}"><span class="muted small">선명하게</span><output id="sAlphaOut">${Math.round((st.paperAlpha || 1) * 100)}%</output></div>
    <div class="fld">화면(창) 투명도 <span class="muted small">프로그램 창 전체가 뒤 화면에 살짝 비쳐 보여요${Native() ? '' : ' · 바탕화면 프로그램에서만 적용돼요'}</span></div>
    <div class="range-row"><span class="muted small">투명하게</span><input type="range" id="sWin" min="50" max="100" step="5" value="${winPct}"${Native() ? '' : ' disabled'}><span class="muted small">불투명하게</span><output id="sWinOut">${winPct}%</output></div>
    <p class="muted small">인쇄·PDF는 항상 흰 종이로 나와요.</p>
  </div>
  <div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>저장</button></div>`, md => {
    $('#sTim', md).value = st.timbre;
    const pickFont = id => { $('#sFont', md).value = id; $$('[data-font]', md).forEach(c => c.classList.toggle('on', c.dataset.font === id)); };
    pickFont(SCORE_FONTS.some(f => f.id === st.scoreFont) ? st.scoreFont : 'main');
    $$('[data-font]', md).forEach(c => c.addEventListener('click', () => pickFont(c.dataset.font)));
    const show = name => { $$('[data-tab]', md).forEach(b => b.classList.toggle('on', b.dataset.tab === name)); $$('[data-pane]', md).forEach(p => p.hidden = p.dataset.pane !== name); if (name === 'phone') phonePane($('#phonePane', md)); if (name === 'account') Auth.pane($('#accountPane', md)); };
    $$('[data-tab]', md).forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    show(tab || 'screen');
    bindPhotoPdfOpts(md);              // 사진 → PDF: 고르면 바로 저장돼요 (취소와 상관없이)
    $('#sPhotoGo', md).addEventListener('click', () => { md.querySelector('[data-ok]').click(); photoPdfDialog(); });
    // 고르면 바로 미리 보기
    $$('[data-opt]', md).forEach(b => b.addEventListener('click', () => {
      st[b.dataset.opt] = b.dataset.v;
      $$(`[data-opt="${b.dataset.opt}"]`, md).forEach(x => x.classList.toggle('on', x === b));
      if (b.dataset.opt === 'lang') applyLang(); else applyTheme();
    }));
    $('#sAlpha', md).addEventListener('input', e => { st.paperAlpha = +e.target.value / 100; $('#sAlphaOut', md).textContent = e.target.value + '%'; applyTheme(); });
    $('#sWin', md).addEventListener('input', e => { st.winAlpha = +e.target.value / 100; $('#sWinOut', md).textContent = e.target.value + '%'; applyTheme(); });
    App.onModalClose = () => { const langCh = st.lang !== before.lang; Object.assign(st, before); applyTheme(); if (langCh) applyLang(); };   // 취소하면 되돌리기
    md.querySelector('[data-ok]').addEventListener('click', () => {
      App.onModalClose = null;
      st.chordAccomp = $('#sAcc', md).checked; st.timbre = $('#sTim', md).value; st.volume = +$('#sVol', md).value; st.scoreFont = $('#sFont', md).value;
      saveSettings(); closeModal(); render();
      // 새 글꼴이 다 올라오면 글자 폭을 다시 재서 한 번 더 그려요
      if (document.fonts) Promise.all([document.fonts.load(`16px ${scoreFontFamily()}`, '가'), document.fonts.load(`700 16px ${scoreFontFamily()}`, '가')]).then(() => { _tw.cache.clear(); _tw.gen++; render(); }).catch(() => {});
    });
  });
}
/**
 * 설정 → 휴대폰 앱: PC 프로그램을 업데이트하면 휴대폰 앱도 자동으로 최신이 되게 (GitHub 저장소에 올리기)
 *  - 휴대폰 앱은 켤 때마다 저장소의 update.json 을 보고, 바뀐 화면 파일만 받아서 바꿔요
 *  - PC 프로그램은 켤 때 새 버전이면 자동으로 올려요 (아래 "자동으로 올리기")
 */
async function phonePane(el) {
  const api = Native();
  if (!api || !api.publish_status) {
    mobileOmrPane(el); return;     // 휴대폰(앱·웹): 밖에서 자동 인식(클라우드) · 집 PC와 연결
  }
  const st = await api.publish_status();
  const link = (url, text) => `<a href="#" data-link="${url}">${text}</a>`;
  el.innerHTML = `<div id="plBox"></div><div id="cloudBox" style="margin-top:12px"></div>
  <h3 style="margin:14px 0 4px">${LG('휴대폰 앱 자동 업데이트', 'Phone app auto-update', 'スマホアプリの自動更新')}</h3>
  <p class="muted small" style="margin-top:0">PC 프로그램을 업데이트하면 휴대폰 앱도 켤 때 자동으로 최신 버전이 돼요. 무료 GitHub 저장소 하나에 업데이트 파일을 올려 두고, 휴대폰 앱이 거기서 받아요. <b>처음 한 번만</b> 설정해요.</p>
  <ol class="pub-steps small">
    <li>${link('https://github.com/signup', 'GitHub 가입')} (이미 있으면 건너뛰기)</li>
    <li>${link('https://github.com/new', '새 저장소 만들기')} — 이름 예: <b>bflat-app</b> · <b>Public</b>(공개)로</li>
    <li>${link('https://github.com/settings/personal-access-tokens/new', '토큰 만들기')} — Repository access: <b>Only select repositories</b> → 그 저장소 · Permissions: <b>Contents → Read and write</b> → 만든 토큰을 아래에 붙여 넣기</li>
  </ol>
  <div class="row3"><label class="fld">GitHub 계정 이름<input class="inp" id="pOwner" value="${esc(st.owner)}" placeholder="예: myname" spellcheck="false"></label>
  <label class="fld">저장소 이름<input class="inp" id="pRepo" value="${esc(st.repo || 'bflat-app')}" spellcheck="false"></label>
  <label class="fld">토큰<input class="inp" id="pToken" type="password" autocomplete="off" placeholder="${st.hasToken ? '저장돼 있어요 · 바꿀 때만 입력' : 'github_pat_…'}"></label></div>
  <label class="chk"><input type="checkbox" id="pAuto"${st.auto ? ' checked' : ''}> PC 프로그램을 켤 때 새 버전이면 자동으로 올리기</label>
  <div class="row2" style="margin-top:8px"><button class="btn" id="pSave">저장 · 연결 확인</button><button class="btn primary" id="pPub">지금 올리기</button></div>
  <p class="small" id="pMsg"></p>
  <div class="pub-status small muted">
    <div>지금 PC 버전: <b data-notr>${esc(st.current)}</b>${st.published ? ` · 올린 버전: <b data-notr>${esc(st.published)}</b> <span data-notr>(${esc(st.publishedAt)})</span>` : ' · 아직 안 올렸어요'}</div>
    ${st.apk ? `<div>휴대폰 앱(APK): <b data-notr>${esc(st.apk.versionName)}</b> — 새 APK도 같이 올려요</div>` : ''}
    ${st.pages ? `<div>휴대폰에서 받는 주소 (카톡으로 보내기): <b data-notr>${esc(st.pages)}</b> <button class="btn" id="pCopy" style="min-height:0;padding:1px 8px">복사</button></div>` : ''}
    ${st.url ? `<div>휴대폰 앱이 보는 주소: <span data-notr>${esc(st.url)}/update.json</span></div>` : ''}
  </div>
  <p class="muted small">토큰은 이 PC에만, 윈도우 계정으로 암호화해서 저장해요. 설정을 마친 다음 만든 APK부터 자동 업데이트가 켜져요 (APK 만들기.bat).</p>`;
  phoneLinkBox($('#plBox', el));
  cloudPcBox($('#cloudBox', el));
  $$('[data-link]', el).forEach(a => a.addEventListener('click', e => { e.preventDefault(); api.open_url(a.dataset.link); }));
  const cp = $('#pCopy', el); if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(st.pages); cp.textContent = '✓'; } catch (e) { prompt('', st.pages); } });
  const msg = (t, bad) => { const m = $('#pMsg', el); m.textContent = t; m.style.color = bad ? '#dc2626' : ''; };
  const errText = r => ({ config: LG('계정 이름·저장소 이름·토큰을 모두 넣어 주세요', 'Fill in account, repository and token', 'アカウント名・リポジトリ名・トークンをすべて入れてください'),
    private: LG('저장소가 비공개(Private)예요 · 휴대폰 앱이 받을 수 있게 Public으로 바꿔 주세요', 'The repository is private · make it Public so the phone app can download', 'リポジトリが非公開です · Publicにしてください'),
    push: LG('토큰에 올리기 권한이 없어요 · Contents → Read and write 로 다시 만들어 주세요', 'The token cannot write · recreate it with Contents → Read and write', 'トークンに書き込み権限がありません · Contents → Read and write で作り直してください'),
    http: (r.status === 401 ? LG('토큰이 맞지 않아요', 'The token is not valid', 'トークンが正しくありません') : r.status === 404 ? LG('저장소를 찾지 못했어요 (계정 이름·저장소 이름·토큰 권한 확인)', 'Repository not found (check names and token access)', 'リポジトリが見つかりません (名前・トークンの権限を確認)') : `GitHub ${r.status}: ${r.message || ''}`),
    net: LG('인터넷에 연결할 수 없어요', 'Cannot reach the internet', 'インターネットに接続できません') + (r.message ? ` (${r.message})` : '') }[r.error] || LG('실패했어요', 'Failed', '失敗しました'));
  const save = async () => {
    msg(LG('확인하는 중…', 'Checking…', '確認中…'));
    const r = await api.publish_save($('#pOwner', el).value, $('#pRepo', el).value, 'main', $('#pToken', el).value, $('#pAuto', el).checked);
    $('#pToken', el).value = '';
    if (r.ok) msg(LG('연결됐어요 ✓', 'Connected ✓', '接続しました ✓')); else msg(errText(r), true);
    return r.ok;
  };
  $('#pSave', el).addEventListener('click', save);
  $('#pPub', el).addEventListener('click', async () => {
    if ($('#pToken', el).value || $('#pOwner', el).value !== st.owner || $('#pRepo', el).value !== st.repo) { if (!(await save())) return; }
    msg(LG('올리는 중… (처음엔 1~2분 걸려요)', 'Uploading… (the first time takes a minute or two)', 'アップロード中… (初回は1〜2分かかります)'));
    const r = await api.publish_update();
    if (r.ok) { msg(LG(`올렸어요 ✓ 버전 ${r.version} · 바뀐 파일 ${r.uploaded.length}개`, `Uploaded ✓ version ${r.version} · ${r.uploaded.length} files changed`, `アップロードしました ✓ バージョン ${r.version} · 変更 ${r.uploaded.length}ファイル`)); phonePane(el).then(() => msg(LG(`올렸어요 ✓ 버전 ${r.version}`, `Uploaded ✓ version ${r.version}`, `アップロードしました ✓ バージョン ${r.version}`))); }
    else msg(errText(r), true);
  });
}
const SHORTCUTS = [
  ['F1 음표', [['N', '쓰기 모드 켜기/끄기'], ['마디 오른쪽 위 ♩ 버튼 (쓰기 모드 끔)', '음표/쉼표 개수 고르기 — 고친 것은 두고 뒤쪽에서 늘리거나 줄임'], ['Caps Lock', '지금 마디(고른 음표·빈 마디 커서가 있는 마디)의 개수 창 열기 — ♩ 버튼과 같은 창'], ['H', '화음 탭으로 (멜로디를 다 쓴 다음에)'],['Shift + 클릭 (쓰기 모드)', '그 높이의 음을 화음으로 얹기 · 화음의 머리를 클릭하면 그 음만 고르기'], ['Alt + ↑ ↓', '큰보표·3단 악보에서 위/아래 줄로 옮기기'], ['개수 창이 떠 있을 때', '방향키 = 창 안에서 칸 옮기기 (음표/쉼표 · 숫자 · 쉼표로 채움) · Enter = 고르기 · Esc / Caps Lock = 닫기 — 개수가 정해지면 방향키는 다시 음표 이동'], ['빈 곳 클릭 (쓰기 모드 켬)', '그 높이에 음표 머리 추가'], ['음표 클릭', '고르기 (Shift = 범위, Ctrl = 하나씩 더하기)'], ['5 / 3 / ` / 1 / 2 / 4 (숫자열·넘패드)', '길이: 5=32분음표 3=16분음표 `=8분음표 1=4분음표 2=2분음표 4=온음표'], ['. / 0', '점 붙이기 / 쉼표로 바꾸기'], ['쉼표 채움 버튼 두 개', '모든 부족한 박자 = 빈 마디까지 전부 · 작업한 마디만 = 음표를 넣어 빨갛게 된 마디만'], ['T', '셋잇단 켜고 끄기'], ['↑ ↓', '오선 한 칸 (Shift = 반음, Ctrl = 옥타브)'], ['A ~ G', '음 이름으로 바로'], ['← → / Enter', '이전·다음 음표 (Ctrl = 다음 마디)'], ['Alt + ← →', '고른 음표를 옆 음표와 자리 바꾸기'], ['끌기', '빈 곳에서 = 여러 개 고르기, 고른 음표 = 다른 마디로 옮기기 (쓰기 모드에선 위아래 = 음높이)'], ['Insert', '고른 음표 뒤에 새 음표'], ['꾸밈·셈여림·글자…', '악센트·스타카토·테누토·마르카토·늘임표 · 셈여림 · 템포·표현 글자 (♩=100 → 재생 빠르기도)'], ['Delete', '지우기']]],
  ['H 화음 (멜로디 잠김)', [['← → / Enter · 클릭', '화음 넣을 자리 옮기기 — 멜로디 박마다, 넣은 화음 음의 시작·끝마다 멈춰요 (Ctrl = 다음 마디)'], ['3 / ` / 1 / 2 / 4', '그 자리에서 시작하는 화음 음 넣기 (멜로디 음 3도 아래) · 이미 있으면 길이 바꾸기 · 멜로디와 리듬이 달라도 돼요 · 마디당 16개까지'], ['.', '그 자리 화음 음에 바로 점 붙이기/떼기'], ['↑ ↓ / A ~ G', '화음 음 높이 (Shift = 반음, Ctrl = 옥타브)'], ['Insert / Shift+Insert', '그 화음 음에 한 음 더 (3도 아래 / 3도 위) · 화면의 "화음 쌓기 ＋아래 ＋위 −빼기" 단추도 같아요 · 한 자리에 6음까지'], ['넣을 때 1음~4음', '길이 단추로 새 화음 음을 넣을 때 한 번에 몇 음을 쌓을지 (3도씩 아래로)'], ['Delete', '그 자리 화음 음 지우기 (멜로디는 안 지워져요)'], ['보이는 모양', '멜로디와 같은 박·같은 길이면 한 기둥 화음 · 리듬이 다르면 멜로디 기둥은 위, 화음 기둥은 아래 · 8분음표끼리는 빔으로 이어요'], ['Alt + ↑ ↓', '위/아래 줄로'], ['Esc / H', '화음 쌓기 끝 → 음표 탭 (멜로디를 다시 고칠 수 있어요)']]],
  ['F2 악상기호', [['음표 클릭 → 단추', '스타카토·늘임표·악센트·테누토·마르카토·박자치기·꾸밈음·셋잇단·♭♮♯·셈여림·글자'], ['< · > 단추', '크레셴도·데크레셴도 (고른 음표 처음~끝) · 양 끝 ○ 끌기 = 길이 · 가운데 끌기 = 옮기기 · Delete = 지우기'], ['음표를 끌어 다른 음표에 놓기', '이음줄 만들기'], ['줄 클릭 → "붙임줄로 바꾸기" / T', '붙임줄 ↔ 이음줄 (붙임줄은 바로 옆 음끼리, 뒤 음 높이를 맞춰요)'], ['+ / S (음표 모드)', '다음 음과 붙임줄 / 이음줄']]],
  ['F3 ~ F6', [['F5 마디선', '마디선 클릭 = 도돌이·겹세로줄 · 마디 클릭 = 1·2번 괄호, D.S., Coda · 끌기·Shift+클릭 = 여러 마디에 괄호 · 아래 상태줄에 재생 순서'], ['F3 코드', '마디 위 점 클릭 → 입력 · Space / Shift+Space 또는 ◀▶ = 반 박씩 · Tab = 다음 점'], ['F4 가사', '마디 클릭 → 그 마디 가사 ([두근]처럼 묶으면 한 음에 두 글자 · _ = 건너뛰기 · 띄어쓰기 두 칸 = 빈 음 · - = 한 음) · 가사 줄(1절·2절…)은 곡 정보의 "가사 줄 수"로'], ['F6 송폼', '마디 위쪽 클릭 → Intro, Verse, Chorus …']]],
  ['F7 마디 편집', [['마디 클릭 / Shift+클릭 / 끌기', '마디 고르기'], ['고른 마디 끌기', '다른 자리로 옮기기 (음표·코드·가사 그대로)'], ['Ctrl+C / Ctrl+X / Ctrl+V', '복사 / 잘라내기 / 붙여넣기 (빈 마디면 채우기 · 아니면 뒤에 끼워 넣기)'], ['마디 우클릭 · 빈 곳 우클릭', '마디 복사 · 붙여넣기 메뉴 (모든 탭 · 음표 탭에서도 Ctrl+C/V)'], ['Delete', '고른 마디 지우기 — 그 줄만 마디가 줄어요'], ['Insert / "마디 추가하기"', '고른 마디 바로 뒤에 빈 마디'], ['"앞에·뒤에 줄 넣기"', '고른 마디가 놓인 줄 앞·뒤에 새 줄'], ['"줄 지우기"', '고른 마디가 놓인 줄 전체 지우기'], ['마디 폭 "◂ 좁게" "넓게 ▸" · [ ]', '마디를 눌러 고른 뒤 누르면 그 마디가 좁아지거나 넓어져요 (같은 줄 다른 마디가 비켜요)'], ['마디 폭 "↔ 마디선 끌기"', '켜면 마디선 위에 파란 손잡이 → 끌어서 폭 바꾸기 · 고른 마디선은 ←→ (Shift = 크게) · Esc = 끝'], ['"이 줄 원래대로" · "전체 자동"', '고른 줄 폭 되돌리기 · 박자가 다 맞는 줄을 음표 수에 맞춰 폭 나누기']]],
  ['어디서나', [['F1 ~ F7', '모드 바로 가기 (새로고침은 Ctrl+R)'], ['Tab / Shift+Tab', '다음 / 이전 모드'], ['Space', '재생 / 정지 — 초록 표시부터 · 도돌이표·괄호·D.S./D.C.·Coda·Fine을 따라가요'], ['파란 마디', '아직 작업하지 않은 빈 마디'], ['음표 누르기', '그 음을 재생 시작점으로 · ⏮ = 처음부터'], ['♬ 화음 재생 버튼', '켠 뒤 음표 누르기 = 그 박에 쌓인 화음을 한꺼번에 듣기 (편집은 안 해요)'],['Ctrl+Z / Ctrl+Y', '되돌리기 / 다시'], ['Ctrl+S / Ctrl+O / Ctrl+P', '저장 / 열기 (MusicXML도) / 인쇄·PDF'], ['내보내기', 'MusicXML · MIDI · 오디오 WAV · PDF'], ['오른쪽 클릭', '마디 넣기·지우기, 박자 바꾸기, 못갖춘마디, 조 바꾸기'], ['.mid 파일을 마디에 끌어 놓기', '놓은 마디·박부터 악보로 (16분음표 단위, 맨 위 음)'], ['Ctrl + 휠', '확대 / 축소']]]];
function shortcutsDialog() {
  modal(`<h2>단축키</h2><div class="sc">${SHORTCUTS.map(([t, rows]) => `<h3>${t}</h3><table>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`).join('')}</div><div class="modal-btns"><button class="btn primary" data-close>닫기</button></div>`, null, 'wide');
}
/** 사용법 (언어마다 따로 쓴 글) */
const HELP_HTML = {
  ko: `<h2>BFlat Studio 사용법</h2><div class="sc help">
  <h3>1. 새 악보</h3><p>왼쪽 위 <b>파일 ▾ → 새 악보</b>에서 악보 종류(오선 · 큰보표 · 피아노+노래 · 피아노+악기 · 앙상블 2~5중주)를 고르고 제목·박자·조표·줄 수를 정해요. 아직 작업 안 한 마디는 <span class="pill blue">파란색</span>으로 보여요.</p>
  <h3>2. 음표 넣기 (F1)</h3><p>마디 오른쪽 위의 작은 <b>♩</b> 버튼을 누르거나 <b>Caps Lock</b>을 누르면 음표 개수를 고를 수 있어요 (예: 4 → 솔 자리에 음표 머리 넷). 음표를 고르고 <b>↑↓</b> 또는 <b>A~G</b>로 높이를, <b>5</b>(32분음표) · <b>3</b>(16분음표) · <b>\`</b>(8분음표) · <b>1</b>(4분음표) · <b>2</b>(2분음표) · <b>4</b>(온음표)로 길이를 바꿔요. 박자가 안 맞는 마디는 <span class="pill red">빨간색</span>.</p>
  <p><b>N</b>으로 쓰기 모드를 켜면 오선 빈 곳을 클릭해 바로 음표를 그릴 수 있어요. 끌면 음높이가 바뀌어요.</p>
  <h3>줄 · 화음</h3><p>줄을 클릭하면 그 줄에 쓰고, <b>Alt+↑↓</b>로 위아래 줄을 오가요. 멜로디를 다 쓴 다음 <b>H</b>(또는 위 "화음" 탭)를 누르면 화음 탭이 열려요. 이때 멜로디는 잠기고, 음표를 고르고 길이 키를 누를 때마다 그 위에 화음이 얹혀요 (길이가 달라도 돼요 · ↑↓로 높이). <b>Esc</b>로 끝내면 다시 멜로디를 고칠 수 있어요.</p>
  <h3>3. 악상기호 (F2)</h3><p>음표를 눌러 고른 뒤 이음줄·붙임줄·스타카토·악센트·꾸밈음·셈여림·크레셴도 단추를 눌러요. 음표를 끌어 다른 음표에 놓으면 이음줄. 크레셴도는 양 끝 ○ 을 끌어 길이를 바꿔요.</p>
  <h3>4. 마디선·도돌이 (F5)</h3><p>마디선을 클릭해 도돌이표, 마디를 클릭해 1·2번 괄호와 D.S./Coda. 아래 상태줄에 실제 재생 순서가 보여요.</p>
  <h3>5. 코드 (F3) · 가사 (F4) · 송폼 (F6)</h3><p>코드: 마디 위 점을 클릭해 입력, Space로 반 박씩 이동. 가사: 마디를 클릭해 한 마디씩 입력 (한글은 한 글자 = 한 음). 송폼: 마디 위쪽 클릭.</p>
  <h3>6. 마디 편집 (F7)</h3><p>마디를 골라 복사·붙여넣기·지우기·옮기기, 줄 넣기, 마디 폭 조절.</p>
  <h3>7. 도구 ▾</h3><p>곡 정보 · 조옮김 · 계이름 · <b>악보 인식</b>(PDF · 사진 JPG/PNG · 한글 HWP 파일을 읽어 고칠 수 있는 악보로) · MIDI 넣기.</p>
  <h3>8. 저장 · 내 악보함</h3><p><b>Ctrl+S</b>로 .bflat 파일로 저장하거나, <b>파일 ▾ → 내 악보함에 저장</b>으로 프로그램 안에 모아 둬요 (작게 줄여서 보관). 내 악보함의 <b>📁 새 폴더</b>로 용도별 폴더를 만들고, 폴더를 누른 뒤 <b>＋ 악보 넣기</b>로 여러 곡을 한꺼번에 담아요 (악보 줄의 ⋯ → 폴더로 옮기기도 돼요). 폴더를 연 채 <b>＋ 이 폴더 안에 새 폴더</b>를 누르면 폴더 안에 또 폴더를 만들어요 (예: 피아노 › 듀엣 · 솔로). <b>PDF함 · 사진함</b>(처음 화면 또는 파일 ▾)은 PDF · 악보 사진을 <b>불러오기</b>로 한 번 저장해 두고 다음부터 바로 넘겨 보는 곳이에요 — 폴더 · 이름 바꾸기 · 복사 · 합치기 · 휴지통은 악보함과 똑같아요 (이 기기에만 저장). MusicXML로 내보내면 MuseScore·Sibelius에서 이어서 작업할 수 있어요. 인쇄·PDF는 Ctrl+P.</p>
  <h3>9. 설정 ⚙</h3><p>화면(어둡게·밝게) · 악보 종이 · 언어(한국어 · English · 日本語) · 소리 · 글꼴.</p></div>`,
  en: `<h2>How to use BFlat Studio</h2><div class="sc help">
  <h3>1. New score</h3><p>Open <b>File ▾ → New score</b> at the top left, choose a score type (single staff · grand staff · piano+voice · piano+instrument · ensemble of 2–5) and set the title, time, key and number of lines. Measures you have not worked on yet are <span class="pill blue">blue</span>.</p>
  <h3>2. Entering notes (F1)</h3><p>Tap the small <b>♩</b> button at the top right of a measure or press <b>Caps Lock</b> to choose how many notes it gets (e.g. 4 → four note heads on G). Select a note and use <b>↑↓</b> or <b>A–G</b> for pitch, and <b>5</b> (32nd note) · <b>3</b> (16th note) · <b>\`</b> (8th note) · <b>1</b> (quarter note) · <b>2</b> (half note) · <b>4</b> (whole note) for length. Measures with the wrong number of beats turn <span class="pill red">red</span>.</p>
  <p>Press <b>N</b> for write mode: click empty staff space to draw a note right away. Drag to change its pitch.</p>
  <h3>Staves · harmony</h3><p>Click a staff to write on it; <b>Alt+↑↓</b> moves between staves. When the melody is done press <b>H</b> (or the "Harmony" tab) — the melody is locked and every length key adds a harmony note on the selected beat (lengths may differ · ↑↓ for pitch). Press <b>Esc</b> to finish and edit the melody again.</p>
  <h3>3. Marks (F2)</h3><p>Click notes to select them, then use the slur, tie, staccato, accent, grace note, dynamics and crescendo buttons. Drag a note onto another for a slur. Drag a crescendo's end ○ to change its length.</p>
  <h3>4. Barlines · repeats (F5)</h3><p>Click a barline for repeats, click a measure for 1st/2nd endings and D.S./Coda. The status bar shows the actual playback order.</p>
  <h3>5. Chords (F3) · lyrics (F4) · form (F6)</h3><p>Chords: click a dot above a measure and type; Space moves half a beat. Lyrics: click a measure and type one measure at a time. Form: click above a measure.</p>
  <h3>6. Measures (F7)</h3><p>Select measures to copy, paste, delete or move them, insert lines and adjust widths.</p>
  <h3>7. Tools ▾</h3><p>Score info · transpose · solfège · <b>score recognition</b> (reads a PDF, a photo (JPG/PNG) or a Hangul HWP file into an editable score) · insert MIDI.</p>
  <h3>8. Saving · My scores</h3><p><b>Ctrl+S</b> saves a .bflat file; <b>File ▾ → Save to My scores</b> keeps it inside the app (stored compressed). In My scores, use <b>📁 New folder</b> to sort scores by purpose, then open the folder and press <b>＋ Add scores</b> (or ⋯ → Move to folder on a score). Inside a folder, <b>＋ New folder inside this one</b> makes a folder in a folder (e.g. Piano › Duet · Solo). <b>My PDFs · My photos</b> (home screen or File ▾) keep PDFs and score photos inside the app: add them once, then open them from the list — folders, rename, duplicate, merge and trash work the same (this device only). Export MusicXML to continue in MuseScore or Sibelius. Print / PDF is Ctrl+P.</p>
  <h3>9. Settings ⚙</h3><p>Display (dark · light) · paper · language (한국어 · English · 日本語) · sound · font.</p></div>`,
  ja: `<h2>BFlat Studioの使い方</h2><div class="sc help">
  <h3>1. 新しい楽譜</h3><p>左上の <b>ファイル ▾ → 新しい楽譜</b> で楽譜の種類(五線 · 大譜表 · ピアノ+歌 · ピアノ+楽器 · アンサンブル2〜5重奏)を選び、タイトル・拍子・調号・段数を決めます。まだ作業していない小節は <span class="pill blue">青</span> で表示されます。</p>
  <h3>2. 音符の入力 (F1)</h3><p>小節右上の小さな <b>♩</b> ボタンを押すか <b>Caps Lock</b> を押すと音符の数を選べます (例: 4 → ソの位置に符頭4つ)。音符を選んで <b>↑↓</b> または <b>A〜G</b> で高さを、<b>5</b>(32分音符) · <b>3</b>(16分音符) · <b>\`</b>(8分音符) · <b>1</b>(4分音符) · <b>2</b>(2分音符) · <b>4</b>(全音符) で長さを変えます。拍が合わない小節は <span class="pill red">赤</span> になります。</p>
  <p><b>N</b> で書き込みモードをオンにすると、五線の空白をクリックしてすぐ音符を書けます。ドラッグで音の高さが変わります。</p>
  <h3>段 · 和音</h3><p>段をクリックするとその段に書き、<b>Alt+↑↓</b> で上下の段を移動します。メロディを書き終えたら <b>H</b>(または上の「和音」タブ)を押すと和音タブが開きます。メロディはロックされ、長さキーを押すたびに選んだ拍に和音が重なります (長さが違ってもOK · ↑↓で高さ)。<b>Esc</b> で終えるとまたメロディを直せます。</p>
  <h3>3. 発想記号 (F2)</h3><p>音符をクリックして選び、スラー・タイ・スタッカート・アクセント・装飾音・強弱・クレシェンドのボタンを押します。音符をドラッグして別の音符に置くとスラー。クレシェンドは端の○をドラッグで長さを変えます。</p>
  <h3>4. 小節線・反復 (F5)</h3><p>小節線をクリックで反復記号、小節をクリックで1・2番カッコとD.S./Coda。下のステータスバーに実際の再生順が表示されます。</p>
  <h3>5. コード (F3) · 歌詞 (F4) · 構成 (F6)</h3><p>コード: 小節上の点をクリックして入力、Spaceで半拍ずつ移動。歌詞: 小節をクリックして1小節ずつ入力。構成: 小節の上をクリック。</p>
  <h3>6. 小節編集 (F7)</h3><p>小節を選んでコピー・貼り付け・削除・移動、段の挿入、小節幅の調整。</p>
  <h3>7. ツール ▾</h3><p>曲情報 · 移調 · 階名 · <b>楽譜認識</b>(PDF · 写真 JPG/PNG · ハングルHWPファイルを読み取り、編集できる楽譜に) · MIDIを入れる。</p>
  <h3>8. 保存 · マイ楽譜</h3><p><b>Ctrl+S</b> で.bflatファイルに保存、または <b>ファイル ▾ → マイ楽譜に保存</b> でアプリ内に保管します (圧縮して保存)。マイ楽譜の <b>📁 新しいフォルダ</b> で用途別に分け、フォルダを開いて <b>＋ 楽譜を入れる</b> でまとめて入れられます (楽譜の ⋯ → フォルダへ移動 でもOK)。フォルダを開いて<b>＋ このフォルダの中に新しいフォルダ</b>を押すと、フォルダの中にフォルダを作れます (例: ピアノ › 連弾 · ソロ)。<b>PDF箱 · 写真箱</b>(最初の画面 · ファイル ▾)は、PDFや楽譜の写真を一度読み込んでおき、次から一覧ですぐ開く場所です — フォルダ · 名前の変更 · 複製 · 結合 · ゴミ箱はマイ楽譜と同じです (この端末だけに保存)。MusicXMLに書き出すとMuseScore・Sibeliusで続きを作業できます。印刷・PDFは Ctrl+P。</p>
  <h3>9. 設定 ⚙</h3><p>画面(ダーク・ライト) · 紙 · 言語(한국어 · English · 日本語) · 音 · フォント。</p></div>`,
};
function helpDialog() {
  modal(`<div data-notr>${HELP_HTML[I18N.lang] || HELP_HTML.ko}</div><div class="modal-btns"><button class="btn" id="hSc">단축키 전체 보기</button><button class="btn primary" data-close>닫기</button></div>`, md => $('#hSc', md).addEventListener('click', () => { closeModal(); shortcutsDialog(); }), 'wide');
}

/* ---------- 파일 ---------- */
/** 악보 파일로 저장 → 처음 화면 "최근에 연 악보"에도 지금 내용으로 (악보함에서 연 악보면 악보함 것을 앞으로) */
function recentSaved(data, name, path) {
  if (App.libId) return LibRecent.touch(App.libId);
  PdfRecent.addScore(new File([data], name), path, docTitle()).catch(e => console.error('최근 악보를 기억하지 못했어요', e));
}
async function saveFile(saveAs) {
  const data = JSON.stringify(docOut(), null, 1);
  const name = (curBook() ? safeName({ title: docTitle() }) : safeName(S())) + '.bflat';
  const api = Native();
  if (api) {
    const b64 = await blobToB64(new Blob([data], { type: 'application/json' }));
    const res = (App.nativePath && !saveAs) ? await api.write_file(App.nativePath, b64) : await api.save_as(name, b64, 'score');
    if (res) { App.nativePath = res.path; toast(`저장했어요 — ${res.name}`); api.set_title(docTitle() || res.name); recentSaved(data, res.name, res.path); }
    return;
  }
  if (window.AndroidBridge) { await downloadBlob(new Blob([data], { type: 'application/json' }), name); return; }   // 안드로이드: 저장 위치 고르는 창
  try {
    if (window.showSaveFilePicker) {
      if (!App.fileHandle || saveAs) App.fileHandle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'BFlat Studio 악보', accept: { 'application/json': ['.bflat'] } }] });
      const w = await App.fileHandle.createWritable(); await w.write(data); await w.close();
      toast(`저장했어요 — ${App.fileHandle.name}`); recentSaved(data, App.fileHandle.name); return;
    }
  } catch (e) { if (e.name === 'AbortError') return; }
  downloadBlob(new Blob([data], { type: 'application/json' }), name);
  toast('저장했어요 (다운로드 폴더)');
}
/* ---------- 내 악보함 (프로그램 안 저장공간) ----------
 * 악보(JSON)를 gzip으로 줄여서 보관해요 (악보 하나 보통 수십 KB · 전체 200MB까지)
 * 바탕화면 프로그램: %APPDATA%\BFlat Studio\library 폴더 · 브라우저: 이 브라우저 저장공간(IndexedDB)
 */
const LIB_LIMIT = 200 * 1024 * 1024;
async function gzipText(text) { return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
async function gunzipBytes(bytes) { return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
const bytesToB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64ToBytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const Lib = {
  native() { const a = Native(); return a && a.lib_list ? a : null; },
  _db: null,
  db() {
    if (this._db) return this._db;
    this._db = new Promise((res, rej) => { const r = indexedDB.open('bflat-lib', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return this._db;
  },
  async idb(mode, fn) { const db = await this.db(); return new Promise((res, rej) => { const tx = db.transaction('items', mode); const st = tx.objectStore('items'); const r = fn(st); tx.oncomplete = () => res(r && 'result' in r ? r.result : undefined); tx.onerror = () => rej(tx.error); }); },
  /** PC 프로그램은 화면이 뜬 조금 뒤에 연결돼요 → 그 전에 부르면 빈 웹 저장공간을 보게 돼요 (처음 화면 악보함이 비어 보이던 문제) · 한 번만 기다려요 */
  _ready: null,
  nativeReady() {
    if (this.native()) return Promise.resolve();
    if (!this._ready) this._ready = !(window.pywebview || (location.hostname === '127.0.0.1' && location.port === '5179')) ? Promise.resolve()
      : new Promise(res => { const t = setTimeout(res, 5000); window.addEventListener('pywebviewready', () => { clearTimeout(t); res(); }, { once: true }); });
    return this._ready;
  },
  async list() {
    await this.nativeReady();
    const api = this.native(); if (api) return await api.lib_list();
    const all = await this.idb('readonly', st => st.getAll());
    const items = (all || []).map(({ data, ...m }) => m).sort((a, b) => b.updated - a.updated);
    return { items, used: items.reduce((a, it) => a + (it.size || 0), 0), limit: LIB_LIMIT };
  },
  async save(s, id) {
    const gz = await gzipText(JSON.stringify(s));
    // 악보집: 마디 수 = 모든 곡을 더해서 · 작곡가 칸 = "○곡"
    const book = isBookDoc(s);
    const meta = { name: s.title || LG('제목 없음', 'Untitled', '無題'), measures: book ? s.songs.reduce((a, x) => a + x.measures.length, 0) : s.measures.length, composer: book ? LG(`악보집 · ${s.songs.length}곡`, `Songbook · ${s.songs.length} songs`, `楽譜集 · ${s.songs.length}曲`) : s.composer || '' };
    const r = await this.saveRaw(meta, gz, id);
    if (r && !r.error && typeof Cloud !== 'undefined') Cloud.soon();      // 계정의 다른 기기로 (내 악보함 연동)
    return r;
  },
  /** 줄인 악보(gzip 바이트) 그대로 저장 · meta.updated / meta.owner 를 주면 그대로 (다른 기기에서 받은 악보) */
  async saveRaw(meta, gz, id) {
    meta = Object.assign({}, meta);
    if (meta.owner === undefined && typeof Cloud !== 'undefined') meta.owner = Cloud.uid() || '';
    await this.nativeReady();
    const api = this.native(); if (api) return await api.lib_save(meta, bytesToB64(gz), id || null);
    const cur = await this.list();
    const old = id ? cur.items.find(it => it.id === id) : null;
    if (cur.used - (old ? old.size : 0) + gz.length > LIB_LIMIT) return { error: 'full', used: cur.used, limit: LIB_LIMIT };
    // 바꾼 시각은 늘 앞으로만 (기기 시계가 뒤로 가도 "바뀜"이 사라지지 않게)
    const it = { id: old ? old.id : (id && /^[\w-]{1,40}$/.test(id) ? id : Math.random().toString(16).slice(2, 14)), name: meta.name, measures: meta.measures, updated: meta.updated || Math.max(Date.now(), old ? old.updated + 1 : 0), size: gz.length, owner: meta.owner || '', data: gz };
    // 작곡가 (내 악보함 목록에 보여요) · 안 주면 예전 값 그대로
    const comp = meta.composer !== undefined ? meta.composer : old ? old.composer : undefined;
    if (comp !== undefined) it.composer = comp || '';
    await this.idb('readwrite', st => st.put(it));
    const { data, ...m } = it; return m;
  },
  async loadRaw(id) {
    await this.nativeReady();
    const api = this.native();
    if (api) { const b = await api.lib_load(id); return b ? b64ToBytes(b) : null; }
    const it = await this.idb('readonly', st => st.get(id)); return it ? it.data : null;
  },
  async load(id) { return JSON.parse(await gunzipBytes(await this.loadRaw(id))); },
  /** sync = 다른 기기에서 지워진 것을 따라 지울 때 (다시 알리지 않아요)
   *  지운 악보는 바로 사라지지 않고 휴지통으로 (30일 동안 되살리기 · 휴지통 비우기) */
  async del(id, sync) {
    try {
      const gz = await this.loadRaw(id);
      const meta = (await this.list()).items.find(it => it.id === id);
      if (gz && meta) await Trash.put(meta, gz);
    } catch (e) { console.error('휴지통에 넣지 못했어요', e); }
    await this.nativeReady();
    const api = this.native();
    if (api) await api.lib_delete(id); else await this.idb('readwrite', st => st.delete(id));
    if (!sync && typeof Cloud !== 'undefined') { Cloud.markDeleted(id); Cloud.soon(); }
  },
  /** 이름 바꾸기 = 악보 제목도 같이 (다시 저장해도 옛 이름으로 돌아가지 않게 · 다른 기기로도 같이 가요) */
  async rename(id, name) {
    const s = await this.load(id);
    s.title = name;
    const book = isBookDoc(s);
    await this.saveRaw({ name, measures: book ? s.songs.reduce((a, x) => a + x.measures.length, 0) : s.measures.length, composer: book ? LG(`악보집 · ${s.songs.length}곡`, `Songbook · ${s.songs.length} songs`, `楽譜集 · ${s.songs.length}曲`) : s.composer || '' }, await gzipText(JSON.stringify(s)), id);
    if (typeof App !== 'undefined' && App.libId === id && App.s) { const b = curBook(); if (b) b.title = name; else App.s.title = name; if (Native()) Native().set_title(name); render(); }
    if (typeof Cloud !== 'undefined') Cloud.soon();
  },
  /** 복사하기 = 같은 악보를 새 이름으로 하나 더 (원본은 그대로 · 다른 기기로도 같이 가요) */
  async copy(id, name) {
    const s = await this.load(id);
    s.title = name;
    const r = await this.save(s, null);
    if (r && !r.error) await Folders.follow(id, r.id);       // 사본도 같은 폴더에
    return r;
  },
};
/* ---------- 내 악보함 폴더 ----------
 * 용도별로 나눠 담기 (예: 주일 찬양 · 연주회 · 연습곡) · 악보 하나는 폴더 하나에만 · 폴더를 지워도 악보는 그대로
 * 폴더 안에 또 폴더 (예: 피아노 › 듀엣 · 솔로): 어느 폴더 안에 있는지도 items 에 폴더 id 로 적어요 (items[듀엣].f = 피아노)
 *   → folders 에 새 칸을 만들면 아직 업데이트하지 않은 기기가 계정에 올리면서 그 칸을 지워 버려요
 * 악보 파일은 건드리지 않고 "어느 악보가 어느 폴더에"만 따로 적어 둬요
 *   st = { folders: { 폴더 id: { name, u: 바꾼 시각, del, o: 계정 } }, items: { 악보 id: { f: 폴더 id ('' = 폴더 없음), u } }, rev }
 * 바탕화면 프로그램: library\folders.json · 브라우저·휴대폰: localStorage
 * 계정 연동(js/cloud.js): 칸마다 더 늦게 바꾼 쪽으로 합쳐요 → 두 기기에서 따로 정리해도 서로 안 지워요 */
const Folders = {
  KEY: 'bflat.folders', NAME_MAX: 40, cloud: true,
  st: null, _p: null, _w: Promise.resolve(),
  api() { const a = Lib.native(); return a && a.lib_folders ? a : null; },
  norm(o) {
    const st = { folders: {}, items: {}, rev: +(o && o.rev) || 0 }, ok = k => /^[\w-]{1,40}$/.test(k) && k !== '__proto__';
    const F = (o && o.folders) || {}, I = (o && o.items) || {};
    Object.keys(F).forEach(k => { const x = F[k]; if (ok(k) && x && typeof x.name === 'string') { const y = { name: x.name, u: +x.u || 0 }; if (x.del) y.del = true; if (x.o) y.o = String(x.o); st.folders[k] = y; } });
    Object.keys(I).forEach(k => { const x = I[k]; if (ok(k) && x) st.items[k] = { f: typeof x.f === 'string' ? x.f : '', u: +x.u || 0 }; });
    return st;
  },
  async load() {
    await Lib.nativeReady();
    if (this.api()) {
      if (!this._p) this._p = this.api().lib_folders().then(o => { this.st = this.norm(o); }).catch(e => { this._p = null; throw e; });
      await this._p;
    } else { let o = null; try { o = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { } this.st = this.norm(o); }
    return this.st;
  },
  async store() {
    const api = this.api();
    if (!api) { localStorage.setItem(this.KEY, JSON.stringify(this.st)); return; }
    this._w = this._w.catch(() => { }).then(() => api.lib_folders_save(JSON.parse(JSON.stringify(this.st))));      // 차례대로 (겹쳐 쓰지 않게)
    await this._w;
  },
  /** 이 기기에서 바꿨어요 → 저장 · 계정의 다른 기기로 */
  async commit() {
    this.st.rev = Math.max(Date.now(), this.st.rev + 1);
    try { await this.store(); } catch (e) { console.error(e); toast(LG('폴더를 저장하지 못했어요', 'Could not save the folders', 'フォルダを保存できませんでした'), 4000); return false; }
    if (this.cloud && typeof Cloud !== 'undefined') Cloud.soon();
    return true;
  },
  now(old) { return Math.max(Date.now(), ((old && old.u) || 0) + 1); },      // 바꾼 시각은 늘 앞으로만
  alive(id) { const f = id && this.st ? this.st.folders[id] : null; return f && !f.del ? f : null; },
  list() { return this.st ? Object.keys(this.st.folders).filter(k => this.alive(k)).map(id => ({ id, name: this.st.folders[id].name })).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true })) : []; },
  /** 악보가 든 폴더 id ('' = 폴더 없음 · 지워진 폴더도 '') */
  of(sid) { const x = this.st && this.st.items[sid]; return x && this.alive(x.f) ? x.f : ''; },
  /** 이 폴더가 든 바깥 폴더 ('' = 맨 바깥) · 두 기기에서 서로의 안으로 옮겨 빙글 돌게 되면 그중 하나를 맨 바깥으로 */
  parent(id) {
    const p = this.of(id), ring = [id]; let x = p;
    while (x && !ring.includes(x)) { ring.push(x); x = this.of(x); }
    return x === id && ring.every(k => id <= k) ? '' : p;
  },
  /** 맨 바깥부터 이 폴더까지 [id …] */
  trail(id) { const a = []; while (id && this.alive(id) && !a.includes(id)) { a.unshift(id); id = this.parent(id); } return a; },
  path(id) { return this.trail(id).map(k => this.alive(k).name).join(' › '); },
  kids(id) { return this.list().filter(f => this.parent(f.id) === (id || '')); },
  /** 모든 폴더를 안에 든 차례로 [{ id, name, d: 몇 겹 안 }] */
  tree(id, d) { return this.kids(id).flatMap(f => [Object.assign(f, { d: d || 0 }), ...this.tree(f.id, (d || 0) + 1)]); },
  /** 이 폴더와 그 안의 모든 폴더 */
  under(id) { return new Set([id, ...this.tree(id).map(f => f.id)]); },
  /** 같은 자리(바깥 폴더 p 안)에 같은 이름이 있는지 · 피아노 › 듀엣 과 바이올린 › 듀엣 은 괜찮아요 */
  taken(name, but, p) { const n = name.trim().toLowerCase(); return this.kids(p).some(f => f.id !== but && f.name.trim().toLowerCase() === n); },
  async make(name, p) {
    await this.load();
    const id = 'f' + Math.random().toString(16).slice(2, 14);
    this.st.folders[id] = { name, u: Date.now(), o: (typeof Cloud !== 'undefined' && Cloud.uid()) || '' };
    if (this.alive(p)) this.st.items[id] = { f: p, u: Date.now() };
    return await this.commit() ? id : null;
  },
  async rename(id, name) { await this.load(); const f = this.alive(id); if (!f) return false; f.name = name; f.u = this.now(f); return await this.commit(); },
  /** 폴더를 다른 폴더 안으로 ('' = 맨 바깥) */
  async move(id, p) { await this.load(); if (!this.alive(id) || (p && (!this.alive(p) || this.under(id).has(p)))) return false; return await this.put([id], p); },
  /** 폴더만 지워요 · 안의 악보와 폴더는 한 겹 바깥으로 (맨 바깥 폴더였으면 악보는 "폴더 없음") */
  async remove(id) {
    await this.load(); const f = this.alive(id); if (!f) return false;
    const p = this.parent(id); if (p) Object.keys(this.st.items).forEach(k => { const x = this.st.items[k]; if (x.f === id) this.st.items[k] = { f: p, u: this.now(x) }; });
    f.del = true; f.u = this.now(f); return await this.commit();
  },
  async put(sids, fid) {
    await this.load();
    let n = 0;
    sids.forEach(s => { if (this.of(s) === (fid || '')) return; const x = this.st.items[s]; this.st.items[s] = { f: fid || '', u: this.now(x) }; n++; });
    return n ? await this.commit() : true;
  },
  /** 새로 생긴 악보(사본·되살린 것)를 원래 악보와 같은 폴더에 */
  async follow(from, to) { try { await this.load(); const f = this.of(from); if (f && from !== to) await this.put([to], f); } catch (e) { console.error(e); } },
  /** 계정에서 받은 것과 합치기: 더 늦게 바꾼 칸만 바꿔요 → 바뀌었으면 true */
  merge(remote, uid) {
    const r = this.norm(remote); let ch = false;
    Object.keys(r.folders).forEach(k => { const a = this.st.folders[k], b = r.folders[k]; if (!a || b.u > a.u) { this.st.folders[k] = Object.assign({}, b, { o: uid }); ch = true; } });
    Object.keys(r.items).forEach(k => { const a = this.st.items[k], b = r.items[k]; if (!a || b.u > a.u) { this.st.items[k] = b; ch = true; } });
    return ch;
  },
  /** 계정에 올릴 것: 받은 것 + 이 기기에서 더 늦게 바꾼 것 (다른 계정의 폴더·악보는 빼고) → 올릴 게 없으면 null */
  outgoing(remote, uid, others) {
    const out = this.norm(remote); delete out.rev; let ch = false;
    const mine = k => { const f = this.st.folders[k]; return !f || !f.o || f.o === uid; };
    Object.keys(this.st.folders).forEach(k => {
      if (!mine(k)) return;
      const a = this.st.folders[k], b = out.folders[k]; a.o = uid;
      if (!b || a.u > b.u) { out.folders[k] = { name: a.name, u: a.u }; if (a.del) out.folders[k].del = true; ch = true; }
    });
    Object.keys(out.folders).forEach(k => delete out.folders[k].o);
    Object.keys(this.st.items).forEach(k => { const a = this.st.items[k], b = out.items[k]; if (others.has(k) || !mine(a.f) || (this.st.folders[k] && !mine(k))) return; if (!b || a.u > b.u) { out.items[k] = { f: a.f, u: a.u }; ch = true; } });
    return ch ? out : null;
  },
};
/* ---------- 내 악보함 휴지통 ----------
 * 지운 악보를 30일 동안 보관해요 (이 기기 저장공간 · IndexedDB) → 되살리기 · 완전히 지우기 · 휴지통 비우기
 * 30일이 지난 것은 내 악보함·휴지통을 열 때 저절로 지워져요 */
const TRASH_DAYS = 30, DAY_MS = 86400000;
const Trash = {
  _db: null,
  db() {
    if (this._db) return this._db;
    this._db = new Promise((res, rej) => { const r = indexedDB.open('bflat-trash', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'tid' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return this._db;
  },
  async idb(mode, fn) { const db = await this.db(); return new Promise((res, rej) => { const tx = db.transaction('items', mode); const st = tx.objectStore('items'); const r = fn(st); tx.oncomplete = () => res(r && 'result' in r ? r.result : undefined); tx.onerror = () => rej(tx.error); }); },
  async put(meta, gz) {
    const now = Date.now();
    await this.idb('readwrite', st => st.put({ tid: `${meta.id}-${now}`, id: meta.id, name: meta.name, composer: meta.composer || '', measures: meta.measures, size: gz.length, owner: meta.owner || '', deleted: now, data: gz }));
  },
  async purge() {
    const cut = Date.now() - TRASH_DAYS * DAY_MS;
    const all = await this.idb('readonly', st => st.getAll()) || [];
    const old = all.filter(it => it.deleted < cut);
    if (old.length) await this.idb('readwrite', st => old.forEach(it => st.delete(it.tid)));
    return old.length;
  },
  async list() {
    await this.purge();
    const all = await this.idb('readonly', st => st.getAll()) || [];
    const items = all.map(({ data, ...m }) => m).sort((a, b) => b.deleted - a.deleted);
    return { items, used: items.reduce((a, it) => a + (it.size || 0), 0) };
  },
  async count() { try { return (await this.list()).items.length; } catch (e) { return 0; } },
  /** 되살리기: 내 악보함에 다시 (같은 id 가 이미 있으면 새 id 로 · 계정의 다른 기기에도 다시 나타나요) */
  async restore(tid) {
    const it = await this.idb('readonly', st => st.get(tid)); if (!it) return null;
    const cur = await Lib.list();
    const taken = cur.items.some(x => x.id === it.id);
    const r = await Lib.saveRaw({ name: it.name, measures: it.measures, composer: it.composer || '' }, it.data, taken ? null : it.id);
    if (!r || r.error) return r;
    await Folders.follow(it.id, r.id);       // 지우기 전에 있던 폴더로
    await this.remove(tid);
    if (typeof Cloud !== 'undefined') { try { const m = Cloud.mem(); delete m.tomb[it.id]; Cloud.saveMem(m); } catch (e) { } Cloud.soon(); }
    return r;
  },
  async remove(tid) { await this.idb('readwrite', st => st.delete(tid)); },
  async clear() { await this.idb('readwrite', st => st.clear()); },
};
/** bx = 어느 함의 휴지통인지 (안 주면 내 악보함 · PDF함 · 사진함은 js/boxes.js) */
async function trashDialog(bx) {
  bx = bx || LibBx;
  const T = bx.T, tr = bx.trash, again = () => trashDialog(bx);
  let data;
  try { data = await tr.list(); } catch (e) { console.error(e); toast(LG('휴지통을 열 수 없어요', 'Cannot open the trash', 'ゴミ箱を開けません')); return; }
  const when = ms => new Date(ms).toLocaleDateString(I18N.lang === 'ko' ? 'ko-KR' : I18N.lang === 'ja' ? 'ja-JP' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const left = it => Math.max(0, Math.ceil((it.deleted + TRASH_DAYS * DAY_MS - Date.now()) / DAY_MS));
  modal(`<h2>🗑 ${LG('휴지통', 'Trash', 'ゴミ箱')}${bx === LibBx ? '' : ` <span class="muted small">${T.box}</span>`}</h2>
    <p class="muted small">${LG(`지운 ${T.neun} ${TRASH_DAYS}일 동안 여기 있어요 · 되살리면 ${T.box}으로 돌아가요 · ${TRASH_DAYS}일이 지나면 저절로 지워져요`, `Deleted ${T.n} stay here for ${TRASH_DAYS} days · Restore puts them back in ${T.box} · after ${TRASH_DAYS} days they are removed automatically`, `削除した${T.n}は${TRASH_DAYS}日間ここにあります · 復元すると${T.box}に戻ります`)}</p>
    <div class="lib-usage"><span data-notr>${LG(`${data.items.length}개 · ${fmtSize(data.used)}`, `${data.items.length} · ${fmtSize(data.used)}`, `${data.items.length}件 · ${fmtSize(data.used)}`)}</span></div>
    <div class="lib-list">${data.items.length ? data.items.map(it => `<div class="lib-item trashed" data-tid="${esc(it.tid)}">
      <div class="lib-main"><b data-notr>${esc(it.name)}</b><span class="muted small" data-notr>${LG('지운 때', 'Deleted', '削除')} ${esc(when(it.deleted))} · ${T.len(it)} · ${fmtSize(it.size)}</span></div>
      <span class="days">${LG(`${left(it)}일 남음`, `${left(it)} days left`, `残り${left(it)}日`)}</span>
      <button class="btn" data-trest>${LG('되살리기', 'Restore', '復元')}</button><button class="btn icon" data-tdel title="${LG('완전히 지우기', 'Delete forever', '完全に削除')}">✕</button></div>`).join('')
      : `<p class="muted">${LG('휴지통이 비어 있어요', 'The trash is empty', 'ゴミ箱は空です')}</p>`}</div>
    <div class="modal-btns"><button class="btn danger" id="tEmpty"${data.items.length ? '' : ' disabled'}>${LG('휴지통 비우기', 'Empty trash', 'ゴミ箱を空にする')}</button><span class="grow"></span><button class="btn" id="tBack">← ${T.box}</button><button class="btn primary" data-close>${LG('닫기', 'Close', '閉じる')}</button></div>`, md => {
    $('#tBack', md).addEventListener('click', () => bx.open());
    $$('.lib-item', md).forEach(row => {
      const tid = row.dataset.tid, it = data.items.find(x => x.tid === tid);
      $('[data-trest]', row).addEventListener('click', async () => {
        const r = await tr.restore(tid);
        if (!r || r.error) { toast(r && r.error === 'full' ? LG(`${T.box}이 꽉 찼어요 · 안 쓰는 ${T.reul} 지운 뒤 되살려 주세요`, `${T.box} is full · delete something first`, `${T.box}がいっぱいです`) : LG('되살리지 못했어요', 'Could not restore', '復元できませんでした'), 4200); return; }
        toast(LG(`되살렸어요 — ${it.name} (${T.box})`, `Restored — ${it.name} (${T.box})`, `復元しました — ${it.name}`));
        again();
      });
      $('[data-tdel]', row).addEventListener('click', async () => {
        if (!confirm(LG(`"${it.name}"을(를) 완전히 지울까요? 다시 되살릴 수 없어요.`, `Delete "${it.name}" forever? It cannot be restored.`, `「${it.name}」を完全に削除しますか? 復元できません。`))) return;
        await tr.remove(tid); again();
      });
    });
    $('#tEmpty', md).addEventListener('click', async () => {
      if (!confirm(LG(`휴지통의 ${T.n} ${data.items.length}개 (${fmtSize(data.used)})를 모두 완전히 지울까요? 다시 되살릴 수 없어요.`, `Permanently delete all ${data.items.length} ${T.n} (${fmtSize(data.used)}) in the trash? They cannot be restored.`, `ゴミ箱の${T.n}${data.items.length}件をすべて完全に削除しますか? 復元できません。`))) return;
      await tr.clear(); toast(LG('휴지통을 비웠어요', 'Trash emptied', 'ゴミ箱を空にしました')); again();
    });
  }, `lib-modal trash-modal ${bx.cls}`);
}
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
/** 지금 악보를 내 악보함에 (내 악보함에서 연 악보면 그 자리에 덮어써요 · asNew = 새로 하나 더 · folder = 새로 생긴 악보를 넣을 폴더) */
async function libSave(asNew, folder) {
  if (App.blank) { toast(LG('먼저 악보를 만들거나 여세요', 'Create or open a score first', '先に楽譜を作るか開いてください')); return; }
  try {
    const old = App.libId, r = await Lib.save(docOut(), asNew ? null : App.libId);
    if (!r || r.error) { toast(r && r.error === 'full' ? LG(`내 악보함이 꽉 찼어요 (${fmtSize(r.used)} / ${fmtSize(r.limit)}) · 안 쓰는 악보를 지워 주세요`, `My scores is full (${fmtSize(r.used)} / ${fmtSize(r.limit)}) · delete unused scores`, `マイ楽譜がいっぱいです (${fmtSize(r.used)} / ${fmtSize(r.limit)}) · 使わない楽譜を削除してください`) : LG('저장하지 못했어요', 'Could not save', '保存できませんでした'), 4200); return; }
    App.libId = r.id; LibRecent.touch(r.id);
    if (folder && r.id !== old) await Folders.put([r.id], folder);
    toast(LG(`내 악보함에 저장했어요 — ${r.name} (${fmtSize(r.size)})`, `Saved to My scores — ${r.name} (${fmtSize(r.size)})`, `マイ楽譜に保存しました — ${r.name} (${fmtSize(r.size)})`));
  } catch (e) { console.error(e); toast(LG('저장하지 못했어요: ', 'Could not save: ', '保存できませんでした: ') + e.message, 4000); }
}
/* ---------- 내 악보함 목록 (가나다 묶음) ----------
 * 곡목 첫 글자의 초성(ㄱ~ㅎ)으로 묶고, 왼쪽 초성 줄을 누르면 그 묶음으로 · 검색 = 곡목·작곡가 (초성만 써도 돼요: ㄴㄱ → 나 같은…)
 * 줄마다: 곡목 · 작곡가 · 마디 수 · 고친 날짜 · ⋯ (열기 · 이름 바꾸기 · 복사하기 · 순서 바꾸기(악보집) · 휴지통으로) · 줄을 누르면 열기 */
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const CHO_BASE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
const LIB_INDEX = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'A', '#'];
/** 글자 → 초성 (한글 아니면 그대로) */
function choOf(ch) {
  const c = ch.charCodeAt(0);
  if (c >= 0xAC00 && c <= 0xD7A3) return CHO[Math.floor((c - 0xAC00) / 588)];
  return ch;
}
/** 곡목 → 묶음 글자 (ㄱ~ㅎ · 영어 = A · 숫자·기호 = #) */
function libGroupOf(name) {
  const ch = (name || '').trim()[0] || '#';
  const c = choOf(ch);
  if (CHO.includes(c)) return CHO_BASE[c] || c;
  if (/[ㄱ-ㅎ]/.test(c)) return CHO_BASE[c] || c;
  if (/[a-z]/i.test(c)) return 'A';
  return '#';
}
/** 검색: 곡목·작곡가에 들어 있거나, 초성만 쓴 검색어가 곡목 초성과 맞으면 */
/** 내 악보함 줄이 악보집(합친 악보)인지: 작곡가 칸이 "악보집 · ○곡" */
const libIsBook = it => /^(악보집|Songbook|楽譜集) · /.test(it.composer || '');
function libMatch(it, q) {
  if (!q) return true;
  const qq = q.replace(/\s+/g, '').toLowerCase();
  const name = (it.name || '').replace(/\s+/g, '').toLowerCase(), comp = (it.composer || '').replace(/\s+/g, '').toLowerCase();
  if (name.includes(qq) || comp.includes(qq)) return true;
  if (/^[ㄱ-ㅎ]+$/.test(qq)) return [...name].map(choOf).join('').includes(qq);
  return false;
}
/** 고친 날짜: 오늘 14:20 · 어제 · 11.24 · 2025.3.2 */
function libDate(ms) {
  const d = new Date(ms), now = new Date();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / DAY_MS);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (diff === 0) return LG(`오늘 ${hm}`, `Today ${hm}`, `今日 ${hm}`);
  if (diff === 1) return LG('어제', 'Yesterday', '昨日');
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}.${d.getDate()}`;
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}
/** 예전에 저장한 악보는 목록에 작곡가가 없어요 → 악보를 열어 읽고 이 기기에 기억 (바꾼 시각이 같을 때만) */
async function libFillComposers(items) {
  let memo = {}; try { memo = JSON.parse(localStorage.getItem('bflat.libComp') || '{}'); } catch (e) { }
  let dirty = false;
  for (const it of items) {
    if (it.composer !== undefined) continue;
    const m = memo[it.id];
    if (m && m[0] === it.updated) { it.composer = m[1]; continue; }
    try { const s = await Lib.load(it.id); it.composer = s.composer || ''; memo[it.id] = [it.updated, it.composer]; dirty = true; } catch (e) { it.composer = ''; }
  }
  if (dirty) try { localStorage.setItem('bflat.libComp', JSON.stringify(memo)); } catch (e) { }
}
/* ---------- 함 목록 화면 (내 악보함 · PDF함 · 사진함이 같이 써요) ----------
 * 초성 묶음 · 검색 · 폴더 줄 · 폴더에 끌어다 놓기 · 줄마다 ⋯
 * 함 bx = { F: 폴더 모음, trash: 휴지통, T: 말 (악보 · PDF · 사진), st: { fo: 고른 폴더 ('' = 전체 · '-' = 폴더 없음), q: 검색어 }, open(): 목록 다시 열기 }
 * PDF함 · 사진함은 js/boxes.js */
const LibBx = {
  F: Folders, trash: Trash, cls: '',
  get T() { return { box: LG('내 악보함', 'My scores', 'マイ楽譜'), n: LG('악보', 'scores', '楽譜'), one: LG('악보', 'score', '楽譜'), ga: '악보가', neun: '악보는', reul: '악보를', unit: '곡', ph: LG('곡목 · 작곡가 검색 (초성도 돼요: ㄴㄱ)', 'Search title · composer', '曲名・作曲者で検索'), len: it => LG(`${it.measures}마디`, `${it.measures} measures`, `${it.measures}小節`) }; },
  st: { get fo() { return App.libFolder || ''; }, set fo(v) { App.libFolder = v; }, get q() { return App.libQuery || ''; }, set q(v) { App.libQuery = v; } },
  open(again) { return libraryDialog(again); }
};
/** o = { row(it, 폴더 이름표): 한 줄, none(): 하나도 없을 때, pick(it, ⋯ 단추 또는 null): 줄을 눌렀을 때 } → { head, search, body, wire(md) } */
function shelfUi(bx, items, o) {
  const { F, st, T } = bx;
  const folders = F.list(), fOf = Object.fromEntries(items.map(it => [it.id, F.of(it.id)]));
  const inOf = Object.fromEntries(folders.map(f => [f.id, F.under(f.id)]));      // 폴더 → 그 안의 폴더까지
  const fN = id => items.filter(it => id ? inOf[id].has(fOf[it.id]) : !fOf[it.id]).length;      // 안쪽 폴더에 든 것까지
  // 고른 폴더는 창을 닫았다 열어도 그대로 · 지워진 폴더면 전체로
  if (st.fo === '-' ? !folders.length : !F.alive(st.fo)) st.fo = '';
  // 폴더를 열면 바로 그 폴더에 든 것만 (안쪽 폴더는 맨 위에 따로) · 검색은 안쪽 폴더까지
  const inFo = it => !st.fo || (st.fo === '-' ? !fOf[it.id] : st.q ? inOf[st.fo].has(fOf[it.id]) : fOf[it.id] === st.fo);
  const addTx = LG(`${T.n} 넣기`, `Add ${T.n}`, `${T.n}を入れる`);
  const tag = it => fOf[it.id] && fOf[it.id] !== st.fo ? `<span class="fd" data-notr data-fo="${esc(fOf[it.id])}" title="${LG('이 폴더 열기', 'Open this folder', 'このフォルダを開く')}">📁 ${esc(F.path(fOf[it.id]))}</span>` : '';
  const subHtml = () => !F.alive(st.fo) || st.q ? '' : F.kids(st.fo).map(f => `<button class="lf-sub" data-fo="${esc(f.id)}"><span data-notr>📁 <b>${esc(f.name)}</b></span><i data-notr>${T.unit === '곡' ? LG(`${fN(f.id)}곡`, `${fN(f.id)}`, `${fN(f.id)}曲`) : LG(`${fN(f.id)}개`, `${fN(f.id)}`, `${fN(f.id)}件`)}</i><em aria-hidden="true">›</em></button>`).join('')
    + `<button class="lf-sub new" data-fnew>＋ ${LG('이 폴더 안에 새 폴더', 'New folder inside this one', 'このフォルダの中に新しいフォルダ')}</button>`;
  const listHtml = () => {
    const fo = st.fo, q = st.q, vis = items.filter(it => inFo(it) && libMatch(it, q)), sub = subHtml();
    if (!items.length) return sub + o.none();
    if (!q && !vis.length && F.alive(fo) && F.kids(fo).length) return sub + `<p class="muted small lf-none">${LG(`이 폴더에 바로 넣은 ${T.neun} 없어요 · 위의 폴더를 눌러 보세요`, `No ${T.n} directly in this folder · open a folder above`, `このフォルダに直接入れた${T.n}はありません · 上のフォルダを開いてください`)}</p>`;
    if (!q && !vis.length) return sub + (fo === '-' ? `<p class="muted lc-empty">${LG(`모든 ${T.ga} 폴더에 들어 있어요`, `Every ${T.one} is in a folder`, `すべての${T.n}がフォルダに入っています`)}</p>`
      : `<div class="muted lc-empty"><p>${LG(`빈 폴더예요. 이 폴더에 넣을 ${T.reul} 골라 주세요.`, `This folder is empty. Pick ${T.n} to put in it.`, `空のフォルダです。入れる${T.n}を選んでください。`)}</p><button class="btn primary" data-fadd>＋ ${addTx}</button></div>`);
    if (!vis.length && fo) return `<div class="muted lc-empty"><p>${LG(`이 폴더에는 "${esc(q)}"에 맞는 ${T.ga} 없어요`, `No ${T.n} match "${esc(q)}" in this folder`, `このフォルダに「${esc(q)}」に合う${T.n}はありません`)}</p><button class="btn" data-fo="">${LG('전체에서 찾기', `Search all ${T.n}`, 'すべてから探す')}</button></div>`;
    if (!vis.length) return `<p class="muted lc-empty">${LG(`"${esc(q)}"에 맞는 ${T.ga} 없어요`, `No ${T.n} match "${esc(q)}"`, `「${esc(q)}」に合う${T.n}はありません`)}</p>`;
    return sub + LIB_INDEX.map(g => {
      const its = vis.filter(it => libGroupOf(it.name) === g);
      return its.length ? `<div class="lc-h" data-g="${g}">${g}</div>${its.map(it => o.row(it, tag(it))).join('')}` : '';
    }).join('');
  };
  // 폴더 줄: 전체 · 맨 바깥 폴더마다 · 폴더 없음 (줄을 끌어다 놓아도 들어가요) · 안쪽 폴더를 열면 그 바깥 폴더가 파랗게
  const top = () => F.trail(st.fo)[0] || st.fo;
  const chip = (id, ic, name, n) => `<button class="lf-chip${top() === id ? ' on' : ''}" data-fo="${esc(id)}"><span data-notr>${ic}<b>${esc(name)}</b></span><i data-notr>${n}</i></button>`;
  const foldersHtml = () => !folders.length ? '' : chip('', '', LG('전체', 'All', 'すべて'), items.length) + F.kids('').map(f => chip(f.id, top() === f.id ? '📂 ' : '📁 ', f.name, fN(f.id))).join('') + chip('-', '', LG('폴더 없음', 'No folder', 'フォルダなし'), fN(''));
  const barHtml = () => { const f = F.alive(st.fo); const tr = F.trail(st.fo); return f ? `<div class="lf-path${tr.length > 1 ? ' deep' : ''}" data-notr>📂 ${tr.map(k => k === st.fo ? `<b>${esc(f.name)}</b>` : `<button class="lf-cr" data-fo="${esc(k)}">${esc(F.alive(k).name)}</button><span>›</span>`).join('')}</div><span class="grow"></span><button class="btn" data-fadd>＋ ${addTx}</button><button class="btn" data-fren>✎ ${LG('이름 바꾸기', 'Rename', '名前の変更')}</button><button class="btn" data-fmove>📁 ${LG('옮기기', 'Move', '移動')}</button><button class="btn" data-fdel>🗑 ${LG('폴더 지우기', 'Delete folder', 'フォルダを削除')}</button>` : ''; };
  const head = `<div class="lf-head"><h2>${T.box}</h2><button class="btn" data-fnew title="${LG(`용도별로 폴더를 만들어 ${T.reul} 나눠 담아요`, `Sort your ${T.n} into folders`, `用途別のフォルダに${T.n}を分けます`)}">📁 ${LG('새 폴더', 'New folder', '新しいフォルダ')}</button></div>`;
  const search = `<label class="lc-search">🔍<input id="lQ" placeholder="${T.ph}" value="${esc(st.q)}" spellcheck="false"></label>`;
  const body = `<div class="lf-row" id="lFolders"></div><div class="lf-bar" id="lFoBar" hidden></div>
  <div class="lc-wrap"><div class="lc-idx" id="lIdx"></div><div class="lc-list" id="lList"></div></div>`;
  const wire = md => {
    const list = $('#lList', md), idx = $('#lIdx', md), fRow = $('#lFolders', md), fBar = $('#lFoBar', md);
    const draw = () => {
      const keep = fRow.scrollTop;
      fRow.innerHTML = foldersHtml(); fRow.hidden = !folders.length; fRow.scrollTop = keep;
      fBar.innerHTML = barHtml(); fBar.hidden = !fBar.innerHTML;
      list.innerHTML = listHtml();
      if (!isTouchUI()) $$('.lc-row', list).forEach(r => { r.draggable = true; });
      const has = new Set($$('.lc-h', list).map(h => h.dataset.g));
      idx.innerHTML = LIB_INDEX.map(g => `<span data-g="${g}" class="${has.has(g) ? '' : 'off'}">${g}</span>`).join('');
      markIdx();
      if (o.drawn) o.drawn();
    };
    // 지금 보이는 묶음을 초성 줄에 파랗게
    let picked = null, pickedAt = 0;   // 초성 줄을 누른 글자 (목록 끝이라 맨 위로 못 올라가도 그 글자를 파랗게)
    const markIdx = () => {
      if (picked && Date.now() - pickedAt < 400) { $$('span', idx).forEach(s => s.classList.toggle('on', s.dataset.g === picked)); return; }
      picked = null;
      const hs = $$('.lc-h', list); let cur = hs[0] ? hs[0].dataset.g : null;
      const top = list.getBoundingClientRect().top + 4;
      hs.forEach(h => { if (h.getBoundingClientRect().top <= top) cur = h.dataset.g; });
      $$('span', idx).forEach(s => s.classList.toggle('on', s.dataset.g === cur));
    };
    list.addEventListener('scroll', markIdx);
    idx.addEventListener('click', e => {
      const s = e.target.closest('span[data-g]'); if (!s || s.classList.contains('off')) return;
      const h = list.querySelector(`.lc-h[data-g="${s.dataset.g}"]`); if (h) list.scrollTop = h.offsetTop - list.offsetTop;
      picked = s.dataset.g; pickedAt = Date.now();
      markIdx();
    });
    $('#lQ', md).addEventListener('input', e => { st.q = e.target.value; draw(); });
    // 폴더 고르기 · 새 폴더 · 넣기 · 이름 바꾸기 · 지우기
    const folderClick = e => {
      const b = e.target.closest('[data-fo], [data-fnew], [data-fadd], [data-fren], [data-fmove], [data-fdel]'); if (!b) return false;
      if (b.dataset.fo !== undefined) { st.fo = b.dataset.fo; list.scrollTop = 0; draw(); const on = $('.lf-chip.on', fRow); if (on) on.scrollIntoView({ block: 'nearest' }); return true; }
      const fo = st.fo, f = F.alive(fo);
      if (b.dataset.fnew !== undefined) folderNameDialog(null, id => {
        // 맨 바깥에 만들면 그 폴더를 열고 · 폴더 안에 만들면 바깥 폴더에 그대로 (듀엣 · 솔로를 이어서 만들 수 있게)
        const p = F.parent(id); st.fo = p || id; st.q = ''; bx.open(true);
        if (p) toast(LG(`폴더를 만들었어요 — ${F.path(id)}`, `Folder created — ${F.path(id)}`, `フォルダを作りました — ${F.path(id)}`));
      }, null, bx, f ? fo : '');
      else if (b.dataset.fadd !== undefined) folderPickDialog(fo, items, bx);
      else if (b.dataset.fren !== undefined) folderNameDialog(fo, () => bx.open(true), null, bx);
      else if (b.dataset.fmove !== undefined) folderMoveFolder(fo, bx);
      else {
        const k = F.kids(fo).length, p = F.parent(fo), n = fN(fo), up = p && F.alive(p).name;
        const ask = up || k ? LG(`"${f.name}" 폴더를 지울까요? 안에 든 ${k ? `폴더 ${k}개와 ` : ''}${T.n} ${n}개는 지워지지 않고 ${up ? `"${up}" 폴더로` : '바깥으로'} 나와요.`, `Delete the folder "${f.name}"? ${k ? `Its ${k} folders and ` : 'Its '}${n} ${T.n} are not deleted; they move ${up ? `to "${up}"` : 'out of it'}.`, `フォルダ「${f.name}」を削除しますか? 中の${k ? `フォルダ${k}件と` : ''}${T.n}${n}件は削除されず${up ? `「${up}」` : '外'}に移ります。`)
          : LG(`"${f.name}" 폴더를 지울까요? 안에 든 ${T.n} ${n}개는 지워지지 않고 "폴더 없음"으로 가요.`, `Delete the folder "${f.name}"? Its ${n} ${T.n} are not deleted; they move to "No folder".`, `フォルダ「${f.name}」を削除しますか? 中の${T.n}${n}件は削除されず「フォルダなし」に移ります。`);
        if (confirm(ask)) F.remove(fo).then(ok => { if (ok) toast(LG(`폴더를 지웠어요 — ${f.name} (${T.neun} 그대로 있어요)`, `Folder deleted — ${f.name} (${T.n} kept)`, `フォルダを削除しました — ${f.name} (${T.n}はそのまま)`)); st.fo = p; bx.open(true); });
      }
      return true;
    };
    $('.lf-head', md).addEventListener('click', folderClick); fRow.addEventListener('click', folderClick); fBar.addEventListener('click', folderClick);
    // PC: 줄을 폴더에 끌어다 놓기
    let drag = null;
    const dropOf = e => { const c = e.target.closest('.lf-chip[data-fo], .lf-sub[data-fo], .lf-cr[data-fo]'); return c && c.dataset.fo && drag ? c : null; };
    list.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('.lc-row'); if (!r) return; drag = r.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); md.classList.add('dragging'); });
    list.addEventListener('dragend', () => { drag = null; md.classList.remove('dragging'); $$('.over', md).forEach(c => c.classList.remove('over')); });
    const zones = [fRow, fBar, list], on = (n, fn) => zones.forEach(z => z.addEventListener(n, fn));
    on('dragover', e => { const c = dropOf(e); $$('.over', md).forEach(x => x !== c && x.classList.remove('over')); if (c) { e.preventDefault(); c.classList.add('over'); } });
    on('dragleave', e => { const c = e.target.closest('.over'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('over'); });
    on('drop', async e => {
      const c = dropOf(e); if (!c) return; e.preventDefault(); e.stopPropagation();
      const it = items.find(x => x.id === drag); if (it) await folderMove(it, c.dataset.fo === '-' ? '' : c.dataset.fo, bx);
      const y = list.scrollTop; await bx.open(true); const l = $('#lList'); if (l) l.scrollTop = y;
    });
    list.addEventListener('click', e => {
      if (folderClick(e)) return;
      const row = e.target.closest('.lc-row'); if (!row) return;
      const it = items.find(x => x.id === row.dataset.id); if (!it) return;
      const more = e.target.closest('[data-more]'); if (more) e.stopPropagation();
      o.pick(it, more);
    });
    draw();
    // 지금 연 것이 보이게
    const cur = $('.lc-row.cur', list); if (cur && !st.q) list.scrollTop = Math.max(0, cur.offsetTop - list.offsetTop - 60);
    markIdx();
    // 휴대폰·탭: 검색 칸에 바로 커서를 두면 자판이 올라와 목록을 가려요
    if (isTouchUI()) setTimeout(() => { const i = $('#lQ', md); if (i && document.activeElement === i) i.blur(); }, 0);
    return list;
  };
  return { head, search, body, wire };
}
/** 줄의 ⋯ 작은 메뉴 (창 안에 띄워요) · on(누른 것의 data-a) */
function shelfMenu(md, btn, html, on) {
  const close = () => { const m = $('.lc-menu', md); if (m) m.remove(); };
  close();
  const m = document.createElement('div'); m.className = 'lc-menu'; m.innerHTML = html;
  md.appendChild(m);
  const r = btn.getBoundingClientRect(), mr = md.getBoundingClientRect();
  m.style.top = (r.bottom - mr.top + md.scrollTop + 2) + 'px'; m.style.right = (mr.right - r.right) + 'px';
  if (r.bottom + m.offsetHeight > Math.min(innerHeight, mr.bottom) - 8) m.style.top = (r.top - mr.top + md.scrollTop - m.offsetHeight - 2) + 'px';
  m.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; close(); on(a.dataset.a); });
  if (!md._lcm) { md._lcm = true; md.addEventListener('mousedown', e => { if (!e.target.closest('.lc-menu, [data-more]')) close(); }); }
}
/** 복사본 이름: "곡목 (사본)" · 이미 있으면 (사본 2), (사본 3) … */
function copyNameOf(name, items) {
  const names = new Set(items.map(x => x.name)), base = `${name} (${LG('사본', 'copy', 'コピー')}`;
  let nm = base + ')', k = 2; while (names.has(nm)) nm = `${base} ${k++})`;
  return nm;
}
/** fromSync = 다른 기기와 맞춘 뒤 다시 그리기 (또 맞추지 않아요)
 *  처음 화면 → 악보함으로 열면(view) 악보를 누를 때 고치기 대신 넘겨 보기(Viewer) · 편집 화면의 파일 → 내 악보함은 예전처럼 고치기 */
async function libraryDialog(fromSync) {
  const view = Home.on;
  let data;
  try { data = await Lib.list(); } catch (e) { console.error(e); toast(LG('내 악보함을 열 수 없어요', 'Cannot open My scores', 'マイ楽譜を開けません')); return; }
  await libFillComposers(data.items);
  const pct = Math.min(100, data.used / data.limit * 100);
  const trashN = await Trash.count();
  try { await Folders.load(); } catch (e) { console.error('폴더를 읽지 못했어요', e); if (!Folders.st) Folders.st = Folders.norm(null); }
  const items = data.items.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  const other = it => typeof Cloud !== 'undefined' && it.owner && Cloud.uid() && it.owner !== Cloud.uid();
  let md = null;
  const ui = shelfUi(LibBx, items, {
    row: (it, tag) => `<div class="lc-row${it.id === App.libId ? ' cur' : ''}" data-id="${esc(it.id)}" title="${view ? LG('눌러서 악보 보기', 'Click to view', 'クリックで表示') : LG('눌러서 열기', 'Click to open', 'クリックで開く')}">
      <b data-notr>${esc(it.name)}</b>
      ${it.composer ? `<span class="who" data-notr>${esc(it.composer)}</span>` : ''}
      ${tag}
      <span class="n" data-notr>${LG(`${it.measures}마디`, `${it.measures} m.`, `${it.measures}小節`)}</span>
      <span class="d" data-notr title="${esc(new Date(it.updated).toLocaleString())}">${esc(libDate(it.updated))}</span>
      <button class="btn icon lc-more" data-more title="${LG('더 보기', 'More', 'その他')}">⋯</button>
      ${other(it) ? `<span class="lc-note">${LG('다른 계정에서 저장 (연동 안 함)', 'saved by another account (not synced)', '別のアカウントで保存')}</span>` : ''}</div>`,
    none: () => view ? `<p class="muted lc-empty">${LG('아직 저장한 악보가 없어요. 처음 화면의 "악보 만들기"로 악보를 만들고 파일 → 내 악보함에 저장을 눌러 주세요.', 'No saved scores yet. Make one from the home screen, then use File → Save to My scores.', 'まだ保存した楽譜がありません。最初の画面の「楽譜を作る」で作り、ファイル → マイ楽譜に保存してください。')}</p>`
      : `<p class="muted lc-empty">${LG('아직 저장한 악보가 없어요. 악보를 만든 다음 "지금 악보 저장"을 눌러요.', 'No saved scores yet. Make a score and press "Save current score".', 'まだ保存した楽譜がありません。')}</p>`,
    pick: (it, more) => more ? menu(more, it) : view ? Viewer.openLib(it) : open(it)
  });
  const open = async it => {
    try {
      const s = docIn(await Lib.load(it.id));
      Home.hide();
      stopPlay(); if (!App.blank) History.push(App.s);
      App.s = s; App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.libId = it.id;
      LibRecent.touch(it.id); leavePdfOnly(); if (App.blank) leaveBlank(); closeModal();
      if (Native()) Native().set_title(docTitle() || it.name);
      buildSubbar(); changed();
      toast(LG(`열었어요 — ${it.name}`, `Opened — ${it.name}`, `開きました — ${it.name}`));
    } catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + e.message, 4000); }
  };
  const menu = (btn, it) => shelfMenu(md, btn, `<button data-a="view">📖 ${LG('악보 보기 (넘겨 보기)', 'View (turn pages)', '楽譜を見る (めくる)')}</button><button data-a="open">${view ? `🎼 ${LG('악보 고치기', 'Edit score', '楽譜を編集')}` : `📂 ${LG('열기', 'Open', '開く')}`}</button><button data-a="ren">✎ ${LG('이름 바꾸기', 'Rename', '名前の変更')}</button><button data-a="fold">📁 ${LG('폴더로 옮기기', 'Move to folder', 'フォルダへ移動')}</button><button data-a="dup">⧉ ${LG('복사하기', 'Duplicate', '複製')}</button><button data-a="ord">↕ ${libIsBook(it) ? LG('악보 순서 바꾸기', 'Reorder songs', '曲の順番') : LG('다른 악보와 합치기', 'Merge with others', '他の楽譜と結合')}</button><button data-a="del" class="red">🗑 ${LG('휴지통으로', 'Move to trash', 'ゴミ箱へ')}</button>`, async a => {
    if (a === 'view') return Viewer.openLib(it);
    if (a === 'open') return open(it);
    if (a === 'ord') return libReorder(it);
    if (a === 'fold') return folderMoveDialog(it);
    if (a === 'ren') return askText(LG('악보 이름', 'Score name', '楽譜の名前'), '', it.name, async v => { v = v.trim(); if (!v) return; await Lib.rename(it.id, v); libraryDialog(); });
    if (a === 'dup') return askText(LG('복사한 악보 이름', 'Name of the copy', 'コピーの名前'), '', copyNameOf(it.name, items), async v => {
      v = v.trim(); if (!v) return;
      try {
        const r = await Lib.copy(it.id, v);
        if (!r || r.error) { toast(r && r.error === 'full' ? LG('내 악보함이 꽉 찼어요 · 안 쓰는 악보를 지워 주세요', 'My scores is full · delete unused scores', 'マイ楽譜がいっぱいです') : LG('복사하지 못했어요', 'Could not duplicate', '複製できませんでした'), 4200); return; }
        toast(LG(`복사했어요 — ${r.name}`, `Duplicated — ${r.name}`, `複製しました — ${r.name}`));
      } catch (e) { console.error(e); toast(LG('복사하지 못했어요: ', 'Could not duplicate: ', '複製できませんでした: ') + e.message, 4000); }
      libraryDialog();
    });
    // 바로 사라지지 않고 휴지통으로 (30일 동안 되살리기)
    await Lib.del(it.id); if (App.libId === it.id) App.libId = null;
    toast(LG(`"${it.name}"을(를) 휴지통으로 옮겼어요 · ${TRASH_DAYS}일 안에 되살릴 수 있어요`, `Moved "${it.name}" to the trash · restore it within ${TRASH_DAYS} days`, `「${it.name}」をゴミ箱へ移しました · ${TRASH_DAYS}日以内なら復元できます`), 3600);
    libraryDialog();
  });
  modal(`${ui.head}
  <div class="lc-top">${ui.search}
    ${App.blank || view ? '' : `<button class="btn primary" id="lSave" title="${App.libId ? LG('지금 연 악보 자리에 덮어써요', 'Overwrites the open score', '開いている楽譜に上書き') : ''}">${App.libId ? LG('지금 악보 저장 (덮어쓰기)', 'Save (overwrite)', '保存 (上書き)') : LG('지금 악보 저장', 'Save current score', '現在の楽譜を保存')}</button>${App.libId ? `<button class="btn" id="lSaveNew">${LG('새로 하나 더', 'Save as new', '新規保存')}</button>` : ''}`}</div>
  ${typeof Cloud !== 'undefined' ? `<div class="lib-cloud small muted">${Cloud.statusHtml()}</div>` : ''}
  ${ui.body}
  <div class="lc-foot"><div class="lib-bar"><i style="width:${pct.toFixed(1)}%"></i></div><span class="muted small" data-notr>${fmtSize(data.used)} / ${fmtSize(data.limit)}</span><span class="grow"></span>
    <button class="btn" id="lPdf" title="${LG('저장해 둔 PDF 악보 보기 · 불러오기', 'Your saved PDFs', '保存したPDF')}">📄 ${Box.pdf.T.box}</button>
    <button class="btn" id="lMerge" title="${LG('여러 악보를 이어 붙여 하나로 · 순서 바꾸기', 'Join several scores into one · reorder', '複数の楽譜をつなげる')}">${LG('악보 합치기', 'Merge', '結合')}</button>
    <button class="btn" id="lTrash">🗑 ${LG('휴지통', 'Trash', 'ゴミ箱')}${trashN ? ` (${trashN})` : ''}</button>
    <button class="btn primary" data-close>${LG('닫기', 'Close', '閉じる')}</button></div>`, m => {
    md = m;
    const s1 = $('#lSave', md), s2 = $('#lSaveNew', md), fo = () => LibBx.st.fo === '-' ? '' : LibBx.st.fo;
    if (s1) s1.addEventListener('click', async () => { await libSave(false, fo()); libraryDialog(); });
    if (s2) s2.addEventListener('click', async () => { await libSave(true, fo()); libraryDialog(); });
    $('#lTrash', md).addEventListener('click', () => trashDialog());
    $('#lMerge', md).addEventListener('click', () => mergeDialog());
    $('#lPdf', md).addEventListener('click', () => Box.pdf.open());
    ui.wire(md);
  }, 'lib-modal lc-modal');
  // 열 때마다 계정의 다른 기기와 맞춰요 (바뀐 게 있으면 목록을 다시 그려요)
  if (!fromSync && typeof Cloud !== 'undefined') Cloud.sync();
}
/** 고르는 칸에 쓸 폴더 이름 (안쪽 폴더는 들여서) */
const folderPad = f => '\u3000'.repeat(f.d) + (f.d ? '└ ' : '');
/** 폴더 이름 정하기 (id = null 이면 새 폴더 · parent = 어느 폴더 안에 만들지, 창에서 바꿀 수 있어요) → 만들거나 바꾼 뒤 done(폴더 id) · 취소하면 그 함으로 */
function folderNameDialog(id, done, back, bx, parent) {
  bx = bx || LibBx;
  const F = bx.F, cur = id && F.alive(id), all = cur ? [] : F.tree();
  back = back || (() => bx.open(true));
  modal(`<h2>${cur ? LG('폴더 이름 바꾸기', 'Rename folder', 'フォルダ名の変更') : `📁 ${LG('새 폴더', 'New folder', '新しいフォルダ')}`}</h2>
    <p class="muted">${LG('용도를 알아보기 쉬운 이름으로 적어 주세요 (예: 주일 찬양 · 연주회 · 연습곡)', 'Use a name that tells what it is for (e.g. Sunday worship · Concert · Practice)', '用途がわかる名前にしてください (例: 礼拝 · 演奏会 · 練習曲)')}</p>
    <input class="inp wide" id="fnInp" maxlength="${F.NAME_MAX}" value="${cur ? esc(cur.name) : ''}" placeholder="${LG('폴더 이름', 'Folder name', 'フォルダ名')}" spellcheck="false"><p class="lf-err small" id="fnErr"></p>
    ${all.length ? `<label class="fld">${LG('만들 곳', 'Where', '作る場所')}<select class="inp wide" id="fnAt"><option value="">${LG('맨 바깥 (다른 폴더 밖)', 'Top level (not inside a folder)', '一番外 (フォルダの外)')}</option>${all.map(f => `<option data-notr value="${esc(f.id)}"${f.id === parent ? ' selected' : ''}>${folderPad(f)}📁 ${LG(`${esc(f.name)} 안에`, `inside ${esc(f.name)}`, `${esc(f.name)} の中`)}</option>`).join('')}</select></label>` : ''}
    <div class="modal-btns"><button class="btn" id="fnBack">${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" data-ok>${cur ? LG('바꾸기', 'Rename', '変更') : LG('만들기', 'Create', '作成')}</button></div>`, md => {
    const inp = $('#fnInp', md), err = $('#fnErr', md), at = $('#fnAt', md); let busy = false;
    const where = () => cur ? F.parent(id) : at ? at.value : '';
    if (at) at.addEventListener('change', () => { err.textContent = ''; });
    $('#fnBack', md).addEventListener('click', () => back());
    inp.addEventListener('input', () => { err.textContent = ''; });
    $('[data-ok]', md).addEventListener('click', async () => {
      const v = inp.value.replace(/\s+/g, ' ').trim(); if (busy) return;
      if (!v) { err.textContent = LG('폴더 이름을 적어 주세요', 'Enter a folder name', 'フォルダ名を入力してください'); inp.focus(); return; }
      if (F.taken(v, id, where())) { err.textContent = LG(`"${v}" 폴더가 이미 있어요`, `There is already a folder "${v}"`, `「${v}」フォルダはすでにあります`); inp.focus(); return; }
      busy = true;
      const r = cur ? (cur.name === v || await F.rename(id, v)) && id : await F.make(v, where());
      busy = false; if (!r) return;
      done(r);
    });
    setTimeout(() => inp.select(), 0);
  }, 'lf-modal');
}
/** 하나를 폴더로 ('' = 폴더에서 빼기) */
async function folderMove(it, fid, bx) {
  const F = (bx || LibBx).F;
  if (F.of(it.id) === (fid || '')) return;
  if (!await F.put([it.id], fid)) return;
  const f = F.alive(fid);
  toast(f ? LG(`"${it.name}" → 📁 ${f.name}`, `"${it.name}" → 📁 ${f.name}`, `「${it.name}」→ 📁 ${f.name}`) : LG(`"${it.name}"을(를) 폴더에서 뺐어요`, `Took "${it.name}" out of its folder`, `「${it.name}」をフォルダから出しました`));
}
/** ⋯ → 폴더로 옮기기 */
function folderMoveDialog(it, bx) {
  bx = bx || LibBx;
  const F = bx.F, cur = F.of(it.id), fs = F.tree();
  const go = async fid => { await folderMove(it, fid, bx); bx.open(true); };
  modal(`<h2>${LG('폴더로 옮기기', 'Move to folder', 'フォルダへ移動')}</h2><p class="muted" data-notr>${esc(it.name)}</p>
    <div class="lf-pick">${fs.map(f => `<button class="lf-opt${f.id === cur ? ' on' : ''}" data-to="${esc(f.id)}"${folderIn(f)}><span data-notr>${f.id === cur ? '📂' : '📁'} ${esc(f.name)}</span>${f.id === cur ? `<i>${LG('지금 폴더', 'current', '現在')}</i>` : ''}</button>`).join('')}
      <button class="lf-opt new" data-new>＋ ${LG('새 폴더 만들어서 넣기', 'Put in a new folder', '新しいフォルダに入れる')}</button></div>
    <div class="modal-btns">${cur ? `<button class="btn" data-out>${LG('폴더에서 빼기', 'Take out of folder', 'フォルダから出す')}</button><span class="grow"></span>` : ''}<button class="btn" id="fmBack">← ${bx.T.box}</button></div>`, md => {
    $('#fmBack', md).addEventListener('click', () => bx.open(true));
    $$('[data-to]', md).forEach(b => b.addEventListener('click', () => go(b.dataset.to)));
    $('[data-new]', md).addEventListener('click', () => folderNameDialog(null, go, () => folderMoveDialog(it, bx), bx, cur));
    const o = $('[data-out]', md); if (o) o.addEventListener('click', () => go(''));
  }, 'lf-modal');
}
const folderIn = f => f.d ? ` style="margin-left:${Math.min(f.d, 5) * 18}px"` : '';
/** 폴더 → 다른 폴더 안으로 (자기 자신과 그 안의 폴더로는 못 가요) */
function folderMoveFolder(id, bx) {
  const F = bx.F, f = F.alive(id); if (!f) return bx.open(true);
  const cur = F.parent(id), no = F.under(id), fs = F.tree().filter(x => !no.has(x.id)), now = `<i>${LG('지금 자리', 'current', '現在')}</i>`;
  modal(`<h2>${LG('폴더 옮기기', 'Move folder', 'フォルダを移動')}</h2><p class="muted" data-notr>📁 ${esc(F.path(id))}</p>
    <p class="muted small">${LG('어느 폴더 안에 넣을지 골라 주세요 · 안에 든 것도 같이 옮겨요', 'Pick the folder to put it in · everything inside moves with it', '入れるフォルダを選んでください · 中のものも一緒に移ります')}</p>
    <div class="lf-pick"><button class="lf-opt${cur ? '' : ' on'}" data-to=""><span>${LG('맨 바깥 (다른 폴더 밖)', 'Top level (not inside a folder)', '一番外 (フォルダの外)')}</span>${cur ? '' : now}</button>
      ${fs.map(x => `<button class="lf-opt${x.id === cur ? ' on' : ''}" data-to="${esc(x.id)}"${folderIn(x)}><span data-notr>📁 ${esc(x.name)}</span>${x.id === cur ? now : ''}</button>`).join('')}</div>
    <p class="lf-err small" id="fnErr"></p>
    <div class="modal-btns"><button class="btn" id="fmBack">← ${bx.T.box}</button></div>`, md => {
    $('#fmBack', md).addEventListener('click', () => bx.open(true));
    $$('[data-to]', md).forEach(b => b.addEventListener('click', async () => {
      const p = b.dataset.to;
      if (p !== cur) {
        if (F.taken(f.name, id, p)) { $('#fnErr', md).textContent = LG(`그 자리에 "${f.name}" 폴더가 이미 있어요 · 이름을 먼저 바꿔 주세요`, `There is already a folder "${f.name}" there · rename it first`, `そこに「${f.name}」フォルダがすでにあります · 先に名前を変えてください`); return; }
        if (!await F.move(id, p)) return;
        toast(LG(`폴더를 옮겼어요 — ${F.path(id)}`, `Folder moved — ${F.path(id)}`, `フォルダを移動しました — ${F.path(id)}`));
      }
      bx.open(true);
    }));
  }, 'lf-modal');
}
/** 폴더에 넣기: 여러 개를 한꺼번에 골라요 (체크를 풀면 폴더에서 빠져요) */
function folderPickDialog(fid, items, bx) {
  bx = bx || LibBx;
  const F = bx.F, T = bx.T, f = F.alive(fid); if (!f) return bx.open(true);
  const was = new Set(items.filter(it => F.of(it.id) === fid).map(it => it.id)), sel = new Set(was);
  let q = '';
  const vis = () => items.filter(it => libMatch(it, q));
  modal(`<h2 data-notr>📂 ${esc(F.path(fid))}</h2><p class="muted small">${LG(`이 폴더에 넣을 ${T.reul} 모두 눌러 주세요 · 다시 누르면 빠져요 (${T.neun} 지워지지 않아요)`, `Tap every ${T.one} that belongs here · tap again to take it out (${T.n} are never deleted)`, `このフォルダに入れる${T.n}を押してください · もう一度押すと外れます (${T.n}は消えません)`)}</p>
    <div class="lc-top"><label class="lc-search">🔍<input id="fpQ" placeholder="${T.ph}" spellcheck="false"></label><button class="btn" id="fpAll"></button></div>
    <div class="lf-list" id="fpList"></div>
    <div class="modal-btns"><span class="muted small" id="fpN"></span><span class="grow"></span><button class="btn" id="fpBack">${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" id="fpOk">${LG('저장', 'Save', '保存')}</button></div>`, md => {
    const list = $('#fpList', md), all = $('#fpAll', md);
    const count = () => {
      const v = vis(), on = v.length && v.every(it => sel.has(it.id));
      all.textContent = on ? LG('모두 풀기', 'Clear all', 'すべて外す') : LG('모두 고르기', 'Select all', 'すべて選ぶ'); all.disabled = !v.length;
      $('#fpN', md).textContent = LG(`${sel.size}${T.unit} 고름`, `${sel.size} selected`, `${sel.size}件を選択`);
    };
    const draw = () => {
      list.innerHTML = vis().map(it => { const o = F.of(it.id), c = it.composer || ''; return `<label class="lf-it"><input type="checkbox" data-id="${esc(it.id)}"${sel.has(it.id) ? ' checked' : ''}><b data-notr>${esc(it.name)}</b>${o && o !== fid ? `<span class="fd" data-notr>📁 ${esc(F.path(o))}</span>` : c ? `<span class="muted small" data-notr>${esc(c)}</span>` : ''}</label>`; }).join('')
        || `<p class="muted lc-empty">${items.length ? LG(`"${esc(q)}"에 맞는 ${T.ga} 없어요`, `No ${T.n} match "${esc(q)}"`, `「${esc(q)}」に合う${T.n}はありません`) : LG(`아직 저장한 ${T.ga} 없어요`, `No saved ${T.n} yet`, `まだ保存した${T.n}がありません`)}</p>`;
      count();
    };
    list.addEventListener('change', e => { const i = e.target.closest('[data-id]'); if (!i) return; if (i.checked) sel.add(i.dataset.id); else sel.delete(i.dataset.id); count(); });
    all.addEventListener('click', () => { const v = vis(), on = v.every(it => sel.has(it.id)); v.forEach(it => on ? sel.delete(it.id) : sel.add(it.id)); draw(); });
    $('#fpQ', md).addEventListener('input', e => { q = e.target.value; draw(); });
    $('#fpBack', md).addEventListener('click', () => bx.open(true));
    $('#fpOk', md).addEventListener('click', async () => {
      const add = [...sel].filter(x => !was.has(x)), out = [...was].filter(x => !sel.has(x));
      if (add.length && !await F.put(add, fid)) return;
      if (out.length && !await F.put(out, '')) return;
      if (add.length || out.length) toast(`📁 ${f.name} · ` + [add.length && LG(`${add.length}${T.unit} 넣음`, `${add.length} added`, `${add.length}件を追加`), out.length && LG(`${out.length}${T.unit} 뺌`, `${out.length} taken out`, `${out.length}件を外しました`)].filter(Boolean).join(' · '));
      bx.st.q = ''; bx.open(true);
    });
    draw();
    if (isTouchUI()) setTimeout(() => { const i = $('#fpQ', md); if (i && document.activeElement === i) i.blur(); }, 0);
  }, 'lf-modal lf-wide');
}
/* ---------- 계이름 (악보 잘 못 보는 학생용) ---------- */
function solfaDialog() {
  const s = S(), n = nStaves();
  const sol = s.solfa || { staves: [], style: 'ko' };
  const clefGlyph = c => c === 'bass' ? '𝄢' : isCClef(c) ? '𝄡' : '𝄞';
  const rowLabel = si => {
    const st = s.staves[si] || {};
    const cl = st.clef === 'bass' ? '낮은음자리표' : isCClef(st.clef) ? '가온음자리표' : '높은음자리표';
    if (n === 1) return `악보 (${cl})`;
    if (isPianoStaff(st)) return `${st.clef === 'bass' ? '피아노 왼손' : '피아노 오른손'} (${cl})`;
    return `${st.name || '윗줄'} (${cl})`;
  };
  const bk = curBook();
  modal(`<h2>계이름 적기</h2>${bookTargetHtml(bk ? LG(`악보집의 모든 곡(${bk.songs.length}곡)에 똑같이`, `Same for all ${bk.songs.length} songs`, `楽譜集の全${bk.songs.length}曲に同じく`) : '')}
  <p class="muted small">음표 아래에 계이름을 적어요. 줄마다 따로 켜고 끌 수 있어요. PDF 악보는 "PDF 악보 → 자동 인식 → 악보로"로 바꾼 다음 켜면 돼요.</p>
  <div class="sol-list">${Array.from({ length: n }, (_, si) => `<label class="sol-row"><input type="checkbox" data-sol="${si}"${sol.staves && sol.staves[si] ? ' checked' : ''}><span class="mus">${clefGlyph(staffClef(s, si))}</span><span>${esc(rowLabel(si))}</span></label>`).join('')}</div>
  <div class="row2" style="margin-top:6px"><button class="btn" id="solAll">모두 켜기</button><button class="btn" id="solNone">모두 끄기</button></div>
  <div class="fld" style="margin-top:14px">글자</div>
  <div class="clef-row"><button type="button" class="clef-opt${sol.style !== 'abc' ? ' on' : ''}" data-solstyle="ko"><b>도 레 미</b><span class="muted small">한글 · 파# 시♭</span></button><button type="button" class="clef-opt${sol.style === 'abc' ? ' on' : ''}" data-solstyle="abc"><b>C D E</b><span class="muted small">음이름 · F# B♭</span></button></div>
  <p class="muted small">C = 도로 적어요 (고정도). 조표나 임시표로 올리거나 내린 음은 #·♭을 붙여요. 화음은 높은 음부터 아래로 쌓아요.</p>
  <div class="modal-btns"><button class="btn primary" data-close>닫기</button></div>`, md => {
    const allOn = bookTargetWire(md, solfaDialog);
    // "모든 곡에 똑같이"면 곡마다 (줄 수는 곡마다 달라서: 있는 줄만)
    const apply = fn => {
      const one = so => { so.solfa = so.solfa || { staves: [], style: 'ko' }; fn(so.solfa, staffCount(so)); };
      if (allOn()) bookEach(one); else commit(() => one(s));
    };
    $$('[data-sol]', md).forEach(cb => cb.addEventListener('change', () => apply((sf, nn) => { if (+cb.dataset.sol < nn) sf.staves[+cb.dataset.sol] = cb.checked; })));
    $('#solAll', md).addEventListener('click', () => { $$('[data-sol]', md).forEach(cb => cb.checked = true); apply((sf, nn) => { for (let k = 0; k < nn; k++) sf.staves[k] = true; }); });
    $('#solNone', md).addEventListener('click', () => { $$('[data-sol]', md).forEach(cb => cb.checked = false); apply(sf => { sf.staves = []; }); });
    $$('[data-solstyle]', md).forEach(b => b.addEventListener('click', () => { $$('[data-solstyle]', md).forEach(x => x.classList.toggle('on', x === b)); apply(sf => { sf.style = b.dataset.solstyle; }); }));
  });
}
/* ---------- PDF 악보: 옆 창에 띄워 보면서 쓰기 · 자동 인식 ---------- */
const Pdf = { file: null, url: null, name: '' };
async function pdfDialog() {
  const api = Native();
  if (!api) { $('#filePdf').click(); return; }
  // 사진은 여러 장을 한꺼번에 골라도 돼요 → 한 장에 한 쪽인 PDF 하나 (예전 PC 프로그램엔 open_files 가 없어요)
  if (api.open_files) { const res = await api.open_files('pdf'); if (res && res.length) openScoreSource(res.map(b64ToFile)); return; }
  const res = await api.open_file('pdf');
  if (res) openScoreSource(b64ToFile(res));
}
/** 사진 → PDF: 사진(여러 장 가능)을 골라 PDF로 → PDF 저장 · 계이름 넣기 · 자동 인식 */
async function photoPdfDialog(add) {
  const api = Native();
  if (api && api.open_files) {
    const res = await api.open_files('photo');
    if (res && res.length) { const fs = res.map(b64ToFile); if (add) photoPdfAdd(fs); else openScoreSource(fs); }
    return;
  }
  const inp = $('#filePhoto'); inp.dataset.add = add ? '1' : ''; inp.click();
}
const SRC_ERR = () => ({
  hwpRead: LG('한글 파일을 읽지 못했어요. 한글 프로그램에서 PDF로 저장(인쇄 → PDF)한 다음 열어 주세요.', 'Could not read the HWP file. Save it as PDF in Hangul (Print → PDF) and open that.', 'HWPファイルを読めませんでした。ハングルでPDFに保存(印刷 → PDF)してから開いてください。'),
  hwpNoImage: LG('이 한글 파일에서 악보 그림을 찾지 못했어요. 악보가 그림이 아니라 글·표로 그려져 있으면 한글에서 PDF로 저장한 다음 열어 주세요.', 'No score image was found in this HWP file. If the score is drawn with text/tables, save it as PDF in Hangul and open that.', 'このHWPファイルに楽譜の画像が見つかりません。楽譜が文字・表で描かれている場合は、ハングルでPDFに保存してから開いてください。'),
  image: LG('그림을 읽지 못했어요 (너무 작거나 지원하지 않는 형식이에요).', 'Could not read the image (too small or unsupported format).', '画像を読めませんでした (小さすぎるか対応していない形式です)。'),
  heic: LG('HEIC(고효율) 사진을 읽지 못했어요. 휴대폰 카메라 설정에서 "고효율 사진"을 끄거나, JPG로 바꿔서 올려 주세요.', 'Could not read the HEIC (high-efficiency) photo. Turn off "High efficiency pictures" in the camera settings, or convert it to JPG.', 'HEIC(高効率)写真を読めませんでした。カメラ設定で「高効率」をオフにするか、JPGに変換してから開いてください。'),
  type: LG('PDF · 사진(JPG·PNG·HEIC) · 한글(HWP) 파일만 열 수 있어요.', 'Only PDF, photos (JPG·PNG·HEIC) and HWP files can be opened.', 'PDF · 写真(JPG・PNG・HEIC) · HWPファイルだけ開けます。'),
});
/** "사진.jpg" · 여러 장이면 "사진.jpg 외 2장" */
function srcLabel(files) {
  const n = files.length, nm = files[0].name || '';
  return n > 1 ? LG(`${nm} 외 ${n - 1}장`, `${nm} + ${n - 1} more`, `${nm} ほか${n - 1}枚`) : nm;
}
/**
 * 악보 그림 파일 열기: PDF는 그대로, 사진(JPG·PNG·HEIC …)·한글(HWP·HWPX)은 PDF로 바꿔서 옆에 띄워요
 *  사진을 여러 장 고르면 → 한 장에 한 쪽인 PDF 하나
 *  사진은 설정(사진 → PDF)대로 종이처럼 깔끔하게 다듬어서 보여 줘요 → PDF 저장 · 계이름 넣기 · 자동 인식 → 악보로
 */
async function openScoreSource(files) {
  files = await Promise.all((Array.isArray(files) ? files : [files]).map(withProperName));
  const pdf = files.find(f => /\.pdf$/i.test(f.name));
  if (pdf) {
    if (files.length > 1) toast(LG('PDF는 한 번에 하나만 열 수 있어요 · 첫 PDF를 열어요', 'Only one PDF can be opened at a time · opening the first one', 'PDFは一度に1つだけ開けます · 最初のPDFを開きます'), 3600);
    showPdf(pdf); return;
  }
  const opt = PhotoPdf.get();
  toast(LG('악보 그림을 PDF로 바꾸는 중…', 'Converting the score image to PDF…', '楽譜の画像をPDFに変換中…'), 15000);
  let r;
  try { r = await scoreSourceToPdf(files, opt.clean); } catch (e) { console.error(e); r = { error: 'image' }; }
  if (r.error) { toast(SRC_ERR()[r.error] || LG('열 수 없어요', 'Cannot open', '開けません'), 5200); return; }
  if (r.kind === 'image') PdfRecent.photo(r.file, files, r.omrFile);     // 처음 화면 "최근에 연 악보"에서 사진 그림으로
  showPdf(r.file);
  Pdf.omrFile = r.omrFile;                                    // 자동 인식에는 다듬지 않은 원래 사진
  Pdf.photo = { data: r.data, base: r.base, kind: r.kind, clean: opt.clean, files: files.length };
  Pdf.srcName = srcLabel(files);
  Pdf.space = r.space || null; Pdf.srcW = r.srcW || 0;      // 그림의 오선 간격 (너무 작으면 인식 전에 알려요)
  $('#pdfName').textContent = Pdf.srcName;
  updatePhotoBtns();
  showPdfBase();                                              // 사진은 직접 그려서 보여요 (확대·축소)
  if (Pdf.space && Pdf.space < OMR_MIN_SPACE) { toast(lowResText(), 7000); return; }
  const skip = r.skipped ? LG(` · ${r.skipped}장은 읽지 못했어요`, ` · ${r.skipped} could not be read`, ` · ${r.skipped}枚は読めませんでした`) : '';
  const noOmr = document.body.classList.contains('no-omr');     // 휴대폰에서 PC 연결 · 클라우드 인식이 없으면 계이름 · 인식 버튼이 숨어 있어요
  toast(r.kind === 'hwp'
    ? LG(`한글 파일에서 악보 그림 ${r.pages}장을 찾았어요 · "자동 인식 → 악보로"를 눌러요`, `Found ${r.pages} score image(s) in the HWP file · press "Recognize → score"`, `HWPファイルから楽譜の画像を${r.pages}枚見つけました · 「自動認識 → 楽譜へ」を押してください`)
    : noOmr ? LG(`사진 ${r.pages}장을 PDF(${r.pages}쪽)로 바꿨어요${skip} · "PDF 저장" = 파일로 · 계이름 넣기 · 자동 인식은 설정 → 휴대폰 앱에서 PC 연결이나 클라우드 인식을 켜면 돼요`,
      `Converted ${r.pages} photo(s) to a ${r.pages}-page PDF${skip} · "Save PDF" = save as a file · for solfège / recognition, set up the PC link or cloud recognition in Settings → Phone app`,
      `写真${r.pages}枚をPDF(${r.pages}ページ)に変換しました${skip} · 「PDF保存」= ファイルに · 階名・自動認識は 設定 → スマホアプリ でPC接続かクラウド認識をオンに`)
    : LG(`사진 ${r.pages}장을 PDF(${r.pages}쪽)로 바꿨어요${skip} · "PDF 저장" = 파일로 · "계이름 넣기" = PDF 위에 계이름 · "자동 인식 → 악보로" = 고칠 수 있는 악보로`,
      `Converted ${r.pages} photo(s) to a ${r.pages}-page PDF${skip} · "Save PDF" = save as a file · "Add solfège" = solfège on the PDF · "Recognize → score" = editable score`,
      `写真${r.pages}枚をPDF(${r.pages}ページ)に変換しました${skip} · 「PDF保存」= ファイルに · 「階名を入れる」= PDFに階名 · 「自動認識 → 楽譜へ」= 編集できる楽譜に`), 6500);
}
/** 사진으로 만든 PDF일 때만 "＋ 사진" · "PDF 저장" 버튼 */
function updatePhotoBtns() {
  const on = !!(Pdf.file && Pdf.photo);
  $$('[data-photo-only]').forEach(b => b.hidden = !on);
}
/** 지금 사진 목록으로 PDF를 다시 만들어 띄워요 (사진 추가 · 다듬기 설정 바꿈) — 인식 결과는 새로 */
function photoPdfRefresh() {
  const P = Pdf.photo; if (!P) return;
  const f = photoPdfFiles(P.data, P.base), name = Pdf.srcName, sp = Pdf.space, sw = Pdf.srcW;
  if (Pdf.file && Pdf.file._rc) f.file._rc = Object.assign({}, Pdf.file._rc, { label: name || Pdf.file._rc.label });
  f.file._raw = f.omrFile;
  showPdf(f.file, true);                                      // "열었어요" 알림은 빼요
  PdfRecent.add(f.file, true).catch(e => console.error(e));   // 더한 사진 · 다시 다듬은 모습으로
  Pdf.omrFile = f.omrFile; Pdf.photo = P; Pdf.srcName = name; Pdf.space = sp; Pdf.srcW = sw;
  $('#pdfName').textContent = name;
  updatePhotoBtns();
  showPdfBase();
}
/** ＋ 사진: 지금 PDF 뒤에 쪽 더하기 */
async function photoPdfAdd(files) {
  const P = Pdf.photo; if (!P) return photoPdfDialog();
  files = await Promise.all(files.map(withProperName));
  toast(LG('사진을 PDF에 더하는 중…', 'Adding photos to the PDF…', '写真をPDFに追加中…'), 15000);
  let added = 0, skipped = 0;
  for (const f of files) {
    if (!SCORE_IMG_EXT.test(f.name)) { skipped++; continue; }
    let p = null; try { p = await imageToPage(f, P.clean); } catch (e) { console.error(e); }
    if (!p) { skipped++; continue; }
    if (p.space && (!Pdf.space || p.space < Pdf.space)) { Pdf.space = p.space; Pdf.srcW = p.srcW; }
    P.data.push(p); added++;
  }
  if (!added) { toast(SRC_ERR()[files.some(f => /\.(heic|heif|avif)$/i.test(f.name)) ? 'heic' : 'image'], 5200); return; }
  P.files += added;
  Pdf.srcName = LG(`사진 ${P.data.length}장`, `${P.data.length} photos`, `写真${P.data.length}枚`);
  photoPdfRefresh();
  toast(LG(`${added}쪽을 더했어요 · 지금 ${P.data.length}쪽${skipped ? ` (${skipped}장은 읽지 못했어요)` : ''}`, `Added ${added} page(s) · now ${P.data.length} pages${skipped ? ` (${skipped} could not be read)` : ''}`, `${added}ページ追加しました · 今${P.data.length}ページ${skipped ? ` (${skipped}枚は読めませんでした)` : ''}`), 4200);
}
/** 다듬기 설정이 바뀌면 열어 둔 사진 PDF도 바로 다시 다듬어요 */
function photoPdfReclean(mode) {
  const P = Pdf.photo; if (!P) return Promise.resolve();
  const run = async () => {
    if (P.clean === mode) return;
    toast(LG('사진을 다시 다듬는 중…', 'Re-processing the photos…', '写真を整え直しています…'), 15000);
    try { const d = []; for (const p of P.data) d.push(await recleanPage(p, mode)); P.data = d; P.clean = mode; }
    catch (e) { console.error(e); toast(SRC_ERR().image, 4000); return; }
    if (Pdf.photo === P) { photoPdfRefresh(); toast(LG('다시 다듬었어요', 'Done', '整え直しました'), 2000); }
  };
  P.pending = (P.pending || Promise.resolve()).then(run);      // 여러 번 눌러도 차례대로
  return P.pending;
}
/** 사진 → PDF 설정 칸 (설정 창 · PDF 저장 창이 같이 써요) */
function photoPdfOptsHtml() {
  const o = PhotoPdf.get();
  const b = (k, v, t, d) => `<button type="button" class="clef-opt ppdf${o[k] === v ? ' on' : ''}" data-ppdf="${k}" data-v="${v}"><b>${t}</b><span class="muted small">${d}</span></button>`;
  return `<div class="fld">${LG('사진 다듬기', 'Photo clean-up', '写真の補正')}</div>
  <div class="clef-row">${b('clean', 'clean', LG('깔끔하게', 'Clean', 'すっきり'), LG('그림자·누런 빛을 걷어 종이처럼 하얗게 · 색은 남겨요', 'Removes shadows and yellow light so the paper looks white · keeps colour', '影や黄ばみを取り紙のように白く · 色は残します'))}
  ${b('clean', 'bw', LG('흑백 스캔처럼', 'Black & white scan', '白黒スキャン風'), LG('회색조로 더 또렷하게', 'Greyscale, crisper', 'グレースケールでくっきり'))}
  ${b('clean', 'off', LG('사진 그대로', 'As photographed', '写真のまま'), LG('다듬지 않아요', 'No changes', '補正しません'))}</div>
  <div class="fld" style="margin-top:12px">${LG('PDF 쪽 크기 (PDF로 저장할 때)', 'PDF page size (when saving)', 'PDFのページサイズ (保存するとき)')}</div>
  <div class="clef-row">${b('paper', 'a4', 'A4', LG('여백을 두고 맞춰요 · 가로 사진은 가로로', 'Fitted with margins · landscape photos stay landscape', '余白を取って合わせます · 横長の写真は横向き'))}
  ${b('paper', 'letter', 'Letter', LG('미국 편지 크기', 'US Letter', 'USレター'))}
  ${b('paper', 'orig', LG('사진 크기 그대로', 'Photo size', '写真のサイズ'), LG('여백 없이 사진만', 'No margins, photo only', '余白なし'))}</div>
  <p class="muted small">${LG('사진 방향은 찍은 대로 바로 세워요. 여러 장을 고르면 한 장에 한 쪽인 PDF가 돼요. 자동 인식에는 다듬지 않은 원래 사진을 보내요.', 'Photos are turned upright automatically. Choosing several photos makes one PDF with a page per photo. Recognition always uses the original, unprocessed photo.', '写真の向きは自動で直します。複数選ぶと1枚1ページのPDFになります。自動認識には補正前の元の写真を送ります。')}</p>`;
}
function bindPhotoPdfOpts(md, onChange) {
  $$('[data-ppdf]', md).forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.ppdf;
    $$(`[data-ppdf="${k}"]`, md).forEach(x => x.classList.toggle('on', x === btn));
    PhotoPdf.set({ [k]: btn.dataset.v });
    if (k === 'clean') photoPdfReclean(btn.dataset.v);
    if (onChange) onChange(k, btn.dataset.v);
  }));
}
/** PDF 저장: 사진으로 만든 PDF를 파일로 (쪽 크기·다듬기를 고르고) */
function photoPdfSave() {
  const P = Pdf.photo;
  if (!P) return toast(LG('사진으로 만든 PDF가 없어요 · 도구 → 사진 → PDF', 'No PDF made from photos · Tools → Photo → PDF', '写真から作ったPDFがありません · ツール → 写真 → PDF'));
  modal(`<h2>${LG('PDF로 저장', 'Save as PDF', 'PDFとして保存')}</h2>
  <p class="muted small" data-notr>${esc(Pdf.srcName || '')} · ${LG(`${P.data.length}쪽`, `${P.data.length} page(s)`, `${P.data.length}ページ`)}</p>
  ${photoPdfOptsHtml()}
  <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn primary" id="ppSave">${LG('PDF 저장', 'Save PDF', 'PDF保存')}</button></div>`, md => {
    bindPhotoPdfOpts(md);
    $('#ppSave', md).addEventListener('click', async () => {
      const o = PhotoPdf.get();
      closeModal();
      await photoPdfReclean(o.clean);              // 다듬는 중이면 끝난 다음
      if (!Pdf.photo) return;
      const blob = pagesToPdf(Pdf.photo.data, 'clean', o.paper);
      const name = (Pdf.photo.base || LG('악보', 'Score', '楽譜')).replace(/[\\/:*?"<>|]/g, '_') + '.pdf';
      const res = await downloadBlob(blob, name, 'pdfout');
      if (!Native() && !window.AndroidBridge) toast(LG(`저장했어요 — ${name} (다운로드 폴더)`, `Saved — ${name} (Downloads)`, `保存しました — ${name} (ダウンロード)`), 3600);
      return res;
    });
  });
}
/**
 * 브라우저에 PDF 보기 기능이 없으면(휴대폰 크롬·안드로이드 앱·아이폰 Safari는 iframe에 PDF를 제대로 못 띄워요)
 * pdf.js 로 쪽마다 직접 그려요
 */
function ownPdfViewer() {
  return !!window.AndroidBridge || navigator.pdfViewerEnabled === false || document.body.classList.contains('touch') || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}
/** PDF 기본 화면 (계이름 보기가 아닐 때): iframe 또는 pdf.js 그림
 *  사진으로 만든 PDF는 PC에서도 직접 그려요 (확대·축소 단추 · Ctrl+휠 · 두 손가락) */
function showPdfBase() {
  if (Pdf.solOn) return;
  const own = ownPdfViewer() || !!Pdf.photo;
  $('#pdfFrame').hidden = own; $('#pdfView').hidden = !own;
  if (own) renderPdfView();
}
async function renderPdfView() {
  const view = $('#pdfView'), file = Pdf.file;
  if (!file || view.dataset.for === Pdf.url) return;
  view.dataset.for = Pdf.url; view.innerHTML = `<div class="pv-msg">${LG('PDF를 여는 중…', 'Opening the PDF…', 'PDFを開いています…')}</div>`;
  try {
    if (!window.pdfjsLib) throw new Error('pdf.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
    const doc = Pdf.doc || await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    if (Pdf.file !== file) return;                 // 그 사이 다른 파일을 열었으면 그만
    Pdf.doc = doc;
    view.innerHTML = '';
    const cssW = Math.min(1100, Math.max(280, view.clientWidth - 16)) * Math.max(1, Pdf.zoom || 1);
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const vp1 = page.getViewport({ scale: 1 });
      // 화면 폭 × 화면 배율만큼 선명하게 (휴대폰 메모리를 생각해 가로 2000px까지 · 확대하면 pvSharpen 이 더 선명하게)
      const scale = Math.min(2000 / vp1.width, cssW * Math.min(3, window.devicePixelRatio || 1) / vp1.width);
      const vp = page.getViewport({ scale });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); cv.dataset.pg = n;
      view.appendChild(cv);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      if (Pdf.file !== file) return;
    }
    if ((Pdf.zoom || 1) > 1) pvSharpen();
  } catch (e) {
    console.error(e);
    view.dataset.for = '';
    view.innerHTML = `<div class="pv-msg">${LG('PDF를 열 수 없어요. 파일이 손상됐거나 암호가 걸린 PDF일 수 있어요.', 'Cannot open the PDF. It may be damaged or password-protected.', 'PDFを開けません。破損しているかパスワード付きの可能性があります。')}</div>`;
  }
}
/* ---------- 원본(PDF·사진) 확대 · 축소: 단추 · Ctrl+휠 · 두 손가락 ---------- */
const PZ_MIN = 0.5, PZ_MAX = 5;
/** 지금 보이는 직접 그린 보기 (계이름 보기 · pdf.js 그림) — iframe(브라우저 PDF 보기)은 자체 확대가 있어요 */
function pdfZoomView() {
  const sv = $('#pdfSolView'); if (sv && !sv.hidden) return sv;
  const v = $('#pdfView'); return v && !v.hidden ? v : null;
}
function applyPdfZoom() {
  const z = Pdf.zoom || 1, panel = $('#pdfPanel');
  panel.style.setProperty('--pz', z);
  panel.classList.toggle('pz-big', z > 1.001);
  const lbl = $('#pdfZoomLbl'); if (lbl) lbl.textContent = Math.round(z * 100) + '%';
}
/** z = 배율 (1 = 폭에 맞춤) · at = 화면 좌표 {x, y} — 그 자리가 그대로 있게 (없으면 가운데) */
function setPdfZoom(z, at) {
  z = Math.max(PZ_MIN, Math.min(PZ_MAX, Math.round(z * 100) / 100));
  if (z === (Pdf.zoom || 1)) return;
  const view = pdfZoomView();
  let keep = null;
  if (view) {
    const r = view.getBoundingClientRect();
    const ax = at ? at.x - r.left : view.clientWidth / 2, ay = at ? at.y - r.top : view.clientHeight / 2;
    keep = { ax, ay, fx: (view.scrollLeft + ax) / Math.max(1, view.scrollWidth), fy: (view.scrollTop + ay) / Math.max(1, view.scrollHeight) };
  }
  Pdf.zoom = z;
  applyPdfZoom();
  if (view && keep) { view.scrollLeft = keep.fx * view.scrollWidth - keep.ax; view.scrollTop = keep.fy * view.scrollHeight - keep.ay; }
  clearTimeout(setPdfZoom._t); setPdfZoom._t = setTimeout(pvSharpen, 350);
}
function stepPdfZoom(dir, at) {
  const steps = [0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5], z = Pdf.zoom || 1;
  const nx = dir > 0 ? steps.find(s => s > z + 0.01) : steps.slice().reverse().find(s => s < z - 0.01);
  setPdfZoom(nx || z, at);
}
/** 크게 볼 때 흐려지지 않게: 사진·PDF 쪽을 보이는 크기에 맞춰 다시 그려요 (가로 3600px까지 · 계이름 보기는 그대로) */
async function pvSharpen() {
  const view = $('#pdfView'), doc = Pdf.doc, file = Pdf.file;
  if (!view || view.hidden || !doc) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  for (const cv of $$('canvas[data-pg]', view)) {
    const want = Math.min(3600, Math.round(cv.clientWidth * dpr));
    if (cv.width >= want * 0.85) continue;
    const page = await doc.getPage(+cv.dataset.pg);
    if (Pdf.file !== file || !cv.isConnected) return;
    const vp1 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: want / vp1.width });
    const nc = document.createElement('canvas'); nc.width = Math.round(vp.width); nc.height = Math.round(vp.height); nc.dataset.pg = cv.dataset.pg;
    await page.render({ canvasContext: nc.getContext('2d'), viewport: vp }).promise;
    if (Pdf.file !== file || !cv.isConnected) return;
    cv.replaceWith(nc);                       // 다 그린 다음 바꿔요 (깜빡이지 않게 · 화면 크기는 같아요)
  }
}
function initPdfZoom() {
  const panel = $('#pdfPanel');
  $('#pdfZoom').addEventListener('click', e => {
    const b = e.target.closest('[data-pz]'); if (!b) return;
    const v = b.dataset.pz;
    if (v === 'fit') setPdfZoom(1); else stepPdfZoom(v === '+' ? 1 : -1);
  });
  // Ctrl + 휠 (노트북 터치패드 두 손가락 벌리기도 Ctrl + 휠로 와요)
  panel.addEventListener('wheel', e => {
    if (!e.ctrlKey || !pdfZoomView() || !e.target.closest('#pdfView, #pdfSolView')) return;
    e.preventDefault();
    setPdfZoom((Pdf.zoom || 1) * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004), { x: e.clientX, y: e.clientY });
  }, { passive: false });
  // 두 손가락 벌리기 · 오므리기 (휴대폰 · 태블릿)
  let pinch = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mid = t => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
  panel.addEventListener('touchstart', e => {
    if (e.touches.length === 2 && e.target.closest('#pdfView, #pdfSolView')) pinch = { d0: dist(e.touches), z0: Pdf.zoom || 1 };
  }, { passive: true });
  panel.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    setPdfZoom(pinch.z0 * dist(e.touches) / Math.max(1, pinch.d0), mid(e.touches));
  }, { passive: false });
  panel.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });
  // 두 번 누르기 (두 번 탭) = 폭에 맞춤 ↔ 2배
  $$('#pdfView, #pdfSolView').forEach(v => v.addEventListener('dblclick', e => {
    if (e.target.closest('button, a, input')) return;
    setPdfZoom((Pdf.zoom || 1) > 1.05 ? 1 : 2, { x: e.clientX, y: e.clientY });
  }));
  applyPdfZoom();
}
/** 그림의 오선 간격이 이보다 좁으면 (원래 그림 픽셀) 자동 인식이 많이 틀려요
 *  시험(같은 악보를 크기만 바꿔 인식): 9px 이상 = PDF와 똑같이 · 6.5px = 거의 맞음 · 4~5px = 마디·박자·가사가 무너짐 */
const OMR_MIN_SPACE = 6;
function lowResText() {
  const sp = (Pdf.space || 0).toFixed(1), w = Pdf.srcW || '?';
  return LG(`⚠ 사진이 너무 작아요 (가로 ${w}px · 오선 간격 약 ${sp}px). 이대로 자동 인식하면 음표·박자·가사를 많이 틀려요. 악보가 화면을 꽉 채우게 다시 찍은 사진(오선 간격 9px 이상)이나 원본 PDF를 쓰면 훨씬 잘 돼요.`,
    `⚠ This image is too small (${w}px wide · staff spacing about ${sp}px). Recognition will get many notes, rhythms and lyrics wrong. A photo where the score fills the frame (staff spacing 9px+) or the original PDF works much better.`,
    `⚠ 画像が小さすぎます (幅${w}px · 五線の間隔 約${sp}px)。このまま自動認識すると音符・拍・歌詞を多く間違えます。楽譜が画面いっぱいになるよう撮り直した写真(五線間隔9px以上)か元のPDFを使うとずっと良くなります。`);
}
function showPdf(file, quiet) {
  if (Home.on) Home.hide();               // 처음 화면의 "사진 · PDF"로 연 원본
  if (Pdf.url) URL.revokeObjectURL(Pdf.url);
  Pdf.space = null; Pdf.srcW = 0; Pdf.photo = null; Pdf.omrFile = null;
  updatePhotoBtns();
  Pdf.file = file; Pdf.name = file.name; Pdf.omrXml = null; Pdf.omrLyr = null; Pdf.doc = null; Pdf.lay = null; Pdf.solOn = false; Pdf.canvases = null; Pdf.warned = false; document.body.classList.remove('print-pdfsol');
  if (!quiet) { Pdf.zoom = 1; applyPdfZoom(); }      // 새 원본은 폭에 맞춰서 (사진 더하기·다시 다듬기는 보던 배율 그대로)
  if (!quiet) PdfRecent.add(file).catch(e => console.error('최근 PDF를 기억하지 못했어요', e));      // 처음 화면 아랫줄
  Pdf.url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
  $('#pdfName').textContent = file.name;
  // 휴대폰처럼 자동 인식이 안 되는 곳에서는 "자동 인식 · 계이름 넣기" 버튼을 숨겨요
  document.body.classList.toggle('no-omr', !OmrApi() && ownPdfViewer());
  if (ownPdfViewer()) { $('#pdfFrame').src = 'about:blank'; } else $('#pdfFrame').src = Pdf.url + '#view=FitH';
  $('#pdfView').innerHTML = ''; $('#pdfView').dataset.for = '';
  $('#pdfSolView').hidden = true; $('#pdfSolView').innerHTML = ''; $('#pdfSolBar').hidden = true;
  $('#btnPdfSol').textContent = '계이름 넣기';
  $('#pdfPanel').hidden = false;
  try { const w = localStorage.getItem('bflat.pdfw'); if (w) $('#pdfPanel').style.setProperty('--pdfw', w); } catch (e) { }
  const noOmr = document.body.classList.contains('no-omr');
  if (App.blank) {
    // 첫 화면에서 연 PDF: "어떤 악보를 만들까요?" 창은 닫고 PDF만 크게 보여요
    App.pdfOnly = true; document.body.classList.add('pdf-only');
    App.onModalClose = null; $('#modalRoot').innerHTML = '';
    if (!quiet) toast(noOmr ? LG('PDF 악보를 열었어요 · 자동 인식(악보로 바꾸기)은 PC 프로그램에서 돼요', 'PDF opened · recognition into a score works in the PC program', 'PDF楽譜を開きました · 自動認識はPCのプログラムで使えます')
      : 'PDF 악보를 열었어요 · "계이름 넣기" = PDF 위에 계이름 · "자동 인식 → 악보로" = 고칠 수 있는 악보로', 4200);
  } else if (!quiet) toast(noOmr ? LG('PDF를 띄웠어요 · 보면서 악보를 쓸 수 있어요 (✕ = 닫기)', 'PDF shown · copy it into your score (✕ = close)', 'PDFを表示しました · 見ながら楽譜を書けます (✕ = 閉じる)')
    : 'PDF를 옆에 띄웠어요 · 보면서 쓰거나, "계이름 넣기" / "자동 인식 → 악보로"를 눌러요', 3600);
  // 패널이 보인 다음에 그려야 폭이 맞아요
  showPdfBase();
  updatePdfShow();
}
function leavePdfOnly() { App.pdfOnly = false; document.body.classList.remove('pdf-only'); }
/** 원본(PDF·사진) 숨기기 — 지우지 않아요 · 📄 원본 버튼으로 언제든 다시 보기 */
function hidePdf(quiet) {
  if (!Pdf.file) return closePdf();
  $('#pdfPanel').hidden = true;
  if (App.pdfOnly) { leavePdfOnly(); if (App.blank) scoreTypeDialog(true); }
  updatePdfShow();
  if (!quiet) toast(LG('원본을 숨겼어요 · 왼쪽 아래 "📄 원본"으로 언제든 다시 봐요', 'Original hidden · tap "📄 Original" at the bottom left to see it again', '原本を隠しました · 左下の「📄 原本」でいつでも再表示'), 3200);
}
function showPdfPanel() {
  if (!Pdf.file) return;
  $('#pdfPanel').hidden = false;
  updatePdfShow();
  showPdfBase();
}
function updatePdfShow() {
  const b = $('#pdfShow'); if (b) b.hidden = !(Pdf.file && $('#pdfPanel').hidden);
  document.body.classList.toggle('pdf-open', !!Pdf.file && !$('#pdfPanel').hidden);
}
/** 휴대폰·태블릿 화면 방향: 가로 = 원본 반 · 악보 반 (PC 처럼) · 세로 = 원본은 숨겨 두고 📄 원본으로 보기 */
function updateOrient() {
  if (!isTouchUI()) return;
  const land = innerWidth > innerHeight;
  const was = document.body.classList.contains('land');
  document.body.classList.toggle('land', land); document.body.classList.toggle('port', !land);
  if (App._orientInit && was !== land && Pdf.file && !App.pdfOnly) { if (land) showPdfPanel(); else hidePdf(true); }
  App._orientInit = true;
}
function closePdf() {
  $('#pdfPanel').hidden = true; $('#pdfFrame').src = 'about:blank';
  $('#pdfView').innerHTML = ''; $('#pdfView').dataset.for = ''; $('#pdfView').hidden = true;
  if (Pdf.url) URL.revokeObjectURL(Pdf.url);
  Pdf.file = null; Pdf.url = null; Pdf.doc = null; Pdf.omrXml = null; Pdf.omrLyr = null; Pdf.solOn = false; Pdf.photo = null; Pdf.omrFile = null; document.body.classList.remove('print-pdfsol');
  $('#pdfSolView').innerHTML = ''; $('#pdfSolBar').hidden = true;
  updatePhotoBtns();
  if (App.pdfOnly) { leavePdfOnly(); if (App.blank) scoreTypeDialog(true); }
  updatePdfShow();
}
/** 자동 인식 실패 → 진짜 이유 (omrcore.py 가 Audiveris 기록을 읽어서 reason · pages 로 알려 줘요) */
function omrFailText(res) {
  const r = (res && (res.reason || res.error)) || '';
  const pg = res && Array.isArray(res.pages) && res.pages.length ? res.pages.join(', ') : '';
  const where = pg ? LG(`${pg}쪽: `, `Page ${pg}: `, `${pg}ページ: `) : '';
  const t = {
    notfound: LG('이 PC에서 인식 프로그램(Audiveris)을 찾지 못했어요 · 설치되어 있는지 확인해 주세요', 'The recognizer (Audiveris) was not found on this PC · check that it is installed', '認識プログラム(Audiveris)が見つかりません · インストールされているか確認してください'),
    timeout: LG('인식이 너무 오래 걸려서 멈췄어요 · 페이지 수를 줄여서(필요한 쪽만) 다시 해 보세요', 'Recognition took too long and was stopped · try again with fewer pages', '認識に時間がかかりすぎて止めました · ページ数を減らしてもう一度お試しください'),
    run: LG('인식 프로그램을 실행하지 못했어요', 'Could not start the recognizer', '認識プログラムを起動できませんでした'),
    pdf: LG('PDF 파일을 열지 못했어요 · 암호가 걸렸거나 파일이 깨졌을 수 있어요. 스캔 앱에서 PDF를 다시 저장해 보세요', 'Could not open the PDF · it may be password-protected or damaged. Try saving it again from the scanner app', 'PDFを開けませんでした · パスワード付きか壊れている可能性があります。スキャンアプリで保存し直してください'),
    toolarge: LG('PDF 페이지가 너무 커서(스캔 앱이 페이지를 아주 크게 만들어요) 인식 프로그램이 받지 못했어요 · 최신 PC 프로그램은 알맞은 크기로 줄여서 넘겨요. PC 프로그램을 최신으로 한 번 켜 주세요 (클라우드도 그때 함께 갱신돼요)', 'The PDF page is too large for the recognizer (scanner apps make huge pages) · the latest PC program shrinks pages first. Open the latest PC program once (it also updates the cloud)', 'PDFのページが大きすぎて認識できません (スキャンアプリはページをとても大きく作ります) · 最新のPCプログラムは適切な大きさに縮めて渡します。最新のPCプログラムを一度起動してください'),
    memory: LG('인식하다 메모리가 모자랐어요 · 페이지를 나눠서(몇 쪽씩) 다시 해 보세요', 'Ran out of memory while recognizing · split the PDF into fewer pages and try again', '認識中にメモリが足りなくなりました · ページを分けてもう一度お試しください'),
    lowres: LG('오선 간격이 너무 좁게 읽혔어요 (해상도가 낮아요) · 300dpi 이상으로 스캔하거나 더 크게 찍어 주세요', 'The staff lines are too close together (low resolution) · scan at 300 dpi or more, or take a closer photo', '五線の間隔が狭すぎます (解像度が低い) · 300dpi以上でスキャンするか大きく撮ってください'),
    highres: LG('오선 간격이 너무 넓게 읽혔어요 · 악보가 아닌 페이지(표지·글)이거나 한 부분만 크게 확대된 그림일 수 있어요', 'The staff spacing looks far too large · the page may not be music (cover/text) or is a big close-up', '五線の間隔が広すぎます · 楽譜でないページか、一部を大きく拡大した画像かもしれません'),
    nostaff: LG('이 페이지에서 오선(악보)을 찾지 못했어요 · 글만 있는 페이지거나, 너무 흐리거나 기울어진 스캔일 수 있어요', 'No staves (music) found on this page · it may be text only, or the scan is too blurry or tilted', 'このページで五線(楽譜)が見つかりません · 文字だけのページか、ぼやけ・傾きが強いスキャンかもしれません'),
    format: LG('인식 프로그램이 이 파일 형식을 읽지 못했어요', 'The recognizer cannot read this file type', '認識プログラムがこの形式を読めません'),
    server: (res && res.log) || LG('GitHub 서버에서 인식 준비에 실패했어요', 'The GitHub server failed to prepare recognition', 'GitHubサーバーで認識の準備に失敗しました'),
  }[r];
  return where + (t || LG('이 PDF에서 악보를 읽지 못했어요 · 아래 "자세히"에 인식 프로그램이 남긴 이유가 있어요', 'Could not read music from this PDF · the recognizer\'s reason is under "details" below', 'このPDFから楽譜を読めませんでした · 下の「詳しく」に理由があります'));
}
/** 가사 언어: auto(알아서) · ko · ja · en · zh */
const OMR_LANGS = ['auto', 'ko', 'ja', 'en', 'zh'];
/** 인식 결과 (한 번 인식하면 다시 안 돌려요 · 가사까지 읽은 결과는 따로 남겨요)
 *  want.lyrics = 'auto' | 'ko' | 'ja' | 'en' | 'zh' (가사 언어 · true 는 'ko') → 가사까지 읽은 결과가 필요해요 / 없으면 아무 결과나 */
async function getOmrXml(want) {
  want = want || {};
  if (want.lyrics && !OMR_LANGS.includes(want.lyrics)) want.lyrics = 'ko';
  if (!Pdf.file) { toast('먼저 PDF 악보를 여세요'); return null; }
  // 꾸밈음·X 머리 찾기를 바꾸면 남겨 둔 결과는 못 써요 (다른 설정으로 읽은 것)
  if (!!Pdf.omrSmall !== !!want.small) { Pdf.omrSongs = null; Pdf.omrXml = null; Pdf.omrLyr = null; Pdf.omrSmall = !!want.small; }
  if (want.engine) {             // 새 엔진은 곡 목록(Pdf.omrSongs)을 따로 남겨요
    if (Pdf.omrSongs && Pdf.omrSongsKey === (want.lyrics || 'none')) return Pdf.omrSongs[0].xml;
    Pdf.omrSongs = null;
  } else {
    if (want.lyrics ? Pdf.omrLyr && Pdf.omrLyrLang === want.lyrics : Pdf.omrXml) return want.lyrics ? Pdf.omrLyr : Pdf.omrXml;
    if (!want.lyrics && Pdf.omrLyr) return Pdf.omrLyr;
  }
  await omrLocalProbe();
  const api = OmrApi();
  if (!api || !api.omr_status) { modal(`<h2>자동 인식</h2><p>자동 인식은 <b>바탕화면 프로그램</b>(BFlat Studio)에서만 돼요. 브라우저에서는 PDF를 옆에 띄워 보면서 쓸 수 있어요.</p><div class="modal-btns"><button class="btn primary" data-close>확인</button></div>`); return null; }
  const st = await api.omr_status();
  if (st && st.cancel) return null;           // 휴대폰: PC 연결을 취소했어요
  if (!st || !st.ok) { omrInstallHelp(); return null; }
  const remote = api === MobileOmr, busy = $('#pdfBusy');
  if (remote) {
    const cloud = MobileOmr.mode === 'cloud';
    busy.querySelector('b').textContent = cloud ? LG('☁ 클라우드에서 악보 인식 중…', '☁ Recognizing in the cloud…', '☁ クラウドで楽譜を認識中…') : LG('PC에서 악보 인식 중…', 'Recognizing on the PC…', 'PCで楽譜を認識中…');
    busy.querySelector('span').textContent = cloud ? LG('보내는 중…', 'Sending…', '送信中…') : LG('페이지 수에 따라 몇 분 걸릴 수 있어요 · 앱을 닫지 말고 기다려 주세요', 'This can take a few minutes depending on pages · keep the app open', 'ページ数によって数分かかります · アプリを閉じずにお待ちください');
  }
  busy.hidden = false;
  try {
    if (want.engine && !remote) { busy.querySelector('b').textContent = LG('새 엔진으로 악보 인식 중…', 'Recognizing with the new engine…', '新しいエンジンで認識中…'); busy.querySelector('span').textContent = LG('제목·가사·코드까지 읽어요 · 한 쪽에 30초~1분쯤 걸려요', 'Reads title, lyrics and chords too · about 30 s–1 min per page', 'タイトル・歌詞・コードも読みます · 1ページ30秒〜1分'); }
    const res = await api.omr_pdf(await blobToB64(Pdf.omrFile || Pdf.file), Pdf.name, want.lyrics || false, !!want.engine, !!want.small);
    if (remote && res && (['net', 'timeout', 'http', 'lost', 'code', 'blocked'].includes(res.error) || /^cloud/.test(res.error || ''))) {
      if (res.error !== 'timeout') PcLink.okAt = 0;
      const cloud = /^cloud/.test(res.error);
      modal(`<h2>${cloud ? LG('클라우드 인식이 안 됐어요', 'Cloud recognition failed', 'クラウド認識に失敗しました') : LG('PC와 연결이 안 됐어요', 'Lost the PC link', 'PCとの接続に失敗しました')}</h2><p>${esc(MobileOmr.errText(res))}</p><div class="modal-btns"><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`);
      return null;
    }
    if (!res || res.error) {
      const why = res && (res.detail || (Array.isArray(res.log) ? res.log.join('\n') : res.log));
      modal(`<h2>${LG('자동 인식이 안 됐어요', 'Recognition failed', '自動認識できませんでした')}</h2><p>${esc(omrFailText(res))}</p>${why ? `<details><summary>${LG('인식 프로그램 기록 (자세히)', 'Recognizer log (details)', '認識プログラムの記録 (詳しく)')}</summary><pre class="omr-log">${esc(why)}</pre></details>` : ''}<div class="modal-btns"><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`, null, 'wide');
      return null;
    }
    // 새 인식 엔진 결과: 곡마다 따로 (제목·가사·코드를 한글 글자 인식으로 읽어 넣었어요)
    if (Array.isArray(res.songs) && res.songs.length) {
      Pdf.omrSongs = res.songs.map(sg => { let x = sg.xml; try { x = fixOmrXml(x); } catch (e) { console.error(e); } return Object.assign({}, sg, { xml: x }); });
      Pdf.omrSongsKey = want.lyrics || 'none';
      Pdf.omrEngineLog = res.log || [];
      Pdf.omrCount = 1;
      return Pdf.omrSongs[0].xml;
    }
    if (want.engine && res.engineMissing) toast(LG('새 인식 엔진이 아직 설치되지 않아 예전 방식으로 인식했어요 · PC 프로그램에서 한 번 설치해 주세요', 'The new engine is not installed yet, so the old method was used · install it once in the PC program', '新しい認識エンジンが未インストールのため従来の方法で認識しました'), 5200);
    const f = b64ToFile(res);
    const raw = /\.mxl$/i.test(res.name) ? await unzipMxl(await f.arrayBuffer()) : await f.text();
    let xml;
    try { xml = fixOmrXml(raw); } catch (e) { console.error(e); xml = raw; }
    try { xml = omrAddMarks(xml, res.marks); } catch (e) { console.error(e); }
    if (res.lyrics) { Pdf.omrLyr = xml; Pdf.omrLyrLang = want.lyrics || 'ko'; } else Pdf.omrXml = xml;
    Pdf.omrCount = res.count || 1;
    return xml;
  } finally {
    busy.hidden = true;
    if (remote || want.engine) { busy.querySelector('b').textContent = '악보 인식 중…'; busy.querySelector('span').textContent = '페이지 수에 따라 몇 분 걸릴 수 있어요'; }
  }
}
/**
 * PDF 첫 쪽 첫 오선 위에 스윙 표시(♫ = ♩♪³)가 있는지 그림으로 찾기
 * (Audiveris는 이 표시를 못 읽어요) — "=" 기호 왼쪽에 빔으로 묶인 기둥 두 개가 있으면 스윙
 */
async function detectSwing(file) {
  try {
    if (!window.pdfjsLib) return false;
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
    const doc = Pdf.doc || await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    Pdf.doc = doc;
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 2.5 });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const st = detectStaves(cv)[0]; if (!st) return false;
    const sp = st.space, W = cv.width;
    const x0 = Math.max(0, Math.round(st.left - 2 * sp)), x1 = Math.min(W, Math.round(st.left + (st.right - st.left) * 0.45));
    const y0 = Math.max(0, Math.round(st.top - 32 * sp)), y1 = Math.round(st.top - 2.5 * sp);
    if (y1 - y0 < 4 * sp) return false;
    const w = x1 - x0, h = y1 - y0;
    const d = ctx.getImageData(x0, y0, w, h).data;
    const ink = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; ink[i] = (r + g + b) / 3 < 110 && Math.max(r, g, b) - Math.min(r, g, b) < 60 ? 1 : 0; }
    // 덩어리(이어진 검은 부분) 나누기
    const lab = new Int32Array(w * h), comps = [];
    for (let i = 0; i < w * h; i++) {
      if (!ink[i] || lab[i]) continue;
      const c = { x0: w, y0: h, x1: 0, y1: 0, n: 0, id: comps.length + 1 }, stack = [i]; lab[i] = c.id;
      while (stack.length) {
        const p = stack.pop(), px = p % w, py = (p - px) / w;
        c.n++; if (px < c.x0) c.x0 = px; if (px > c.x1) c.x1 = px; if (py < c.y0) c.y0 = py; if (py > c.y1) c.y1 = py;
        for (const q of [p - 1, p + 1, p - w, p + w]) if (q >= 0 && q < w * h && ink[q] && !lab[q] && Math.abs((q % w) - px) <= 1) { lab[q] = c.id; stack.push(q); }
      }
      comps.push(c);
    }
    // "=": 가늘고 짧은 가로 막대 두 개가 위아래로
    const bars = comps.filter(c => { const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1; return cw >= 0.6 * sp && cw <= 2.2 * sp && ch <= 0.45 * sp && c.n >= cw * 0.7; });
    for (const a of bars) for (const b of bars) {
      if (b === a || b.y0 <= a.y1) continue;
      const gap = b.y0 - a.y1, ov = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      if (gap < 0.15 * sp || gap > 1.1 * sp || ov < 0.6 * Math.min(a.x1 - a.x0, b.x1 - b.x0)) continue;
      // 왼쪽 음표 덩어리: 기둥(세로로 긴 검은 줄)이 두 개 + 위쪽을 잇는 빔
      const left = comps.filter(c => c.x1 < a.x0 && c.x1 > a.x0 - 6 * sp && c.y1 > a.y0 - 4 * sp && c.y0 < b.y1 + 3 * sp && (c.y1 - c.y0) >= 2 * sp);
      for (const c of left) {
        const stems = [];
        for (let x = c.x0; x <= c.x1; x++) {
          let run = 0, best = 0;
          for (let y = c.y0; y <= c.y1; y++) { if (lab[y * w + x] === c.id) { run++; if (run > best) best = run; } else run = 0; }
          if (best >= 1.8 * sp) { const last = stems[stems.length - 1]; if (last && x - last.x1 <= 1) last.x1 = x; else stems.push({ x0: x, x1: x }); }
        }
        if (stems.length < 2) continue;
        const s1 = stems[0], s2 = stems[stems.length - 1];
        if (s2.x0 - s1.x1 < 0.8 * sp) continue;
        // 빔: 기둥 사이 위쪽에 가로로 이어진 검은 띠
        let beam = false;
        for (let y = c.y0; y <= c.y0 + 0.8 * sp && !beam; y++) {
          let cnt = 0; for (let x = s1.x1; x <= s2.x0; x++) if (lab[y * w + x] === c.id) cnt++;
          if (cnt >= 0.85 * (s2.x0 - s1.x1 + 1)) beam = true;
        }
        if (beam) return true;
      }
    }
    return false;
  } catch (e) { console.error(e); return false; }
}
/** 가사 읽기에 필요한 글자 인식 데이터 (처음 한 번만 받아요) */
async function ensureOcr() {
  const api = OmrApi();
  const st = await api.omr_status();
  if (st && st.cancel) return null;            // 휴대폰: PC 연결을 취소했어요 → 인식도 그만
  if (st && st.ocr && st.ocr.length) return true;
  const remote = api === MobileOmr;
  const go = await new Promise(res => modal(`<h2>가사 인식 준비</h2>
    <p>가사(글자)를 읽으려면 <b>글자 인식 데이터</b>(영어·한글, 약 40MB)가 필요해요. 처음 한 번만 받으면 다음부터는 바로 돼요.</p>
    <p class="muted small">${remote ? LG('받는 곳: Tesseract OCR 공식 저장소 (github.com/tesseract-ocr/tessdata) · 휴대폰이 아니라 <b>연결한 PC</b>의 BFlat Studio 폴더에 받아요.', 'Source: the official Tesseract OCR repository (github.com/tesseract-ocr/tessdata) · it is saved on the <b>connected PC</b>, not the phone.', '取得元: Tesseract OCR 公式リポジトリ (github.com/tesseract-ocr/tessdata) · スマホではなく<b>接続したPC</b>に保存します。') : '받는 곳: Tesseract OCR 공식 저장소 (github.com/tesseract-ocr/tessdata) · 이 PC의 BFlat Studio 폴더에만 저장해요.'}</p>
    <div class="modal-btns"><button class="btn" data-close>가사 없이 인식</button><button class="btn primary" data-ok>받고 시작</button></div>`, md => {
      md.querySelector('[data-ok]').addEventListener('click', () => { App.onModalClose = null; closeModal(); res(true); });
      App.onModalClose = () => res(false);
    }));
  if (!go) return false;
  $('#pdfBusy').hidden = false;
  try {
    const r = await api.ocr_install();
    if (r && r.langs && r.langs.length) return true;
    toast('글자 인식 데이터를 받지 못했어요 (인터넷 연결을 확인해 주세요) · 가사 없이 인식할게요', 4200);
    return false;
  } finally { $('#pdfBusy').hidden = true; }
}
/** PDF 자동 인식 → 고칠 수 있는 BFlat 악보로 열기 */
async function pdfRecognize() {
  if (!Pdf.file) { toast('먼저 PDF 악보를 여세요'); return; }
  let lyrics = false, lyrLang = 'auto', small = false;
  try { lyrics = localStorage.getItem('bflat.omrLyrics') === '1'; lyrLang = localStorage.getItem('bflat.omrLyrLang2') || 'auto'; small = localStorage.getItem('bflat.omrSmall') === '1'; } catch (e) { }
  const ok = await new Promise(res => modal(`<h2>자동 인식 → 악보로</h2><p>PDF 속 음표를 읽어 <b>새 악보</b>로 열어요.${App.blank ? '' : ' 지금 악보는 되돌리기(Ctrl+Z)할 수 있지만, 따로 남기려면 먼저 저장하세요.'}</p>
    ${Pdf.space && Pdf.space < OMR_MIN_SPACE ? `<p class="small" style="color:var(--red);font-weight:600" data-notr>${esc(lowResText())}</p>` : ''}
    <label class="omr-lyr"><input type="checkbox" id="omrLyr"${lyrics ? ' checked' : ''}> <b>가사도 함께 가져올까요?</b></label>
    <p class="muted small" style="margin-top:4px">가사가 있는 악보면 체크하세요. 가사를 읽어 음표 하나하나에 맞춰 넣어요 (시간이 조금 더 걸려요).</p>
    <div class="omr-lyr-lang" style="margin:2px 0 6px 22px" data-notr>${LG('가사 언어', 'Lyrics language', '歌詞の言語')}:
      ${[['auto', LG('알아서', 'Auto', '自動')], ['ko', LG('한국어', 'Korean', '韓国語')], ['ja', LG('일본어', 'Japanese', '日本語')], ['en', LG('영어', 'English', '英語')], ['zh', LG('중국어', 'Chinese', '中国語')]].map(([v, t]) => `<label style="margin-left:8px;white-space:nowrap;display:inline-block"><input type="radio" name="omrLyrLang" value="${v}"${lyrLang === v ? ' checked' : ''}> ${t}</label>`).join('')}
      <div class="muted small" style="margin-top:3px">${LG('잘 모르겠으면 "알아서" · 언어를 잘못 알아보면 직접 골라 주세요', 'Not sure? Use Auto · pick one yourself if it guesses wrong', '迷ったら「自動」· 間違えたら自分で選んでください')}</div></div>
    <label class="omr-lyr"><input type="checkbox" id="omrSmall"${small ? ' checked' : ''}> <b>${LG('꾸밈음 · 박자치기(X 머리)도 찾기', 'Also find grace notes · X noteheads', '装飾音・X 符頭も探す')}</b></label>
    <p class="muted small" style="margin-top:4px">${LG('꾸밈음이나 X 머리가 있는 악보만 체크하세요. 작은 음표까지 찾느라 <b>다른 음표·박자를 더 많이 틀릴 수 있어요</b> (시험한 악보: 박자 틀린 마디 20% → 26%). 새 인식 엔진은 두 인식 결과 중 더 정확한 쪽을 골라서, 그 결과에 없는 꾸밈음은 빠질 수 있어요.못 찾은 꾸밈음은 음표 탭의 "꾸밈음" 버튼으로 넣을 수 있어요.', 'Tick only for scores with grace notes or X noteheads. Looking for small notes can <b>misread other notes and beats more often</b> (in a test: wrong-beat measures 20% → 26%). The new engine picks the more accurate of two results, so grace notes missing from that one may be left out. Add missed ones with the "Grace" button in the Notes tab.', '装飾音やX符頭がある楽譜だけチェックしてください。小さい音符まで探すため<b>他の音符・拍の誤りが増えることがあります</b> (テスト: 拍の誤り 20% → 26%)。新しいエンジンは2つの認識結果のうち正確な方を選ぶので、そちらにない装飾音は入らないことがあります。見つからない装飾音は音符タブの「装飾音」ボタンで入れられます。')}</p>
    <p class="muted small">인쇄된 깨끗한 악보일수록 잘 읽어요. 셈여림표(f, p …)는 넣지 않아요. 틀린 음·박자는 옆의 PDF를 보면서 고쳐 주세요.</p>
    <p class="muted small">${LG('한 파일에 여러 곡(예: 찬송가 여러 장)이 들어 있으면, 섞이지 않게 1곡씩 나눠서 변환하고 곡 이름으로 내 악보함에 저장해요.', 'If the file has several songs (e.g. several hymns), each song is converted separately and saved to My scores by its title.', '1つのファイルに複数の曲(例: 讃美歌数曲)があれば、混ざらないよう1曲ずつ変換し、曲名でマイ楽譜に保存します。')}</p>
    <div class="modal-btns"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>인식 시작</button></div>`, md => {
      md.querySelector('[data-ok]').addEventListener('click', () => {
        lyrics = $('#omrLyr', md).checked;
        small = $('#omrSmall', md).checked;
        const lr = md.querySelector('input[name="omrLyrLang"]:checked'); if (lr) lyrLang = lr.value;
        App.onModalClose = null; closeModal(); res(true);
      });
      App.onModalClose = () => res(false);
    }));
  if (!ok) return;
  try { localStorage.setItem('bflat.omrLyrics', lyrics ? '1' : '0'); localStorage.setItem('bflat.omrLyrLang2', lyrLang); localStorage.setItem('bflat.omrSmall', small ? '1' : '0'); } catch (e) { }
  await omrLocalProbe();
  const api = OmrApi();
  if (lyrics && api && api.ocr_install) { const o = await ensureOcr(); if (o === null) return; if (!o) lyrics = false; }
  if (lyrics) lyrics = lyrLang;          // OMR_LANGS → 글자 인식 언어 (omr/lyrics.py)
  const engine = await ensureEngine(api); if (engine === null) return;
  const raw = await getOmrXml({ lyrics, engine, small }); if (!raw) return;
  // 여러 곡이 든 PDF(찬송가 책 등) → 안내하고 1곡씩 나눠서 변환 · 내 악보함에 곡 이름으로 저장
  let songs = [];
  if (engine && Pdf.omrSongs) songs = Pdf.omrSongs.map(sg => ({ xml: sg.xml, title: sg.title, pages: sg.pages || [1, 1], measures: sg.measures, engine: sg.engine }));
  else { try { songs = omrSplitSongs(raw); } catch (e) { console.error(e); } }
  if (songs.length > 1) {
    const how = await omrMultiSongDialog(songs);
    if (!how) return;
    if (how === 'split') return omrSaveSongs(songs, lyrics);
  }
  let xml = songs.length === 1 && engine && Pdf.omrSongs ? songs[0].xml : raw;
  if (songs.length > 1 && engine && Pdf.omrSongs) {
    // 한 악보로 합치기: 새 엔진은 곡마다 따로 만들어서, 예전 방식(Audiveris 한 번)으로 다시 인식해요
    toast(LG('한 악보로 합치려고 예전 방식으로 한 번 더 인식해요', 'Recognizing once more with the old method to combine', '一つにまとめるため従来の方法で再認識します'), 4000);
    xml = await getOmrXml({ lyrics, small }); if (!xml) return;
  }
  try { xml = omrForImport(raw, { lyrics }); } catch (e) { console.error(e); }
  const swing = await detectSwing(Pdf.omrFile || Pdf.file);
  leavePdfOnly();
  if (Pdf.solOn) pdfSolOff();
  await openFile(new File([xml], Pdf.name.replace(/\.pdf$/i, '') + '.musicxml'));
  // 원래 악보 줄 나눔 그대로면 빽빽한 줄에서 음표가 겹칠 수 있어요 → 그런 줄만 나눠요 · 스윙 표시
  const sNow = S();
  const fit = refitLines(sNow);
  if (swing) sNow.swing = true;
  if (fit || swing) changed();
  const gotLyr = lyrics && App.s.measures.some(m => Object.values(m.lyrics || {}).some(Boolean));
  const msg = Pdf.omrCount > 1 ? `인식했어요 (악장 ${Pdf.omrCount}개 중 첫 번째)` : '인식했어요';
  // 휴대폰·태블릿 세로: 원본은 숨겨 두고(지우지 않아요) 악보를 크게 · 가로: 원본 반 · 악보 반
  const port = isTouchUI() && innerWidth <= innerHeight;
  if (port) hidePdf(true); else showPdfPanel();
  toast(msg + (lyrics ? (gotLyr ? ' · 가사도 넣었어요' : ' · 가사는 찾지 못했어요') : '') + (port ? ' · 원본은 왼쪽 아래 "📄 원본"으로 보며 고쳐 주세요' : ' · 틀린 곳은 옆의 PDF를 보며 고쳐 주세요'), 4600);
}
/**
 * 새 인식 엔진 쓸까? → true(새 엔진) · false(예전 방식) · null(취소)
 *  - 휴대폰: 항상 요청해요 (클라우드는 늘 있고, PC에 없으면 PC가 예전 방식으로 하고 알려 줘요)
 *  - PC: 설치돼 있으면 바로 · 없으면 설치할지 물어봐요 (처음 한 번 · 몇 분)
 */
async function ensureEngine(api) {
  if (!api) return false;
  if (api === MobileOmr) return true;
  if (!api.engine_status) return false;
  let st; try { st = await api.engine_status(); } catch (e) { return false; }
  if (st && st.ok) return true;
  let skip = false; try { skip = localStorage.getItem('bflat.engineSkip') === '1'; } catch (e) { }
  if (skip) return false;
  const how = await new Promise(res => modal(`<h2>${LG('더 정확한 새 인식 엔진', 'A more accurate recognition engine', 'より正確な新しい認識エンジン')}</h2>
    <p>${LG('책을 스캔한 찬송가처럼 <b>오선 사이에 가사가 여러 줄</b> 있는 악보를 훨씬 정확하게 읽어요. <b>제목 · 1~5절 가사 · 코드</b>를 한글 글자 인식으로 읽어서 음표마다 넣고, 음표는 인공지능(homr)과 Audiveris 중 더 정확한 쪽을 골라요.', 'Reads scores with <b>several lines of lyrics between the staves</b> (e.g. scanned hymnals) much more accurately: <b>title, verses and chords</b> by Korean text recognition, and notes by the better of an AI engine (homr) and Audiveris.', '五線の間に歌詞が何行もある楽譜をより正確に読みます。')}</p>
    <p class="muted small">${st && st.python ? LG('처음 한 번 설치가 필요해요 · 인터넷으로 약 500MB를 받고 5~10분쯤 걸려요. 설치하는 동안 프로그램을 닫지 마세요.', 'Needs a one-time install · about 500 MB download, 5–10 minutes. Keep the program open.', '初回のみインストールが必要です · 約500MB、5〜10分') : LG('이 PC에 파이썬(3.10~3.12)이 없어서 설치할 수 없어요. python.org 에서 파이썬을 설치하면 쓸 수 있어요. 지금은 예전 방식으로 인식해요.', 'Python 3.10–3.12 is not installed on this PC, so the engine cannot be installed (get it from python.org). Using the old method now.', 'このPCにPython(3.10〜3.12)がないためインストールできません')}</p>
    <div class="modal-btns"><button class="btn" data-old>${LG('이번엔 예전 방식으로', 'Use the old method', '今回は従来の方法')}</button><button class="btn" data-never>${LG('다시 묻지 않기', "Don't ask again", '今後表示しない')}</button>${st && st.python ? `<button class="btn primary" data-inst>${LG('설치하고 인식 (추천)', 'Install and recognize (recommended)', 'インストールして認識')}</button>` : ''}</div>`, md => {
    const b = (sel, v) => { const el = md.querySelector(sel); if (el) el.addEventListener('click', () => { App.onModalClose = null; closeModal(); res(v); }); };
    b('[data-old]', 'old'); b('[data-never]', 'never'); b('[data-inst]', 'inst');
    App.onModalClose = () => res(null);
  }));
  if (how === null) return null;
  if (how === 'never') { try { localStorage.setItem('bflat.engineSkip', '1'); } catch (e) { } return false; }
  if (how !== 'inst') return false;
  const busy = $('#pdfBusy');
  busy.querySelector('b').textContent = LG('새 인식 엔진 설치 중…', 'Installing the new engine…', '新しいエンジンをインストール中…');
  busy.querySelector('span').textContent = LG('약 500MB를 받아요 · 5~10분쯤 걸려요 · 프로그램을 닫지 마세요', 'Downloading about 500 MB · 5–10 minutes · keep the program open', '約500MBをダウンロード · 5〜10分');
  busy.hidden = false;
  let r;
  try { r = await api.engine_install(); } catch (e) { r = { error: 'run', log: [String(e)] }; }
  busy.hidden = true;
  busy.querySelector('b').textContent = '악보 인식 중…'; busy.querySelector('span').textContent = '페이지 수에 따라 몇 분 걸릴 수 있어요';
  if (r && r.ok) { toast(LG('새 인식 엔진을 설치했어요', 'New engine installed', '新しいエンジンをインストールしました')); return true; }
  const why = { python: LG('파이썬(3.10~3.12)을 찾지 못했어요', 'Python 3.10–3.12 not found', 'Pythonが見つかりません'), pip: LG('부품을 받지 못했어요 (인터넷 연결을 확인해 주세요)', 'Could not download the parts (check the internet)', '部品をダウンロードできませんでした'), models: LG('인공지능 모델을 받지 못했어요 (인터넷 연결을 확인해 주세요)', 'Could not download the AI models', 'AIモデルをダウンロードできませんでした'), timeout: LG('설치가 너무 오래 걸려서 멈췄어요', 'Install took too long', '時間がかかりすぎました') }[r && r.error] || LG('설치하지 못했어요', 'Install failed', 'インストールできませんでした');
  await new Promise(res => modal(`<h2>${LG('새 엔진을 설치하지 못했어요', 'Could not install the new engine', 'インストールできませんでした')}</h2><p>${esc(why)} · ${LG('이번엔 예전 방식으로 인식할게요.', 'Using the old method this time.', '今回は従来の方法で認識します。')}</p>${r && r.log ? `<details><summary>${LG('자세히', 'Details', '詳しく')}</summary><pre class="omr-log">${esc([].concat(r.log).join('\n'))}</pre></details>` : ''}<div class="modal-btns"><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`, () => { App.onModalClose = () => res(); }, 'wide'));
  return false;
}
/** 여러 곡 PDF: 곡 이름 (글자 인식으로 못 읽었으면 "파일 이름 (N번째 곡)") */
function omrSongName(sg, k) {
  const base = (Pdf.name || LG('악보', 'Score', '楽譜')).replace(/\.(pdf|png|jpe?g|hwpx?|webp|gif|bmp|tiff?)$/i, '');
  return sg.title || LG(`${base} (${k + 1}번째 곡)`, `${base} (song ${k + 1})`, `${base} (${k + 1}曲目)`);
}
/** 여러 곡이 든 걸 알았을 때 안내 → 'split'(1곡씩 · 추천) · 'one'(한 악보로) · null(취소) */
function omrMultiSongDialog(songs) {
  // (쪽 번호는 안 보여 줘요: Audiveris가 한 쪽을 둘로 나눠 세는 일이 있어서 PDF 쪽 번호와 다를 수 있어요)
  return new Promise(res => modal(`<h2>${LG(`악보가 ${songs.length}곡 들어 있어요`, `This file has ${songs.length} songs`, `楽譜が${songs.length}曲入っています`)}</h2>
    <p>${LG('여러 곡을 한 번에 하나의 악보로 변환하면 곡마다 다른 <b>박자·조성·제목이 섞이는 오류</b>가 생길 수 있어요.', 'Converting several songs into one score can <b>mix up time signatures, keys and titles</b> between songs.', '複数の曲を一つの楽譜に変換すると、曲ごとの<b>拍子・調・タイトルが混ざる誤り</b>が起きることがあります。')}</p>
    <p>${LG('그래서 <b>1곡씩 나눠서 자동 변환</b>하고, 변환된 악보는 <b>곡 이름으로 내 악보함에 저장</b>할게요.', 'So each song is <b>converted separately</b> and <b>saved to My scores by its title</b>.', 'そのため<b>1曲ずつ分けて変換</b>し、<b>曲名でマイ楽譜に保存</b>します。')}</p>
    <ol class="omr-songs" data-notr>${songs.map((sg, k) => `<li><b>${esc(omrSongName(sg, k))}</b> <span class="muted small">${LG(`${sg.measures}마디`, `${sg.measures} measures`, `${sg.measures}小節`)}</span></li>`).join('')}</ol>
    <p class="muted small">${LG('곡 이름은 글자 인식으로 읽어서 틀릴 수 있어요. 저장한 뒤 내 악보함에서 ✎로 고칠 수 있어요.', 'Titles are read by text recognition and may be wrong. Rename them in My scores (✎).', '曲名は文字認識なので間違うことがあります。マイ楽譜の✎で直せます。')}</p>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button><button class="btn" data-one>${LG('한 악보로 합쳐서 열기', 'Open as one score', '一つの楽譜で開く')}</button><button class="btn primary" data-split>${LG('1곡씩 나눠서 변환 · 저장', 'Convert & save each song', '1曲ずつ変換・保存')}</button></div>`, md => {
    md.querySelector('[data-split]').addEventListener('click', () => { App.onModalClose = null; closeModal(); res('split'); });
    md.querySelector('[data-one]').addEventListener('click', () => { App.onModalClose = null; closeModal(); res('one'); });
    App.onModalClose = () => res(null);
  }));
}
/** 곡마다: 다듬기 → 악보 만들기 → 내 악보함에 곡 이름으로 저장 → 첫 곡을 열고 결과 알려 주기 */
async function omrSaveSongs(songs, lyrics) {
  const busy = $('#pdfBusy');
  if (busy) { busy.hidden = false; busy.querySelector('b').textContent = LG('1곡씩 나눠서 변환하는 중…', 'Converting each song…', '1曲ずつ変換中…'); }
  let swing = false;
  try { swing = await detectSwing(Pdf.omrFile || Pdf.file); } catch (e) { }
  const done = [];
  for (let k = 0; k < songs.length; k++) {
    const sg = songs[k], name = omrSongName(sg, k);
    if (busy) busy.querySelector('span').textContent = `${k + 1} / ${songs.length} · ${name}`;
    try {
      let xml = sg.xml;
      try { xml = omrForImport(xml, { lyrics }); } catch (e) { console.error(e); }
      const s = importMusicXML(xml);
      s.title = name;
      try { refitLines(s); } catch (e) { console.error(e); }
      if (swing) s.swing = true;
      const r = await Lib.save(s, null);
      if (!r || r.error) done.push({ name, ok: false, why: r && r.error === 'full' ? LG('내 악보함이 꽉 찼어요', 'My scores is full', 'マイ楽譜がいっぱいです') : LG('저장하지 못했어요', 'Could not save', '保存できませんでした') });
      else done.push({ name, ok: true, id: r.id, s, measures: s.measures.length, lyr: s.measures.some(m => Object.values(m.lyrics || {}).some(Boolean)) });
    } catch (e) {
      console.error(e);
      done.push({ name, ok: false, why: LG('악보로 만들지 못했어요: ', 'Could not build the score: ', '楽譜にできませんでした: ') + e.message });
    }
  }
  if (busy) busy.hidden = true;
  // 첫 번째로 저장된 곡을 편집 화면에 열어요
  const first = done.find(d => d.ok);
  if (first) {
    leavePdfOnly();
    if (Pdf.solOn) pdfSolOff();
    stopPlay(); if (!App.blank) History.push(App.s);
    App.s = first.s; App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.libId = first.id; LibRecent.touch(first.id);
    if (App.blank) leaveBlank();
    if (Native()) Native().set_title(first.name);
    buildSubbar(); changed();
  }
  const okN = done.filter(d => d.ok).length;
  modal(`<h2>${okN === done.length ? LG(`${okN}곡을 내 악보함에 저장했어요`, `Saved ${okN} songs to My scores`, `${okN}曲をマイ楽譜に保存しました`) : LG(`${done.length}곡 중 ${okN}곡을 저장했어요`, `Saved ${okN} of ${done.length} songs`, `${done.length}曲中${okN}曲を保存しました`)}</h2>
    <ol class="omr-songs" data-notr>${done.map(d => `<li>${d.ok ? '✓' : '✗'} <b>${esc(d.name)}</b> <span class="muted small">${d.ok ? LG(`${d.measures}마디`, `${d.measures} measures`, `${d.measures}小節`) + (lyrics ? ' · ' + (d.lyr ? LG('가사 있음', 'lyrics', '歌詞あり') : LG('가사 못 찾음', 'no lyrics found', '歌詞なし')) : '') : esc(d.why)}</span></li>`).join('')}</ol>
    ${first ? `<p class="muted small">${LG(`지금 화면에는 첫 곡 「${esc(first.name)}」을 열었어요. 다른 곡은 파일 ▾ → 내 악보함에서 열어요. 틀린 음·박자는 PDF를 보며 고쳐 주세요.`, `The first song "${esc(first.name)}" is open now. Open the others from File ▾ → My scores.`, `最初の曲「${esc(first.name)}」を開きました。他の曲は ファイル ▾ → マイ楽譜 から開けます。`)}</p>` : ''}
    <div class="modal-btns"><button class="btn" data-lib>${LG('내 악보함 열기', 'Open My scores', 'マイ楽譜を開く')}</button><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`, md => {
    md.querySelector('[data-lib]').addEventListener('click', () => { closeModal(); libraryDialog(); });
  });
  return done;
}
/* ----- PDF 위에 바로 계이름 ----- */
async function pdfSolfa() {
  if (Pdf.solOn) return pdfSolOff();
  const xml = await getOmrXml({ small: Pdf.omrSmall }); if (!xml) return;   // 이미 읽은 결과가 있으면 그대로
  // 새 엔진이 여러 곡으로 나눴으면 모든 곡을 쪽 번호대로 합쳐요 (첫 곡만 쓰면 뒤쪽 쪽은 계이름이 안 나와요)
  Pdf.lay = Pdf.omrSongs && Pdf.omrSongs.length > 1 ? (omrLayoutSongs(Pdf.omrSongs) || omrLayout(xml)) : omrLayout(xml);
  if (!Pdf.lay.items.length) { toast('계이름을 적을 음표를 찾지 못했어요'); return; }
  Pdf.solStaves = Pdf.lay.staves.map(() => true);
  Pdf.solStyle = Pdf.solStyle || 'ko';
  Pdf.solOn = true;
  $('#btnPdfSol').textContent = '원래 PDF 보기';
  $('#pdfFrame').hidden = true; $('#pdfView').hidden = true;
  $('#pdfSolView').hidden = false;
  buildPdfSolBar();
  await renderPdfPages();
  drawPdfSol();
}
function pdfSolOff() {
  Pdf.solOn = false;
  document.body.classList.remove('print-pdfsol');
  $('#btnPdfSol').textContent = '계이름 넣기';
  $('#pdfSolView').hidden = true; $('#pdfSolBar').hidden = true;
  showPdfBase();
}
function buildPdfSolBar() {
  const bar = $('#pdfSolBar');
  bar.innerHTML = `<b>계이름</b>${Pdf.lay.staves.map((st, g) => `<button class="chip${Pdf.solStaves[g] ? ' on' : ''}" data-psol="${g}">${esc(st.label)}</button>`).join('')}
    <span class="sep"></span><button class="chip${Pdf.solStyle !== 'abc' ? ' on' : ''}" data-pstyle="ko">도레미</button><button class="chip${Pdf.solStyle === 'abc' ? ' on' : ''}" data-pstyle="abc">CDE</button>
    <span class="grow"></span><button class="btn" data-act="pdfSolPrint">인쇄 · PDF로 저장</button>`;
  bar.hidden = false;
  $$('[data-psol]', bar).forEach(b => b.addEventListener('click', () => { const g = +b.dataset.psol; Pdf.solStaves[g] = !Pdf.solStaves[g]; b.classList.toggle('on', Pdf.solStaves[g]); drawPdfSol(); }));
  $$('[data-pstyle]', bar).forEach(b => b.addEventListener('click', () => { Pdf.solStyle = b.dataset.pstyle; $$('[data-pstyle]', bar).forEach(x => x.classList.toggle('on', x === b)); drawPdfSol(); }));
}
/** pdf.js 로 PDF 쪽을 그림으로 (한 번만) */
async function renderPdfPages() {
  const view = $('#pdfSolView');
  if (Pdf.canvases && Pdf.canvases.length) return;
  if (!window.pdfjsLib) { toast('PDF 그리기 도구를 불러오지 못했어요'); return; }
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
  $('#pdfBusy').hidden = false;
  try {
    Pdf.doc = Pdf.doc || await pdfjsLib.getDocument({ data: new Uint8Array(await Pdf.file.arrayBuffer()) }).promise;
    view.innerHTML = '';
    Pdf.canvases = [];
    const cw = Math.min(1100, Math.max(400, view.clientWidth - 28));
    for (let n = 1; n <= Pdf.doc.numPages; n++) {
      const page = await Pdf.doc.getPage(n);
      const vp1 = page.getViewport({ scale: 1 });
      const scale = cw / vp1.width * (window.devicePixelRatio || 1) * 1.5;
      const vp = page.getViewport({ scale });
      const box = document.createElement('div'); box.className = 'sol-page'; box.ptW = vp1.width; box.ptH = vp1.height; box.style.width = `calc(${cw}px * var(--pz, 1))`;   // 확대·축소 (계이름도 같이 커져요)
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      box.appendChild(cv); view.appendChild(box);
      await page.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: vp }).promise;
      box.staves = detectStaves(cv);
      try { box.glyphs = await pdfMusicGlyphs(page, vp); } catch (e) { console.error(e); box.glyphs = []; }
      if (!box.glyphs.length) {   // 스캔·사진 쪽: 회색·끊긴 오선도 찾아서 더 많이 찾은 쪽으로
        const st2 = detectStaves(cv, { dark: 560, gap: 8 });
        if (st2.length > box.staves.length) box.staves = st2;
      }
      Pdf.canvases.push(box);
    }
  } finally { $('#pdfBusy').hidden = true; }
}
/** 악보 프로그램(MuseScore·Finale·Sibelius 등)에서 만든 PDF: 음표 머리 · 임시표가 악보 글꼴 글자로 들어 있어요
 *  → 글자 자리를 그대로 읽어요 (캔버스 픽셀 · x = 머리 가운데 · y = 머리 가운데 높이 · size = 글자 크기). 스캔·사진 PDF는 빈 목록
 *  - SMuFL 글꼴 (MuseScore Leland · Bravura · Petaluma · 새 Finale 등): 유니코드 사용자 영역 U+E0A0~
 *  - Sonata 배치 글꼴 (Finale Maestro · Chaconne · Engraver · Jazz · Petrucci, Sibelius Opus 등): Ï ú w · b # n */
const SMUFL_HEAD = { 0xE0A0: 'whole', 0xE0A2: 'whole', 0xE0A3: 'half', 0xE0A4: 'black' };
const SMUFL_ACC = { 0xE260: -1, 0xE261: 0, 0xE262: 1, 0xE263: 2, 0xE264: -2 };
const SONATA_HEAD = { 0xCF: 'black', 0xFA: 'half', 0x77: 'whole', 0x57: 'whole' };
const SONATA_ACC = { 0x62: -1, 0x6E: 0, 0x23: 1, 0xDC: 2, 0xBA: -2 };
const SONATA_FONT = /maestro|chaconne|engraver|jazz|petrucci|opus|sonata|broadway|copyist|reprise|inkpen|golden|norfolk|helsinki|pori|tamburo|haydn|leipzig|mozart|sebastian|november|toccata|music ?font|musical/i;
/** 글자마다 진짜 자리: PDF 그리기 명령(연산자 목록)을 처음부터 따라가며 계산해요
 *  (pdf.js 글자 목록은 높이가 조금 다른 글자를 한 줄로 합치면서 첫 글자 높이만 남겨요 — 반 칸 올린 음표 머리가 틀려요) */
async function pdfMusicGlyphs(page, vp) {
  const fam = {}, fmx = {};
  const fontOf = fn => { try { return page.commonObjs.get(fn) || null; } catch (e) { return null; } };
  const famOf = fn => {
    if (fn in fam) return fam[fn];
    const nm = (fontOf(fn) || {}).name || '';
    return (fam[fn] = SONATA_FONT.test(nm) && !/text|txt/i.test(nm) ? 'sonata' : '');
  };
  const T = pdfjsLib.Util.transform, O = pdfjsLib.OPS;
  const opl = await page.getOperatorList();
  const out = [];
  let g = { ctm: [1, 0, 0, 1, 0, 0], font: '', size: 0, rise: 0, cs: 0, ws: 0, hs: 1, lead: 0 };
  const stack = [];
  let tm = [1, 0, 0, 1, 0, 0], tlm = [1, 0, 0, 1, 0, 0];
  const show = arr => {
    const fm = fmx[g.font] || (fmx[g.font] = ((fontOf(g.font) || {}).fontMatrix) || [0.001, 0, 0, 0.001, 0, 0]);
    const son = famOf(g.font) === 'sonata';
    arr.forEach(gl => {
      if (typeof gl === 'number') { tm = T(tm, [1, 0, 0, 1, -gl * g.size * 0.001 * g.hs, 0]); return; }
      if (!gl) return;
      const adv = (gl.width || 0) * fm[0] * g.size;
      const u = gl.unicode || '';
      if (u.length === 1) {
        const code = u.codePointAt(0), pua = code >= 0xE000 && code <= 0xF8FF;
        const isHead = pua ? SMUFL_HEAD[code] : son ? SONATA_HEAD[code] : undefined;
        const acc = pua ? SMUFL_ACC[code] : son ? SONATA_ACC[code] : undefined;
        if (isHead || acc !== undefined) {
          const trm = T(vp.transform, T(g.ctm, T(tm, [g.size * g.hs, 0, 0, g.size, 0, g.rise])));
          const w = Math.hypot(trm[0], trm[1]) * (gl.width || 0) * fm[0], size = Math.hypot(trm[2], trm[3]);
          if (isHead) out.push({ kind: 'head', type: isHead, x: trm[4] + w / 2, y: trm[5], size, w });
          else out.push({ kind: 'acc', alter: acc, x: trm[4] + w / 2, y: trm[5], size });
        }
      }
      tm = T(tm, [1, 0, 0, 1, (adv + g.cs + (gl.isSpace ? g.ws : 0)) * g.hs, 0]);
    });
  };
  const { fnArray: F, argsArray: A } = opl;
  for (let i = 0; i < F.length; i++) {
    const f = F[i], a = A[i];
    switch (f) {
      case O.save: stack.push(Object.assign({}, g)); break;
      case O.restore: if (stack.length) g = stack.pop(); break;
      case O.transform: g.ctm = T(g.ctm, a); break;
      case O.paintFormXObjectBegin: stack.push(Object.assign({}, g)); if (a && Array.isArray(a[0]) && a[0].length === 6) g.ctm = T(g.ctm, a[0]); break;
      case O.paintFormXObjectEnd: if (stack.length) g = stack.pop(); break;
      case O.beginText: tm = [1, 0, 0, 1, 0, 0]; tlm = [1, 0, 0, 1, 0, 0]; break;
      case O.setFont: g.font = a[0]; g.size = a[1]; break;
      case O.setTextRise: g.rise = a[0]; break;
      case O.setCharSpacing: g.cs = a[0]; break;
      case O.setWordSpacing: g.ws = a[0]; break;
      case O.setHScale: g.hs = a[0] / 100; break;
      case O.setLeading: g.lead = -a[0]; break;
      case O.setTextMatrix: tm = a.slice(0, 6); tlm = a.slice(0, 6); break;
      case O.moveText: tlm = T(tlm, [1, 0, 0, 1, a[0], a[1]]); tm = tlm.slice(); break;
      case O.setLeadingMoveText: g.lead = a[1]; tlm = T(tlm, [1, 0, 0, 1, a[0], a[1]]); tm = tlm.slice(); break;
      case O.nextLine: tlm = T(tlm, [1, 0, 0, 1, 0, g.lead]); tm = tlm.slice(); break;
      case O.showText: case O.showSpacedText: show(a[0] || []); break;
      default: break;
    }
  }
  return out;
}
/** 인식 결과에서 빠진 음(Audiveris가 화음 온음표 · 빽빽한 16분음표 · 아르페지오 화음 등을 자주 놓쳐요)을
 *  PDF 글자로 찾아 계이름 자리 만들기. 인식한 음과 같은 자리면 인식 결과를 그대로 믿어요.
 *  꾸밈음(작은 머리)은 인식 결과와 똑같이 건너뛰어요. */
function pdfMissedHeads(box, lay, pi, map, todo) {
  const glyphs = box.glyphs || [];
  let heads = glyphs.filter(g => g.kind === 'head'); if (!heads.length) return [];
  const sizes = heads.map(h => h.size).sort((a, b) => a - b), med = sizes[sizes.length >> 1];
  heads = heads.filter(h => h.size > med * 0.85);                  // 꾸밈음 · 작은 음표 빼기
  const accs = glyphs.filter(g => g.kind === 'acc' && g.size > med * 0.85);
  const keyOf = st => Object.keys(map).find(k => map[k] === st);
  const evAt = (list, g, sysI, xr, field, def) => {   // 이 자리 바로 앞에서 마지막으로 바뀐 값
    let v = def, bs = -1, bx = -Infinity;
    list.forEach(e => { if (e.g !== g || e.xr === null || e.xr === undefined) return; if (e.sys < sysI || (e.sys === sysI && e.xr <= xr)) { if (e.sys > bs || (e.sys === bs && e.xr >= bx)) { bs = e.sys; bx = e.xr; v = e[field]; } } });
    return v;
  };
  const SH = [3, 0, 4, 1, 5, 2, 6], FL = [6, 2, 5, 1, 4, 0, 3];   // ♯ 붙는 차례 F C G D A E B · ♭ 붙는 차례 B E A D G C F
  // 머리마다 놓인 오선 (덧줄 범위 안에서 가장 가까운 것) · 오선 칸 번호 (맨 윗줄 = 0, 반 칸씩)
  const staffOf = (x, y) => {
    let st = null, bd = Infinity;
    Object.values(map).forEach(f => { if (y < f.top - f.space * 10 || y > f.top + f.space * 12 || x < f.left - f.space || x > f.right + f.space) return; const d = Math.abs(y - (f.top + f.space * 2)); if (d < bd) { bd = d; st = f; } });
    return st;
  };
  // 1) 같은 x 줄(세로 줄)끼리 묶고 2) 2도로 붙은 음 때문에 옆으로 비킨 줄은 이웃 줄과 합쳐 한 화음으로
  let groups = [];
  heads.forEach(h => {
    const st = staffOf(h.x, h.y); if (!st) return;
    h.step = Math.round((h.y - st.top) / (st.space / 2));
    let gp = groups.find(z => z.st === st && Math.abs(z.x - h.x) < st.space * 0.6);
    if (!gp) { gp = { st, x: h.x, hs: [] }; groups.push(gp); }
    gp.hs.push(h);
  });
  for (let merged = true; merged;) {
    merged = false;
    for (let i = 0; i < groups.length && !merged; i++) for (let j = i + 1; j < groups.length && !merged; j++) {
      const A = groups[i], B = groups[j];
      // 비킨 머리는 정확히 머리 하나 폭만큼 옆에 있어요 (따로 친 이웃 음은 보통 더 멀어요)
      const hw = A.hs[0].w || A.st.space * 1.2;
      const dx = Math.abs(A.x - B.x);   // 온음표는 비킬 때 조금 겹쳐요
      if (A.st !== B.st || dx < hw * 0.6 || dx > hw * 1.2) continue;
      if (!A.hs.some(a => B.hs.some(b => Math.abs(a.step - b.step) === 1))) continue;
      // 기둥 쪽 줄(머리가 더 많은 줄)의 x 를 화음 자리로
      const keep = A.hs.length >= B.hs.length ? A : B, other = keep === A ? B : A;
      keep.hs.push(...other.hs); groups.splice(groups.indexOf(other), 1); merged = true;
    }
  }
  const out = [];
  groups.forEach(gp => {
    const key = keyOf(gp.st); if (!key) return;
    const [sysI, g] = key.split(':').map(Number);
    if (!Pdf.solStaves[g]) return;
    const st = gp.st, sys = lay.systems[sysI], u = st.space / 10;
    // 인식 결과에 이 자리 음이 있으면: 머리 수가 같거나 많으면 그대로 · 모자라면 빠진 머리만 더해요
    const near = todo.filter(t => t.st === st && !t.it.fromPdf && Math.abs(t.x - gp.x) < st.space * 1.0);
    if (near.some(t => (t.it.heads || t.it.pitches.length) >= gp.hs.length)) return;
    const sw = sys.full > sys.w * 0.9 ? sys.full : sys.w;
    const xrOf = x => (x - st.left) / ((st.right - st.left) || 1) * sw;
    const xr = xrOf(gp.x);
    const clef = evAt(lay.clefEv || [], g, sysI, xr, 'clef', (lay.staves[g] || {}).clef || 'treble');
    const fifths = evAt(lay.keyEv || [], g, sysI, xr, 'fifths', 0);
    const bars = sys.bars || [0];
    const barStart = Math.max(...bars.filter(b => b <= xr + 1), 0);
    const pitches = gp.hs.map(h => {
      const d = bottomD(clef) + 8 - h.step, step = ((d % 7) + 7) % 7;
      // 임시표: 바로 앞에 붙은 것 → 없으면 이 마디 앞쪽의 같은 자리 임시표 → 없으면 조표
      const sameLine = a => Math.abs(a.y - h.y) < st.space * 0.3;
      let acc = accs.find(a => sameLine(a) && a.x < h.x - st.space * 0.4 && a.x > h.x - st.space * 3.5);
      if (!acc) acc = accs.filter(a => sameLine(a) && a.x < h.x - st.space * 0.4 && xrOf(a.x) >= barStart && staffOf(a.x, a.y) === st).sort((p, q) => q.x - p.x)[0];
      const a = acc ? acc.alter : fifths > 0 && SH.slice(0, fifths).includes(step) ? 1 : fifths < 0 && FL.slice(0, -fifths).includes(step) ? -1 : 0;
      return { d, a, y: h.y };
    });
    let add = pitches;
    if (near.length) {   // 인식한 화음에 빠진 머리만
      const t = near[0], have = t.it.pitches.map(p => p.d);
      add = pitches.filter(p => !have.includes(p.d));
      if (!add.length) return;
      t.it = Object.assign({}, t.it, { pitches: t.it.pitches.concat(add.map(p => ({ d: p.d, a: p.a }))).sort((p, q) => q.d - p.d) });
      const ys = add.map(p => (p.y - st.top) / u);
      t.it.hy = Math.max(t.it.hy, ...ys); t.it.hiy = Math.min(t.it.hiy !== undefined ? t.it.hiy : t.it.hy, ...ys);
      t.it.yr = Math.max(t.it.yr, t.it.hy + 18);
      return;
    }
    const ys = gp.hs.map(h => (h.y - st.top) / u), hy = Math.max(...ys), hiy = Math.min(...ys);
    const whole = gp.hs.every(h => h.type === 'whole');
    const steps = gp.hs.map(h => 8 - h.step), lo = Math.min(...steps), hi = Math.max(...steps);
    const stemDown = !whole && (lo + hi) / 2 >= 4;
    const yr = Math.max(40, hy + 6, stemDown ? hy + 37 : 0) + 12;
    const it = { page: pi, sys: sysI, staff: g, x: gp.x, hy, hiy, yr, top: st.top, pitches: pitches.map(p => ({ d: p.d, a: p.a })).sort((p, q) => q.d - p.d), fromPdf: true };
    out.push({ it, st, x: gp.x });
  });
  return out;
}
/** 그려진 PDF 쪽에서 오선(5줄) 찾기 → [{top, space, left, right}] (캔버스 픽셀) */
function detectStaves(cv, opt) {
  const W = cv.width, H = cv.height;
  // 스캔·사진: 오선이 회색이고 군데군데 끊겨요 → 조금 옅은 것도 검게 · 틈도 조금 더 이어서
  const DARK = (opt && opt.dark) || 400, GAP = (opt && opt.gap) || 3;
  let d; try { d = cv.getContext('2d').getImageData(0, 0, W, H).data; } catch (e) { return []; }
  const lines = [];
  for (let y = 0; y < H; y++) {
    // 이 가로줄에서 가장 긴 검은 줄 (작은 틈은 이어서)
    let best = 0, bs = 0, be = 0, start = -1, gap = 0;
    for (let x = 0, i = y * W * 4; x < W; x++, i += 4) {
      if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < DARK) {
        if (start < 0) start = x;
        gap = 0;
        if (x - start + 1 > best) { best = x - start + 1; bs = start; be = x; }
      } else if (start >= 0 && ++gap > GAP) { start = -1; gap = 0; }
    }
    if (best < W * 0.2) continue;
    const last = lines[lines.length - 1];
    if (last && y - last.y1 <= 1) { last.y1 = y; last.rows.push([y, best]); if (best * 0.6 > last.best) { last.l = bs; last.r = be; } else if (best > last.best * 0.6) { last.l = Math.min(last.l, bs); last.r = Math.max(last.r, be); } last.best = Math.max(last.best, best); }
    else lines.push({ y0: y, y1: y, l: bs, r: be, best, rows: [[y, best]] });
  }
  // 줄 높이: 오선만큼 긴 가로줄의 가운데 (오선에 딱 붙은 빔은 짧아서 빼요 → 붙어도 오선을 놓치지 않아요)
  const ys = lines.map(l => { const r = l.rows.filter(([, b]) => b >= l.best * 0.6); return r.reduce((a, [y]) => a + y, 0) / r.length; });
  const staves = [];
  for (let i = 0; i + 4 < lines.length;) {
    const sp = [1, 2, 3, 4].map(k => ys[i + k] - ys[i + k - 1]);
    const mn = Math.min(...sp), mx = Math.max(...sp);
    if (mn > 3 && mx / mn < 1.3) {
      const five = lines.slice(i, i + 5), med = a => a.slice().sort((p, q) => p - q)[2];
      staves.push({ top: ys[i], space: (ys[i + 4] - ys[i]) / 4, left: med(five.map(l => l.l)), right: med(five.map(l => l.r)) });
      i += 5;
    } else i++;
  }
  return staves;
}
/** 예상 자리 근처에서 실제 음표 머리(가장 진한 곳)의 가운데 x 찾기 */
function snapHead(box, x, y, sp) {
  const cv = box.querySelector('canvas');
  if (!box.pix) { try { box.pix = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; } catch (e) { return x; } }
  const d = box.pix, W = cv.width, H = cv.height;
  const hw = Math.max(2, Math.round(sp * 0.6)), hh = Math.max(1, Math.round(sp * 0.35));
  const y0 = Math.max(0, Math.round(y - hh)), y1 = Math.min(H - 1, Math.round(y + hh));
  const xa = Math.max(0, Math.round(x - sp * 1.5)), xb = Math.min(W - 1, Math.round(x + sp * 1.5));
  const col = [];
  for (let cx = xa - hw; cx <= xb + hw; cx++) {
    let c = 0;
    if (cx >= 0 && cx < W) for (let yy = y0; yy <= y1; yy++) { const i = (yy * W + cx) * 4; if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < 400) c++; }
    col.push(c);
  }
  // 머리 폭만큼 더한 값이 가장 큰 곳 (가는 기둥·오선보다 머리가 훨씬 진해요)
  let best = -1, bx = x, base = Infinity;
  for (let cx = xa; cx <= xb; cx++) {
    let s = 0; for (let k = -hw; k <= hw; k++) s += col[cx - xa + hw + k];
    if (s > best) { best = s; bx = cx; }
    base = Math.min(base, s);
  }
  return best > base + (2 * hw + 1) * (y1 - y0 + 1) * 0.25 ? bx : x;
}
/** 인식한 음표 자리마다 계이름 (원래 PDF 위에 겹쳐서) */
function drawPdfSol() {
  const lay = Pdf.lay; if (!lay || !Pdf.canvases) return;
  const font = scoreFontCss(App.settings.scoreFont);
  const mctx = document.createElement('canvas').getContext('2d');
  const tw = (t, fs) => { mctx.font = `700 ${fs}px ${font}`; return mctx.measureText(t).width; };
  let missed = 0;
  const spl = Pdf.canvases.flatMap(b => (b.staves || []).map(f => f.space)).sort((a, b) => a - b), spAll = spl.length ? spl[spl.length >> 1] : 0;
  Pdf.canvases.forEach((box, pi) => {
    box.imgStaves = [];
    let svg = box.querySelector('svg'); if (svg) svg.remove();
    const cv = box.querySelector('canvas'), W = cv.width, H = cv.height;
    const found = box.staves || [];
    const { map, exact } = matchStaves(lay, pi, found);
    if (!exact && !lay.img && lay.systems.some(s => s.page === pi)) missed++;
    const parts = [], todo = [], placed = [];
    box.solBoxes = placed;
    lay.items.forEach(it => {
      if (it.page !== pi || !Pdf.solStaves[it.staff]) return;
      if (it.img) { const t = pdfImgItem(box, found, it, spAll); if (t) todo.push(t); return; }
      const st = map[it.sys + ':' + it.staff]; if (!st) return;   // 어느 오선인지 모르면 안 적어요 (엉뚱한 곳에 적히지 않게)
      const sys = lay.systems[it.sys], u = st.space / 10;          // u = tenths → 픽셀
      const sw = sys.full > sys.w * 0.9 ? sys.full : sys.w;
      const x = snapHead(box, st.left + it.xr / (sw || 1) * (st.right - st.left), st.top + it.hy * u, st.space);
      todo.push({ it, st, x });
    });
    try { todo.push(...pdfMissedHeads(box, lay, pi, map, todo)); } catch (e) { console.error(e); }
    // 위 오선부터, 왼쪽부터 차례로 (먼저 적은 계이름은 다음 계이름이 피해 가요)
    todo.sort((a, b) => a.st.top - b.st.top || a.x - b.x);
    todo.forEach(({ it, st, x }, gi) => {
      const labels = it.pitches.map(p => solfaName(p, Pdf.solStyle));
      const r = placeSol(box, box.imgStaves && box.imgStaves.length ? found.concat(box.imgStaves) : found, st, x, it, labels, tw, placed);
      labels.forEach((t, k) => parts.push(`<text x="${f1(r.x)}" y="${f1(r.y + k * r.rowH)}" text-anchor="middle" font-family="${font}" font-size="${f1(r.fs)}" font-weight="700" fill="#1d4ed8" stroke-width="${f1(r.fs * 0.24)}">${esc(t)}</text>`));
      r.boxes.forEach(b => placed.push(Object.assign(b, { staff: it.staff, g: gi })));
    });
    box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${parts.join('')}</svg>`);
  });
  if (missed && !Pdf.warned) { Pdf.warned = true; toast('일부 쪽은 오선을 정확히 못 맞춰서, 그 쪽은 계이름이 빠진 음표가 있을 수 있어요', 4000); }
}
/** 새 엔진(스캔·사진) 결과의 음: 그림 자리(긴 쪽 3300 그림)를 이 쪽 캔버스 자리로.
 *  스캔 오선은 회색·끊김이 많아 그림에서 다 못 찾아요 → 음마다 (그림 높이 · 음 높이)로 오선 윗줄 자리를 거꾸로 계산해서
 *  가까이 찾은 오선이 있으면 그것, 없으면 계산한 자리에 오선이 있다고 봐요 */
function pdfImgItem(box, found, it, spAll) {
  const cv = box.querySelector('canvas');
  if (!box.ptW) return null;
  const k = (cv.width / box.ptW) / (3300 / Math.max(box.ptW, box.ptH));
  const sps = found.map(f => f.space).sort((a, b) => a - b);
  const sp = sps.length ? sps[sps.length >> 1] : spAll; if (!sp) return null;
  const x0 = it.img.x * k;
  const tops = it.pitches.filter(p => p.iy !== undefined).map(p => p.iy * k - (8 - (p.d - bottomD(it.clef))) * sp / 2).sort((a, b) => a - b);
  if (!tops.length) return null;
  const top = tops[tops.length >> 1];
  let st = null, bd = sp * 1.5;
  found.concat(box.imgStaves || []).forEach(f => { const d = Math.abs(f.top - top); if (d < bd && x0 > f.left - sp * 3 && x0 < f.right + sp * 3) { bd = d; st = f; } });
  if (!st) {
    const L = found.length ? Math.min(...found.map(f => f.left)) : cv.width * 0.08, R = found.length ? Math.max(...found.map(f => f.right)) : cv.width * 0.92;
    st = { top, space: sp, left: L, right: R, est: true };
    (box.imgStaves = box.imgStaves || []).push(st);
  }
  const u = st.space / 10;
  const hy = (8 - it.lo) * 5, hiy = (8 - it.hi) * 5;
  const stemDown = !it.whole && (it.lo + it.hi) / 2 >= 4;
  const yr = Math.max(40, hy + 6, stemDown ? hy + 37 : 0) + 12;
  const x = snapHead(box, x0, st.top + hy * u, st.space);
  return { it: Object.assign({}, it, { hy, hiy, yr, heads: it.pitches.length }), st, x };
}
/** 인식 결과의 오선(줄·오선 번호) ↔ 쪽 그림에서 찾은 오선 */
function matchStaves(lay, pi, found) {
  const want = [];
  lay.systems.forEach((s, k) => { if (s.page === pi) s.vis.forEach(g => want.push({ key: k + ':' + g, t: s.staffTops[g] })); });
  const map = {};
  if (!want.length || !found.length) return { map, exact: false };
  if (found.length === want.length) { want.forEach((w, j) => { map[w.key] = found[j]; }); return { map, exact: true }; }
  // 개수가 다르면: 오선 간격으로 크기를 맞추고, 가장 많이 겹치는 위치로 맞춘 다음 가까운 오선끼리 짝
  const sps = found.map(f => f.space).sort((a, b) => a - b), u = sps[sps.length >> 1] / 10, tol = 20 * u;
  let bestB = 0, bestN = -1;
  found.forEach(f => want.forEach(w => {
    const b = f.top - w.t * u;
    const n = want.filter(w2 => found.some(f2 => Math.abs(f2.top - (w2.t * u + b)) < tol)).length;
    if (n > bestN) { bestN = n; bestB = b; }
  }));
  want.forEach(w => {
    let best = null, bd = tol;
    found.forEach(f => { const d = Math.abs(f.top - (w.t * u + bestB)); if (d < bd) { bd = d; best = f; } });
    if (best) map[w.key] = best;
  });
  return { map, exact: false };
}
/** 쪽 그림의 검은 칸 누적표 (사각형 안 검은 칸 수를 바로 셀 수 있게) */
function pdfInkTable(box) {
  if (box.sat) return box.sat;
  const cv = box.querySelector('canvas'), W = cv.width, H = cv.height;
  let d; try { d = cv.getContext('2d').getImageData(0, 0, W, H).data; } catch (e) { return null; }
  const S = new Uint32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0, i = y * W * 4; x < W; x++, i += 4) {
      if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < 400) row++;
      S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row;
    }
  }
  box.sat = { S, W, H, sum(x0, y0, x1, y1) {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 1, Math.ceil(x1)); y1 = Math.min(H - 1, Math.ceil(y1));
    if (x1 < x0 || y1 < y0) return 0;
    const w = W + 1;
    return S[(y1 + 1) * w + x1 + 1] - S[y0 * w + x1 + 1] - S[(y1 + 1) * w + x0] + S[y0 * w + x0];
  } };
  return box.sat;
}
/** 계이름 자리: 음표 아래에서 한 줄로 쌓은 글자 상자가 악보의 검은 부분(머리·기둥·빔·덧줄·오선·글씨)에도,
 *  먼저 적은 계이름에도 닿지 않는 가장 가까운 곳. 자리가 모자라면 글자를 조금씩 줄여요.
 *  → { y(첫 줄 기준선), fs, rowH, boxes:[{x0,y0,x1,y1,t}] } */
function placeSol(box, found, st, x, it, labels, tw, placed) {
  const u = st.space / 10, sat = pdfInkTable(box), H = box.querySelector('canvas').height;
  const want = st.top + it.yr * u + 2 * u;                                  // 기둥·꼬리 아래 (계산 자리)
  const headBottom = st.top + Math.max(40, it.hy + 5) * u;                   // 가장 낮은 머리·오선 아래 끝
  const below = found.filter(f => f.top > st.top + st.space * 4.5).map(f => f.top);
  const nextTop = below.length ? Math.min(...below) : H;
  const above = found.filter(f => f.top < st.top - st.space * 4.5).map(f => f.top + 4 * f.space);
  const prevBottom = above.length ? Math.max(...above) : 0;
  const headTop = st.top + Math.min(0, it.hiy !== undefined ? it.hiy - 5 : 0) * u;   // 가장 높은 머리·오선 위 끝
  const n = labels.length, SCALES = [1, 0.88, 0.77, 0.67, 0.6];
  // 벌점: 글자를 줄일수록 · 옆으로 비킬수록 · 오선 위로 올릴수록 (아래 자리가 너무 좁을 때만 위로)
  const scalePen = s => (1 - s) * 150, UP = 45;
  let best = null;
  for (let si = 0; si < SCALES.length; si++) {
    const scale = SCALES[si];
    const fs = 13 * u * scale, rowH = fs * 1.04, asc = fs * 0.8, desc = fs * 0.12, pad = u * 0.7;
    const ws = labels.map(t => tw(t, fs));
    const wMax = Math.max(...ws);
    const near = placed.filter(b => b.x1 > x - wMax - st.space * 2 && b.x0 < x + wMax + st.space * 2);
    const tall = (n - 1) * rowH;
    // 아래: 가장 낮은 머리 밑 ~ 다음 오선 위 · 위: 가장 높은 머리 위 ~ 윗 오선 아래 (기준선은 첫 줄)
    // 옆: 위아래 모두 자리가 없을 때만 (덧줄 많은 낮은 음 밑에 다음 줄 음표가 바로 있을 때) 음표 오른쪽·왼쪽에
    const hiY = st.top + (it.hiy !== undefined ? it.hiy : it.hy) * u, loY = st.top + it.hy * u;
    const NEAR = [0, -0.4, 0.4, -0.8, 0.8], SIDE = [1.7, -1.7, 2.3, -2.3];
    const ranges = [
      { pen: 0, offs: NEAR, y0: headBottom + asc + u, y1: nextTop - desc - tall - u, ref: want },
      { pen: UP, offs: NEAR, y0: prevBottom + asc + u, y1: headTop - desc - tall - u, ref: headTop - desc - tall - u, opt: true },
      { pen: 95, offs: SIDE, y0: Math.max(prevBottom + asc + u, hiY - tall), y1: Math.min(nextTop - desc - tall - u, loY + asc), ref: (hiY + loY - tall + asc) / 2, opt: true },
    ];
    ranges.forEach(R => {
      if (R.opt && R.y1 < R.y0) return;
      const yEnd = Math.max(R.y0, R.y1);
      for (const off of R.offs) {
        const cx = x + off * st.space;
        for (let y = R.y0; y <= yEnd + 0.01; y += u) {
          const bx = labels.map((t, k) => ({ x0: cx - ws[k] / 2 - pad, x1: cx + ws[k] / 2 + pad, y0: y + k * rowH - asc - pad, y1: y + k * rowH + desc + pad, t }));
          let ink = 0, hit = 0;
          bx.forEach(b => {
            if (sat) ink += sat.sum(b.x0, b.y0, b.x1, b.y1);
            near.forEach(p => { if (b.x0 < p.x1 && p.x0 < b.x1 && b.y0 < p.y1 && p.y0 < b.y1) hit++; });
          });
          const clean = ink <= 2 && !hit;
          const cost = (clean ? 0 : 1000 + ink * 4 + hit * 3000) + Math.abs(y - R.ref) / u * 0.5 + (R.offs === NEAR ? Math.abs(off) * 25 : (Math.abs(off) - 1.7) * 25) + scalePen(scale) + R.pen;
          if (!best || cost < best.cost) best = { cost, clean, y, x: cx, fs, rowH, boxes: bx };
        }
      }
    });
    // 더 줄여 봐야 벌점이 이미 더 크면 그만
    if (best.clean && si + 1 < SCALES.length && best.cost <= scalePen(SCALES[si + 1])) break;
  }
  return best;
}
/** 인쇄 창 열기 — 안드로이드 앱은 window.print()가 안 돼서 앱의 인쇄(PDF 저장 포함)로, 끝나면 after()
 *  PC 프로그램(WebView2)은 window.print()가 인쇄 창을 띄우자마자 바로 돌아와요 → 그때 정리하면 인쇄 창이 정리된 화면(백지)을 찍어요.
 *  그래서 인쇄 창이 닫힌 뒤(afterprint)에 정리해요. afterprint가 안 오는 곳은 인쇄 창을 닫고 화면을 다시 누를 때 정리해요. */
function printNow(after) {
  let done = false;
  const fin = () => {
    if (done) return; done = true;
    window.removeEventListener('afterprint', fin);
    ['pointerdown', 'keydown'].forEach(t => window.removeEventListener(t, fin, true));
    after();
  };
  if (window.AndroidBridge && window.AndroidBridge.print) { window.__bflatPrintDone = () => { window.__bflatPrintDone = null; fin(); }; window.AndroidBridge.print(); return; }
  window.addEventListener('afterprint', fin);
  window.print();
  if (!done) setTimeout(() => { if (!done) ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, fin, true)); }, 1500);
}
function pdfSolPrint(o) {
  if (!o) return printDialog('pdfsol');
  document.body.classList.add('print-pdfsol');     // 계이름 보기를 끌 때까지 그대로 둬요 (인쇄 창이 늦게 찍어도 백지가 안 되게)
  setTimeout(() => {
    printCopies($('#pdfSolView'), '.sol-page', o.copies, o.duplex);
    printGo(o, () => { printCopiesClear(); });
  }, 50);
}
/** 인쇄할 쪽을 부수만큼 이어 붙여요 — 양면인데 쪽수가 홀수면 부마다 빈 쪽을 넣어 다음 부가 새 종이 앞면에서 시작해요 */
function printCopies(box, sel, copies, duplex) {
  const pages = box ? $$(sel, box).filter(p => !p.classList.contains('print-dup')) : [];
  if (!(copies > 1) || !pages.length) return;
  const pad = duplex && pages.length % 2 === 1;
  for (let c = 1; c < copies; c++) {
    if (pad) { const b = document.createElement('div'); b.className = 'print-dup print-blank'; box.appendChild(b); }
    pages.forEach(p => {
      const d = p.cloneNode(true); d.classList.add('print-dup');
      const src = $$('canvas', p);
      $$('canvas', d).forEach((cv, i) => { try { cv.getContext('2d').drawImage(src[i], 0, 0); } catch (e) { } });   // 캔버스 그림은 복제되지 않아서 다시 그려요
      box.appendChild(d);
    });
  }
}
function printCopiesClear() { $$('.print-dup').forEach(x => x.remove()); }
/** 인쇄 보내기: PC 프로그램에서 프린터를 골랐으면 인쇄 창 없이 바로 (양면 설정 포함), 아니면 인쇄 창 */
function printGo(o, after) {
  const api = Native();
  if (o.printer && api && api.print_page) {
    toast(LG('프린터로 보내는 중…', 'Sending to the printer…', 'プリンターに送信中…'), 8000);
    api.print_page(o.printer, !!o.duplex).then(r => {
      after();
      if (r === 'ok') toast(LG(`인쇄를 보냈어요 — ${o.copies}부${o.duplex ? ' · 양면' : ''}`, `Sent to the printer — ${o.copies} ${o.copies > 1 ? 'copies' : 'copy'}${o.duplex ? ' · two-sided' : ''}`, `印刷を送信しました — ${o.copies}部${o.duplex ? ' · 両面' : ''}`), 3600);
      else if (/PrinterUnavailable/.test(r)) toast(LG('프린터가 꺼져 있거나 연결되지 않았어요 — 켜고 다시 해 보거나 "인쇄 창"으로 열어 주세요', 'The printer is off or not connected — turn it on and retry, or use the print window', 'プリンターがオフか未接続です — 電源を入れて再試行するか印刷ウィンドウを使ってください'), 6000);
      else toast(LG('인쇄하지 못했어요: ', 'Could not print: ', '印刷できませんでした: ') + String(r).replace(/^error:\s*/, ''), 6000);
    }, err => { after(); toast(LG('인쇄하지 못했어요: ', 'Could not print: ', '印刷できませんでした: ') + err, 6000); });
    return;
  }
  printNow(after);
}
/** 인쇄 창 — 매수(부)와 양면 인쇄를 골라요. kind: 'score'(악보) | 'pdfsol'(PDF + 계이름) */
function printDialog(kind) {
  const sel = kind === 'pdfsol' ? '#pdfSolView .sol-page' : '#pages .page';
  const nPages = Math.max(1, $$(sel).length);
  let pref = {}; try { pref = JSON.parse(localStorage.getItem('bflat.print') || '{}'); } catch (e) { }
  let copies = 1, duplex = !!pref.duplex;
  const api = Native(), pc = !!(api && api.print_page && api.list_printers);
  const ua = navigator.userAgent, android = !!window.AndroidBridge || /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const hint = () => {
    if (!duplex) return '';
    if (pc) return LG('"바로 인쇄"는 양면으로 보내요. "인쇄 창"으로 열면 창에서 "양면 인쇄"를 켜 주세요.', '"Print now" sends it two-sided. If you open the print window, turn on "Print on both sides" there.', '「すぐ印刷」は両面で送ります。印刷ウィンドウで開く場合は「両面印刷」をオンにしてください。');
    if (android) return LG('다음 인쇄 창의 ⌄(더 보기)에서 "양면"을 "긴 쪽"으로 골라 주세요.', 'In the next print screen, open ⌄ (more) and set "Two-sided" to "Long edge".', '次の印刷画面の ⌄(詳細)で「両面」を「長辺」にしてください。');
    if (ios) return LG('다음 인쇄 옵션에서 "양면"을 켜 주세요.', 'Turn on "Double-sided" in the next print options.', '次のプリントオプションで「両面」をオンにしてください。');
    return LG('다음 인쇄 창에서 "양면 인쇄"를 켜 주세요.', 'Turn on "Print on both sides" in the next print window.', '次の印刷ウィンドウで「両面印刷」をオンにしてください。');
  };
  const summary = () => {
    const per = duplex ? Math.ceil(nPages / 2) : nPages, sheets = per * copies;
    let t = LG(`${nPages}쪽 × ${copies}부 → 종이 ${sheets}장`, `${nPages} ${nPages > 1 ? 'pages' : 'page'} × ${copies} → ${sheets} ${sheets > 1 ? 'sheets' : 'sheet'}`, `${nPages}ページ × ${copies}部 → 用紙${sheets}枚`);
    if (duplex && copies > 1 && nPages % 2) t += LG(' · 쪽수가 홀수라 부마다 빈 쪽을 넣어 새 종이에서 시작해요', ' · odd page count, so a blank page keeps each copy on its own sheets', ' · ページ数が奇数なので部ごとに白紙を入れて新しい用紙から始めます');
    return t;
  };
  modal(`<h2>${LG('인쇄', 'Print', '印刷')}</h2>
    <div class="fld">${LG('매수', 'Copies', '部数')}
      <div class="pr-copies"><button class="btn" id="prMinus" aria-label="−">−</button><input class="inp" id="prCopies" type="number" min="1" max="99" value="1" inputmode="numeric"><button class="btn" id="prPlus" aria-label="+">＋</button><span class="muted">${LG('부', 'copies', '部')}</span></div>
    </div>
    <label class="chk"><input type="checkbox" id="prDuplex"${duplex ? ' checked' : ''}> ${LG('양면 인쇄 (긴 쪽으로 넘기기)', 'Two-sided (flip on long edge)', '両面印刷 (長辺とじ)')}</label>
    ${pc ? `<label class="fld" id="prPrinterRow" hidden>${LG('프린터', 'Printer', 'プリンター')}<select class="inp" id="prPrinter"></select><span class="muted small" id="prNoDup" hidden>${LG('이 프린터는 양면 인쇄를 지원하지 않을 수 있어요', 'This printer may not support two-sided printing', 'このプリンターは両面印刷に対応していない可能性があります')}</span></label>` : ''}
    <p class="muted small" id="prSum"></p>
    <p class="muted small" id="prHint"></p>
    ${!pc ? `<p class="muted small" id="prOne"${copies > 1 ? '' : ' hidden'}>${LG('부수는 이미 넣었어요 — 다음 인쇄 창의 매수는 1로 두세요.', 'Copies are already included — leave the copies in the next print window at 1.', '部数はすでに入れました — 次の印刷画面の部数は1のままにしてください。')}</p>` : ''}
    <div class="modal-btns">
      <button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button>
      ${pc ? `<button class="btn primary" id="prDialog" data-ok title="${esc(LG('PDF로 저장하거나 자세한 설정을 바꿀 때', 'To save as PDF or change more settings', 'PDF保存や詳細設定を変えるとき'))}">${LG('인쇄 창 · PDF…', 'Print window · PDF…', '印刷ウィンドウ · PDF…')}</button><button class="btn primary" id="prGo" hidden>${LG('바로 인쇄', 'Print now', 'すぐ印刷')}</button>`
             : `<button class="btn primary" id="prGo" data-ok>${LG('인쇄', 'Print', '印刷')}</button>`}
    </div>`, md => {
    const inp = $('#prCopies', md);
    const upd = () => {
      copies = Math.max(1, Math.min(99, Math.round(+inp.value) || 1));
      duplex = $('#prDuplex', md).checked;
      $('#prSum', md).textContent = summary();
      $('#prHint', md).textContent = hint(); $('#prHint', md).hidden = !duplex;
      const one = $('#prOne', md); if (one) one.hidden = copies < 2;
      const ps = $('#prPrinter', md), nd = $('#prNoDup', md);
      if (ps && nd) { const o = ps.selectedOptions[0]; nd.hidden = !duplex || !o || o.dataset.dup === '1'; }
    };
    const step = d => { inp.value = Math.max(1, Math.min(99, (Math.round(+inp.value) || 1) + d)); upd(); };
    $('#prMinus', md).addEventListener('click', () => step(-1));
    $('#prPlus', md).addEventListener('click', () => step(1));
    inp.addEventListener('input', upd); inp.addEventListener('change', () => { inp.value = copies; });
    $('#prDuplex', md).addEventListener('change', upd);
    const go = printer => {
      upd();
      try { localStorage.setItem('bflat.print', JSON.stringify({ duplex, printer: printer || pref.printer || '' })); } catch (e) { }
      closeModal();
      const o = { copies, duplex, printer };
      if (kind === 'pdfsol') pdfSolPrint(o); else printScore(o);
    };
    if (pc) {
      const ps = $('#prPrinter', md);
      ps.addEventListener('change', upd);
      $('#prDialog', md).addEventListener('click', () => go(''));
      $('#prGo', md).addEventListener('click', () => go(ps.value));
      api.list_printers().then(r => {
        const list = (r && r.printers) || [];
        if (!list.length || !md.isConnected) return;     // 실제 프린터가 없으면 인쇄 창만
        const want = list.find(p => p.name === pref.printer) ? pref.printer : (list.find(p => p.name === r.default) ? r.default : list[0].name);
        ps.innerHTML = list.map(p => `<option data-notr data-dup="${p.duplex ? 1 : 0}"${p.name === want ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
        $('#prPrinterRow', md).hidden = false; $('#prGo', md).hidden = false; $('#prGo', md).setAttribute('data-ok', '');
        const pd = $('#prDialog', md); pd.classList.remove('primary'); pd.removeAttribute('data-ok');
        upd();
      }, () => { });
    } else $('#prGo', md).addEventListener('click', () => go(''));
    upd();
    setTimeout(() => { if (document.body.classList.contains('touch')) inp.blur(); else inp.select(); }, 0);   // 휴대폰: 키보드가 바로 뜨지 않게
  }, 'print-modal');
}
function omrInstallHelp() {
  if (!Native() && window.AndroidBridge) {   // 휴대폰: 연결한 PC에 Audiveris가 없어요
    const pc = PcLink.get() || {};
    modal(`<h2>${LG('PC에 자동 인식 프로그램이 필요해요', 'The PC needs the recognition program', 'PCに自動認識プログラムが必要です')}</h2>
    <p>${LG(`연결한 PC(<b data-notr>${esc(pc.name || pc.host || '')}</b>)에 무료 악보 인식 프로그램 <b>Audiveris</b>가 없어요.`, `The connected PC (<b data-notr>${esc(pc.name || pc.host || '')}</b>) does not have the free recognition program <b>Audiveris</b>.`, `接続したPC(<b data-notr>${esc(pc.name || pc.host || '')}</b>)に無料の楽譜認識プログラム <b>Audiveris</b> がありません。`)}</p>
    <ul class="help-list"><li>${LG('PC에서 BFlat Studio의 "자동 인식"을 한 번 눌러 보면 설치 안내가 나와요 (github.com/Audiveris/audiveris → Windows .msi).', 'On the PC, press "Recognize" in BFlat Studio once to see the install guide (github.com/Audiveris/audiveris → Windows .msi).', 'PCのBFlat Studioで「自動認識」を一度押すとインストール案内が出ます (github.com/Audiveris/audiveris → Windows .msi)。')}</li>
    <li>${LG('설치한 다음 PC의 BFlat Studio를 다시 켜고, 휴대폰에서 다시 눌러 주세요.', 'After installing, restart BFlat Studio on the PC and try again on the phone.', 'インストール後、PCのBFlat Studioを再起動してからスマホでもう一度押してください。')}</li></ul>
    <div class="modal-btns"><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`);
    return;
  }
  modal(`<h2>자동 인식 프로그램이 필요해요</h2>
  <p>PDF 속 음표를 읽으려면 무료 악보 인식 프로그램 <b>Audiveris</b>가 이 PC에 설치돼 있어야 해요.</p>
  <ul class="help-list"><li>공식 페이지에서 Windows 설치 파일(.msi, 약 85MB)을 받아 설치해요. Java는 함께 들어 있어요.</li><li>설치한 다음 BFlat Studio를 다시 켜면 "자동 인식"이 돼요.</li></ul>
  <div class="modal-btns"><button class="btn" data-close>닫기</button><button class="btn primary" id="omrPage">공식 다운로드 페이지 열기</button></div>`, md => {
    $('#omrPage', md).addEventListener('click', () => { const api = Native(); if (api && api.open_url) api.open_url('https://github.com/Audiveris/audiveris/releases/latest'); else window.open('https://github.com/Audiveris/audiveris/releases/latest', '_blank'); });
  });
}
/* ---------- 안드로이드 앱 → 같은 와이파이의 PC로 자동 인식 맡기기 ----------
 * 휴대폰에서는 Audiveris(자바 데스크톱 프로그램)가 돌아가지 않아요 → PC에서 켜 둔 BFlat Studio가 대신 인식해요.
 * PC: phonelink.py · 앱: PcLink.java (AndroidBridge.pcFind / pcCall / pcTake)
 * 아래 MobileOmr 는 PC 프로그램의 omr_status · omr_pdf · ocr_install 과 똑같이 생겨서, 인식 다음 과정(가사·세뇨/코다·스윙·계이름)은 PC와 똑같이 돌아요. */
function OmrApi() {
  const n = Native(); if (n && n.omr_status && !(OmrApi.noLocal && CloudOmr.get())) return n;
  return window.AndroidBridge || CloudOmr.get() ? MobileOmr : null;
}
/** PC 프로그램인데 이 PC에 Audiveris가 없고 회원 클라우드가 있으면 → 클라우드로 인식해요 (설치하면 다시 PC에서) */
async function omrLocalProbe() {
  const n = Native();
  if (!n || !n.omr_status || !CloudOmr.get()) return;
  try { const st = await n.omr_status(); OmrApi.noLocal = !(st && st.ok); } catch (e) { }
}
const PcLink = {
  n: 0, wait: {}, okAt: 0,
  ready() { return !!(window.AndroidBridge && AndroidBridge.pcCall && AndroidBridge.pcFind && AndroidBridge.pcTake); },
  get() { try { const p = JSON.parse(localStorage.getItem('bflat.pcLink') || 'null'); return p && p.host && p.code ? p : null; } catch (e) { return null; } },
  set(p) { this.okAt = 0; try { if (p) localStorage.setItem('bflat.pcLink', JSON.stringify(p)); else localStorage.removeItem('bflat.pcLink'); } catch (e) { } },
  bridge(start) {
    const id = 'pc' + Date.now().toString(36) + '_' + (++this.n);
    return new Promise(res => { this.wait[id] = res; try { start(id); } catch (e) { delete this.wait[id]; res({ error: 'net', message: String(e) }); } });
  },
  find() { return this.bridge(id => AndroidBridge.pcFind(id)).then(r => Array.isArray(r) ? r : []); },
  call(pc, m, args) { return this.bridge(id => AndroidBridge.pcCall(id, pc.host, pc.port || 47390, pc.code || '', m, JSON.stringify(args || []))); },
  awake(on) { try { if (AndroidBridge.keepAwake) AndroidBridge.keepAwake(!!on); } catch (e) { } },
  errText(r) {
    const e = r && r.error;
    if (e === 'code') return LG('연결 번호가 맞지 않아요 · PC 화면의 ⚙ 설정 → 휴대폰 앱 에 나오는 6자리를 넣어 주세요', 'The link code is wrong · enter the 6 digits shown on the PC under ⚙ Settings → Phone app', '接続番号が違います · PCの ⚙ 設定 → スマホアプリ に出る6桁を入れてください');
    if (e === 'blocked') return LG(`번호를 여러 번 틀려서 잠시 막혔어요 · ${Math.ceil((r.wait || 600) / 60)}분 뒤에 다시 해 주세요`, `Too many wrong codes · try again in ${Math.ceil((r.wait || 600) / 60)} min`, `番号を何度も間違えたため一時的にブロックされました · ${Math.ceil((r.wait || 600) / 60)}分後に再度お試しください`);
    if (e === 'timeout') return LG('PC가 너무 오래 대답하지 않아요 · PC가 잠자기로 들어갔거나 와이파이가 끊겼을 수 있어요', 'The PC took too long to answer · it may have gone to sleep or Wi-Fi dropped', 'PCの応答が長すぎます · スリープしたかWi-Fiが切れた可能性があります');
    if (e === 'net' || e === 'http' || e === 'lost') return LG('PC에 연결하지 못했어요 · ① PC에서 BFlat Studio가 켜져 있는지 ② 휴대폰과 PC가 같은 와이파이(공유기)인지 ③ PC의 Windows 방화벽에서 BFlat Studio를 "허용"했는지 확인해 주세요', 'Could not reach the PC · check that ① BFlat Studio is running on the PC ② the phone and PC are on the same Wi-Fi ③ Windows Firewall on the PC allows BFlat Studio', 'PCに接続できません · ① PCでBFlat Studioが起動しているか ② スマホとPCが同じWi-Fiか ③ PCのWindowsファイアウォールでBFlat Studioを「許可」したか確認してください');
    return LG('PC에서 처리하지 못했어요', 'The PC could not do it', 'PCで処理できませんでした') + (e ? ` (${e})` : '');
  },
  /** 쓸 수 있는 PC (저장해 둔 PC가 대답하면 그대로 · 주소가 바뀌었으면 같은 이름의 PC를 다시 찾아요 · 안 되면 연결 창) */
  async ensure() {
    if (!this.ready()) { pcAppTooOld(); return null; }
    const pc = this.get();
    if (!pc) return pcConnectDialog();
    if (Date.now() - this.okAt < 60000) return pc;
    let r = await this.call(pc, 'ping');
    if (r && r.ok) { this.okAt = Date.now(); return pc; }
    if (r && (r.error === 'net' || r.error === 'timeout')) {
      toast(LG('PC를 찾는 중…', 'Looking for the PC…', 'PCを探しています…'), 8000);
      const same = (await this.find()).find(x => x.name && x.name === pc.name);
      if (same) {
        const p2 = Object.assign({}, pc, { host: same.host, port: same.port });
        r = await this.call(p2, 'ping');
        if (r && r.ok) { this.set(p2); this.okAt = Date.now(); toast(LG('PC와 다시 연결했어요', 'Reconnected to the PC', 'PCに再接続しました')); return p2; }
      }
    }
    return pcConnectDialog(this.errText(r));
  },
  /** 저장해 둔 PC가 지금 대답하나 (밖이면 금방 실패해요) */
  async alive(pc) { if (Date.now() - this.okAt < 60000) return true; const r = await this.call(pc, 'ping'); if (r && r.ok) { this.okAt = Date.now(); return true; } return false; },
};
/* ---------- 밖에서 자동 인식: 클라우드 (내 비공개 GitHub 저장소 + GitHub Actions 무료 서버 · PC가 꺼져 있어도 돼요) ----------
 * inbox/<id>.pdf 올리기 → GitHub 서버가 PC와 같은 Audiveris로 인식 (omr/omrjob.py) → outbox/<id>.json 가져오기 → 치우기
 * 연결 코드는 PC 프로그램 설정 → 휴대폰 앱 → 밖에서 자동 인식 에서 만들어요. 휴대폰 데이터·와이파이만 있으면 어디서나 돼요. */
const CloudOmr = {
  /** 회원용 중계 서버 주소 (js/auth-config.js 의 omrRelay · 관리자가 cloud-relay/deploy.ps1 로 한 번 준비해요)
   *  이메일 인증까지 마친 회원이면 연결 코드 없이 바로 써요. 저장소 열쇠(토큰)는 중계 서버에만 있어요. */
  relay() {
    const u = String((window.BFLAT_AUTH && window.BFLAT_AUTH.omrRelay) || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\//.test(u) || typeof Auth === 'undefined' || !Auth.on()) return '';
    const a = Auth.get();
    return a && a.verified ? u : '';
  },
  /** 직접 넣은 연결 코드 (관리자 본인 · 예전 방식) */
  own() { try { const c = JSON.parse(localStorage.getItem('bflat.cloudOmr') || 'null'); return c && c.o && c.r && c.t ? c : null; } catch (e) { return null; } },
  get() { const r = this.relay(); return this.own() || (r ? { relay: r } : null); },
  set(c) { try { if (c) localStorage.setItem('bflat.cloudOmr', JSON.stringify(c)); else localStorage.removeItem('bflat.cloudOmr'); } catch (e) { } },
  parse(code) {
    const m = /BFLAT1:([A-Za-z0-9_-]+)/.exec(String(code || '').replace(/\s+/g, ''));
    if (!m) return null;
    try {
      const s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((m[1].length + 3) % 4));
      const c = JSON.parse(decodeURIComponent(escape(s)));
      return c && c.o && c.r && c.t ? { o: c.o, r: c.r, t: c.t } : null;
    } catch (e) { return null; }
  },
  async gh(c, method, path, body, raw) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.o)}/${encodeURIComponent(c.r)}${path}`, {
        method, cache: 'no-store',
        headers: { Authorization: 'Bearer ' + c.t, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
        body: body ? JSON.stringify(body) : undefined });
    } catch (e) { return { status: 0 }; }
    let data = null; try { data = raw ? await res.text() : await res.json(); } catch (e) { }
    return { status: res.status, data };
  },
  err(status) { return status === 0 ? 'cloudnet' : status === 401 ? 'cloud401' : status === 403 || status === 404 ? 'cloud404' : 'cloudhttp'; },
  /** 연결 확인: 저장소가 있고 비공개이고 올릴 수 있는지 */
  async check(c) {
    const r = await this.gh(c, 'GET', '');
    if (r.status !== 200) return { error: this.err(r.status) };
    if (!r.data.private) return { error: 'cloudpublic' };
    if (!(r.data.permissions || {}).push) return { error: 'cloud404' };
    const w = await this.gh(c, 'GET', '/contents/.github/workflows/bflat-omr.yml');
    if (w.status === 404) return { error: 'cloudsetup' };
    return { ok: true };
  },
  /** 중계 서버 부르기 (회원 출입증을 붙여서) → { status, data } */
  async rq(base, method, path, body) {
    for (let again = 0; again < 2; again++) {
      const tok = await Auth.idToken(again > 0);
      if (tok.error) return { status: tok.error === 'NETWORK' ? 0 : 401, data: { error: 'auth' } };
      let res;
      try {
        res = await fetch(base + path, { method, cache: 'no-store', body,
          headers: Object.assign({ Authorization: 'Bearer ' + tok.idToken }, body ? { 'Content-Type': 'text/plain' } : {}) });
      } catch (e) { return { status: 0 }; }
      let data = null; try { data = await res.json(); } catch (e) { }
      // 가입 직후 받아 둔 출입증엔 "이메일 인증 전"이라고 적혀 있어요 → 새로 받아서 한 번 더
      if ((res.status === 401 || res.status === 403) && !again) continue;
      return { status: res.status, data };
    }
  },
  relayErr(r) {
    const e = r.data && r.data.error;
    if (r.status === 0) return 'cloudnet';
    if (r.status === 401 || e === 'auth' || e === 'expired') return 'cloudauth';
    if (r.status === 403 && e === 'verify') return 'cloudverify';
    if (r.status === 429) return r.data && r.data.scope === 'month' ? 'cloudmonth' : 'cloudlimit';
    if (r.status === 413) return 'cloudbig';
    return 'cloudhttp';
  },
  /** 회원: 중계 서버에 맡기기 → 결과 기다리기 */
  async relayOmr(base, b64, lyrics, onTick, engine, small) {
    b64 = omrTagLang(b64, lyrics);
    const q = `?lyrics=${lyrics === 'en' ? 'en' : lyrics ? 'ko' : ''}${engine ? '&engine=1' : ''}${small ? '&small=1' : ''}`;
    const up = await this.rq(base, 'POST', '/omr' + q, b64);
    if (up.status !== 200 || !up.data || !up.data.id) return { error: this.relayErr(up), limit: up.data && up.data.limit };
    const id = up.data.id, t0 = Date.now();
    let fails = 0;
    while (Date.now() - t0 < 25 * 60000) {
      onTick && onTick(Math.round((Date.now() - t0) / 1000));
      await new Promise(r => setTimeout(r, 6000));
      const r = await this.rq(base, 'GET', '/omr/' + id);
      if (r.status === 202) { fails = 0; continue; }
      if (r.status === 200 && r.data) return r.data;
      if (r.status === 200) return { error: 'failed', log: 'result' };
      if (++fails >= 6) return { error: this.relayErr(r) };
    }
    return { error: 'cloudtimeout' };
  },
  async omr(b64, lyrics, onTick, engine, small) {
    const c = this.get(); if (!c) return { error: 'cloudsetup' };
    if (c.relay) return this.relayOmr(c.relay, b64, lyrics, onTick, engine, small);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    b64 = omrTagLang(b64, lyrics);
    // 파일 이름 = 요청 내용: .lyrics(한글 가사 · 그 밖의 언어는 omrTagLang 이 PDF 끝에 적어요) · .lyrics-en(영어 가사) · .x(새 인식 엔진) · .g(꾸밈음·X 머리도)
    const up = await this.gh(c, 'PUT', `/contents/inbox/${id}${lyrics === 'en' ? '.lyrics-en' : lyrics ? '.lyrics' : ''}${engine ? '.x' : ''}${small ? '.g' : ''}.pdf`, { message: '인식 요청', content: b64 });
    if (up.status !== 201 && up.status !== 200) return { error: this.err(up.status) };
    const t0 = Date.now();
    let fails = 0;
    while (Date.now() - t0 < 25 * 60000) {
      onTick && onTick(Math.round((Date.now() - t0) / 1000));
      await new Promise(r => setTimeout(r, 5000));
      const r = await this.gh(c, 'GET', `/contents/outbox/${id}.json`);
      if (r.status === 404) { fails = 0; continue; }
      if (r.status !== 200) { if (++fails >= 6) return { error: this.err(r.status) }; continue; }
      let txt = '';
      try { txt = r.data.content ? decodeURIComponent(escape(atob(r.data.content.replace(/\s/g, '')))) : ''; } catch (e) { }
      if (!txt) { const raw = await this.gh(c, 'GET', `/contents/outbox/${id}.json`, null, true); txt = raw.status === 200 ? raw.data : ''; }   // 1MB가 넘으면 따로
      let res; try { res = JSON.parse(txt); } catch (e) { return { error: 'failed', log: 'result' }; }
      this.gh(c, 'DELETE', `/contents/outbox/${id}.json`, { message: '결과 가져감', sha: r.data.sha });   // 치우기 (기다리지 않아요)
      return res;
    }
    return { error: 'cloudtimeout' };
  },
};
/** 클라우드에 보낼 PDF 맨 끝에 가사 언어 적기 ("%BFLAT-LYRICS:ja" = PDF 주석 한 줄이라 악보는 그대로예요)
 *  중계 서버는 한글·영어 두 가지만 파일 이름에 적어 줘서, 일본어·중국어·알아서는 이렇게 알려요 (omr/omrjob.py lyric_lang) */
function omrTagLang(b64, lyrics) {
  if (!OMR_LANGS.includes(lyrics)) return b64;
  try {
    b64 = b64.replace(/\s+/g, '');
    const k = Math.max(0, b64.length - 4 - (b64.length % 4));
    return b64.slice(0, k) + btoa(atob(b64.slice(k)) + '\n%BFLAT-LYRICS:' + lyrics + '\n');
  } catch (e) { console.error(e); return b64; }
}
/** 휴대폰의 자동 인식: 집 PC가 대답하면 PC(빠름) · 아니면 클라우드 · 둘 다 없으면 고르는 창
 *  PC 프로그램의 omr_status · omr_pdf · ocr_install 과 똑같이 생겨서 인식 다음 과정은 PC와 똑같이 돌아요 */
const MobileOmr = {
  mode: null,
  errText(r) {
    const e = r && r.error;
    const cloud = {
      cloudnet: LG('인터넷에 연결할 수 없어요 · 휴대폰 데이터나 와이파이를 확인해 주세요', 'No internet · check mobile data or Wi-Fi', 'インターネットに接続できません · モバイルデータかWi-Fiを確認してください'),
      cloud401: LG('연결 코드의 토큰이 맞지 않거나 기한이 지났어요 · PC 설정 → 휴대폰 앱 → 밖에서 자동 인식 에서 토큰을 새로 넣고 코드를 다시 받아 주세요', 'The token in the link code is invalid or expired · enter a new token on the PC (Settings → Phone app → Recognize outside) and get a new code', 'リンクコードのトークンが無効か期限切れです · PCで新しいトークンを入れてコードを取り直してください'),
      cloud404: LG('인식 저장소를 찾지 못했어요 (저장소 이름이나 토큰 권한을 확인해 주세요)', 'Recognition repository not found (check the name or token permissions)', '認識用リポジトリが見つかりません (名前かトークンの権限を確認してください)'),
      cloudpublic: LG('인식 저장소가 공개(Public)예요 · 악보가 남에게 보일 수 있어서 비공개(Private)로 바꿔야 써요', 'The recognition repository is Public · make it Private so your scores stay private', '認識用リポジトリが公開(Public)です · 非公開(Private)にしてください'),
      cloudsetup: LG('PC에서 클라우드 준비를 아직 안 했어요 · PC 설정 → 휴대폰 앱 → 밖에서 자동 인식 → "준비하기"', 'Cloud setup is not done yet · on the PC: Settings → Phone app → Recognize outside → "Set up"', 'クラウドの準備がまだです · PCの 設定 → スマホアプリ → 外で自動認識 →「準備する」'),
      cloudtimeout: LG('클라우드가 25분 안에 끝내지 못했어요 · GitHub 서버가 바쁠 수 있어요. 조금 뒤 다시 해 주세요', 'The cloud did not finish in 25 minutes · GitHub may be busy. Try again later', 'クラウドが25分以内に終わりませんでした · 少し後でもう一度お試しください'),
      cloudhttp: LG('GitHub에서 오류가 났어요 · 잠시 뒤 다시 해 주세요', 'GitHub returned an error · try again shortly', 'GitHubでエラーが出ました · 少し後でもう一度お試しください'),
      cloudauth: LG('회원 로그인을 확인하지 못했어요 · 설정 → 계정에서 로그아웃했다가 다시 로그인해 주세요', 'Could not confirm your login · log out and back in under Settings → Account', 'ログインを確認できませんでした · 設定 → アカウントでログアウトして再ログインしてください'),
      cloudverify: LG('이메일 인증을 마친 회원만 쓸 수 있어요 · 받은 인증 메일의 링크를 눌러 주세요', 'Only members with a verified email can use this · click the link in the verification email', 'メール認証を終えた会員のみ使えます · 認証メールのリンクを押してください'),
      cloudlimit: LG(`오늘 맡길 수 있는 횟수(${(r && r.limit) || ''}번)를 다 썼어요 · 내일 다시 해 주세요`, `You have used today's recognition limit (${(r && r.limit) || ''}) · try again tomorrow`, `本日の認識回数(${(r && r.limit) || ''}回)を使い切りました · 明日もう一度お試しください`),
      cloudmonth: LG('이번 달 클라우드 인식 횟수가 다 찼어요 · 다음 달에 다시 해 주세요 (집 PC 연결은 계속 돼요)', 'This month\'s cloud recognition quota is used up · try next month (the home PC link still works)', '今月のクラウド認識枠が上限に達しました · 来月お試しください (家のPC接続は使えます)'),
      cloudbig: LG('PDF가 너무 커요 (30MB까지) · 쪽을 나눠서 해 주세요', 'The PDF is too large (max 30 MB) · split it into parts', 'PDFが大きすぎます (30MBまで) · 分けてください'),
    }[e];
    return cloud || PcLink.errText(r);
  },
  async omr_status() {
    const pc = PcLink.ready() && PcLink.get();
    if (pc) {
      if (await PcLink.alive(pc)) {
        const r = await PcLink.call(pc, 'omr_status');
        if (r && !r.error) { this.mode = 'pc'; return r; }
      }
    }
    if (CloudOmr.get()) { this.mode = 'cloud'; return { ok: true, ocr: ['eng', 'kor'], cloud: true }; }
    const how = await omrSetupDialog(pc ? PcLink.errText({ error: 'net' }) : '');
    if (!how) return { cancel: true };
    return this.omr_status();
  },
  async omr_pdf(b64, name, lyrics, engine, small) {
    PcLink.awake(true);
    try {
      if (this.mode === 'pc') {
        const pc = PcLink.get(); if (!pc) return { error: 'net' };
        return await PcLink.call(pc, 'omr_pdf', [b64, name, lyrics || false, !!engine, !!small]);   // 'ko' · 'en' (예전 PC 프로그램은 true 로 받아요)
      }
      const span = $('#pdfBusy span');
      return await CloudOmr.omr(b64, lyrics, s => {
        if (span) span.textContent = engine
          ? LG(`${Math.floor(s / 60)}분 ${s % 60}초 지남 · 새 엔진은 보통 3~6분 걸려요 (제목·가사·코드까지) · 앱을 닫지 말고 기다려 주세요`, `${Math.floor(s / 60)}m ${s % 60}s · the new engine usually takes 3–6 min · keep the app open`, `${Math.floor(s / 60)}分${s % 60}秒経過 · 新エンジンは通常3〜6分`)
          : LG(`${Math.floor(s / 60)}분 ${s % 60}초 지남 · 보통 1~3분 걸려요 (처음 한 번은 조금 더) · 앱을 닫지 말고 기다려 주세요`, `${Math.floor(s / 60)}m ${s % 60}s · usually 1–3 min (a bit longer the first time) · keep the app open`, `${Math.floor(s / 60)}分${s % 60}秒経過 · 通常1〜3分 (初回は少し長め) · アプリを閉じずにお待ちください`);
      }, engine, small);
    } finally { PcLink.awake(false); }
  },
  async ocr_install() {
    if (this.mode !== 'pc') return { langs: ['eng', 'kor'] };   // 클라우드는 서버가 알아서 받아요
    const pc = PcLink.get(); if (!pc) return { error: 'net' };
    PcLink.awake(true);
    try { return await PcLink.call(pc, 'ocr_install'); } finally { PcLink.awake(false); }
  },
};
/** 연결 코드 넣는 칸 (설정 화면 · 고르는 창에서 같이 써요) · 연결되면 onDone() */
function cloudCodeForm(box, onDone) {
  box.innerHTML = `<label class="fld">${LG('연결 코드 (PC에서 복사해서 카톡 등으로 보낸 것)', 'Link code (copied from the PC, e.g. sent via chat)', 'リンクコード (PCからコピーしてチャット等で送ったもの)')}
    <textarea class="inp" id="ccCode" rows="2" spellcheck="false" autocomplete="off" placeholder="BFLAT1:…" style="font-family:monospace;font-size:12px"></textarea></label>
  <p class="small" id="ccMsg"></p>
  <button class="btn primary" id="ccGo">${LG('클라우드 연결', 'Connect cloud', 'クラウド接続')}</button>`;
  const msg = (t, bad) => { const m = $('#ccMsg', box); m.textContent = t; m.style.color = bad ? '#dc2626' : ''; };
  $('#ccCode', box).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('#ccGo', box).click(); } });
  $('#ccGo', box).addEventListener('click', async () => {
    const c = CloudOmr.parse($('#ccCode', box).value);
    if (!c) { msg(LG('코드가 올바르지 않아요 · "BFLAT1:"로 시작하는 글자 전체를 붙여 넣어 주세요', 'Invalid code · paste the whole text starting with "BFLAT1:"', 'コードが正しくありません · 「BFLAT1:」で始まる全体を貼り付けてください'), true); return; }
    msg(LG('확인하는 중…', 'Checking…', '確認中…'));
    const r = await CloudOmr.check(c);
    if (!box.isConnected) return;
    if (r.ok) { CloudOmr.set(c); msg(LG('연결됐어요 ✓ 이제 밖에서도 자동 인식이 돼요', 'Connected ✓ recognition now works anywhere', '接続しました ✓ 外でも自動認識できます')); onDone && onDone(); }
    else msg(MobileOmr.errText(r), true);
  });
}
/** 자동 인식 방법이 아직 없을 때: 클라우드(어디서나) 또는 집 PC(같은 와이파이) → 연결되면 true */
function omrSetupDialog(why) {
  return new Promise(res => {
    modal(`<h2>${LG('자동 인식 연결', 'Set up recognition', '自動認識の接続')}</h2>
    <p class="small">${LG('휴대폰 안에서는 악보 인식 프로그램(Audiveris)이 돌아가지 않아서, 아래 둘 중 하나가 대신 인식해요.', 'Phones cannot run the recognition program (Audiveris), so one of these does it for you.', 'スマホでは楽譜認識プログラム(Audiveris)が動かないため、次のどちらかが代わりに認識します。')}</p>
    ${why ? `<p class="small" style="color:#dc2626">${esc(why)}</p>` : ''}
    <h3 style="margin:10px 0 4px">☁ ${LG('밖에서도 (클라우드 · 추천)', 'Anywhere (cloud · recommended)', 'どこでも (クラウド · おすすめ)')}</h3>
    <p class="muted small" style="margin:0 0 6px">${LG('PC가 꺼져 있어도 휴대폰 데이터만 있으면 돼요. 한 번에 1~3분. PC 프로그램 <b>⚙ 설정 → 휴대폰 앱 → 밖에서 자동 인식</b>에서 처음 한 번 준비하고 나오는 <b>연결 코드</b>를 붙여 넣어요.', 'Works even when the PC is off, with just mobile data. 1–3 min each. Set it up once on the PC (<b>⚙ Settings → Phone app → Recognize outside</b>) and paste the <b>link code</b> it shows.', 'PCが消えていてもモバイルデータだけで使えます。1回1〜3分。PCの<b>⚙ 設定 → スマホアプリ → 外で自動認識</b>で一度準備し、出てくる<b>リンクコード</b>を貼り付けます。')}</p>
    <div id="osCloud"></div>
    <h3 style="margin:14px 0 4px">🏠 ${LG('집에서 (같은 와이파이의 PC · 빠름)', 'At home (PC on the same Wi-Fi · fast)', '家で (同じWi-FiのPC · 速い)')}</h3>
    <button class="btn" id="osPc">${LG('PC와 연결하기', 'Connect to PC', 'PCと接続')}</button>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button></div>`, md => {
      App.onModalClose = () => res(false);
      cloudCodeForm($('#osCloud', md), () => setTimeout(() => { App.onModalClose = null; closeModal(); res(true); }, 700));
      $('#osPc', md).addEventListener('click', async () => {
        App.onModalClose = null;
        if (!PcLink.ready()) { pcAppTooOld(); res(false); return; }
        res(!!(await pcConnectDialog()));
      });
    }, 'wide');
  });
}
/** 앱(자바)이 일을 마치면 부르는 곳 → 결과를 가져가요 */
window.__bflatPc = id => {
  let v; try { v = JSON.parse(AndroidBridge.pcTake(id)); } catch (e) { v = { error: 'lost' }; }
  const f = PcLink.wait[id]; delete PcLink.wait[id]; if (f) f(v);
};
/** 예전 APK(이 기능이 없는 앱)일 때 */
function pcAppTooOld() {
  modal(`<h2>${LG('앱을 새로 설치해 주세요', 'Please update the app', 'アプリを更新してください')}</h2>
  <p>${LG('PC와 연결해서 자동 인식하려면 새 앱(APK)이 필요해요. PC에서 받는 주소(설정 → 휴대폰 앱)로 들어가 새 APK를 받아 설치해 주세요. 지금 악보·내 악보함은 그대로 남아요.', 'Recognition through the PC needs the new app (APK). Download the new APK from the download page (PC: Settings → Phone app) and install it. Your scores stay.', 'PC経由の自動認識には新しいアプリ(APK)が必要です。ダウンロードページ(PC: 設定 → スマホアプリ)から新しいAPKを入れてください。楽譜はそのまま残ります。')}</p>
  <div class="modal-btns"><button class="btn primary" data-close>${LG('확인', 'OK', 'OK')}</button></div>`);
}
/** PC 찾기 · 주소 · 연결 번호 칸 (연결 창과 설정 → 휴대폰 앱 에서 같이 써요) · 연결되면 onDone(pc) */
function pcLinkForm(box, onDone) {
  const pc = PcLink.get() || {};
  box.innerHTML = `
  <div class="pc-found" id="pcFound"></div>
  <div class="row2"><label class="fld">${LG('PC 주소', 'PC address', 'PCアドレス')}<input class="inp" id="pcHost" value="${esc(pc.host || '')}" placeholder="${LG('예: 192.168.0.5', 'e.g. 192.168.0.5', '例: 192.168.0.5')}" inputmode="decimal" spellcheck="false" autocomplete="off"></label>
  <label class="fld">${LG('연결 번호 (6자리)', 'Link code (6 digits)', '接続番号 (6桁)')}<input class="inp" id="pcCode" value="${esc(pc.code || '')}" placeholder="000000" inputmode="numeric" maxlength="6" autocomplete="off"></label></div>
  <p class="small" id="pcMsg"></p>
  <div class="row2"><button class="btn" id="pcAgain">${LG('PC 다시 찾기', 'Search again', '再検索')}</button><button class="btn primary" id="pcGo">${LG('연결', 'Connect', '接続')}</button></div>`;
  const msg = (t, bad) => { const m = $('#pcMsg', box); m.textContent = t; m.style.color = bad ? '#dc2626' : ''; };
  let name = pc.name || '';
  const search = async () => {
    const f = $('#pcFound', box);
    f.innerHTML = `<span class="muted small">${LG('같은 와이파이에서 PC 찾는 중… (최대 15초)', 'Looking for PCs on this Wi-Fi… (up to 15 s)', '同じWi-FiでPCを探しています… (最大15秒)')}</span>`;
    const list = await PcLink.find();
    if (!box.isConnected) return;
    if (!list.length) { f.innerHTML = `<span class="muted small">${LG('PC를 찾지 못했어요 · PC에서 BFlat Studio를 켜 두고 "다시 찾기"를 누르거나, PC 화면에 나온 주소를 직접 넣어 주세요', 'No PC found · keep BFlat Studio open on the PC and search again, or type the address shown on the PC', 'PCが見つかりません · PCでBFlat Studioを開いたまま再検索するか、PCに表示されたアドレスを入力してください')}</span>`; return; }
    f.innerHTML = list.map(p => `<button class="btn pc-item" data-host="${esc(p.host)}" data-port="${p.port | 0}" data-name="${esc(p.name || '')}">🖥 <b data-notr>${esc(p.name || p.host)}</b> <span class="muted small" data-notr>${esc(p.host)}</span></button>`).join('');
    const pick = b => { $$('.pc-item', f).forEach(x => x.classList.toggle('on', x === b)); $('#pcHost', box).value = b.dataset.host + (+b.dataset.port && +b.dataset.port !== 47390 ? ':' + b.dataset.port : ''); name = b.dataset.name; $('#pcCode', box).focus(); };
    $$('.pc-item', f).forEach(b => b.addEventListener('click', () => pick(b)));
    if (list.length === 1 && !$('#pcHost', box).value) pick($('.pc-item', f));
  };
  const go = async () => {
    const hv = $('#pcHost', box).value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const code = $('#pcCode', box).value.replace(/\D/g, '');
    const m = /^(.+?)(?::(\d+))?$/.exec(hv);
    if (!m) { msg(LG('PC 주소를 넣어 주세요', 'Enter the PC address', 'PCアドレスを入れてください'), true); return; }
    if (code.length !== 6) { msg(LG('연결 번호 6자리를 넣어 주세요', 'Enter the 6-digit link code', '6桁の接続番号を入れてください'), true); return; }
    const p = { host: m[1], port: m[2] ? +m[2] : 47390, code, name: name || m[1] };
    msg(LG('연결하는 중…', 'Connecting…', '接続中…'));
    const r = await PcLink.call(p, 'ping');
    if (!box.isConnected) return;
    if (r && r.ok) { p.name = r.name || p.name; PcLink.set(p); PcLink.okAt = Date.now(); msg(LG('연결됐어요 ✓', 'Connected ✓', '接続しました ✓')); onDone && onDone(p); }
    else msg(PcLink.errText(r), true);
  };
  $('#pcAgain', box).addEventListener('click', search);
  $('#pcGo', box).addEventListener('click', go);
  ['#pcHost', '#pcCode'].forEach(s => $(s, box).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } }));
  search();
}
const PC_LINK_INTRO = () => LG('휴대폰에서는 악보 인식 프로그램(Audiveris)이 돌아가지 않아서, <b>같은 와이파이의 PC</b>에 켜 둔 BFlat Studio가 대신 읽어 줘요. 결과는 바로 이 휴대폰으로 와요.',
  'Phones cannot run the recognition program (Audiveris), so BFlat Studio running on a <b>PC on the same Wi-Fi</b> reads the score for you. The result comes straight back to this phone.',
  'スマホでは楽譜認識プログラム(Audiveris)が動かないため、<b>同じWi-FiのPC</b>で起動しているBFlat Studioが代わりに読み取ります。結果はすぐこのスマホに届きます。');
const PC_LINK_STEPS = () => `<ol class="pub-steps small">
  <li>${LG('PC에서 <b>BFlat Studio</b>를 켜 두세요 (Audiveris가 설치된 PC)', 'Keep <b>BFlat Studio</b> open on the PC (with Audiveris installed)', 'PCで<b>BFlat Studio</b>を開いておいてください (Audiveris入りのPC)')}</li>
  <li>${LG('휴대폰과 PC가 <b>같은 공유기(와이파이)</b>에 연결돼 있어야 해요', 'The phone and PC must be on the <b>same router (Wi-Fi)</b>', 'スマホとPCが<b>同じルーター(Wi-Fi)</b>につながっている必要があります')}</li>
  <li>${LG('PC 화면 <b>⚙ 설정 → 휴대폰 앱</b>에 나오는 <b>연결 번호 6자리</b>를 넣어요', 'Enter the <b>6-digit link code</b> shown on the PC under <b>⚙ Settings → Phone app</b>', 'PCの<b>⚙ 設定 → スマホアプリ</b>に出る<b>6桁の接続番号</b>を入れます')}</li></ol>`;
/** 연결 창 → 연결되면 그 PC, 취소하면 null */
function pcConnectDialog(why) {
  return new Promise(res => {
    modal(`<h2>${LG('PC와 연결해서 자동 인식', 'Recognize through your PC', 'PCと接続して自動認識')}</h2>
    <p class="small">${PC_LINK_INTRO()}</p>${PC_LINK_STEPS()}
    ${why ? `<p class="small" style="color:#dc2626">${esc(why)}</p>` : ''}
    <div id="pcForm"></div>
    <div class="modal-btns"><button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button></div>`, md => {
      App.onModalClose = () => res(null);
      pcLinkForm($('#pcForm', md), pc => setTimeout(() => { App.onModalClose = null; closeModal(); res(pc); }, 500));
    }, 'wide');
  });
}
/** 설정 → 휴대폰 앱 (안드로이드 앱에서): 연결한 PC 보기 · 바꾸기 · 끊기 */
function mobileOmrPane(el) {
  const c = CloudOmr.own(), relay = CloudOmr.relay(), acc = relay && Auth.get();
  // 회원이면 연결 코드 없이 바로 연결돼요 · 연결 코드 칸은 관리자용으로 접어 둬요
  const codeBox = c
    ? `<div class="small">${LG('연결 코드로 연결됨', 'Connected with a link code', 'リンクコードで接続済み')} ✓ <span data-notr>${esc(c.o)}/${esc(c.r)}</span> <button class="btn" id="ccOff" style="min-height:0;padding:1px 8px">${LG('연결 끊기', 'Disconnect', '接続解除')}</button></div>`
    : relay ? `<details style="margin-top:8px"><summary class="small muted">${LG('관리자용: 연결 코드 직접 넣기', 'Admin: enter a link code', '管理者用: リンクコードを入力')}</summary><div id="ccForm"></div></details>`
      : '<div id="ccForm"></div>';
  el.innerHTML = `<div class="pl-box"><h3 style="margin:0 0 4px">☁ ${LG('밖에서 자동 인식 (클라우드)', 'Recognize anywhere (cloud)', '外で自動認識 (クラウド)')}</h3>
    <p class="muted small" style="margin:0 0 6px">${relay
      ? LG('PC가 꺼져 있어도 인터넷만 있으면 클라우드 서버가 PC와 같은 Audiveris로 인식해요 (한 번에 1~3분). <b>회원 계정으로 자동 연결</b>돼서 따로 넣을 것이 없어요.', 'Even with the PC off, a cloud server recognizes with the same Audiveris as the PC, using just the internet (1–3 min each). It connects <b>automatically with your account</b> — nothing to enter.', 'PCが消えていても、インターネットだけでクラウドサーバーがPCと同じAudiverisで認識します (1回1〜3分)。<b>会員アカウントで自動接続</b>されるので入力は不要です。')
      : LG('PC가 꺼져 있어도 휴대폰 데이터만 있으면 GitHub 무료 서버가 PC와 같은 Audiveris로 인식해요 (한 번에 1~3분). PC 프로그램 <b>⚙ 설정 → 휴대폰 앱 → 밖에서 자동 인식</b>에서 나온 <b>연결 코드</b>를 붙여 넣어요.', 'Even with the PC off, a free GitHub server recognizes with the same Audiveris as the PC, using just mobile data (1–3 min each). Paste the <b>link code</b> from the PC program (<b>⚙ Settings → Phone app → Recognize outside</b>).', 'PCが消えていても、モバイルデータだけでGitHubの無料サーバーがPCと同じAudiverisで認識します (1回1〜3分)。PCの<b>⚙ 設定 → スマホアプリ → 外で自動認識</b>で出た<b>リンクコード</b>を貼り付けます。')}</p>
    ${relay && !c ? `<div class="small">${LG('회원 계정으로 연결됨', 'Connected with your account', '会員アカウントで接続済み')} ✓ <b data-notr>${esc(acc ? acc.email : '')}</b> <span class="muted" id="ccLeft"></span></div>` : ''}
    ${codeBox}
  </div>
  ${window.AndroidBridge ? '<div id="pcPart" style="margin-top:12px"></div>' : ''}`;
  const off = $('#ccOff', el); if (off) off.addEventListener('click', () => { CloudOmr.set(null); mobileOmrPane(el); });
  if (!c) cloudCodeForm($('#ccForm', el), () => setTimeout(() => { if (el.isConnected) mobileOmrPane(el); }, 900));
  if (relay && !c) relayLeft($('#ccLeft', el));
  if (window.AndroidBridge) pcLinkPane($('#pcPart', el));
}
/** 회원: 오늘 남은 클라우드 인식 횟수 (중계 서버에 물어봐요 · 안 되면 조용히 비워 둬요) */
async function relayLeft(span) {
  const base = CloudOmr.relay(); if (!span || !base) return;
  const r = await CloudOmr.rq(base, 'GET', '/me');
  if (!span.isConnected) return;
  if (r.status === 200 && r.data && r.data.left != null) span.textContent = LG(`· 오늘 ${r.data.left}번 더 쓸 수 있어요`, `· ${r.data.left} left today`, `· 今日あと${r.data.left}回`);
  else if (r.status && r.status !== 200) { span.textContent = '· ' + MobileOmr.errText({ error: CloudOmr.relayErr(r) }); span.style.color = '#dc2626'; }
}
function pcLinkPane(el) {
  const pc = PcLink.get();
  el.innerHTML = `<h3 style="margin-top:0">🏠 ${LG('집 PC와 연결 (같은 와이파이)', 'Home PC link (same Wi-Fi)', '家のPCと接続 (同じWi-Fi)')}</h3>
  <p class="muted small">${PC_LINK_INTRO()}</p>${PC_LINK_STEPS()}
  <div class="small" style="margin:6px 0">${pc ? LG(`연결한 PC: <b data-notr>${esc(pc.name || pc.host)}</b> <span data-notr>(${esc(pc.host)})</span>`, `Connected PC: <b data-notr>${esc(pc.name || pc.host)}</b> <span data-notr>(${esc(pc.host)})</span>`, `接続したPC: <b data-notr>${esc(pc.name || pc.host)}</b> <span data-notr>(${esc(pc.host)})</span>`) : LG('아직 연결한 PC가 없어요', 'No PC connected yet', 'まだPCが接続されていません')}
  ${pc ? ` <button class="btn" id="plOff" style="min-height:0;padding:1px 8px">${LG('연결 끊기', 'Disconnect', '接続解除')}</button>` : ''}</div>
  <div id="plForm"></div>
  <p class="muted small" data-notr>${esc(window.AndroidBridge && AndroidBridge.version ? LG('앱 화면 버전: ', 'App screen version: ', '画面バージョン: ') + AndroidBridge.version() : '')}</p>`;
  const off = $('#plOff', el); if (off) off.addEventListener('click', () => { PcLink.set(null); pcLinkPane(el); });
  if (!PcLink.ready()) { $('#plForm', el).innerHTML = `<p class="small" style="color:#dc2626">${LG('이 앱은 예전 버전이라 PC 연결이 안 돼요 · 새 APK를 설치해 주세요', 'This app version is too old for the PC link · install the new APK', 'このアプリは古いためPC接続できません · 新しいAPKを入れてください')}</p>`; return; }
  pcLinkForm($('#plForm', el), () => setTimeout(() => { if (el.isConnected) pcLinkPane(el); }, 700));
}
/** 설정 → 휴대폰 앱 (PC 프로그램에서): 휴대폰이 이 PC로 자동 인식을 맡길 수 있게 */
async function phoneLinkBox(box) {
  const api = Native();
  if (!api || !api.phone_status) { box.remove(); return; }
  const st = await api.phone_status();
  const omr = api.omr_status ? await api.omr_status() : { ok: true };
  const code = String(st.code || '').replace(/(\d{3})(\d{3})/, '$1 $2');
  box.innerHTML = `<div class="pl-box">
    <h3 style="margin:0 0 4px">${LG('📱 휴대폰에서 자동 인식', '📱 Recognition from the phone', '📱 スマホから自動認識')}</h3>
    <p class="muted small" style="margin:0 0 6px">${LG('안드로이드 앱에서 "자동 인식"을 누르면 PDF가 이 PC로 와서 여기서 인식하고, 결과를 휴대폰으로 돌려보내요. 휴대폰과 이 PC가 같은 와이파이(공유기)에 있어야 해요.', 'When you press "Recognize" in the Android app, the PDF comes to this PC, is recognized here, and the result goes back to the phone. The phone and this PC must be on the same Wi-Fi (router).', 'Androidアプリで「自動認識」を押すとPDFがこのPCに届き、ここで認識して結果をスマホに返します。スマホとこのPCが同じWi-Fi(ルーター)にある必要があります。')}</p>
    <label class="chk"><input type="checkbox" id="plOn"${st.enabled ? ' checked' : ''}> ${LG('휴대폰의 자동 인식 요청 받기', 'Accept recognition requests from the phone', 'スマホからの自動認識を受け付ける')}</label>
    ${st.enabled && st.running ? `<div class="pl-code">${LG('연결 번호', 'Link code', '接続番号')} <b data-notr>${esc(code)}</b> <button class="btn" id="plNew" style="min-height:0;padding:1px 8px">${LG('번호 바꾸기', 'New code', '番号を変更')}</button></div>
    <div class="small">${LG('이 PC 주소', 'This PC', 'このPCのアドレス')}: <b data-notr>${esc((st.addrs || []).join(' · ') || '?')}</b> <span class="muted" data-notr>(${esc(st.name || '')})</span></div>` : ''}
    ${st.enabled && !st.running ? `<p class="small" style="color:#dc2626">${LG('연결을 켜지 못했어요 (다른 프로그램이 같은 번호의 통로를 쓰고 있을 수 있어요)', 'Could not start the link (another program may be using the port)', '接続を開始できませんでした (他のプログラムが同じポートを使っている可能性があります)')}: <span data-notr>${esc(st.error || '')}</span></p>` : ''}
    ${st.enabled && !omr.ok ? `<p class="small" style="color:#dc2626">${LG('이 PC에 Audiveris가 없어서 휴대폰이 보내도 인식할 수 없어요 · PDF 열기 → "자동 인식"에서 설치 안내를 보세요', 'Audiveris is not installed on this PC, so phone requests cannot be recognized · see the install guide via Open PDF → "Recognize"', 'このPCにAudiverisがないため認識できません · PDFを開く →「自動認識」でインストール案内を見てください')}</p>` : ''}
    <p class="muted small" style="margin:6px 0 0">${LG('처음 켤 때 <b>Windows 방화벽</b> 창이 뜨면 <b>개인·공용 네트워크 둘 다 체크 → 액세스 허용</b>을 눌러 주세요. 실수로 취소했으면: Windows 보안 → 방화벽 및 네트워크 보호 → 방화벽에서 앱 허용 → BFlat Studio 체크.', 'If a <b>Windows Firewall</b> window appears, tick <b>both Private and Public networks → Allow access</b>. If you cancelled it: Windows Security → Firewall & network protection → Allow an app through firewall → tick BFlat Studio.', '<b>Windowsファイアウォール</b>の画面が出たら<b>プライベート・パブリック両方にチェック → アクセスを許可</b>を押してください。キャンセルした場合: Windows セキュリティ → ファイアウォールとネットワーク保護 → ファイアウォールによるアプリケーションの許可 → BFlat Studioにチェック。')}</p>
  </div>`;
  $('#plOn', box).addEventListener('change', async e => { await api.phone_enable(e.target.checked); phoneLinkBox(box); });
  const nb = $('#plNew', box); if (nb) nb.addEventListener('click', async () => { await api.phone_new_code(); phoneLinkBox(box); });
}
/** 설정 → 휴대폰 앱 (PC 프로그램에서): 밖에서 자동 인식 준비 (비공개 GitHub 저장소 + GitHub Actions) → 휴대폰 연결 코드 */
async function cloudPcBox(box) {
  const api = Native();
  if (!api || !api.cloud_status) { box.remove(); return; }
  const st = await api.cloud_status();
  const relay = CloudOmr.relay();
  // 회원: 관리자가 중계 서버를 준비해 뒀으면 이 PC에 Audiveris가 없어도 클라우드로 인식돼요 · 아래 준비 칸은 관리자용
  if (relay && !st.hasToken) {
    box.innerHTML = `<div class="pl-box"><h3 style="margin:0 0 4px">☁ ${LG('클라우드 자동 인식', 'Cloud recognition', 'クラウド自動認識')}</h3>
      <div class="small">${LG('회원 계정으로 연결됨', 'Connected with your account', '会員アカウントで接続済み')} ✓ <b data-notr>${esc((Auth.get() || {}).email || '')}</b> <span class="muted" id="ccLeft"></span></div>
      <p class="muted small" style="margin:6px 0 0">${LG('이 PC에 Audiveris가 없어도 "자동 인식"을 누르면 클라우드 서버가 대신 인식해요. 휴대폰·태블릿도 같은 계정으로 로그인하면 바로 돼요.', 'Even without Audiveris on this PC, "Recognize" uses the cloud server. Phones and tablets work too once signed in with the same account.', 'このPCにAudiverisがなくても「自動認識」でクラウドサーバーが認識します。スマホ・タブレットも同じアカウントでログインすればすぐ使えます。')}</p>
      <details style="margin-top:8px"><summary class="small muted">${LG('관리자용: 내 GitHub 저장소로 준비하기', 'Admin: set up with my GitHub repository', '管理者用: 自分のGitHubリポジトリで準備')}</summary><div id="cloudAdmin"></div></details></div>`;
    relayLeft($('#ccLeft', box));
    const d = $('details', box);
    d.addEventListener('toggle', () => { if (d.open && !$('#cOwner', box)) cloudPcAdmin($('#cloudAdmin', box), st); });
    return;
  }
  cloudPcAdmin(box, st);
}
async function cloudPcAdmin(box, st) {
  const api = Native();
  const link = (url, text) => `<a href="#" data-link="${url}">${text}</a>`;
  box.innerHTML = `<div class="pl-box">
    ${CloudOmr.relay() ? `<div class="small" style="margin-bottom:6px">${LG('회원 계정으로 연결됨', 'Connected with your account', '会員アカウントで接続済み')} ✓ <span class="muted">${LG('(회원은 아래 연결 코드 없이 자동으로 써요)', '(members use it automatically, no link code)', '(会員はリンクコードなしで自動利用)')}</span></div>` : ''}
    <h3 style="margin:0 0 4px">☁ ${LG('밖에서 자동 인식 (클라우드 · PC가 꺼져 있어도)', 'Recognize outside (cloud · even with the PC off)', '外で自動認識 (クラウド · PCが消えていても)')}</h3>
    <p class="muted small" style="margin:0 0 6px">${LG('휴대폰이 PDF를 <b>내 비공개 GitHub 저장소</b>에 올리면, GitHub 무료 서버가 이 PC와 같은 Audiveris로 인식해서 결과를 돌려줘요. 휴대폰 데이터만 있으면 어디서나 돼요 (한 번에 1~3분 · 비공개 저장소는 한 달 2,000분 무료 → 수백 번). <b>처음 한 번만</b> 준비해요.', 'The phone uploads the PDF to <b>your private GitHub repository</b>, a free GitHub server recognizes it with the same Audiveris as this PC, and sends the result back. Works anywhere with mobile data (1–3 min each · private repos get 2,000 free minutes a month → hundreds of scores). Set up <b>once</b>.', 'スマホがPDFを<b>自分の非公開GitHubリポジトリ</b>に上げると、GitHubの無料サーバーがこのPCと同じAudiverisで認識して結果を返します。モバイルデータだけでどこでも使えます (1回1〜3分 · 非公開リポジトリは月2,000分無料 → 数百回)。<b>最初に一度だけ</b>準備します。')}</p>
    <ol class="pub-steps small">
      <li>${link('https://github.com/new', LG('새 저장소 만들기', 'Create a new repository', '新しいリポジトリを作成'))} — ${LG('이름 예: <b>bflat-omr</b> · 반드시 <b>Private</b>(비공개) · <b>Add a README file</b> 체크', 'name e.g. <b>bflat-omr</b> · must be <b>Private</b> · tick <b>Add a README file</b>', '名前例: <b>bflat-omr</b> · 必ず<b>Private</b>(非公開) · <b>Add a README file</b>にチェック')}</li>
      <li>${link('https://github.com/settings/personal-access-tokens/new', LG('토큰 만들기', 'Create a token', 'トークンを作成'))} — Repository access: <b>Only select repositories</b> → ${LG('그 저장소', 'that repository', 'そのリポジトリ')} · Permissions: <b>Contents → Read and write</b>, <b>Workflows → Read and write</b> · ${LG('기한(Expiration)은 길게(예: 1년)', 'Expiration: long (e.g. 1 year)', '有効期限は長めに(例: 1年)')}</li>
      <li>${LG('아래에 넣고 <b>준비하기</b> → <b>클라우드 시험</b> → 나온 <b>연결 코드</b>를 휴대폰으로 보내서(카톡 나에게 보내기 등) 앱의 설정 → 휴대폰 앱 에 붙여 넣기', 'Fill in below, press <b>Set up</b> → <b>Test cloud</b> → send the <b>link code</b> to your phone (e.g. chat to yourself) and paste it in the app under Settings → Phone app', '下に入力して<b>準備する</b> → <b>クラウドテスト</b> → 出た<b>リンクコード</b>をスマホに送り(自分宛てチャット等)、アプリの 設定 → スマホアプリ に貼り付け')}</li>
    </ol>
    <div class="row3"><label class="fld">${LG('GitHub 계정 이름', 'GitHub account', 'GitHubアカウント名')}<input class="inp" id="cOwner" value="${esc(st.owner)}" spellcheck="false"></label>
    <label class="fld">${LG('비공개 저장소 이름', 'Private repository', '非公開リポジトリ名')}<input class="inp" id="cRepo" value="${esc(st.repo || 'bflat-omr')}" spellcheck="false"></label>
    <label class="fld">${LG('토큰', 'Token', 'トークン')}<input class="inp" id="cToken" type="password" autocomplete="off" placeholder="${st.hasToken ? LG('저장돼 있어요 · 바꿀 때만 입력', 'Saved · enter only to change', '保存済み · 変更時のみ入力') : 'github_pat_…'}"></label></div>
    <div class="row2" style="margin-top:8px"><button class="btn primary" id="cSave">${LG('준비하기', 'Set up', '準備する')}</button><button class="btn" id="cTest"${st.ready ? '' : ' disabled'}>${LG('클라우드 시험', 'Test cloud', 'クラウドテスト')}</button></div>
    <p class="small" id="cMsg">${st.ready ? LG(`준비됐어요 ✓ (${esc(st.installedAt)})`, `Ready ✓ (${esc(st.installedAt)})`, `準備完了 ✓ (${esc(st.installedAt)})`) + (st.test ? ' · ' + (st.test.ok ? LG(`시험 통과 ✓ ${st.test.sec}초`, `Test passed ✓ ${st.test.sec}s`, `テスト合格 ✓ ${st.test.sec}秒`) : LG('시험 실패', 'Test failed', 'テスト失敗')) : '') : ''}</p>
    ${st.ready ? `<div class="fld">${LG('휴대폰 연결 코드 — 남에게 보여 주지 마세요 (내 저장소 열쇠가 들어 있어요)', 'Phone link code — keep it private (it contains your repository key)', 'スマホ用リンクコード — 他人に見せないでください (リポジトリの鍵が入っています)')}
      <div class="row2"><input class="inp" id="cCode" type="password" readonly data-notr style="font-family:monospace;font-size:12px"><button class="btn" id="cShow">${LG('보기', 'Show', '表示')}</button><button class="btn primary" id="cCopy">${LG('복사', 'Copy', 'コピー')}</button></div></div>` : ''}
  </div>`;
  $$('[data-link]', box).forEach(a => a.addEventListener('click', e => { e.preventDefault(); api.open_url(a.dataset.link); }));
  const msg = (t, bad) => { const m = $('#cMsg', box); m.textContent = t; m.style.color = bad ? '#dc2626' : ''; };
  const errText = r => ({ config: LG('계정 이름·저장소 이름·토큰을 모두 넣어 주세요', 'Fill in account, repository and token', 'アカウント名・リポジトリ名・トークンをすべて入れてください'),
    public: LG('이 저장소는 공개(Public)예요 · 악보가 남에게 보일 수 있어서 비공개(Private) 저장소만 써요 (저장소 Settings → Change visibility)', 'This repository is Public · only a Private repository is allowed so your scores stay private (repo Settings → Change visibility)', 'このリポジトリは公開です · 非公開リポジトリのみ使えます (Settings → Change visibility)'),
    push: LG('토큰에 쓰기 권한이 없어요 · Contents → Read and write 로 다시 만들어 주세요', 'The token cannot write · recreate it with Contents → Read and write', 'トークンに書き込み権限がありません · Contents → Read and write で作り直してください'),
    workflow: LG('토큰에 Workflows 권한이 없어요 · Permissions에서 Workflows → Read and write 를 더해 주세요', 'The token lacks Workflows permission · add Workflows → Read and write', 'トークンにWorkflows権限がありません · Workflows → Read and write を追加してください'),
    timeout: LG('10분 안에 결과가 안 왔어요 · 저장소의 Actions 탭에서 "BFlat 악보 인식"이 돌고 있는지 확인해 주세요 (Actions가 꺼져 있으면 켜기)', 'No result within 10 minutes · check the Actions tab of the repository ("BFlat 악보 인식"; enable Actions if disabled)', '10分以内に結果が来ませんでした · リポジトリのActionsタブを確認してください'),
    http: (r.status === 401 ? LG('토큰이 맞지 않아요', 'The token is not valid', 'トークンが正しくありません') : r.status === 404 ? LG('저장소를 찾지 못했어요 (계정 이름·저장소 이름·토큰의 저장소 선택 확인)', 'Repository not found (check names and the token’s repository access)', 'リポジトリが見つかりません (名前・トークンの対象リポジトリを確認)') : `GitHub ${r.status}: ${r.message || ''}`),
    net: LG('인터넷에 연결할 수 없어요', 'Cannot reach the internet', 'インターネットに接続できません') }[r.error] || LG('실패했어요', 'Failed', '失敗しました'));
  $('#cSave', box).addEventListener('click', async () => {
    msg(LG('확인하고 인식 작업 파일을 올리는 중…', 'Checking and uploading the recognition job…', '確認して認識ジョブをアップロード中…'));
    const r = await api.cloud_save($('#cOwner', box).value, $('#cRepo', box).value, $('#cToken', box).value);
    $('#cToken', box).value = '';
    if (r.ok) { await cloudPcBox(box); msg(LG('준비됐어요 ✓ 이제 "클라우드 시험"을 눌러 보세요', 'Ready ✓ now press "Test cloud"', '準備完了 ✓「クラウドテスト」を押してください')); }
    else msg(errText(r), true);
  });
  $('#cTest', box).addEventListener('click', async () => {
    const t0 = Date.now();
    const tick = setInterval(() => { if (!box.isConnected) return clearInterval(tick); const s = Math.round((Date.now() - t0) / 1000); msg(LG(`GitHub 서버에서 인식 프로그램을 준비하는 중… ${s}초 (처음엔 2~4분)`, `Preparing the recognizer on the GitHub server… ${s}s (2–4 min the first time)`, `GitHubサーバーで認識プログラムを準備中… ${s}秒 (初回は2〜4分)`)); }, 1000);
    const r = await api.cloud_test();
    clearInterval(tick);
    if (!box.isConnected) return;
    if (r.ok) msg(LG(`시험 통과 ✓ ${r.sec}초 · 가사 인식: ${(r.ocr || []).join('+') || '없음'} · 이제 연결 코드를 휴대폰으로 보내세요`, `Test passed ✓ ${r.sec}s · lyrics OCR: ${(r.ocr || []).join('+') || 'none'} · now send the link code to your phone`, `テスト合格 ✓ ${r.sec}秒 · 歌詞認識: ${(r.ocr || []).join('+') || 'なし'} · リンクコードをスマホに送ってください`));
    else msg(r.error ? errText(r) : LG('서버에 Audiveris를 설치하지 못했어요 · 저장소 Actions 탭의 기록을 확인해 주세요', 'Could not install Audiveris on the server · check the Actions tab log', 'サーバーにAudiverisを入れられませんでした · Actionsタブの記録を確認してください'), true);
  });
  const code = $('#cCode', box);
  if (code) {
    code.value = await api.cloud_code();
    $('#cShow', box).addEventListener('click', () => { code.type = code.type === 'password' ? 'text' : 'password'; });
    $('#cCopy', box).addEventListener('click', async () => { try { await navigator.clipboard.writeText(code.value); } catch (e) { code.type = 'text'; code.select(); document.execCommand('copy'); } $('#cCopy', box).textContent = '✓'; });
  }
}
/** PC 프로그램: 휴대폰이 맡긴 일을 화면에 알려요 (phonelink.py → main.py) */
function phoneLinkNotice(kind) {
  if (kind === 'phoneOmr') toast(LG('📱 휴대폰이 보낸 악보를 이 PC에서 인식하는 중… (프로그램을 끄지 마세요)', '📱 Recognizing a score sent from the phone… (keep this program open)', '📱 スマホから届いた楽譜をこのPCで認識中… (プログラムを閉じないでください)'), 600000);
  else if (kind === 'phoneDone') toast(LG('📱 인식 결과를 휴대폰으로 보냈어요', '📱 Sent the result to the phone', '📱 認識結果をスマホに送りました'), 3600);
  else if (kind === 'phoneOcr') toast(LG('📱 휴대폰 요청: 가사 인식 데이터를 받는 중…', '📱 Phone request: downloading lyrics recognition data…', '📱 スマホの依頼: 歌詞認識データをダウンロード中…'), 120000);
}
function initPdfResizer() {
  const rz = $('.pdf-resizer'), panel = $('#pdfPanel');
  // 마우스·손가락(태블릿 가로 화면) 모두 끌어서 폭 조절
  rz.style.touchAction = 'none';
  rz.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); rz.classList.add('drag'); document.body.classList.add('dragging-pdf');
    try { rz.setPointerCapture(e.pointerId); } catch (_) { }
    const wa = $('#workArea').getBoundingClientRect();
    const minW = isTouchUI() ? 200 : 260;
    const mv = ev => { const w = Math.max(minW, Math.min(wa.width * 0.75, wa.right - ev.clientX)); panel.style.setProperty('--pdfw', w + 'px'); };
    const up = () => { rz.classList.remove('drag'); document.body.classList.remove('dragging-pdf'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); try { localStorage.setItem('bflat.pdfw', panel.style.getPropertyValue('--pdfw')); } catch (e2) { } };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
}
/** 열기 창 (데스크톱 앱이면 윈도우 파일 창) */
async function openDialog() {
  const api = Native();
  if (!api) { $('#fileOpen').click(); return; }
  const res = await api.open_file('open');
  if (res) openFile(b64ToFile(res), res.path);
}
async function midiDialog() {
  const api = Native();
  if (!api) { $('#fileMidi').click(); return; }
  const res = await api.open_file('midi');
  if (res) placeMidiFromFile(b64ToFile(res));
}
function placeMidiFromFile(f) {
  const mi = App.selMeasures.length ? Math.min(...App.selMeasures) : (App.sel.length ? findNote(App.sel[0]).mi : App.playStart.m);
  loadMidiFile(f, mi, App.selMeasures.length ? 0 : App.playStart.t);
}
async function openFile(file, nativePath) {
  file = await withProperName(file);     // 휴대폰: 이름에 확장자가 없으면 내용으로 알아내요
  if (isScoreSource(file.name)) { openScoreSource(file); return; }
  try {
    let s = await readScoreFile(file);
    if (isBookDoc(s)) s = docIn(s);      // 악보집 파일
    stopPlay();
    History.push(App.s);
    App.s = s; App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.libId = null;
    App.nativePath = (nativePath && /\.bflat$/i.test(nativePath)) ? nativePath : null;
    leavePdfOnly();
    if (App.blank) { leaveBlank(); closeModal(); }
    Home.hide();
    if (Native()) Native().set_title(docTitle() || file.name);
    buildSubbar(); changed();
    toast(`열었어요 — ${file.name}`);
    PdfRecent.addScore(file, nativePath, docTitle()).catch(e => console.error('최근 악보를 기억하지 못했어요', e));      // 처음 화면 아랫줄
  } catch (e) { console.error(e); toast('열 수 없어요: ' + e.message, 4000); }
}
/** 악보 파일(.bflat · .json · .musicxml · .xml · .mxl) → 악보 */
async function readScoreFile(file) {
  const nm = file.name.toLowerCase();
  if (nm.endsWith('.mxl')) return importMusicXML(await unzipMxl(await file.arrayBuffer()));
  if (nm.endsWith('.musicxml') || nm.endsWith('.xml')) return importMusicXML(await file.text());
  const s = JSON.parse(await file.text());
  if (isBookDoc(s)) return s;            // 악보집 (여는 쪽에서 docIn · 합치기에서는 곡마다 풀어서)
  if (!s || !Array.isArray(s.measures)) throw new Error(LG('BFlat 악보 파일이 아니에요', 'Not a BFlat score file', 'BFlatの楽譜ファイルではありません'));
  return fixIds(s);
}

/* ---------- 악보 합치기 · 순서 바꾸기 ----------
 * PDF 파일 합치듯: 여러 악보를 위에서부터 차례로 한 파일(악보집)에 담아요
 * - 곡마다 새 페이지에서 시작 · 오선 수·악기·조·박자가 달라도 돼요 (곡은 고치지 않고 그대로)
 * - 원래 악보는 그대로 · Ctrl+Z 로 합치기 전으로 */
/** 합칠 목록에 넣기: 악보집이면 곡마다 하나씩 풀어서 */
function mergePiecesOf(o, title, from, cur) {
  if (isBookDoc(o)) return o.songs.map((x, k) => { const s = fixIds(JSON.parse(JSON.stringify(x))); delete s._bk; return { s, title: s.title || `${title} ${k + 1}`, from, cur }; });
  const s = fixIds(JSON.parse(JSON.stringify(o))); delete s._bk;
  return [{ s, title: s.title || title, from, cur }];
}
/** edit = { id, name, bookId } → 내 악보함의 악보집을 그 자리에서 고쳐요 (순서 바꾸기 · 곡 빼기 · 다른 악보 넣기 → 저장) */
function mergeDialog(initial, edit) {
  const keyName = k => k ? KEY_NAMES[k].split(' / ')[0] + LG('장조', ' major', '長調') : LG('다장조', 'C major', 'ハ長調');
  const pieces = initial || [];
  const curPieces = () => mergePiecesOf(docOut(), docTitle() || LG('지금 악보', 'Current score', '現在の楽譜'), LG('지금 악보', 'current', '現在'), true);
  if (!initial && !App.blank) pieces.push(...curPieces());
  let libOpen = false, libItems = null, libQ = '';
  const minN = edit ? 1 : 2;
  const draw = md => {
    const list = $('#mgList', md);
    list.innerHTML = pieces.length ? pieces.map((p, i) => `<li class="mg-item" data-i="${i}">
      <span class="mg-no">${i + 1}</span>
      <div class="mg-main"><b data-notr>${esc(p.title)}</b><span class="muted small" data-notr>${p.s.measures.length}${LG('마디', ' meas.', '小節')} · ${LG(`오선 ${staffCount(p.s)}`, `${staffCount(p.s)} staff`, `五線${staffCount(p.s)}`)} · ${p.s.time.num}/${p.s.time.den} · ${keyName(p.s.key)} · ${esc(p.from)}</span></div>
      <button class="btn icon" data-mup title="${LG('위로', 'Up', '上へ')}"${i === 0 ? ' disabled' : ''}>▲</button><button class="btn icon" data-mdn title="${LG('아래로', 'Down', '下へ')}"${i === pieces.length - 1 ? ' disabled' : ''}>▼</button><button class="btn icon" data-mdel title="${LG('빼기', 'Remove', '外す')}">✕</button></li>`).join('')
      : `<li class="muted mg-empty">${edit ? LG('아래에서 넣을 악보를 골라 주세요 (1개 이상)', 'Add at least one score below', '下から楽譜を追加 (1つ以上)') : LG('아래에서 합칠 악보를 넣어 주세요 (2개 이상)', 'Add scores to merge below (2 or more)', '下から結合する楽譜を追加 (2つ以上)')}</li>`;
    $('#mgGo', md).disabled = pieces.length < minN;
    $('#mgCur', md).hidden = App.blank || pieces.some(p => p.cur) || !!(edit && App.libId === edit.id);
    const tot = pieces.reduce((a, p) => a + p.s.measures.length, 0);
    $('#mgSum', md).textContent = pieces.length ? LG(`${pieces.length}곡 · 모두 ${tot}마디`, `${pieces.length} scores · ${tot} measures`, `${pieces.length}曲 · 計${tot}小節`) : '';
    const lb = $('#mgLib', md);
    lb.hidden = !libOpen;
    const vis = libItems ? libItems.filter(it => !(edit && it.id === edit.id) && libMatch(it, libQ)) : null;
    if (libOpen) $('#mgLibRows', md).innerHTML = !libItems ? `<div class="muted small">${LG('불러오는 중…', 'Loading…', '読み込み中…')}</div>`
      : vis.length ? vis.map(it => `<div class="mg-lib-row"><span data-notr>${esc(it.name)}</span><span class="muted small">${it.measures}${LG('마디', ' meas.', '小節')}</span><button class="btn" data-ladd="${esc(it.id)}">＋ ${LG('넣기', 'Add', '追加')}</button></div>`).join('')
      : `<div class="muted small">${libItems.length && libQ ? LG(`"${esc(libQ)}"에 맞는 악보가 없어요`, `No scores match "${esc(libQ)}"`, `「${esc(libQ)}」に合う楽譜はありません`) : LG('내 악보함이 비어 있어요', 'My scores is empty', 'マイ楽譜は空です')}</div>`;
  };
  modal(`<h2>${edit ? `↕ ${LG('순서 바꾸기 · 곡 넣기/빼기', 'Reorder · add/remove songs', '順番 · 曲の追加/削除')}` : LG('악보 합치기 · 순서 바꾸기', 'Merge scores · reorder', '楽譜の結合 · 順番')}</h2>
    ${edit ? `<p class="muted small">${LG('▲▼ = 순서 바꾸기 · ✕ = 이 악보집에서 빼기 · ＋ = 내 악보함이나 내 파일에서 다른 악보 넣기 · "저장"을 누르면 내 악보함의 이 악보집이 바뀌어요 (빼낸 곡의 원래 악보는 그대로예요)', '▲▼ = reorder · ✕ = remove from this songbook · ＋ = add from My scores or a file · "Save" updates this songbook in My scores (the original scores are not changed)', '▲▼ = 順番 · ✕ = この楽譜集から外す · ＋ = マイ楽譜やファイルから追加 · 「保存」でマイ楽譜のこの楽譜集を更新')}</p>` : `<p class="muted small">${LG('PDF 합치듯 위에서부터 차례로 한 파일에 담아요 · 곡마다 새 페이지에서 시작하고, 오선 수·악기가 달라도 돼요 · ▲▼ = 순서 바꾸기 · 원래 악보는 그대로예요 (Ctrl+Z 로 되돌리기)', 'Like joining PDFs: the scores go into one file top to bottom · each song starts on a new page, and staves or instruments may differ · ▲▼ = reorder · the originals are not changed (Ctrl+Z to undo)', 'PDFを結合するように上から順に1つのファイルにまとめます · 曲ごとに新しいページから始まり、五線の数や楽器が違ってもOK · ▲▼ = 順番 · 元の楽譜はそのまま')}</p>`}
    <ol class="mg-list" id="mgList"></ol>
    <div class="mg-add">
      <button class="btn" id="mgCur">＋ ${LG('지금 악보', 'Current score', '現在の楽譜')}</button>
      <button class="btn" id="mgFromLib">＋ ${LG('내 악보함에서…', 'From My scores…', 'マイ楽譜から…')}</button>
      <button class="btn" id="mgFromFile">＋ ${LG('파일에서…', 'From a file…', 'ファイルから…')}</button>
      <span class="grow"></span><span class="muted small" id="mgSum"></span>
    </div>
    <div class="mg-lib" id="mgLib" hidden><input class="inp mg-lib-q" id="mgLibQ" placeholder="🔍 ${LG('곡목 · 작곡가 검색 (초성도 돼요: ㄴㄱ)', 'Search title · composer', '曲名・作曲者で検索')}" spellcheck="false"><div id="mgLibRows"></div></div>
    <label class="fld">${edit ? LG('악보집 제목', 'Songbook title', '楽譜集のタイトル') : LG('합친 악보 제목', 'Merged score title', '結合後のタイトル')}<input class="inp" id="mgTitle" placeholder="${LG('비우면 곡 제목을 이어서', 'Empty = titles joined', '空 = 曲名をつなげる')}" value="${edit ? esc(edit.name || '') : ''}"></label>
    <div class="modal-btns">${edit ? `<button class="btn" id="mgBack">← ${LG('내 악보함', 'My scores', 'マイ楽譜')}</button>` : `<button class="btn" data-close>${LG('취소', 'Cancel', 'キャンセル')}</button>`}<button class="btn primary" id="mgGo">${edit ? LG('저장', 'Save', '保存') : LG('합치기', 'Merge', '結合')}</button></div>`, md => {
    draw(md);
    if (edit) $('#mgBack', md).addEventListener('click', () => libraryDialog());
    $('#mgLibQ', md).addEventListener('input', e => { libQ = e.target.value; draw(md); });
    $('#mgList', md).addEventListener('click', e => {
      const li = e.target.closest('.mg-item'); if (!li) return;
      const i = +li.dataset.i;
      if (e.target.closest('[data-mup]') && i > 0) [pieces[i - 1], pieces[i]] = [pieces[i], pieces[i - 1]];
      else if (e.target.closest('[data-mdn]') && i < pieces.length - 1) [pieces[i + 1], pieces[i]] = [pieces[i], pieces[i + 1]];
      else if (e.target.closest('[data-mdel]')) pieces.splice(i, 1);
      else return;
      draw(md);
    });
    $('#mgCur', md).addEventListener('click', () => { pieces.push(...curPieces()); draw(md); });
    $('#mgFromLib', md).addEventListener('click', async () => {
      libOpen = !libOpen; draw(md);
      if (libOpen && !libItems) { try { libItems = (await Lib.list()).items; } catch (e) { libItems = []; } draw(md); }
    });
    $('#mgLib', md).addEventListener('click', async e => {
      const b = e.target.closest('[data-ladd]'); if (!b) return;
      const it = libItems.find(x => x.id === b.dataset.ladd); b.disabled = true;
      try {
        const add = mergePiecesOf(await Lib.load(it.id), it.name, LG('내 악보함', 'My scores', 'マイ楽譜'));
        pieces.push(...add); draw(md); b.disabled = false;
        const ol = $('#mgList', md); ol.scrollTop = ol.scrollHeight;
        toast(LG(`넣었어요 — ${it.name} (${pieces.length}번째)`, `Added — ${it.name} (#${pieces.length})`, `追加しました — ${it.name}`), 1800);
      }
      catch (err) { console.error(err); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + err.message, 4000); b.disabled = false; }
    });
    $('#mgFromFile', md).addEventListener('click', async () => {
      const add = async f => {
        try { pieces.push(...mergePiecesOf(await readScoreFile(f), f.name.replace(/\.[^.]+$/, ''), f.name)); draw(md); }
        catch (err) { console.error(err); toast(LG('합칠 수 없는 파일이에요: ', 'Cannot use this file: ', '使えないファイルです: ') + err.message, 4200); }
      };
      const api = Native();
      if (api) { const res = await api.open_file('open'); if (res) add(b64ToFile(res)); return; }
      const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.bflat,.json,.musicxml,.xml,.mxl';
      inp.addEventListener('change', async () => { for (const f of inp.files) await add(f); });
      inp.click();
    });
    $('#mgGo', md).addEventListener('click', async () => {
      const title = $('#mgTitle', md).value.trim() || pieces.map(p => p.title).join(' + ');
      if (edit) return mergeSaveEdit(edit, pieces, title, $('#mgGo', md));
      let s;
      try { s = makeBook(pieces.map(p => Object.assign(p.s, { title: p.s.title || p.title })), title); }
      catch (err) { console.error(err); toast(err.message, 5200); return; }
      stopPlay(); if (!App.blank) History.push(App.s);
      App.s = s; App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.libId = null;
      leavePdfOnly(); Home.hide(); if (App.blank) leaveBlank(); closeModal();
      if (Native()) Native().set_title(title);
      buildSubbar(); changed();
      toast(LG(`합쳤어요 — ${pieces.length}곡 · 곡마다 새 페이지에서 시작해요 · 다른 곡 페이지를 누르면 그 곡을 고쳐요 · 파일 → 내 악보함에 저장으로 보관해요`, `Merged — ${pieces.length} songs · each starts on a new page · click a song's page to edit it · save it with File → Save to My scores`, `結合しました — ${pieces.length}曲 · 曲ごとに新しいページから · ページをクリックでその曲を編集`), 6000);
    });
  }, 'merge-modal');
}
/** 내 악보함의 악보집을 새 순서로 저장 (같은 자리에 덮어써요) · 지금 열려 있으면 화면도 새 순서로 */
async function mergeSaveEdit(edit, pieces, title, btn) {
  const songs = pieces.map(p => { const c = JSON.parse(JSON.stringify(p.s)); c.title = c.title || p.title; delete c._bk; return c; });
  const doc = { bflatBook: 1, id: edit.bookId || Math.random().toString(16).slice(2, 12), title, cur: 0, songs };
  if (btn) btn.disabled = true;
  try {
    const r = await Lib.save(doc, edit.id);
    if (!r || r.error) {
      toast(r && r.error === 'full' ? LG(`내 악보함이 꽉 찼어요 (${fmtSize(r.used)} / ${fmtSize(r.limit)}) · 안 쓰는 악보를 지워 주세요`, `My scores is full (${fmtSize(r.used)} / ${fmtSize(r.limit)}) · delete unused scores`, `マイ楽譜がいっぱいです`) : LG('저장하지 못했어요', 'Could not save', '保存できませんでした'), 4200);
      if (btn) btn.disabled = false; return;
    }
    // 지금 이 악보집을 열어 둔 상태면 화면도 새 순서로 (Ctrl+Z = 바꾸기 전으로)
    if (App.libId === edit.id && !App.blank) {
      stopPlay(); History.push(App.s);
      App.s = docIn(JSON.parse(JSON.stringify(doc))); App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0;
      if (Native()) Native().set_title(title);
      buildSubbar(); changed();
    }
    toast(LG(`저장했어요 — ${title} · ${songs.length}곡`, `Saved — ${title} · ${songs.length} songs`, `保存しました — ${title} · ${songs.length}曲`), 3200);
    libraryDialog();
  } catch (e) { console.error(e); toast(LG('저장하지 못했어요: ', 'Could not save: ', '保存できませんでした: ') + e.message, 4000); if (btn) btn.disabled = false; }
}
/** 내 악보함 ⋯ → 순서 바꾸기: 악보집이면 그 곡들을 합치기 창에 (지금 열려 있으면 고친 내용까지) · 한 곡이면 그 곡으로 새로 합치기 */
async function libReorder(it) {
  try {
    const open = App.libId === it.id && !App.blank;
    const src = open ? docOut() : await Lib.load(it.id);
    if (!isBookDoc(src)) return mergeDialog(mergePiecesOf(src, it.name, LG('내 악보함', 'My scores', 'マイ楽譜')));
    const pcs = mergePiecesOf(src, it.name, '');
    pcs.forEach((p, k) => { p.from = LG(`원래 ${k + 1}번`, `was #${k + 1}`, `元 ${k + 1}番`); });
    mergeDialog(pcs, { id: it.id, name: src.title || it.name, bookId: src.id });
  } catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + e.message, 4000); }
}
function exportMenu(x, y) {
  popMenu(x, y, [{ v: 'xml', html: '<b>MusicXML</b> <span class="muted">MuseScore·Sibelius 등에서 이어서</span>' }, { v: 'mid', html: '<b>MIDI</b> <span class="muted">도돌이표를 펼친 연주 순서</span>' }, { v: 'wav', html: '<b>오디오 WAV</b>' }, { v: 'pdf', html: '<b>PDF</b> <span class="muted">인쇄 창에서 "PDF로 저장"</span>' }, { v: 'json', html: '<b>BFlat 파일</b> (.bflat)' }], async v => {
    const nm = safeName(S());
    if (v === 'xml') downloadBlob(new Blob([exportMusicXML(S())], { type: 'application/vnd.recordare.musicxml+xml' }), nm + '.musicxml', 'musicxml');
    else if (v === 'mid') downloadBlob(exportMidi(S(), App.settings), nm + '.mid', 'mid');
    else if (v === 'wav') { toast('오디오 만드는 중…', 6000); const r = await downloadBlob(await renderWav(S(), App.ctxs, App.settings), nm + '.wav', 'wav'); if (!Native()) toast('WAV 저장했어요'); void r; }
    else if (v === 'pdf') printScore({ copies: 1 });
    else if (v === 'json') saveFile(true);
  }, '내보내기');
}
/** o 없이 부르면 매수·양면 창부터 · o = { copies, duplex, printer } (export PDF는 { copies: 1 }로 바로 인쇄 창) */
function printScore(o) {
  if (!o) return printDialog('score');
  // 악보만 찍히게: 고른 음표·마디·이음줄·마디선·코드 칸·재생 시작점 같은 파란 표시도 잠깐 끄기
  const keys = ['sel', 'selMeasures', 'hoverMeasure', 'selSlur', 'selHp', 'selOtt', 'selClef', 'selBar', 'widthEdit', 'chordEdit', 'playStart', 'hc', 'mode'];
  const prev = {}; keys.forEach(k => { prev[k] = App[k]; });
  App.sel = []; App.selMeasures = []; App.hoverMeasure = null; App.selSlur = null; App.selHp = null; App.selOtt = null; App.selClef = null; App.selBar = null; App.widthEdit = false; App.chordEdit = null; App.playStart = { m: 0, t: 0 }; App.hc = null;
  document.body.classList.add('printing');
  document.body.classList.remove('print-pdfsol');   // 악보 인쇄에는 PDF + 계이름이 안 찍히게
  App.mode = 'print'; render();
  setTimeout(() => {
    printCopies($('#pages'), '.page', o.copies, o.duplex);
    printGo(o, () => { printCopiesClear(); keys.forEach(k => { App[k] = prev[k]; }); document.body.classList.remove('printing'); render(); });
  }, 50);
}
function placeMidi(arr, mi, t0) {
  if (!arr.length) { toast('MIDI에 음표가 없어요'); return; }
  const s = S(), si = curStaff();
  const base = arr[0].s;
  // 이어지는 (쉼표/음표) 조각 만들기 (틱 단위, 16분 = 12)
  const segs = [];
  let cur = 0;
  arr.forEach(n => {
    const st = (n.s - base) * 12, en = (n.e - base) * 12;
    if (st > cur) segs.push({ rest: true, len: st - cur });
    if (en > st) segs.push({ midi: n.m, len: en - st });
    cur = Math.max(cur, en);
  });
  commit(() => {
    let m = mi;
    const ctxs0 = computeContexts(s);
    let t = t0 - (t0 % 12);
    // 시작 마디: 놓은 박 앞 음표만 남기기
    const keepUntil = (meas, cap, tt) => { let acc = 0; const keep = []; for (const n of SNr(meas, si)) { const d = noteTicks(n, cap); if (acc + d <= tt) { keep.push(n); acc += d; } else break; } setSN(meas, si, keep); if (acc < tt) restsFor(acc, tt - acc).forEach(d => { const r = newNote(d.dur, null, true); r.dots = d.dots; SN(meas, si).push(r); }); };
    keepUntil(s.measures[m], ctxs0[m].cap, t);
    let prevPiece = null;
    const ensure = (k) => { while (k >= s.measures.length) { const n = s.lines[s.lines.length - 1] || 4; for (let j = 0; j < n; j++) s.measures.push(newMeasure()); s.lines.push(n); } };
    const capOf = k => { const c = computeContexts(s)[k]; return c.full; };
    let cap = capOf(m);
    segs.forEach(sg => {
      let left = sg.len;
      while (left > 0) {
        if (t >= cap) { m++; ensure(m); t = 0; cap = capOf(m); const mm = s.measures[m]; removeSlursFor(SNr(mm, si).map(n => n.id)); setSN(mm, si, []); }
        const take = Math.min(left, cap - t);
        const ds = restsFor(t, take);
        ds.forEach((d, k) => {
          const n = sg.rest ? newNote(d.dur, null, true) : newNote(d.dur, midiToPitch(sg.midi, computeContexts(s)[m].key));
          n.dots = d.dots; n.edited = true;
          SN(s.measures[m], si).push(n);
          if (!sg.rest && prevPiece && (k > 0 || left < sg.len)) s.slurs.push({ id: uid(), a: prevPiece.id, b: n.id, type: 'tie' });
          prevPiece = sg.rest ? null : n;
        });
        t += take; left -= take;
      }
      if (!sg.rest) prevPiece = null;
      prevPiece = null;
    });
    if (t < cap) restsFor(t, cap - t).forEach(d => { const r = newNote(d.dur, null, true); r.dots = d.dots; SN(s.measures[m], si).push(r); });
  });
  toast(`MIDI를 ${mi + 1}마디부터 넣었어요`);
}
async function loadMidiFile(file, mi, t) {
  try { const arr = parseMidi(await file.arrayBuffer()); placeMidi(arr, mi, t || 0); }
  catch (e) { toast('MIDI를 읽을 수 없어요: ' + e.message, 4000); }
}

/* ---------- 키보드 ---------- */
function onKey(e) {
  if ($('#modalRoot').innerHTML && e.key !== 'F1') return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || (tag === 'select' && !/^F\d$/.test(e.key))) return;
  const k = e.key, ctrl = e.ctrlKey || e.metaKey;
  // 손글씨 쓰기 모드: 악보는 잠겨 있어요 (되돌리기·다시·저장·확대만 · Esc = 쓰기 모드 끄기)
  if (App.ink) {
    if (k === 'Escape') { e.preventDefault(); return Ink.toggle(false); }
    const lk = (k || '').toLowerCase();
    if (!ctrl || !['z', 'y', 's', '=', '+', '-'].includes(lk)) return;
  }
  if (countPopKey(e)) return;
  const fk = /^F([1-7])$/.exec(k);
  if (fk) { e.preventDefault(); setMode(FKEY_MODES[+fk[1] - 1]); return; }
  if (ctrl) {
    const lk = k.toLowerCase();
    if (lk === 'z') { e.preventDefault(); return undo(); }
    if (lk === 'y') { e.preventDefault(); return redo(); }
    if (lk === 's') { e.preventDefault(); return saveFile(e.shiftKey); }
    if (lk === 'o') { e.preventDefault(); return openDialog(); }
    if (lk === 'p') { e.preventDefault(); return printScore(); }
    // 마디 복사·붙여넣기 (어느 탭에서나 · 잘라내기는 마디 편집 탭에서만 — 실수로 마디가 지워지지 않게)
    if ((lk === 'c' || e.code === 'KeyC') && clipRange().length && !String(getSelection() || '')) { e.preventDefault(); return copyMeasures(false); }
    if ((lk === 'x' || e.code === 'KeyX') && App.mode === 'measure' && clipRange().length) { e.preventDefault(); return copyMeasures(true); }
    if ((lk === 'v' || e.code === 'KeyV') && App.clipboard) { e.preventDefault(); closePop(); return pasteMeasures(); }
    if (lk === '=' || lk === '+') { e.preventDefault(); return setZoom(App.zoom + .1); }
    if (lk === '-') { e.preventDefault(); return setZoom(App.zoom - .1); }
  }
  if (k === ' ') { e.preventDefault(); return togglePlay(); }
  if (k === 'Tab') { e.preventDefault(); const i = MODES.findIndex(m => m[0] === App.mode); return setMode(MODES[mod(i + (e.shiftKey ? -1 : 1), MODES.length)][0]); }
  if (k === 'Escape') {
    if (App.mode === 'harm') { e.preventDefault(); return leaveHarm(); }
    if (App.lyrPick) { App.lyrPick = false; App.lyrPickFrom = null; buildSubbar(); }
    if (App.dynPick || App.tmpPick || App.clefPick) { App.dynPick = null; App.tmpPick = null; App.clefPick = null; buildSubbar(); }
    closePop(); closeEditors(); if (App.widthEdit) { App.widthEdit = false; App.selBar = null; } App.sel = []; App.selSlur = null; App.selDyn = null; App.selTxt = null; App.selVolta = null; App.selHp = null; App.selOtt = null; App.selClef = null; App.slurEdit = false; App.selMeasures = []; render(); return;
  }
  // 악보에서 누른 1·2번 괄호: Delete = 괄호 지우기
  if (App.selVolta && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); closePop(); return deleteVolta(App.selVolta.a); }
  // 악보에서 누른 작은 음자리표 · 8va: Delete = 그것만 지우기
  if (App.selClef && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); closePop(); return deleteMidClef(); }
  if (App.selOtt && App.mode === 'slur' && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); closePop(); return deleteOttava(); }
  // 악보에서 누른 셈여림 글자: Delete = 그 셈여림만 지우기 (음표는 그대로)
  if (App.selDyn && (k === 'Delete' || k === 'Backspace') && App.sel.includes(App.selDyn)) { e.preventDefault(); closePop(); setDyn('-'); toast(LG('셈여림을 지웠어요', 'Dynamic removed', '強弱を削除しました')); return; }
  // 악보에서 누른 빠르기·표현 글자: Delete = 그 글자만 지우기
  if (App.selTxt && (k === 'Delete' || k === 'Backspace') && App.sel.includes(App.selTxt)) { e.preventDefault(); closePop(); setTmp('-'); toast(LG('글자를 지웠어요', 'Text removed', '文字を削除しました')); return; }
  // 고른 이음줄·붙임줄 (이음줄 모드 · 음표 모드): Delete = 지우기 · ←→ = 앞·뒤 음으로 옮기기 · T = 붙임줄↔이음줄
  if (App.selSlur &&(App.mode === 'slur' || App.mode === 'note')) {
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return deleteSelSlur(); }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !e.ctrlKey && !e.altKey) { e.preventDefault(); return slurStep('both', k === 'ArrowLeft' ? -1 : 1); }
    if (k === 't' || k === 'T') { e.preventDefault(); return toggleTieType(); }
  }
  if (App.mode === 'note') return keyNote(e);
  if (App.mode === 'harm') return keyHarm(e);
  if (App.mode === 'slur') {
    // 악상기호 탭: Delete = 고른 크레셴도 지우기 · ←→ = 다음 음표 고르기 · S/+ = 이음줄/붙임줄
    if (App.selHp && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); return deleteHairpin(); }
    // 고른 음표: Delete = 셈여림 지우기 (없으면 템포·표현 글자 · 그것도 없으면 꾸밈 기호) — 음표는 그대로
    if ((k === 'Delete' || k === 'Backspace') && App.sel.length) {
      e.preventDefault();
      const ns = selNotes();
      if (ns.some(x => x.n.dyn)) { setDyn('-'); toast(LG('셈여림을 지웠어요', 'Dynamic removed', '強弱を削除しました')); }
      else if (ns.some(x => x.n.text)) { editNotes(n => { n.text = ''; }); toast(LG('글자를 지웠어요', 'Text removed', '文字を削除しました')); }
      else if (ns.some(x => (x.n.art || []).some(a => a !== 'x'))) { editNotes(n => { n.art = (n.art || []).filter(a => a === 'x'); }); toast(LG('꾸밈 기호를 지웠어요', 'Articulations removed', 'アーティキュレーションを削除しました')); }
      return;
    }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && App.sel.length) { e.preventDefault(); return navNote(k === 'ArrowLeft' ? -1 : 1, e.ctrlKey); }
    if ((k === 's' || k === 'S' || k === 'ㄴ') && App.sel.length) { e.preventDefault(); return slurTool(); }
    if ((k === '+' || e.code === 'NumpadAdd') && App.sel.length) { e.preventDefault(); addSlurNext('tie'); return render(); }
    return;
  }
  if (App.mode === 'measure') {
    if (App.widthEdit && App.selBar !== null && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); return nudgeBar((k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 12 : 2)); }
    if ((k === '[' || k === ']') && !e.ctrlKey && !e.metaKey && (App.selMeasures.length || App.selBar !== null)) { e.preventDefault(); return widthStep(k === ']' ? 1.2 : 1 / 1.2); }
    if ((k === 'Delete' || k === 'Backspace') && App.selMeasures.length) { e.preventDefault(); commit(() => deleteMeasures(App.selMeasures)); App.selMeasures = []; render(); }
    if (k === 'Insert' && App.selMeasures.length) { e.preventDefault(); addMeasureAfter(Math.max(...App.selMeasures)); }
  }
}
/** 화음 탭 끝 → 음표 탭 (멜로디 다시 고칠 수 있음) */
function leaveHarm() {
  // 화음 음을 고른 채 끝내면 같은 박의 멜로디 음을 골라 둬요
  const f = App.sel.length ? findNote(App.sel[0]) : null;
  if (f && f.ov) { const g = App.lay.meas[f.mi]; const mn = SNr(f.m, f.si).find((n, q) => g.startsSt[f.si][q] === (f.n.t || 0)); App.sel = mn ? [mn.id] : []; }
  setMode('note');
}
/** 화음 탭 키: 멜로디는 잠그고 화음 음만 */
function keyHarm(e) {
  const k = e.key, code = e.code || '';
  const num = /^(Digit|Numpad)([0-9])$/.exec(code);
  const digit = num ? num[2] : (/^[0-9]$/.test(k) ? k : null);
  if (digit && NUMKEY_DUR[digit]) { e.preventDefault(); return harmPlace(NUMKEY_DUR[digit]); }
  if (code === 'Backquote' || k === '`') { e.preventDefault(); return harmPlace(NUMKEY_DUR['`']); }
  if (k === '.' || code === 'Period' || code === 'NumpadDecimal') { e.preventDefault(); return harmDot(); }
  if (k === 'h' || k === 'H' || k === 'ㅗ' || code === 'KeyH') { e.preventDefault(); return leaveHarm(); }
  if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) {
    e.preventDefault();
    const hc = App.hc || { mi: 0, si: 0, t: 0 }, si = Math.max(0, Math.min(nStaves() - 1, hc.si + (k === 'ArrowUp' ? -1 : 1)));
    const st = harmStops(hc.mi, si); let best = st[0]; st.forEach(t => { if (Math.abs(t - hc.t) < Math.abs(best - hc.t)) best = t; });
    return setHC(hc.mi, si, best);
  }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); return harmPitch(k === 'ArrowUp' ? 1 : -1, e.ctrlKey ? 'oct' : e.shiftKey ? 'semi' : 'step'); }
  const L2 = { 'ㅁ': 'A', 'ㅠ': 'B', 'ㅊ': 'C', 'ㅇ': 'D', 'ㄷ': 'E', 'ㄹ': 'F', 'ㅎ': 'G' }[k] || (/^[a-gA-G]$/.test(k) ? k.toUpperCase() : null);
  if (L2 && !e.ctrlKey && !e.altKey) { e.preventDefault(); return harmPitch(0, 'letter', L2); }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); return harmNav(k === 'ArrowLeft' ? -1 : 1, e.ctrlKey); }
  if (k === 'Enter') { e.preventDefault(); return harmNav(e.shiftKey ? -1 : 1, e.ctrlKey); }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return harmDelete(); }
  if (k === 'Insert') { e.preventDefault(); return harmAddTone(e.shiftKey ? 1 : -1); }
  if (digit === '0') { e.preventDefault(); return harmRest(); }
  // 그 밖의 음표 단축키(셋잇단 등)는 멜로디를 바꾸니까 막아요
  if (/^[tTnNsS+]$/.test(k) || code === 'CapsLock') { e.preventDefault(); toast('화음 탭에서는 멜로디가 잠겨 있어요 · Esc 로 끝낸 다음 고쳐요'); }
}
function keyNote(e) {
  const k = e.key, code = e.code || '';
  const num = /^(Digit|Numpad)([0-9])$/.exec(code);
  const digit = num ? num[2] : (/^[0-9]$/.test(k) ? k : null);
  if (digit && NUMKEY_DUR[digit]) { e.preventDefault(); return setDur(NUMKEY_DUR[digit]); }
  if (code === 'Backquote' || k === '`') { e.preventDefault(); return setDur(NUMKEY_DUR['`']); }
  if (code === 'CapsLock' || k === 'CapsLock') { e.preventDefault(); return countMenuForCurrent(); }
  if (digit === '0') { e.preventDefault(); const em = emptyCursor(); if (em !== null) return addToEmptyMeasure(em, 'rest'); return toggleRest(); }
  if (k === '.' || code === 'NumpadDecimal') { e.preventDefault(); return toggleDot(); }
  if (k === 'n' || k === 'N' || k === 'ㅜ') { e.preventDefault(); App.write = !App.write; render(); toast(App.write ? '쓰기 모드 켬 — 빈 곳 클릭 = 음표 추가' : '쓰기 모드 끔'); return; }
  if (k === 't' || k === 'T' || k === 'ㅅ') { e.preventDefault(); return toggleTri(); }
  if (k === '+' || code === 'NumpadAdd') { e.preventDefault(); return addSlurNext('tie'); }
  if (k === 's' || k === 'S' || k === 'ㄴ') { e.preventDefault(); return addSlurNext('slur'); }
  if (k === 'h' || k === 'H' || k === 'ㅗ' || code === 'KeyH') { e.preventDefault(); return setMode('harm'); }
  if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) { e.preventDefault(); return switchStaff(k === 'ArrowUp' ? -1 : 1); }
  const L2 = { 'ㅁ': 'A', 'ㅠ': 'B', 'ㅊ': 'C', 'ㅇ': 'D', 'ㄷ': 'E', 'ㄹ': 'F', 'ㅎ': 'G' }[k] || (/^[a-gA-G]$/.test(k) ? k.toUpperCase() : null);
  if (L2 && !e.ctrlKey && !e.altKey) { e.preventDefault(); const em = emptyCursor(); if (em !== null) return addToEmptyMeasure(em, 'note', L2); return setLetter(L2); }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); return moveStep(k === 'ArrowUp' ? 1 : -1, e.ctrlKey ? 'oct' : e.shiftKey ? 'semi' : 'step'); }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const dir = k === 'ArrowLeft' ? -1 : 1; if (e.altKey) return swapSel(dir); return navNote(dir, e.ctrlKey); }
  if (k === 'Enter') { e.preventDefault(); return navNote(e.shiftKey ? -1 : 1, e.ctrlKey); }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return deleteSel(); }
  if (k === 'Insert') { e.preventDefault(); const em = emptyCursor(); if (em !== null) return addToEmptyMeasure(em, 'note'); return insertAfterSel(); }
}
function toggleTieType() {
  const sl = S().slurs.find(x => x.id === App.selSlur); if (!sl) return;
  if (sl.type === 'tie') { commit(() => sl.type = 'slur'); return; }
  const a = allNotes(); const i = a.findIndex(x => x.n.id === sl.a);
  if (!a[i + 1] || a[i + 1].n.id !== sl.b) { toast('붙임줄은 바로 옆 음끼리만 돼요'); return; }
  commit(() => { sl.type = 'tie'; const A = a[i].n, B = a[i + 1].n; if (A.p) B.p = { d: A.p.d, a: A.p.a }; });
}
function undo() { const p = History.undo(App.s); if (!p) return; App.s = fixIds(p); App.sel = App.sel.filter(id => findNote(id)); changed(); buildSubbar(); }
function redo() { const p = History.redo(App.s); if (!p) return; App.s = fixIds(p); App.sel = App.sel.filter(id => findNote(id)); changed(); buildSubbar(); }
function setZoom(z) { App.zoom = Math.max(.4, Math.min(2.5, Math.round(z * 10) / 10)); try { localStorage.setItem('bflat.zoom', App.zoom); } catch (e) { } render(); }

/* ---------- 상단 메뉴 (파일 · 도구 · 도움말) ---------- */
const TOP_MENUS = {
  menuFile: [['home', '처음 화면으로', ''], '-', ['new', '새 악보…', ''], ['open', '열기…', 'Ctrl+O'], ['save', '저장', 'Ctrl+S'], '-', ['library', '내 악보함…', ''], ['libSave', '내 악보함에 저장', ''], ['boxPdf', 'PDF함…', ''], ['boxPhoto', '사진함…', ''], ['view', '악보 넘겨 보기', ''], '-', ['export', '내보내기…', ''], ['print', '인쇄 · PDF', 'Ctrl+P']],
  menuTools: [['info', '곡 정보 · 악보 종류', ''], ['transpose', '조옮김', ''], ['solfa', '계이름', ''], '-', ['pdf', '악보 인식 (PDF · 사진 · 한글)…', ''], ['photoPdf', '사진 → PDF 만들기…', ''], ['pdfShow', '원본 악보 보기 (PDF · 사진)', ''], ['merge', '악보 합치기 · 순서 바꾸기…', ''], ['midiIn', 'MIDI 넣기', '']],
  menuHelp: [['help', '사용법', ''], ['shortcuts', '단축키', '']],
};
function topMenu(act, btn) {
  const r = btn.getBoundingClientRect();
  let list = TOP_MENUS[act];
  // 휴대폰·태블릿 가로: 위 막대에서 뺀 재생·설정·사용법은 도구 메뉴에서
  if (act === 'menuTools' && document.body.classList.contains('touch') && document.body.classList.contains('land'))
    list = list.concat(['-', ['play', Player.playing ? '■ 정지' : '▶ 재생', ''], ['settings', '설정', ''], ['help', '사용법', '']]);
  const items = list.map(it => it === '-' ? '-' : { v: it[0], html: `<span>${esc(it[1])}</span>${it[2] ? `<kbd>${it[2]}</kbd>` : ''}` });
  popMenu(r.left, r.bottom + 4, items, v => onAction(v, v === 'export' ? btn : null));
}
/* ---------- 버튼 ---------- */
/* ---------- 마디 폭 (줄과 줄 사이 위·아래 간격) ----------
 * 템플릿(오선 · 큰보표 · 피아노+노래 · 피아노+악기 · 찬송가 · 앙상블)마다 기본값을 미리 넣어 두고 (render.js VS_TPL)
 * 마디선 탭에서: 숫자로 바꾸기 · 왼쪽 손잡이를 마우스·손가락·펜으로 끌기 · 전체 폭 자동 설정 (내용에 딱 맞게 / 템플릿 기본값 / 내 기본값)
 * 고정이면 모든 쪽이 같은 간격 · 내용이 자리를 넘으면 벌리지 않고 왼쪽에 빨간 ! 로 알려 줘요 */
// 손잡이 끌기 기본 = 끈 그 줄만 (다른 줄 간격은 그대로 · Shift / 펜 버튼 = 모든 쪽 같은 자리)
const VS_UI = { handles: true, scope: 'line', snap: true };
try { const o = JSON.parse(localStorage.getItem('bflat.vsUI') || '{}'); Object.assign(VS_UI, o); if (!o.v2) { VS_UI.scope = 'line'; VS_UI.v2 = 1; } } catch (e) { }
function vsSaveUI() { try { localStorage.setItem('bflat.vsUI', JSON.stringify(VS_UI)); } catch (e) { } }
function vsUserAll() { try { return JSON.parse(localStorage.getItem('bflat.vsUser') || '{}') || {}; } catch (e) { return {}; } }
/** 새 악보·종류 바꾸기: 사용자가 저장한 '내 기본값'이 있으면 그것, 없으면 템플릿 기본값 */
function vsNewFor(s) { const k = vsKind(s); return vsTemplate(s, k, vsUserAll()[k]); }
/** 종류(템플릿)가 바뀌었으면 그 종류 기본값으로 (고정 켬/끔 · 쪽 채우기는 그대로) */
function vsSyncKind(s) {
  if (!s || !s.vspace) return;
  if (s.vspace.kind !== vsKind(s)) { const on = s.vspace.on, fill = s.vspace.fill; s.vspace = Object.assign(vsNewFor(s), { on, fill }); }
}
const vsR = v => Math.round(v * 2) / 2;
const vsClamp = v => Math.max(VS_MIN, Math.min(VS_MAX, v));
const vsFmt = v => (Math.round(v * 10) / 10).toFixed(1);
/**
 * '그 줄만' 값의 한계: 2칸보다 작아도 돼요 (가사·계이름 자리 xb 를 모든 줄에 비워 두는데, 그 줄엔 가사가 없을 때)
 *  · 다만 보이는 간격(값 × 칸 + xb)은 18px 보다 좁아지지 않게 (오선이 붙지 않게)
 */
function vsLineClamp(v, xbPx) { return Math.min(VS_MAX, Math.max(Math.min(VS_MIN, (18 - (xbPx || 0)) / L.SP), v)); }
/** 간격 key 의 xb (px) — 지금 그려진 모양에서 */
function vsXbOf(key) {
  const xb = App.lay && App.lay.vs && App.lay.vs.xb; if (!xb || key === 'top') return 0;
  return key === 'sys' ? xb[xb.length - 1] : xb[+key - 1] || 0;
}
/**
 * 지금 그려진 모양에서 '내용에 딱 맞는' 간격 (촘촘: 자동 간격의 '빈칸 줄이기'만큼 덜 띄워요 · 겹치지는 않게)
 *  g · sys · top = 모든 줄 중 가장 넓게 필요한 값 (모든 쪽에 똑같이)
 *  ln = 줄마다 그 줄에 필요한 만큼만 (더 촘촘 · 쪽 수를 더 줄일 때)
 */
// 덜 띄우는 양 (px) = 자동 간격의 '빈칸 줄이기'(tight)와 같게 — 넘침 표시(빨간 !)는 안 나와요
const VS_FIT_G = 6, VS_FIT_SYS = 26, VS_FIT_TOP = 12;
function vsFitValues(s) {
  const keep = s.vspace;
  const base = keep ? Object.assign({}, keep, { on: true, ln: {}, lnA: {}, fill: false }) : vsNewFor(s);
  s.vspace = base;
  const ctxs = computeContexts(s);
  const lay = computeLayout(s, ctxs, vsLopt());
  s.vspace = keep;
  const xb = (lay.vs && lay.vs.xb) || new Array(staffCount(s)).fill(0), SP = L.SP, n = staffCount(s), ss = lay.systems;
  if (!ss.length) return null;
  const sp = px => vsClamp(Math.ceil(px / SP * 2) / 2);
  const raw = px => Math.ceil(px / SP * 2) / 2;
  const gNeed = (sy, si) => raw(sy.vneed.g[si] - VS_FIT_G - xb[si - 1]);
  const sysNeed = k => raw(ss[k].vneed.below + ss[k + 1].vneed.above - VS_FIT_SYS - xb[n - 1]);
  const g = [null];
  for (let si = 1; si < n; si++) g.push(vsClamp(Math.max(...ss.map(sy => gNeed(sy, si)))));
  let sys = ss.length < 2 ? sp(ss[0].vneed.below + ss[0].vneed.above - VS_FIT_SYS - xb[n - 1]) : 0;
  for (let k = 0; k + 1 < ss.length; k++) sys = Math.max(sys, vsClamp(sysNeed(k)));
  const top = sp(Math.max(...ss.map(sy => sy.vneed.above)) - VS_FIT_TOP);
  const ln = {};
  ss.forEach((sy, k) => {
    const o = {};
    for (let si = 1; si < n; si++) { const v = vsLineClamp(gNeed(sy, si), xb[si - 1]); if (v < g[si]) (o.g = o.g || {})[si] = v; }
    if (k + 1 < ss.length) { const v = vsLineClamp(sysNeed(k), xb[n - 1]); if (v < sys) o.sys = v; }
    if (o.g || o.sys != null) ln[sy.vmid] = o;
  });
  return { g, sys, top, ln };
}
function vsPages() { return App.lay ? App.lay.pages.length : 0; }
/** 그릴 때와 같은 옵션 (모드에 따라 여러 마디 쉼 · 가사 칸) */
function vsLopt() { return { noMr: App.mode === 'measure', lyrAll: App.mode === 'lyric', slyrAll: App.mode === 'lyric' ? App.lyrStaff : 0 }; }
/** 간격 v 로 그려 보면 쪽마다 몇 줄씩 (악보는 그대로 둬요) */
function vsTryPages(s, v) {
  const keepV = s.vspace, keepL = s.lines.slice(), keepA = s.linesAuto;
  s.vspace = v;
  let r = [];
  try { const o = vsLopt(); r = layoutScore(s, computeContexts(s), o, !o.noMr && !o.lyrAll, true).pages.map(p => p.systems.length); }
  finally { s.vspace = keepV; s.lines = keepL; vsKeepAuto(s, keepA); }
  return r;
}
/** 쪽 채우기 켜기·끄기 (간격 고정은 건드리지 않아요) */
function vsFillSet(s, on) {
  if (!s.vspace) s.vspace = Object.assign(vsNewFor(s), { on: false });
  s.vspace.fill = on;
  if (!on) delete s.vspace.pp;   // 쪽 채우기를 끄면 쪽마다 줄 수 고정도 풀어요 (모자란 쪽을 줄여 맞출 수 없으니까)
}
/** 지금 간격 그대로 + 쪽 채우기 (꺼져 있으면 자동 간격 그대로 두고 채우기만) */
function vsKeepFill(s) {
  return s.vspace ? Object.assign({}, s.vspace, { fill: true }) : Object.assign(vsNewFor(s), { on: false, fill: true });
}
function vsPerPage() { return App.lay ? App.lay.pages.map(p => p.systems.length) : []; }
/** 간격 v 로 그려 본 모양 (악보는 그대로 둬요) */
function vsTryLay(s, v) {
  const keepV = s.vspace, keepL = s.lines.slice(), keepA = s.linesAuto;
  s.vspace = v;
  try { const o = vsLopt(); return layoutScore(s, computeContexts(s), o, !o.noMr && !o.lyrAll, true); }
  finally { s.vspace = keepV; s.lines = keepL; vsKeepAuto(s, keepA); }
}
/** 시험으로 그려 본 뒤 자동 나눔 기억(linesAuto)도 그대로 되돌려요 */
function vsKeepAuto(s, a) { if (a === undefined) delete s.linesAuto; else s.linesAuto = a; }
const vsWarnN = lay => lay.systems.reduce((a, sy) => a + (sy.vwarn || []).length, 0);
/**
 * 전체 폭 자동 설정의 쪽 나눔 후보 (줄 나눔은 그대로): 줄마다 실제 높이를 재서
 *  쪽 수가 가장 적고, 그 안에서 쪽마다 줄 수가 가장 고른 나눔 → [{pp: 쪽마다 줄 수, t: 빈칸 줄이기}, ...] (좋은 순서)
 *  · 큰보표 사이는 쪽 채우기가 내용이 겹치지 않는 만큼까지 줄일 수 있어요 ('그 줄만' 직접 정한 사이는 그대로)
 */
function vsPagePlans(s, v, onlyP) {
  const keep = s.vspace, scale = (App.lay && App.lay.scale) || 1, out = [];
  const per = [];
  try {
    for (const t of [0, 0.5, 1]) {
      s.vspace = Object.assign({}, v, { fill: false }); delete s.vspace.pp; delete s.vspace.pt;
      const lay = computeLayout(s, computeContexts(s), Object.assign(vsLopt(), { tight: t, scale })), ss = lay.systems, n = ss.length;
      if (!n) return [];
      const H = ss.map(sy => sy.staffBottom - sy.staffTop), A = ss.map(sy => sy.staffTop - sy.top), T = ss.map(sy => sysInkBottom(sy) - sy.staffBottom);
      const M = ss.slice(0, -1).map((sy, k) => {
        const nat = T[k] + A[k + 1], own = s.vspace.on && s.vspace.ln && s.vspace.ln[sy.vmid] && s.vspace.ln[sy.vmid].sys != null;
        return own ? nat : Math.min(nat, Math.max(18, sy.vneed.below + ss[k + 1].vneed.above - 26));
      });
      const PH = [0], PM = [0];
      H.forEach(h => PH.push(PH[PH.length - 1] + h)); M.forEach(m => PM.push(PM[PM.length - 1] + m));
      const lim = lay.ph - (L.BOTM - 16 * t) + 1;
      // i..j (0부터, j 포함)를 한 쪽에 (첫 쪽은 제목 자리)
      const fits = (i, j, first) => (lay.topm + (first ? lay.headH : 0)) + A[i] + (PH[j + 1] - PH[i]) + (PM[j] - PM[i]) + T[j] <= lim;
      // dp[p][j] = 앞 j줄을 p쪽에 · 쪽마다 줄 수 제곱의 합(작을수록 고르게)
      const INF = 1e18, maxP = n;
      const dp = [new Array(n + 1).fill(INF)], from = [[]];
      dp[0][0] = 0;
      for (let p = 1; p <= maxP; p++) {
        dp.push(new Array(n + 1).fill(INF)); from.push(new Array(n + 1).fill(-1));
        for (let j = 1; j <= n; j++) for (let i = j - 1; i >= 0; i--) {
          if (dp[p - 1][i] >= INF) continue;
          if (!fits(i, j - 1, p === 1)) break;
          const c = dp[p - 1][i] + (j - i) * (j - i);
          if (c < dp[p][j]) { dp[p][j] = c; from[p][j] = i; }
        }
        if (dp[p][n] < INF && (!onlyP || p === onlyP)) per.push({ t, p, pp: (() => { const r = []; let j = n; for (let q = p; q > 0; q--) { const i = from[q][j]; r.unshift(j - i); j = i; } return r; })() });
        if (onlyP ? p >= onlyP : per.filter(x => x.t === t).length >= 3) break;
      }
    }
  } finally { s.vspace = keep; }
  // 쪽 수 적은 순 → 빈칸 줄이기 적은 순
  per.sort((a, b) => a.p - b.p || a.t - b.t).forEach(x => out.push({ pp: x.pp, t: x.t }));
  return out;
}
function vsSetVal(v, vmid, key, val) {
  const ov = v.ln[vmid], own = ov && (key === 'sys' ? ov.sys != null : ov.g && ov.g[key] != null);
  const tgt = own ? ov : (v.lnA[vmid] = v.lnA[vmid] || {});
  if (key === 'sys') tgt.sys = val; else (tgt.g = tgt.g || {})[key] = val;
}
/**
 * 쪽마다 줄 수 고정(pp)에서: 넘침(빨간 !) 자리를 벌리되, 그 쪽에 남는 자리만큼만
 *  (쪽이 넘치면 그 쪽 줄들의 벌린 양을 같은 비율로 줄여요 · 다른 쪽은 그대로)
 */
function vsRaiseFit(s, v0) {
  v0 = JSON.parse(JSON.stringify(v0)); v0.ln = v0.ln || {}; v0.lnA = v0.lnA || {};
  if (!v0.on) { const lay = vsTryLay(s, v0); return { v: v0, lay }; }
  const r = vsRaiseWarn(s, v0), v = r.v;
  let lay = r.lay;
  if (!lay.pin || vsOverPx(lay) <= 1) return { v, lay };
  const n = staffCount(s), keys = Array.from({ length: n - 1 }, (_, i) => i + 1).concat(['sys']);
  const pageOver = (l, pi) => { const p = l.pages[pi], z = p && p.systems[p.systems.length - 1]; return z ? sysInkBottom(z) - (l.ph - (L.BOTM - 16 * (l.tight || 0))) : 0; };
  if (v.top !== v0.top && vsOverPx(vsTryLay(s, Object.assign({}, v, { top: v0.top }))) < vsOverPx(lay)) { v.top = v0.top; lay = vsTryLay(s, v); }
  lay.pages.forEach((pg, pi) => {
    if (pageOver(lay, pi) <= 1) return;
    const ch = [];
    pg.systems.forEach(sy => keys.forEach(k => { const a = vsValOf(v0, sy.vmid, k), b = vsValOf(v, sy.vmid, k); if (a != null && b != null && b !== a) ch.push([sy.vmid, k, a, b]); }));
    if (!ch.length) return;
    const setA = al => ch.forEach(([id, k, a, b]) => vsSetVal(v, id, k, Math.round((a + (b - a) * al) * 10) / 10));
    let lo = 0, hi = 1;
    for (let it = 0; it < 7; it++) { const mid = (lo + hi) / 2; setA(mid); if (pageOver(vsTryLay(s, v), pi) <= 1) lo = mid; else hi = mid; }
    setA(lo);
    lay = vsTryLay(s, v);
  });
  return { v, lay };
}
/** 쪽 아래 여백을 넘어간 만큼 (px · 가장 많이 넘친 쪽) */
function vsOverPx(lay) {
  const lim = lay.ph - (L.BOTM - 16 * (lay.tight || 0));
  return Math.max(-1e9, ...lay.pages.map(p => p.systems.length ? sysInkBottom(p.systems[p.systems.length - 1]) - lim : -1e9));
}
/**
 * 넘침(빨간 !) 자리만 내용이 들어갈 만큼 벌린 값 — 그 줄만 (나머지 간격·직접 끈 값은 그대로)
 *  · 직접 끈 '그 줄만'(ln) 자리면 그 값을, 아니면 줄마다 값(lnA)을 올려요 · 다시 그려서 새로 생긴 곳도 몇 번 더
 */
function vsRaiseWarn(s, v0) {
  const v = JSON.parse(JSON.stringify(v0)), SP = L.SP, n = staffCount(s);
  v.ln = v.ln || {}; v.lnA = v.lnA || {};
  for (let it = 0; it < 5; it++) {
    const lay = vsTryLay(s, v);
    if (!lay.vs || !vsWarnN(lay)) return { v, lay };
    const xb = lay.vs.xb, ss = lay.systems;
    ss.forEach((sy, k) => (sy.vwarn || []).forEach(w => {
      if (w === 'top') { v.top = vsClamp(Math.max(v.top, Math.ceil((sy.vneed.above - VS_FIT_TOP) / SP * 2) / 2 + it * .5)); return; }
      const key = w === 'sys' ? 'sys' : +w.slice(1), nx = ss[k + 1];
      if (key === 'sys' && !nx) return;
      const xbp = key === 'sys' ? xb[n - 1] : xb[key - 1];
      const needPx = key === 'sys' ? sy.vneed.below + nx.vneed.above - VS_FIT_SYS : sy.vneed.g[key] - VS_FIT_G;
      const val = vsLineClamp(Math.max(vsValOf(v, sy.vmid, key), Math.ceil((needPx - xbp) / SP * 2) / 2 + it * .5), xbp);
      const ov = v.ln[sy.vmid], own = ov && (key === 'sys' ? ov.sys != null : ov.g && ov.g[key] != null);
      const tgt = own ? ov : (v.lnA[sy.vmid] = v.lnA[sy.vmid] || {});
      if (key === 'sys') tgt.sys = val; else (tgt.g = tgt.g || {})[key] = val;
    }));
  }
  const lay = vsTryLay(s, v);
  return { v, lay };
}
/**
 * 가장 촘촘한 간격 (간격 고정일 때): 쪽 맨 위 · 보표 사이를 실제 내용이 겹치지 않는 데까지만 (넘침 빨간 ! 기준)
 *  · 지금 값보다 넓게는 안 해요 · 큰보표 사이는 쪽 채우기가 맞춰요 → 쪽 수를 지키려고 줄일 때의 끝
 */
function vsCompact(s, base) {
  if (!base || !base.on) return null;
  const keep = s.vspace, SP = L.SP, n = staffCount(s), scale = (App.lay && App.lay.scale) || 1;
  let lay;
  try { s.vspace = Object.assign({}, base, { fill: false }); delete s.vspace.pp; delete s.vspace.pt; lay = computeLayout(s, computeContexts(s), Object.assign(vsLopt(), { scale })); }
  finally { s.vspace = keep; }
  if (!lay.vs || !lay.systems.length) return null;
  const xb = lay.vs.xb, C = JSON.parse(JSON.stringify(base));
  C.ln = C.ln || {}; C.lnA = C.lnA || {};
  let topN = 0;
  lay.systems.forEach(sy => {
    topN = Math.max(topN, sy.vneedC.above);
    for (let si = 1; si < n; si++) {
      const c = sy.vneedC.g && sy.vneedC.g[si];
      if (c == null) continue;
      const need = vsLineClamp(Math.ceil((c - xb[si - 1]) / SP * 2) / 2, xb[si - 1]);
      if (need < vsValOf(base, sy.vmid, si)) vsSetVal(C, sy.vmid, si, need);
    }
  });
  C.top = Math.min(base.top, vsClamp(Math.ceil(topN / SP * 2) / 2));
  return C;
}
/** a(지금 값) → b(가장 촘촘) 사이 al 만큼 (0 = a · 1 = b) · 맨 위와 줄마다 보표 사이 */
function vsBlend(s, a, b, al) {
  const v = JSON.parse(JSON.stringify(a)), n = staffCount(s), r1 = x => Math.round(x * 10) / 10;
  v.ln = v.ln || {}; v.lnA = v.lnA || {};
  v.top = r1(a.top + (b.top - a.top) * al);
  const ids = new Set(Object.keys(b.ln || {}).concat(Object.keys(b.lnA || {})));
  ids.forEach(id => { for (let si = 1; si < n; si++) { const x = vsValOf(a, id, si), y = vsValOf(b, id, si); if (x != null && y != null && x !== y) vsSetVal(v, id, si, r1(x + (y - x) * al)); } });
  return v;
}
/**
 * 🪄 전체 폭 자동 설정의 계산 (사용자 규칙 · 2026-12-10)
 *  · 쪽 수는 지금 그대로 (늘리지도 줄이지도 않아요) · 줄 나눔(한 줄 마디 수)도 그대로 · 음표·가사·글꼴 등 다른 것은 손대지 않아요
 *  · 그 쪽 수 안에서 쪽마다 줄 수를 가장 고르게 나누고(예: 15줄 5쪽 → 3줄씩), 쪽마다 맨 위 ~ 맨 아래를 같은 간격으로 채워요
 *  · 안 들어가는 쪽이 있으면: 큰보표 사이 → 맨 위·보표 사이 순으로 내용이 겹치지 않는 데까지 필요한 만큼만 줄여요
 *  · 마지막 줄 아래 음표·가사까지 종이 안에 (sysInkBottom) · 마지막 쪽은 앞쪽보다 더 벌리지 않아요 (가운데가 뻥 뚫리지 않게)
 *  minPages = true: 쪽 나눔을 잃었을 때(자동으로 나눴던 줄을 되돌림) — 들어가는 가장 적은 쪽 수로 다시 정해요
 *  → { v, squeezed, spill(가장 촘촘해도 넘친 px) }
 */
function vsEvenPlan(s, minPages) {
  const cur = vsPerPage();
  const base = JSON.parse(JSON.stringify(vsKeepFill(s))); delete base.pp; delete base.pt; delete base.ppLost;
  // 큰보표 사이는 쪽 채우기가 고르게 맞춰요 (손으로 끈 값 · 예전에 그려진 모양을 옮긴 값은 지워요)
  [base.ln, base.lnA].forEach(o => Object.values(o || {}).forEach(x => { delete x.sys; }));
  const C = vsCompact(s, base);
  let P = cur.length;
  if (minPages) { const a = vsPagePlans(s, base)[0], b = C && vsPagePlans(s, C)[0]; P = Math.min(a ? a.pp.length : P, b ? b.pp.length : P); }
  const tryPlan = (pl, v) => { const r = vsRaiseFit(s, Object.assign({}, v, { pp: pl.pp, pt: pl.t })); return r.lay.pin && vsOverPx(r.lay) <= 1 ? { v: r.v, w: vsWarnN(r.lay) } : null; };
  let pick = null, squeezed = false, spill = 0;
  // 지금 쪽 나눔도 똑같이 고르면 그대로 먼저 (두 번 눌러도 같은 결과 · 쓸데없이 줄을 다른 쪽으로 옮기지 않게)
  const cost = pp => pp.reduce((a, k) => a + k * k, 0);
  let plans = vsPagePlans(s, base, P);
  if (cur.length === P && plans.length && cost(cur) <= cost(plans[0].pp) && !plans.some(p => p.pp.join() === cur.join())) plans = plans.map(p => ({ pp: cur.slice(), t: p.t })).concat(plans);
  for (const pl of plans) { const r = tryPlan(pl, base); if (r && (!pick || r.w < pick.w)) pick = r; if (pick && !pick.w) break; }
  if (!pick && C) {
    // 지금 간격으로는 이 쪽 수에 안 들어가요 → 맨 위·보표 사이를 '필요한 만큼만' 줄여요 (겹치지 않는 데까지)
    const seen = new Set(), key = p => p.pp.join() + '@' + p.t;
    const cand = vsPagePlans(s, C, P).concat(plans, cur.length === P ? [{ pp: cur, t: 1 }] : []).filter(p => !seen.has(key(p)) && seen.add(key(p)));
    for (const pl of cand.slice(0, 6)) {
      const okAt = al => { const l = vsTryLay(s, Object.assign(vsBlend(s, base, C, al), { pp: pl.pp, pt: pl.t })); return l.pin && vsOverPx(l) <= 1; };
      if (!okAt(1)) continue;
      let lo = 0, hi = 1;
      for (let it = 0; it < 7; it++) { const mid = (lo + hi) / 2; if (okAt(mid)) hi = mid; else lo = mid; }
      pick = tryPlan(pl, vsBlend(s, base, C, hi)) || { v: Object.assign(vsBlend(s, base, C, hi), { pp: pl.pp, pt: pl.t }), w: 0 };
      squeezed = true;
      break;
    }
  }
  if (!pick) {
    // 가장 촘촘하게 해도 넘치면: 쪽 수는 그대로 두고 가장 촘촘한 값으로 (넘친 만큼 알려 줘요)
    const pl = plans[0] || (cur.length === P ? { pp: cur, t: 1 } : null);
    const v = Object.assign({}, C || base, pl ? { pp: pl.pp, pt: pl.t } : {});
    spill = Math.max(0, Math.round(vsOverPx(vsTryLay(s, v))));
    pick = { v };
  }
  return { v: pick.v, squeezed, spill };
}
/** 전체 폭 자동 설정: how = 'fit' 내용에 딱 맞게 · 'tpl' 템플릿 기본값 · 'user' 내 기본값 */
function vsAuto(how) {
  const s = S(), p0 = vsPages();
  if (how === 'user' && !vsUserAll()[vsKind(s)]) { toast(LG('저장한 내 기본값이 없어요 · [💾 내 기본값으로 저장]을 먼저 눌러요', 'No saved defaults yet · press [💾 Save as my defaults] first', '保存した既定値がありません')); return; }
  // 모든 자동 설정은 쪽마다 맨 위 ~ 맨 아래 빈 곳 없이 (fill) · 기본값으로 되돌릴 때는 '그 줄만' 값도 지워요
  let nv = Object.assign(how === 'tpl' ? vsTemplate(s) : vsNewFor(s), { fill: true, ln: {}, lnA: {} }), note = '', squeezed = false, spill = 0;
  if (how === 'even') {
    const r = vsEvenPlan(s, false);
    nv = r.v; squeezed = r.squeezed; spill = r.spill;
  } else if (how === 'fit') {
    // 내용에 딱 맞게: ① 모든 줄 같은 간격(촘촘) ② 줄마다 필요한 만큼만(더 촘촘) — 쪽 수가 줄면 그중 덜 촘촘한 쪽
    //  쪽 수가 안 줄면 → 쪽마다 줄 수는 지금 그대로 두고 맨 위 ~ 맨 아래 간격만 고르게
    const fit = vsFitValues(s), cur = vsPerPage();
    if (fit) {
      const A = Object.assign({}, nv, { g: fit.g, sys: fit.sys, top: fit.top, ln: {}, lnA: {} });
      const B = Object.assign({}, A, { lnA: fit.ln });
      const pa = vsTryPages(s, A), pb = vsTryPages(s, B), same = p => p.join() === cur.join();
      if (pa.length < p0 && pa.length <= pb.length) nv = A;
      else if (pb.length < p0) nv = B;
      else {
        if (p0 > 1) note = LG('더 줄일 수 없어서 쪽마다 줄 수는 그대로 · 간격만 고르게', 'can’t save a page · lines per page kept, gaps evened out', 'ページ数はこれ以上減らせません · 段数はそのまま間隔だけ均等に');
        nv = Object.assign({}, same(pa) ? A : same(pb) ? B : vsKeepFill(s), { pp: cur.slice() });
      }
    }
  }
  commit(() => { s.vspace = nv; });
  const p1 = vsPages();
  if (how === 'even' && App.lay && vsWarnN(App.lay)) { const w = vsWarnN(App.lay); note = LG(`쪽 안에 자리가 모자라 ❗ ${w}곳은 그대로예요 · 쪽 수는 그대로예요`, `${w} tight spot(s) left (page count kept)`, `余地がなく ❗ ${w}か所はそのまま`); }
  if (squeezed) note = (note ? note + ' · ' : '') + LG('쪽 수를 지키려고 맨 위·보표 사이를 겹치지 않는 만큼만 줄였어요', 'top/staff gaps reduced (no overlaps) to keep the page count', 'ページ数を保つため上・段間を少し詰めました');
  if (spill) note = (note ? note + ' · ' : '') + LG(`가장 촘촘하게 해도 ${spill}px 넘쳐요 — 줄을 나누거나 쪽을 늘려 주세요`, `still ${spill}px over at the tightest — split a line or add a page`, `最も詰めても${spill}pxはみ出します`);
  const what = how === 'even' ? LG('쪽 수·줄 나눔 그대로 · 쪽마다 줄 수 고르게 · 위·아래 같은 간격', 'same pages & line breaks · lines spread evenly · even gaps', 'ページ数・改行そのまま · 段数を均等に · 均等な間隔') : how === 'fit' ? LG('내용에 딱 맞게', 'Fit to content', '内容にぴったり') : how === 'tpl' ? LG('템플릿 기본값', 'Template defaults', 'テンプレート既定値') : LG('내 기본값', 'My defaults', 'マイ既定値');
  toast(`🪄 ${LG('전체 폭 자동 설정', 'Auto spacing', '全体の間隔を自動設定')}: ${what} · ${p0 !== p1 ? LG(`${p0}쪽 → ${p1}쪽`, `${p0} → ${p1} pages`, `${p0} → ${p1}ページ`) : LG(`${p1}쪽 그대로`, `still ${p1} pages`, `${p1}ページのまま`)}${note ? ' (' + note + ')' : ''} · Ctrl+Z = ${LG('되돌리기', 'undo', '元に戻す')}`, 5200);
  if ($('#vsDlg')) vsDialogFill($('#vsDlg').closest('.modal'));
}
/** 지금 악보 값을 이 종류(템플릿)의 '내 기본값'으로 저장 → 다음에 같은 종류로 새 악보를 만들면 이 값으로 시작 */
function vsSaveUser() {
  const s = S(), v = s.vspace; if (!v) return;
  const k = vsKind(s), o = { sys: v.sys, top: v.top };
  for (let si = 1; si < staffCount(s); si++) { const pk = vsPairKind(s, si, k); if (o[pk] === undefined) o[pk] = v.g[si]; }
  if (staffCount(s) === 1 && VS_TPL[k].sys1) { o.sys1 = v.sys; delete o.sys; }
  const all = vsUserAll(); all[k] = o;
  try { localStorage.setItem('bflat.vsUser', JSON.stringify(all)); } catch (e) { }
  toast(LG('💾 내 기본값으로 저장했어요 · 다음에 같은 종류로 새 악보를 만들면 이 간격으로 시작해요', '💾 Saved as my defaults · new scores of this type start with this spacing', '💾 マイ既定値に保存しました'), 3600);
}
/** 고정 켜기 (꺼져 있거나 없으면: 지금 모양에 가깝게 '내용에 딱 맞게' 값으로) */
function vsEnsureOn(s) {
  if (s.vspace && s.vspace.on) return;
  const fill = !!(s.vspace && s.vspace.fill);
  s.vspace = Object.assign(vsFromLay(s) || vsNewFor(s), { fill });
}
/**
 * 자동 간격으로 지금 그려진 모양을 그대로 옮긴 고정 값 (줄마다 지금 간격 → lnA)
 * 손잡이로 처음 끌 때 쪽 나눔이 바뀌지 않게 · 맨 위(top)는 쪽마다 줄 수가 그대로인 값을 골라요
 */
function vsFromLay(s) {
  const lay = App.lay, fit = vsFitValues(s);
  if (!lay || !fit || !lay.systems.length || App.s !== s) return null;
  // xb (가사 절·계이름 자리) 는 고정일 때와 똑같이
  const keep = s.vspace; s.vspace = Object.assign(vsNewFor(s), { on: true, ln: {}, lnA: {}, fill: false });
  const xb = computeLayout(s, computeContexts(s), vsLopt()).vs.xb; s.vspace = keep;
  const SP = L.SP, n = staffCount(s), ss = lay.systems, r1 = (v, x) => vsLineClamp(Math.round(v * 10) / 10, x);
  const lnA = {}, tops = [];
  ss.forEach((sy, k) => {
    const o = { g: {} }, nx = ss[k + 1];
    for (let si = 1; si < n; si++) o.g[si] = r1((sy.staffTops[si] - sy.staffTops[si - 1] - 4 * SP - xb[si - 1]) / SP, xb[si - 1]);
    if (nx && nx.page === sy.page) o.sys = r1((nx.staffTop - sy.staffBottom - (sy.vext || 0) - xb[n - 1]) / SP, xb[n - 1]);
    lnA[sy.vmid] = o;
    if (!k || ss[k - 1].page !== sy.page) tops.push(vsClamp(Math.round((sy.staffTop - sy.top) / SP * 10) / 10));
  });
  // 쪽 마지막 줄: 아래에 지금 비워 둔 만큼만 (고정이면 아래 자리 = 큰보표 사이 − 맨 위)
  const lastSys = top => { const o = {}; ss.forEach((sy, k) => { const nx = ss[k + 1]; if (!nx || nx.page !== sy.page) o[sy.vmid] = r1((sy.bottom - sy.staffBottom + top * SP - xb[n - 1]) / SP, xb[n - 1]); }); return o; };
  const cur = vsPerPage().join(), base = Object.assign(vsNewFor(s), { g: fit.g, sys: fit.sys, ln: {}, fill: false });
  const mk = top => { const la = JSON.parse(JSON.stringify(lnA)), ls = lastSys(top); Object.keys(ls).forEach(id => { la[id].sys = ls[id]; }); return Object.assign({}, base, { top, lnA: la }); };
  const cands = [...new Set([Math.max(...tops), fit.top, Math.min(...tops)])];
  for (const top of cands) { const v = mk(top); if (vsTryPages(s, v).join() === cur) return v; }
  return mk(Math.min(...tops));
}
/** 줄 하나의 지금 값 (그 줄만 바꾼 값이 있으면 그것) */
function vsValueAt(s, sy, key) { return vsValOf(s.vspace, sy.vmid, key); }
function vsValOf(v, vmid, key) {
  const ov = v && v.ln && v.ln[vmid], au = v && v.lnA && v.lnA[vmid];
  if (key === 'sys') return ov && ov.sys != null ? ov.sys : au && au.sys != null ? au.sys : v.sys;
  if (key === 'top') return v.top;
  const si = +key;
  return ov && ov.g && ov.g[si] != null ? ov.g[si] : au && au.g && au.g[si] != null ? au.g[si] : v.g[si];
}
function vsSetAt(s, sy, key, val, lineOnly) {
  const v = s.vspace; val = lineOnly && sy && key !== 'top' ? vsLineClamp(val, vsXbOf(key)) : vsClamp(val);
  if (key === 'top') { v.top = val; return; }
  if (lineOnly && sy) {
    const ov = v.ln[sy.vmid] = v.ln[sy.vmid] || {};
    if (key === 'sys') ov.sys = val; else { ov.g = ov.g || {}; ov.g[+key] = val; }
    return;
  }
  if (key === 'sys') v.sys = val; else v.g[+key] = val;
  delete v.pp;   // 모든 쪽 값을 바꾸면 쪽 나눔도 새로
  // 모든 쪽을 바꾸면 그 자리의 '그 줄만' 값은 지워서 다 같게
  [v.ln, v.lnA].forEach(o => Object.values(o || {}).forEach(ov => { if (key === 'sys') delete ov.sys; else if (ov.g) delete ov.g[+key]; }));
}
function vsLabel(s, si) {
  const pk = vsPairKind(s, si);
  if (pk === 'pp') return LG('피아노 오른손 ↔ 왼손', 'Piano RH ↔ LH', 'ピアノ右手 ↔ 左手');
  const a = esc(staffLabel(si - 1)), b = esc(staffLabel(si));
  return `<span data-notr>${a}</span> ↔ <span data-notr>${b}</span>${pk === 'lyr' ? ` <small class="muted">(${LG('가사', 'lyrics', '歌詞')})</small>` : ''}`;
}
/** 마디 폭 설정 창 */
function vsDialog() {
  modal(`<h2>↕ ${LG('마디 폭', 'Staff spacing', '段の間隔')} <small class="muted" style="font-size:14px">${LG('줄과 줄 사이 위·아래 간격', 'vertical space between staves', '段と段の上下の間隔')}</small></h2>
  <div id="vsDlg"></div>
  <div class="modal-btns"><span class="muted small" id="vsPg"></span><span class="grow"></span><button class="btn primary" data-close>${LG('닫기', 'Close', '閉じる')}</button></div>`, md => vsDialogFill(md), 'vs-modal');
}
function vsDialogFill(md) {
  const s = S(), box = $('#vsDlg', md); if (!box) return;
  const on = !!(s.vspace && s.vspace.on), v = s.vspace ? vsNorm(s) : null, n = staffCount(s);
  const kindName = { single: '오선', grand: '큰보표', voicePiano: '피아노 + 노래', instPiano: '피아노 + 악기', hymn: '찬송가', ensemble: '앙상블' }[vsKind(s)];
  const nOv = v ? Object.values(v.ln || {}).filter(o => (o.sys != null) || (o.g && Object.keys(o.g).length)).length : 0;
  const row = (key, label, val, cls) => `<div class="vs-row${cls ? ' ' + cls : ''}"><span class="vs-lbl">${label}</span><button class="btn icon" data-vsk="${key}" data-d="-0.5" ${on ? '' : 'disabled'}>−</button><input class="inp vs-num" data-vsk="${key}" type="number" step="0.5" min="${VS_MIN}" max="${VS_MAX}" value="${vsFmt(val)}" ${on ? '' : 'disabled'}><button class="btn icon" data-vsk="${key}" data-d="0.5" ${on ? '' : 'disabled'}>＋</button><span class="muted small">${LG('칸', 'sp', 'sp')}</span></div>`;
  const vv = v || vsNewFor(s);
  let rows = '';
  for (let si = 1; si < n; si++) rows += row(si, vsLabel(s, si), vv.g[si], 'blue');
  rows += row('sys', LG('큰보표 ↔ 큰보표', 'System ↔ system', '段 ↔ 段'), vv.sys, 'orange');
  rows += row('top', LG('쪽 맨 위 (첫 줄 위)', 'Page top (above the first staff)', 'ページ上 (最初の段の上)'), vv.top, '');
  const nv = (App.lay && App.lay.vs && App.lay.vs.nv) || 0, lyrN = vv.lyrN || 0;
  const hasUser = !!vsUserAll()[vsKind(s)];
  box.innerHTML = `
  <label class="chk vs-lock"><input type="checkbox" id="vsOn"${on ? ' checked' : ''}> <span><b>🔒 ${LG('간격 고정', 'Fixed spacing', '間隔を固定')}</b> — ${LG('모든 쪽을 같은 간격으로 (가사·코드·셈여림·덧줄 자리를 미리 비워 둬요)', 'every page uses the same spacing (room for lyrics, chords, dynamics and ledger lines is reserved)', '全ページ同じ間隔 (歌詞・コード・強弱・加線の場所を確保)')}<br><small class="muted">${LG('끄면 예전처럼 줄마다 내용에 따라 자동으로 벌어져요', 'Off = each line spreads automatically by its content (as before)', 'オフ = 以前のように段ごとに内容で自動')}</small></span></label>
  <h3>${LG('간격', 'Spacing', '間隔')} <small class="muted" style="font-weight:400">· ${LG(`${kindName} 템플릿`, `${kindName} template`, `${kindName} テンプレート`)} · ${LG('1칸 = 오선 한 칸', '1 sp = one staff space', '1 sp = 五線の1間')}</small></h3>
  <div class="vs-rows">${rows}</div>
  ${on ? `<p class="muted small" style="margin:6px 0 0">${LG(`가사 ${Math.max(nv, 1)}절 · 기본값에 ${lyrN}절이 들어 있고, 절이 늘거나 줄면 가사 줄 높이만큼 자동으로 더하거나 빼요.`, `Lyrics: ${Math.max(nv, 1)} verse(s) · the defaults include ${lyrN}; each extra verse adds one lyric line automatically.`, `歌詞 ${Math.max(nv, 1)}番 · 既定値に${lyrN}番分を含み、増減は自動。`)}</p>` : ''}
  <label class="chk"><input type="checkbox" id="vsFill"${s.vspace && s.vspace.fill ? ' checked' : ''}> ${LG('쪽 아래 끝까지 채우기 (맨 위 ~ 맨 아래 빈 곳 없이 큰보표 사이를 똑같이 · 마지막 쪽은 꽉 찼을 때만) — 전체 폭 자동 설정을 누르면 켜져요', 'Fill each page to the bottom (even gaps between systems · last page only when full) — Auto spacing turns this on', 'ページ下まで埋める (最終ページは満杯の時だけ)')}</label>
  <h3>${LG('손으로 끌기', 'Drag by hand', '手でドラッグ')}</h3>
  <label class="chk"><input type="checkbox" id="vsHnd"${VS_UI.handles ? ' checked' : ''}> ${LG('마디선 탭에서 악보 왼쪽에 손잡이 보이기 (<b class="vs-blue">파랑</b> = 보표 사이 · <b class="vs-orange">주황</b> = 큰보표 사이)', 'Show handles left of the score in the Barline tab (<b class="vs-blue">blue</b> = between staves · <b class="vs-orange">orange</b> = between systems)', '小節線タブで左にハンドル表示')}</label>
  <label class="chk"><input type="checkbox" id="vsSnap"${VS_UI.snap ? ' checked' : ''}> ${LG('자석 (0.5칸씩 딱 맞춤)', 'Snap (0.5 sp steps)', 'スナップ (0.5 sp)')}</label>
  <div class="vs-scope"><span class="muted small">${LG('끌 때 바뀌는 곳', 'Dragging changes', 'ドラッグで変わる所')}</span><div class="chips" style="margin:0"><button class="chip${VS_UI.scope === 'line' ? ' on' : ''}" data-vsscope="line">${LG('끈 줄만 (기본)', 'Only that line (default)', 'その段だけ (既定)')}</button><button class="chip${VS_UI.scope !== 'line' ? ' on' : ''}" data-vsscope="all">${LG('모든 쪽 (같은 자리 전부)', 'All pages (same spot everywhere)', '全ページ')}</button></div></div>
  <p class="muted small" style="margin:4px 0 0">${LG('마우스: 손잡이 끌기 (위·아래 어디든) · Shift+끌기 = 반대로 (모든 쪽) · 더블클릭 = 기본값 ｜ 손가락: 손잡이를 살짝 길게 누른 뒤 끌기 · 두 번 톡톡 = 기본값 ｜ 펜: 바로 끌기 · 펜 버튼 누르고 끌기 = 반대로 ｜ 쪽 채우기가 켜져 있으면 그 쪽 나머지 큰보표 사이가 조금씩 맞춰 줘요', 'Mouse: drag a handle up or down · Shift+drag = the other way (all pages) · double-click = default | Finger: press briefly, then drag · double-tap = default | Pen: drag right away · pen button = the other way | With page fill on, the other gaps on that page adjust a little', 'マウス: ハンドルを上下にドラッグ · Shift = 逆 (全ページ) · ダブルクリック = 既定 | 指: 少し長押ししてドラッグ · ダブルタップ = 既定 | ペン: そのまま · ペンボタン = 逆')}</p>
  ${nOv ? `<button class="btn" id="vsClrLn" style="margin-top:8px">${LG(`'그 줄만' 바꾼 값 ${nOv}곳 지우기`, `Clear ${nOv} line-only change(s)`, `段だけの変更 ${nOv}か所を消す`)}</button>` : ''}
  <h3>🪄 ${LG('전체 폭 자동 설정', 'Auto spacing (whole score)', '全体の間隔を自動設定')}</h3>
  <div class="vs-auto">
    <button class="btn" data-vsauto="even"><b>🪄 ${LG('쪽 안에서 고르게', 'Even out (same pages)', 'ページ内で均等')}</b><small>${LG('쪽 수·줄 나눔 그대로 · 쪽마다 줄 수 고르게 · 위·아래 간격만 맞춰요', 'same page count & line breaks · lines spread evenly · only vertical gaps change', 'ページ数・改行そのまま · 上下の間隔だけ')}</small></button>
    <button class="btn" data-vsauto="fit"><b>${LG('내용에 딱 맞게', 'Fit to content', '内容にぴったり')}</b><small>${LG('실제로 들어간 가사·코드·덧줄만 보고 필요한 만큼 → 촘촘 · 쪽 수가 줄면 줄이고, 안 되면 쪽마다 줄 수는 그대로 · 위·아래 빈 곳 없이 고르게', 'only as much as the actual content needs → fewer pages if possible, otherwise same lines per page with even gaps', '実際の内容に必要な分だけ → ページが減れば減らし、無理なら段数そのまま均等に')}</small></button>
    <button class="btn" data-vsauto="tpl"><b>${LG('넉넉하게 (템플릿 기본값)', 'Roomy (template defaults)', 'ゆったり (テンプレート既定値)')}</b><small>${LG('모든 것이 다 들어간다고 보고 비워 둔 처음 값', 'the original values with room for everything', 'すべて入る前提の最初の値')}</small></button>
    <button class="btn" data-vsauto="user"${hasUser ? '' : ' disabled'}><b>${LG('내 기본값', 'My defaults', 'マイ既定値')}</b><small>${hasUser ? LG('저장해 둔 이 종류의 내 값', 'your saved values for this type', '保存した値') : LG('아직 저장한 값이 없어요', 'none saved yet', 'まだありません')}</small></button>
  </div>
  <div class="vs-auto2"><button class="btn" id="vsSave"${on ? '' : ' disabled'}>💾 ${LG('지금 값을 내 기본값으로 저장', 'Save these values as my defaults', '今の値をマイ既定値に保存')}</button></div>`;
  $('#vsPg', md).textContent = LG(`지금 ${vsPages()}쪽`, `${vsPages()} page(s) now`, `現在 ${vsPages()}ページ`);
  const refill = () => vsDialogFill(md);
  $('#vsOn', box).addEventListener('change', e => { commit(() => { if (e.target.checked) vsEnsureOn(s); else if (s.vspace) s.vspace.on = false; }); refill(); });
  const setVal = (key, val) => { commit(() => { vsEnsureOn(s); vsSetAt(s, null, key, val, false); }); refill(); };
  $$('button[data-vsk]', box).forEach(b => b.addEventListener('click', () => { const k = b.dataset.vsk; const cur = k === 'sys' ? s.vspace.sys : k === 'top' ? s.vspace.top : s.vspace.g[+k]; setVal(k, vsR(cur + +b.dataset.d)); }));
  $$('input[data-vsk]', box).forEach(i => i.addEventListener('change', () => { const x = parseFloat(i.value); if (isFinite(x)) setVal(i.dataset.vsk, vsR(x)); else refill(); }));
  $('#vsFill', box).addEventListener('change', e => { commit(() => { vsFillSet(s, e.target.checked); }); refill(); });
  $('#vsHnd', box).addEventListener('change', e => { VS_UI.handles = e.target.checked; vsSaveUI(); render(); });
  $('#vsSnap', box).addEventListener('change', e => { VS_UI.snap = e.target.checked; vsSaveUI(); });
  $$('[data-vsscope]', box).forEach(b => b.addEventListener('click', () => { VS_UI.scope = b.dataset.vsscope; vsSaveUI(); refill(); }));
  const cl = $('#vsClrLn', box); if (cl) cl.addEventListener('click', () => { commit(() => { s.vspace.ln = {}; }); refill(); });
  $$('[data-vsauto]', box).forEach(b => b.addEventListener('click', () => vsAuto(b.dataset.vsauto)));
  $('#vsSave', box).addEventListener('click', vsSaveUser);
}
/** 마디선 탭 → [🪄 전체 폭 자동] 단추 메뉴 */
function vsAutoMenu(btn) {
  const r = btn.getBoundingClientRect(), s = S(), hasUser = !!vsUserAll()[vsKind(s)], fill = !!(s.vspace && s.vspace.fill);
  popMenu(r.left, r.bottom + 4, [
    { v: 'even', html: `<b>🪄 ${LG('전체 폭 자동 설정', 'Auto spacing', '全体の間隔を自動設定')}</b> <small class="muted">${LG('쪽 수·줄 나눔 그대로 · 쪽마다 줄 수 고르게 · 위·아래 간격만 맞춰요', 'same page count & line breaks · lines spread evenly · only vertical gaps change', 'ページ数・改行そのまま · 上下の間隔だけ')}</small>` },
    '-',
    { v: 'fit', html: `<b>${LG('내용에 딱 맞게', 'Fit to content', '内容にぴったり')}</b> <small class="muted">${LG('촘촘 · 쪽 수 줄이기 (안 되면 줄 수 그대로)', 'compact · fewer pages (else same lines per page)', '詰める · ページ削減 (無理なら段数そのまま)')}</small>` },
    { v: 'tpl', html: `<b>${LG('넉넉하게', 'Roomy', 'ゆったり')}</b> <small class="muted">${LG('템플릿 기본값', 'template defaults', 'テンプレート既定値')}</small>` },
    { v: 'user', html: `<b>${LG('내 기본값', 'My defaults', 'マイ既定値')}</b>`, disabled: !hasUser },
    '-',
    { v: 'fill', on: fill, html: `${fill ? '☑' : '☐'} ${LG('쪽 아래 끝까지 채우기', 'Fill pages to the bottom', 'ページ下まで埋める')}` },
    { v: 'dlg', html: `⚙ ${LG('마디 폭 설정…', 'Spacing settings…', '間隔の設定…')}` }
  ], v => {
    if (v === 'dlg') return vsDialog();
    if (v === 'fill') { commit(() => { vsFillSet(s, !fill); }); return toast(!fill ? LG('쪽 아래 끝까지 채워요 (마지막 쪽은 그대로)', 'Pages now fill to the bottom (not the last page)', 'ページ下まで埋めます') : LG('쪽 채우기를 껐어요', 'Page fill is off', 'ページ埋めをオフ')); }
    vsAuto(v);
  });
}
/** 악보 위에 그리는 것 (편집 화면만 · 인쇄 안 됨): 끌기 손잡이 · 넘침 표시 */
function vsOverlaySvg(lay, pi) {
  if (!lay || App.mode === 'print' || App.blank) return '';
  const showH = App.mode === 'bar' && VS_UI.handles && !App.ink;
  const vs = lay.vs;
  if (!showH && !vs) return '';
  const SP = L.SP, x = Math.max(14, L.ML / 2 - 2), out = [];
  const ss = lay.systems.filter(sy => sy.page === pi);
  const s = S(), v = s.vspace && s.vspace.on ? s.vspace : null;
  const dr = App.vdrag && App.vdrag.on ? App.vdrag : null;
  const handle = (y1, y2, key, sysI, col, ov) => {
    const y = (y1 + y2) / 2, hh = Math.max(24, y2 - y1), act = dr && dr.key === String(key) && (dr.lineOnly ? dr.sysI === sysI : true);
    const k = isTouchUI() ? Math.min(1.6, Math.max(1, 0.8 / UZ())) : 1;   // 손가락으로 잡기 쉽게
    const w = (act ? 18 : 14) * k, h = (act ? 34 : 26) * k;
    out.push(`<g class="vh" data-vh="${key}" data-vsys="${sysI}" style="cursor:ns-resize;touch-action:none">`
      + `<rect x="0" y="${f1(y - hh / 2)}" width="${f1(L.ML - 2)}" height="${f1(hh)}" fill="transparent"/>`
      + (act ? `<line x1="${f1(x + 10)}" y1="${f1(y1)}" x2="${f1(lay.pw - L.MR)}" y2="${f1(y1)}" stroke="${col}" stroke-width="1" stroke-dasharray="4 3" opacity=".7"/><line x1="${f1(x + 10)}" y1="${f1(y2)}" x2="${f1(lay.pw - L.MR)}" y2="${f1(y2)}" stroke="${col}" stroke-width="1" stroke-dasharray="4 3" opacity=".7"/>` : '')
      + `<line x1="${f1(x)}" y1="${f1(y1 + 2)}" x2="${f1(x)}" y2="${f1(y2 - 2)}" stroke="${col}" stroke-width="1.2" opacity=".35"/>`
      + `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" rx="${w / 2}" fill="${col}"${act ? ' stroke="#bcd3ff" stroke-width="3"' : ''}${ov ? ' stroke="#fff" stroke-dasharray="3 2" stroke-width="1.5"' : ''}/>`
      + `<path d="M${f1(x - 3.5)} ${f1(y - 3)} L${f1(x)} ${f1(y - 7.5)} L${f1(x + 3.5)} ${f1(y - 3)} M${f1(x - 3.5)} ${f1(y + 3)} L${f1(x)} ${f1(y + 7.5)} L${f1(x + 3.5)} ${f1(y + 3)}" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`);
  };
  const warn = (y1, y2) => {
    const y = (y1 + y2) / 2;
    out.push(`<g class="vs-warn"><line x1="${f1(x + 12)}" y1="${f1(y)}" x2="${f1(x + 30)}" y2="${f1(y)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7.5" fill="#dc2626"/><text x="${f1(x)}" y="${f1(y + 4)}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">!</text><title>${esc(LG('여기 내용(가사·셈여림·덧줄 등)이 서로 겹쳐요 · 마디선 탭 → 손잡이를 끌어 벌리거나 🪄 전체 폭 자동 설정', 'Content here (lyrics, dynamics, ledger lines…) overlaps · drag the handle in the Barline tab or use 🪄 Auto spacing', 'ここの内容(歌詞・強弱・加線など)が重なっています'))}</title></g>`);
  };
  ss.forEach(sy => {
    const sysI = lay.systems.indexOf(sy), nxt = lay.systems[sysI + 1];
    const ov = v && v.ln && v.ln[sy.vmid];
    if (showH) {
      for (let si = 1; si < sy.staffTops.length; si++) handle(sy.staffTops[si - 1] + 4 * SP, sy.staffTops[si], si, sysI, '#2563eb', ov && ov.g && ov.g[si] != null);
      if (nxt && nxt.page === pi) handle(sy.staffBottom, nxt.staffTop, 'sys', sysI, '#ea580c', ov && ov.sys != null);
    }
    if (vs && !(dr && dr.moved)) (sy.vwarn || []).forEach(w => {
      if (w === 'sys' && nxt && nxt.page === pi) warn(sy.staffBottom, nxt.staffTop);
      else if (w === 'top') warn(sy.staffTop - 30, sy.staffTop);
      else if (w[0] === 'g') { const si = +w.slice(1); warn(sy.staffTops[si - 1] + 4 * SP, sy.staffTops[si]); }
    });
  });
  return out.join('');
}
/* 손잡이 끌기 — 마우스 · 손가락 · 펜 (Pointer Events · 다시 그려도 계속 받게 #pages 에 붙잡아요) */
function vsTip(text, cx, cy) {
  let t = $('#vsTip');
  if (!text) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('div'); t.id = 'vsTip'; document.body.appendChild(t); }
  t.textContent = text; t.style.left = Math.round(cx + 18) + 'px'; t.style.top = Math.round(cy - 40) + 'px';
}
let _vsLastTap = null;
function vsPointerDown(e) {
  const hEl = e.target.closest && e.target.closest('[data-vh]');
  if (!hEl || App.mode !== 'bar' || App.blank || App.ink) return;
  e.preventDefault(); e.stopPropagation();
  closePop(); closeEditors();
  const s = S(), sysI = +hEl.dataset.vsys, key = hEl.dataset.vh, sy = App.lay.systems[sysI];
  if (!sy) return;
  // 두 번 누르기 (더블클릭 · 두 번 톡톡) = 그 자리 기본값으로
  const now = Date.now();
  if (_vsLastTap && _vsLastTap.key === key && _vsLastTap.sysI === sysI && now - _vsLastTap.t < 380) {
    _vsLastTap = null;
    const lineOnly = (VS_UI.scope === 'line') !== !!e.shiftKey;
    commit(() => {
      vsEnsureOn(s);
      const tp = vsNewFor(s), ov = s.vspace.ln[sy.vmid];
      if (lineOnly && ov) { if (key === 'sys') delete ov.sys; else if (ov.g) delete ov.g[+key]; }
      else vsSetAt(s, sy, key, key === 'sys' ? tp.sys : tp.g[+key], false);
    });
    toast(LG('그 간격을 기본값으로 되돌렸어요', 'That gap is back to its default', 'その間隔を既定値に戻しました'));
    return;
  }
  _vsLastTap = null;
  const pen = e.pointerType === 'pen', touch = e.pointerType === 'touch';
  const flip = e.shiftKey || (pen && (e.buttons & 2) !== 0) || e.button === 2;
  const lineOnly = (VS_UI.scope === 'line') !== flip;
  const pages = $('#pages');
  try { pages.setPointerCapture(e.pointerId); } catch (_) { }
  const v0 = s.vspace && s.vspace.on ? vsValueAt(s, sy, key) : null;
  App.vdrag = { id: e.pointerId, key, sysI, vmid: sy.vmid, lineOnly, y0: e.clientY, x0: e.clientX, v0, on: !touch, moved: false, pushed: false, touch, t0: now };
  if (touch) {
    // 손가락: 살짝 길게 눌러야 잡혀요 (그냥 스치면 아무 일 없음)
    App.vdrag.timer = setTimeout(() => {
      const d = App.vdrag; if (!d || d.id !== e.pointerId) return;
      d.on = true; try { navigator.vibrate && navigator.vibrate(15); } catch (_) { }
      vsTip(LG('위·아래로 끌어요', 'Drag up or down', '上下にドラッグ'), d.x0, d.y0); render();
    }, 220);
  } else render();
}
let _vsRaf = 0;
function vsPointerMove(e) {
  const d = App.vdrag; if (!d || e.pointerId !== d.id) return;
  e.preventDefault();
  if (!d.on) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) vsPointerEnd(e, true); return; }
  const s = S();
  if (!d.pushed) {
    if (Math.abs(e.clientY - d.y0) < 3) return;
    History.push(s);
    vsEnsureOn(s);
    const sy = App.lay.systems[d.sysI];
    d.v0 = vsValueAt(s, sy, d.key);
    // 쪽 채우기로 벌어진 큰보표 사이: 지금 보이는 간격에서 시작 (잡자마자 튀지 않게)
    if (d.lineOnly && d.key === 'sys' && sy.vext > 0) d.v0 = vsR(d.v0 + sy.vext / L.SP);
    d.pushed = true;
  }
  const dv = (e.clientY - d.y0) / UZ() / L.SP;
  let val = d.v0 + dv; val = VS_UI.snap ? vsR(val) : Math.round(val * 10) / 10;
  val = d.lineOnly && d.key !== 'top' ? vsLineClamp(val, vsXbOf(d.key)) : vsClamp(val);
  const sy = App.lay.systems.find(q => q.vmid === d.vmid) || App.lay.systems[d.sysI];
  vsSetAt(s, sy, d.key, val, d.lineOnly);
  d.moved = true; d.val = val;
  const dd = val - d.v0;
  vsTip(`${dd >= 0 ? '+' : ''}${vsFmt(dd)}${LG('칸', ' sp', ' sp')}  (${vsFmt(d.v0)} → ${vsFmt(val)})${d.lineOnly ? ' · ' + LG('이 줄만', 'this line', 'この段') : ''}`, e.clientX, e.clientY);
  if (!_vsRaf) _vsRaf = requestAnimationFrame(() => { _vsRaf = 0; render(); });
}
function vsPointerEnd(e, cancel) {
  const d = App.vdrag; if (!d || (e && e.pointerId !== d.id)) return;
  clearTimeout(d.timer);
  App.vdrag = null; vsTip(null);
  try { $('#pages').releasePointerCapture(d.id); } catch (_) { }
  // 움직이지 않고 짧게 누르고 뗐으면 → 다음에 바로 한 번 더 누르면 '두 번 누르기'
  _vsLastTap = !d.moved && !cancel && Date.now() - d.t0 < 350 ? { key: d.key, sysI: d.sysI, t: Date.now() } : null;
  if (d.moved && !cancel) {
    changed();
    toast(LG(`간격 ${vsFmt(d.val)}칸으로 고정 · ${d.lineOnly ? '이 줄만' : '모든 쪽 같은 자리'} · Ctrl+Z = 되돌리기`, `Gap fixed at ${vsFmt(d.val)} sp · ${d.lineOnly ? 'this line only' : 'same spot on every page'} · Ctrl+Z = undo`, `間隔 ${vsFmt(d.val)} sp に固定`), 3000);
  } else render();
}
function vsInitDrag() {
  const pages = $('#pages');
  pages.addEventListener('pointerdown', vsPointerDown, true);
  pages.addEventListener('pointermove', vsPointerMove);
  pages.addEventListener('pointerup', e => vsPointerEnd(e));
  pages.addEventListener('pointercancel', e => vsPointerEnd(e, true));
  // 손잡이 위에서는 악보 편집(마디 고르기 · 화면 밀기)이 같이 일어나지 않게
  const stop = e => { if ((e.target.closest && e.target.closest('[data-vh]')) || App.vdrag) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } };
  ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach(t => pages.addEventListener(t, stop, true));
  pages.addEventListener('touchstart', stop, { capture: true, passive: false });
  pages.addEventListener('touchmove', e => { if (App.vdrag) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
}

function onAction(act, btn, e) {
  // 악보집: 곡을 고치는 도구는 지금 화면에 보이는 곡에 (맨 위 곡만 바뀌지 않게)
  if (['info', 'transpose', 'solfa', 'midiIn'].includes(act)) bookFollowView();
  switch (act) {
    case 'vsDialog': return vsDialog();
    case 'vsHandles': VS_UI.handles = !VS_UI.handles; vsSaveUI(); buildSubbar(); render(); if (VS_UI.handles) toast(isTouchUI() ? LG('왼쪽 손잡이를 살짝 길게 누른 뒤 위아래로 끌어요 · 두 번 톡톡 = 기본값', 'Press a handle briefly, then drag up/down · double-tap = default', 'ハンドルを少し長押ししてから上下に') : LG('왼쪽 손잡이를 위아래로 끌면 그 줄만 바뀌어요 · Shift+끌기 = 모든 쪽 · 더블클릭 = 기본값', 'Drag a handle up/down to change that line only · Shift = all pages · double-click = default', 'ハンドルを上下にドラッグでその段だけ · Shift = 全ページ'), 3600); return;
    case 'vsAuto': return vsAutoMenu(btn);
    case 'new': return scoreTypeDialog();
    case 'open': return openDialog();
    case 'save': return saveFile(false);
    case 'export': { const r = btn.getBoundingClientRect(); return exportMenu(r.left, r.bottom + 4); }
    case 'print': return printScore();
    case 'info': return infoDialog();
    case 'transpose': return transposeDialog();
    case 'midiIn': return midiDialog();
    case 'pdf': return pdfDialog();
    case 'photoPdf': return photoPdfDialog();
    case 'pdfAddPhoto': return photoPdfDialog(true);
    case 'pdfSave': return photoPdfSave();
    case 'solfa': return solfaDialog();
    case 'pdfClose': return closePdf();
    case 'pdfHide': return hidePdf();
    case 'pdfFlip': if (!Pdf.file) return; return Viewer.openPdf(/\.pdf$/i.test(Pdf.file.name || '') ? Pdf.file : new File([Pdf.file], (Pdf.srcName || 'PDF') + '.pdf', { type: 'application/pdf' }), { from: 'edit' });
    case 'merge': return mergeDialog();
    case 'pdfShow': if (!Pdf.file) return toast(LG('열어 둔 원본(PDF·사진)이 없어요 · 도구 → 악보 인식으로 열어요', 'No original (PDF/photo) is open · use Tools → Score recognition', '開いている原本がありません · ツール → 楽譜認識で開いてください')); return showPdfPanel();
    case 'pdfOmr': return pdfRecognize();
    case 'pdfSol': return pdfSolfa();
    case 'pdfSolPrint': return pdfSolPrint();
    case 'undo': return undo();
    case 'redo': return redo();
    case 'play': return togglePlay();
    case 'chordListen': return toggleChordListen();
    case 'rewind': App.playStart = { m: 0, t: 0 }; if (Player.playing) { stopPlay(); togglePlay(); } render(); return;
    case 'zoomIn': return setZoom(App.zoom + .1);
    case 'zoomOut': return setZoom(App.zoom - .1);
    case 'settings': return settingsDialog();
    case 'shortcuts': return shortcutsDialog();
    case 'help': return helpDialog();
    case 'menuFile': case 'menuTools': case 'menuHelp': return topMenu(act, btn);
    case 'library': return libraryDialog();
    case 'boxPdf': return Box.pdf.open();
    case 'boxPhoto': return Box.photo.open();
    case 'home': return Home.show();
    case 'view': return Viewer.openCurrent();
    case 'libSave': return libSave(false);
    case 'toggleWrite': App.write = !App.write; render(); return;
    case 'inkToggle': return Ink.toggle();
    case 'dot': return toggleDot();
    case 'tri': return toggleTri();
    case 'chordMode': return setMode('harm');
    case 'acc': return setAccidental(+btn.dataset.acc);
    case 'restDur': return setRestDur(btn.dataset.rdur);
    case 'tieTool': if (!App.sel.length) return; addSlurNext('tie'); render(); return;
    case 'hp': return addHairpin(btn.dataset.hp);
    case 'multiRest': return multiRestDialog();
    case 'harmDone': return leaveHarm();
    case 'harmAddDown': return harmAddTone(-1);
    case 'harmAddUp': return harmAddTone(1);
    case 'harmDelTone': return harmDelTone();
    case 'harmN': App.settings.harmStack = +btn.dataset.n; saveSettings(); $$('.harm-n .btn').forEach(b => b.classList.toggle('on', +b.dataset.n === harmStackN()));
      toast(LG(`새 화음 음을 넣으면 ${harmStackN()}음씩 쌓아요 (3도씩 아래로)`, `New harmony notes get ${harmStackN()} tone(s), in 3rds downward`, `新しい和音は${harmStackN()}音ずつ (3度ずつ下へ)`)); return;
    case 'harmRest': return harmRest();
    case 'harmAdd': return harmAddTone(-1);
    case 'harmStack': return harmStackDialog();
    case 'grace': return toggleGrace();
    case 'slurTool': return slurTool();
    case 'text': return editText();
    case 'verseAdd': return verseAdd(false);
    case 'refrainAdd': return verseAdd(true);
    case 'refrainUnify': return refrainUnifyStart();
    case 'verseDel': return verseDel();
    case 'lyrZ': return lyrQuick({ z: lyrStyleOf(S(), null, -1, -1).z + (+btn.dataset.d) });
    case 'lyrW': return lyrQuick({ w: +btn.dataset.w });
    case 'lyrC': return lyrColorSel(btn.dataset.c);
    case 'lyrPop': return lyrStyPop(btn);
    case 'fillAll': return fillRests(false);
    case 'fillWorked': return fillRests(true);
    case 'toMeasure': return setMode('measure');
    case 'toggleTie': return toggleTieType();
    case 'clefPal': return clefPalette(btn);
    case 'ottPal': return ottPalette(btn);
    case 'dynPal': return dynPalette(btn);
    case 'dynOff': return dynPickSet(null);
    case 'tmpPal': return tmpPalette(btn);
    case 'tmpOff': return tmpPickSet(null);
    case 'delSlur': if (App.selDyn && App.sel.includes(App.selDyn)) { setDyn('-'); toast(LG('셈여림을 지웠어요', 'Dynamic removed', '強弱を削除しました')); return; }
      if (App.selTxt && App.sel.includes(App.selTxt)) { setTmp('-'); toast(LG('글자를 지웠어요', 'Text removed', '文字を削除しました')); return; }
      if (App.selClef) return deleteMidClef(); if (App.selOtt) return deleteOttava();
      if (App.selHp) return deleteHairpin(); commit(() => S().slurs = S().slurs.filter(x => x.id !== App.selSlur)); App.selSlur = null; render(); return;
    case 'mAdd': return addMeasureAfter(Math.max(...App.selMeasures));
    case 'mDel': commit(() => deleteMeasures(App.selMeasures)); App.selMeasures = []; render(); return;
    case 'lineBefore': return addLine(false);
    case 'lineAfter': return addLine(true);
    case 'lineDel': return deleteLine();
    case 'widthEdit': App.widthEdit = !App.widthEdit; if (!App.widthEdit) App.selBar = null; else toast(isTouchUI() ? LG('파란 마디선을 손가락으로 눌러 옆으로 끌면 폭이 바뀌어요 · 다시 누르면 끝', 'Touch a blue bar line and drag sideways to change widths · tap again to finish', '青い小節線を指で横に動かすと幅が変わります') : LG('마디선 위 파란 손잡이를 마우스로 잡고 옆으로 끌어요 · ← → 로 조금씩 · 다 했으면 [마디선 끌기]를 다시 누르거나 Esc', 'Grab a blue handle above a bar line and drag sideways · ← → to nudge · press the button again or Esc when done', '小節線の上の青いハンドルを横にドラッグ · ← → で少しずつ · 終わったらもう一度押すか Esc'), 4200); render(); return;
    case 'widthSame': return widthSame();
    case 'widthWide': return widthStep(1.2);
    case 'widthNarrow': return widthStep(1 / 1.2);
    case 'widthAuto': return widthAuto();
    case 'nextBad': case 'nextEmpty': {
      const want = act === 'nextBad' ? (c => c.status === 'short' || c.status === 'over') : (c => c.status === 'empty');
      const cur = App.selMeasures[0] !== undefined ? App.selMeasures[0] : (App.sel.length ? findNote(App.sel[0]).mi : -1);
      let i = App.ctxs.findIndex((c, k) => k > cur && want(c));
      if (i < 0) i = App.ctxs.findIndex(want);
      if (i < 0) return;
      if (App.mode === 'note' && S().measures[i].notes.length) App.sel = [S().measures[i].notes[0].id];
      else App.selMeasures = [i];
      setPlayStart(i, 0); render(); scrollToMeasure(i); return;
    }
  }
}

/* ---------- 시작 ---------- */
function init() {
  try { Object.assign(App.settings, JSON.parse(localStorage.getItem('bflat.settings') || '{}')); } catch (e) { }
  // 기본 화면을 "어둡게 + 미색 종이"로 바꾼 판(2): 예전에 저장한 설정도 한 번만 새 기본으로 맞춰요 (그 뒤로 바꾼 건 그대로)
  if ((App.settings.defaultsV || 0) < 2) { App.settings.theme = 'dark'; App.settings.paper = 'cream'; App.settings.defaultsV = 2; saveSettings(); }
  // 화면 언어: 지금 화면과 앞으로 생기는 창·알림 글자를 바꿔요
  I18N.start(); I18N.set(App.settings.lang || 'ko');
  try { const z = +localStorage.getItem('bflat.zoom'); if (z) App.zoom = z; } catch (e) { }
  try { if (localStorage.getItem('bflat.lyrUnit') === 'line') App.lyrUnit = 'line'; } catch (e) { }
  applyTheme();
  let s = null;
  try { const raw = localStorage.getItem('bflat.autosave'); if (raw) s = docIn(JSON.parse(raw)); } catch (e) { s = null; }
  App.saved = s;
  App.s = newScore({ title: '', num: 4, den: 4, mpl: 4, lines: 4, tempo: 90 });
  App.blank = true;
  document.body.classList.add('blank');
  $('#modes').innerHTML = MODES.map(([k, l, f]) => `<button data-mode="${k}" class="${k === App.mode ? 'on' : ''}"><small>${f}</small> ${l}</button>`).join('');
  $('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (b && !b.disabled) { onAction(b.dataset.act, b, e); return; }
    const d = e.target.closest('[data-dur]'); if (d) { setDur(d.dataset.dur, true); return; }
    const a = e.target.closest('[data-art]'); if (a && !a.disabled) { toggleArt(a.dataset.art); return; }
    const v = e.target.closest('[data-verse]'); if (v) { closeEditors(); App.verse = +v.dataset.verse; App.lyrStaff = 0; render(); return; }
    const lsb = e.target.closest('[data-lyrstaff]'); if (lsb) {
      closeEditors();
      const k = +lsb.dataset.lyrstaff;
      App.lyrStaff = App.lyrStaff === k ? 0 : k; App.lyrSel = [];
      render();
      if (App.lyrStaff) toast(LG(`${k + 1}. ${lyrStaffName(k)} 아래 보라색 칸을 눌러, 가사를 주고받는 마디에만 쓰세요 · 안 쓴 마디·줄은 악보에 안 나와요`, `Click the purple row under ${lyrStaffName(k)} and write only where this part has its own words · empty measures are not shown`, `${lyrStaffName(k)}の下の紫の欄を押して、掛け合いの小節だけ書いてください · 空の所は表示されません`), 4200);
      return;
    }
    if (e.target.closest('#lyrPasteBtn')) { closeEditors(); lyricPasteDialog(); return; }
    const lu = e.target.closest('[data-lyrunit]'); if (lu) { closeEditors(); App.lyrUnit = lu.dataset.lyrunit; try { localStorage.setItem('bflat.lyrUnit', App.lyrUnit); } catch (_) { } render(); return; }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'selDyn' && e.target.value) setDyn(e.target.value);
    if (e.target.id === 'lyrLineOnly') App.lyrLineOnly = e.target.checked;
  });
  const pages = $('#pages');
  // 화음 재생이 켜져 있으면: 음표를 누르면 화음만 울리고 그 누름은 편집(고르기·옮기기)으로 안 보내요
  //  pointerdown(마우스·손가락 공통)에서 먼저 받고, 바로 뒤따르는 mousedown·touch·click 은 삼켜요
  let chordEat = 0;
  pages.addEventListener('pointerdown', e => {
    if (!App.chordListen || App.blank || App.ink || e.button > 0) return;
    if (!e.target.closest || e.target.closest('.bpage, .bhead, .editor, .count-btn')) return;
    const p = pagePoint(e); if (!p || !App.lay) return;
    const h = hit(p);
    if (h.note && playChordAtGeo(h.note)) chordEat = Date.now();
  }, true);
  const chordSwallow = e => { if (Date.now() - chordEat < 700) { e.stopPropagation(); if (e.type === 'touchend' && e.cancelable) e.preventDefault(); } };
  ['mousedown', 'click', 'dblclick', 'touchstart'].forEach(t => pages.addEventListener(t, chordSwallow, { capture: true, passive: true }));
  pages.addEventListener('touchend', chordSwallow, { capture: true, passive: false });
  // 악보집의 다른 곡 페이지: 고치기 대신 누르면 그 곡으로 바꿔요 (먼저 받아서 아래 편집 처리로 안 가게)
  const bookBlock = e => { if (e.target.closest && e.target.closest('.bpage, .bhead')) e.stopPropagation(); };
  ['mousedown', 'dblclick', 'contextmenu', 'touchstart', 'touchend'].forEach(t => pages.addEventListener(t, bookBlock, { capture: true, passive: true }));
  pages.addEventListener('click', e => { const bp = e.target.closest && e.target.closest('.bpage, .bhead'); if (bp) { e.stopPropagation(); bookSwitch(+bp.dataset.bsong); } }, true);
  Ink.init();   // 쓰기 모드(손글씨): 악보 편집보다 먼저 받아서 막아요
  pages.addEventListener('mousedown', onMouseDown);
  $('#scroller').addEventListener('mousedown', e => { if (!e.target.closest('.page[data-page]')) onMouseDown(e); });
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  pages.addEventListener('dblclick', onDblClick);
  pages.addEventListener('contextmenu', onContext);
  pages.addEventListener('touchstart', onTapStart, { passive: true });
  pages.addEventListener('touchend', onTapEnd, { passive: false });
  // 터치(손가락·S펜): 고른 이음줄을 끌어서 옮기기
  pages.addEventListener('touchstart', onSlurTouchStart, { passive: false });
  // 터치 · 악상기호 탭: 음표에서 음표로 손가락을 끌어 이음줄·붙임줄 달기
  pages.addEventListener('touchstart', onSlurMakeTouchStart, { passive: false });
  // 터치: 마디 편집 → 직접 수정에서 파란 마디선을 손가락으로 끌기
  pages.addEventListener('touchstart', onWidthTouchStart, { passive: false });
  // 마디 폭 손잡이 끌기 (마우스 · 손가락 · 펜)
  vsInitDrag();
  document.addEventListener('keydown', onKey);
  // 인터넷 주소로 연 웹앱(아이폰 Safari 등): 인터넷이 없어도 열리게 (PC 프로그램·안드로이드 앱 안에서는 안 써요)
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.AndroidBridge && !/^(localhost|127\.|bflat\.app$)/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  // 안드로이드 앱 자동 업데이트 알림 (앱이 새 화면 파일을 받아 두면 불러요)
  window.__bflatUpdateReady = built => {
    modal(`<h2>${LG('새 버전을 받았어요', 'A new version is ready', '新しいバージョンを受け取りました')}</h2>
      <p>${LG(`PC에서 업데이트한 최신 버전(${esc(built)})으로 바꿀 준비가 됐어요. 지금 다시 열까요? (쓰던 악보는 자동 저장돼 있어요)`, `The latest version from your PC (${esc(built)}) is ready. Reload now? (your score is autosaved)`, `PCで更新した最新版(${esc(built)})の準備ができました。今すぐ開き直しますか? (作業中の楽譜は自動保存されています)`)}</p>
      <div class="modal-btns"><button class="btn" data-close>${LG('나중에 (다음에 켤 때)', 'Later (next launch)', 'あとで (次回起動時)')}</button><button class="btn primary" id="uNow">${LG('지금 바꾸기', 'Reload now', '今すぐ切り替える')}</button></div>`, md => {
      $('#uNow', md).addEventListener('click', () => { try { if (!App.blank) localStorage.setItem('bflat.autosave', JSON.stringify(docOut())); } catch (e) { } location.reload(); });
    });
  };
  window.__bflatApkUpdate = (url, name) => {
    modal(`<h2>${LG('새 앱 설치 파일', 'New app installer', '新しいアプリ')}</h2>
      <p>${LG(`앱 틀이 새로 나왔어요 (버전 ${esc(name)}). 받아서 설치하면 지금 앱 위에 덮어 설치돼요 (악보는 그대로).`, `A new app build is available (version ${esc(name)}). Installing it updates this app in place (your scores stay).`, `アプリ本体の新しいバージョン(${esc(name)})があります。インストールするとこのアプリに上書きされます (楽譜はそのまま)。`)}</p>
      <div class="modal-btns"><button class="btn" data-close>${LG('나중에', 'Later', 'あとで')}</button><button class="btn primary" id="aGet">${LG('받기', 'Download', 'ダウンロード')}</button></div>`, md => {
      $('#aGet', md).addEventListener('click', () => { if (window.AndroidBridge && AndroidBridge.openUrl) AndroidBridge.openUrl(url); closeModal(); });
    });
  };
  // 터치 화면: 키 패드 (누르면 그 키를 누른 것과 똑같이) · 휴대폰 폭이면 악보를 화면 폭에 맞춰요
  const touch = !!window.AndroidBridge || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  if (touch) {
    document.body.classList.add('touch');
    // 패드 숨기기·보이기 (기억해 둬요) — 패드가 오른쪽 아래 악보를 가릴 때
    const setPad = off => {
      $('#touchPad').hidden = off; $('#touchPadShow').hidden = !off;
      document.body.classList.toggle('pad-on', !off);
      try { localStorage.setItem('bflat.padOff', off ? '1' : '0'); } catch (e) { }
    };
    let padOff = false; try { padOff = localStorage.getItem('bflat.padOff') === '1'; } catch (e) { }
    setPad(padOff);
    $('#touchPadShow').addEventListener('click', () => setPad(false));
    $('#touchPad').addEventListener('click', e => {
      if (e.target.closest('[data-tp="hide"]')) { setPad(true); toast(LG('패드를 숨겼어요 · 오른쪽 아래 "▲▼ 패드"로 다시 열어요', 'Pad hidden · tap "▲▼ Pad" at the bottom right to show it', 'パッドを隠しました · 右下の「▲▼ パッド」で再表示')); return; }
      const b = e.target.closest('[data-key]'); if (!b) return;
      onKey({ key: b.dataset.key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, target: document.body, preventDefault() { }, stopPropagation() { } });
    });
    let hadZoom = false; try { hadZoom = !!localStorage.getItem('bflat.zoom'); } catch (e) { }
    // 휴대폰·태블릿(세로 화면)처럼 악보 쪽이 화면보다 넓으면 화면 폭에 맞춰요 (갤럭시 탭 세로 ≈ 800px)
    if (!hadZoom && innerWidth < L.PW + 40) App.zoom = Math.max(.3, Math.floor((innerWidth - 12) / L.PW * 100) / 100);
    // 화면 방향 (가로 = 원본 반·악보 반 · 위 막대 한 줄)
  }
  updateOrient();
  window.addEventListener('resize', () => updateOrient());
  window.addEventListener('orientationchange', () => setTimeout(updateOrient, 150));
  document.addEventListener('mousedown', e => { if (!e.__bflat && !e.target.closest('.pop')) closePop(); });
  $('#scroller').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(App.zoom + (e.deltaY < 0 ? .1 : -.1)); } }, { passive: false });
  $('#fileOpen').addEventListener('change', e => { const f = e.target.files[0]; if (f) openFile(f); e.target.value = ''; });
  $('#filePdf').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) openScoreSource(fs); });
  $('#filePhoto').addEventListener('change', e => { const fs = [...e.target.files], add = e.target.dataset.add === '1'; e.target.value = ''; if (fs.length) { if (add && Pdf.photo) photoPdfAdd(fs); else openScoreSource(fs); } });
  initPdfResizer();
  initPdfZoom();
  $('#fileMidi').addEventListener('change', e => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) placeMidiFromFile(f);
  });
  window.addEventListener('pywebviewready', () => { document.body.classList.add('desktop'); applyTheme(); if (S().title) Native().set_title(S().title); pullNativeOpen(); if (Home.on) Home.shelf(); });
  // 파일 끌어 놓기
  $('#scroller').addEventListener('dragover', e => { e.preventDefault(); const p = pagePoint(e); const h = p ? hit(p) : null; showDropHint(h && h.g ? h : null); });
  $('#scroller').addEventListener('dragleave', () => hideOverlays());
  $('#scroller').addEventListener('drop', e => {
    e.preventDefault(); hideOverlays();
    const f = e.dataTransfer.files[0]; if (!f) return;
    const imgs = [...e.dataTransfer.files].filter(x => SCORE_IMG_EXT.test(x.name));
    if (imgs.length > 1) return openScoreSource(imgs);          // 사진 여러 장 → PDF 한 개
    const nm = f.name.toLowerCase();
    if (/\.midi?$/.test(nm)) { const p = pagePoint(e); const h = p ? hit(p) : null; if (h && h.g) { const t = Math.round(h.t / 12) * 12; loadMidiFile(f, h.mi, Math.min(t, App.ctxs[h.mi].cap - 12)); } else loadMidiFile(f, 0, 0); }
    else openFile(f);
  });
  // 창을 닫거나 (휴대폰) 다른 앱으로 갈 때: 자동 저장을 바로 해 둬요 — 휴대폰은 뒤에 있는 앱 화면을 메모리 때문에 꺼 버릴 수 있어서
  window.__bflatFlush = () => { if (App.blank) return; try { localStorage.setItem('bflat.autosave', JSON.stringify(docOut())); } catch (e) { } };
  window.addEventListener('beforeunload', window.__bflatFlush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.__bflatFlush(); });
  buildSubbar();
  render();
  // 첫 화면: (처음이면 회원 가입·로그인 → ) 처음 화면 [악보 만들기 | 악보함] → 악보 만들기 = 백지 + 새 악보 창 (지난 작업은 "이전 작업 이어서"로)
  Viewer.init();
  // 밖에서 연 파일(윈도우 연결 프로그램 · 휴대폰 파일 앱 · 공유)은 처음 화면이 뜬 다음에 열어요
  if (typeof Auth !== 'undefined') Auth.gate(() => { Home.show(); openReady(); }); else { Home.show(); openReady(); }
  if (typeof Cloud !== 'undefined') Cloud.start();      // 내 악보함 계정 연동 (로그인돼 있을 때만)
  // 글꼴이 늦게 로드되면 다시 그리기
  if (document.fonts) document.fonts.ready.then(() => render());
}
document.addEventListener('DOMContentLoaded', init);
