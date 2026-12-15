'use strict';
/* ===== BFlat Studio — 처음 화면 · 악보 넘겨 보기 =====
 * 처음 화면(Home): [악보 만들기] → 원래 편집기("어떤 악보를 만들까요?") · [악보함] → 내 악보함 → 악보를 누르면 1쪽부터 넘겨 보기
 * 넘겨 보기(Viewer):
 *  - 화면 어디든 오른쪽 반 = 다음 쪽 · 왼쪽 반 = 이전 쪽 (옆으로 밀기도 돼요)
 *  - 책장 넘기는 움직임: 접히는 선을 따라 종이가 말려 넘어가요 (transform 만 써서 태블릿에서도 부드럽게)
 *  - 블루투스 악보 페달: 페달은 휴대폰·태블릿에 "키보드"로 연결돼요 → 페달이 보내는 키(PageUp/Down · 화살표 · Space/Enter …)로 넘겨요
 *    다른 키를 보내는 페달은 "페달 연결 · 시험" 창에서 밟아서 지정 (이 기기에 기억)
 *  - 필기: 편집 화면의 손그림(ink.js)과 같은 펜·저장 모양(s.ink) → 편집 화면에서도 그대로 보이고, 계정의 다른 기기로도 같이 가요
 */

/* ---------- 처음 화면 ---------- */
const Home = {
  on: false,
  show() {
    if (Viewer.on) Viewer.close(true);
    stopPlay(); closeEditors(); closePop();
    if (App.ink) Ink.toggle(false);
    $('#modalRoot').innerHTML = ''; App.onModalClose = null;
    this.on = true; document.body.classList.add('home-on');
    this.draw(); $('#home').hidden = false;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  },
  hide() { if (!this.on) return; this.on = false; document.body.classList.remove('home-on'); $('#home').hidden = true; },
  /** 고치던 악보가 있으면 (지금 열려 있거나 · 지난번 자동 저장) */
  resumable() { return App.blank ? App.saved : App.s; },
  /* 왼쪽(폰은 위) 악보 만들기: 새 종이 두 장 + 연필 · 사진 · PDF · 이어서 쓰기
     오른쪽(폰은 아래) 악보 열기 (시안 A8 · 2-2): 윗줄 = 악보함 · PDF함 · 사진함 (칸 없이 큰 그림 · 이름 · 짧은 줄)
       아랫줄 = 최근에 연 악보 (프로그램 · PDF · 사진 · 종류마다 그림이 달라요) → 모자라면 악보함 악보 → 빈 오선지 (살짝 기울여 놓기 · 폰은 가장 최근 1장) */
  draw() {
    const el = $('#home'), r = this.resumable(), rt = r ? (App.blank ? r.title : docTitle()) || LG('제목 없음', 'Untitled', '無題') : '';
    const row = (k, ic, t, s, off) => `<button class="hm-row" data-hm="${k}"${off ? ' disabled' : ''}>${ic}<span class="tx"><b>${t}</b><i data-notr>${s}</i></span><span class="go" aria-hidden="true">›</span></button>`;
    el.innerHTML = `<div class="hm2">
      <div class="hm-top"><span class="hm-name" data-notr>BFlat Studio</span><button class="hm-set" data-act="settings" aria-label="${LG('설정', 'Settings', '設定')}">⚙</button></div>
      <div class="hm-make">
        <button class="hm-h hm-mk-t" data-hm="make">${LG('악보 만들기', 'Make a score', '楽譜を作る')}</button>
        <button class="hm-art" data-hm="make" aria-label="${LG('새 악보 만들기', 'New score', '新しい楽譜')}">${this.artMake()}</button>
        <div class="hm-list">
          ${row('pdf', this.icCam(), LG('사진 · PDF', 'Photo · PDF', '写真 · PDF'), LG('있는 악보를 옮기기', 'Bring in a printed score', '手持ちの楽譜を取り込む'))}
          ${row('resume', this.icDoc(), LG('이어서 쓰기', 'Continue', '続きを書く'), r ? esc(rt) : LG('고치던 악보가 없어요', 'Nothing to continue', '編集中の楽譜はありません'), !r)}
        </div>
      </div>
      <div class="hm-shelf">
        <div class="hm-sh"><span class="hm-h">${LG('악보 열기', 'Open a score', '楽譜を開く')}</span></div>
        <div class="hm-grid" id="hmGrid">${this.tiles()}</div>
      </div></div>`;
    this.shelf();
  },
  tiles() {
    const t = (k, ic, n, s, id) => `<button class="hm-op" data-hm="${k}"><span class="ic">${ic}</span><b>${n}</b><i data-notr${id ? ` id="${id}"` : ''}>${s}</i><em aria-hidden="true"></em></button>`;
    return t('lib', this.icBook(), LG('악보함', 'My scores', '楽譜箱'), LG('저장한 악보', 'Saved scores', '保存した楽譜'), 'hmLibN')
      + t('pdfview', this.icPdf(), Box.pdf.T.box, LG('저장한 PDF', 'Saved PDFs', '保存したPDF'), 'hmPdfN')
      + t('photo', this.icPhoto(), Box.photo.T.box, LG('저장한 사진', 'Saved photos', '保存した写真'), 'hmPhotoN');
  },
  /** 악보함 그림 (시안 15차 4번): 악보책 = 책등 + 표지에 오선 5줄 · 솔(아래 둘째 줄) 8분음표 (기둥 위 · 꼬리는 오른쪽) + 제목 줄 */
  icBook() {
    return '<svg viewBox="0 0 98 98" aria-hidden="true"><path fill="var(--fill,none)" d="M17 8 C36.8 6.8 63.2 9 83 8 C83.8 32.6 82.4 65.4 83 90 C63.2 91.2 36.8 89.2 17 90 C16.2 65.4 17.6 32.6 17 8Z"/><path d="M29 8 C28.4 34 29.6 64 29 90"/>'
      + `<g stroke-width="1.2">${[30, 36, 42, 48, 54].map(y => `<path d="M37 ${y}H75"/>`).join('')}</g><path transform="translate(52 48) scale(.577)" d="M-7 1 C-8 -6 5 -9 7 -2 C8 5 -5 8 -7 1Z" fill="currentColor" stroke-width="1.4"/><path stroke-width="1.7" d="M55.8 47.1 V27 C57.6 32.7 63.9 33 62.1 39.6"/>`
      + '<path d="M44 70 C52 69 60 71 68 70 M49 78 C54 77.4 59 78.6 63 78"/></svg>';
  },
  icPdf() { return '<svg viewBox="0 0 98 98" aria-hidden="true"><path fill="var(--fill,none)" d="M18 8 C36 6 54 8 66 7 L84 25 C84 46 83 70 84 91 C60 93 38 90 17 91 C18 64 16 36 18 8Z"/><path d="M66 7 C66 14 65 20 66 26 L84 25"/><path stroke-width="1.2" d="M28 24H58M28 29H58M28 34H58M28 39H58M28 44H58"/><path d="M25 57 C40 56 60 57 75 57 C75 65 76 72 75 80 C60 81 40 80 25 80 C24 72 25 65 25 57Z"/><text x="50" y="76" text-anchor="middle" font-size="20" fill="currentColor" stroke="none">PDF</text></svg>'; },
  /** 사진함 그림 (시안 13차 '나'): 사진 두 장이 겹친 모양 */
  icPhoto() { return '<svg viewBox="0 0 98 98" aria-hidden="true"><path fill="var(--fill,none)" transform="rotate(9 60 40)" d="M24 14 C43.2 12.8 68.8 15 88 14 C88.8 29 87.4 49 88 64 C68.8 65.2 43.2 63.2 24 64 C23.2 49 24.6 29 24 14Z"/><g transform="rotate(-4 44 58)"><path fill="var(--fill,none)" d="M8 30 C29 28.8 57 31 78 30 C78.8 46.2 77.4 67.8 78 84 C57 85.2 29 83.2 8 84 C7.2 67.8 8.6 46.2 8 30Z"/><circle cx="57.5" cy="45.5" r="5.8"/><path d="M14.6 77 L31.8 57 Q35 54 38.4 57 L49 68 L54.9 62.5 Q58.2 59.5 61.5 62.5 L72 74"/></g></svg>'; },
  /** 아랫줄 이름 앞 그림: 프로그램 악보 = 종이 + 8분음표 (기둥 위 · 꼬리는 오른쪽) */
  icNote() { return '<svg viewBox="0 0 98 98" aria-hidden="true"><path fill="var(--fill,none)" d="M16 8 C36 6 60 8 82 7 C83 34 81 64 82 91 C60 93 38 91 15 92 C16 64 14 36 16 8Z"/><g transform="translate(43 69) scale(1.55)"><path d="M-7 1 C-8 -6 5 -9 7 -2 C8 5 -5 8 -7 1Z" fill="currentColor" stroke-width="1"/><path stroke-width="2.6" d="M6.5 -2 V-31 C8 -23 17 -22 15 -11"/></g></svg>'; },
  /** 딱지 안의 작은 8분음표 */
  icEighth() { return '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M2.6 19.4 C1.8 15.6 8.6 13.6 10 17.2 C10.8 21 3.8 22.8 2.6 19.4Z" fill="currentColor"/><path d="M9.9 17.4 V2.4 C10.8 7 17 7.4 15.4 13.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'; },
  /** 빈 오선지 한 장 (A4 비율) */
  blankSheet() { return '<svg viewBox="0 0 164 232" aria-hidden="true"><g stroke="var(--pl)" stroke-width=".8">' + Array.from({ length: 10 }, (_, i) => [0, 1, 2, 3, 4].map(j => `<line x1="13" x2="151" y1="${20 + i * 21.5 + j * 2.6}" y2="${20 + i * 21.5 + j * 2.6}"/>`).join('')).join('') + '</g></svg>'; },
  /** 새 종이 두 장 (오선) + 선으로 그린 연필 · 색은 악보 종이 설정을 따라요 */
  artMake() {
    const st = Array.from({ length: 10 }, (_, i) => [0, 1, 2, 3, 4].map(j => `<line x1="17" x2="199" y1="${26 + i * 28 + j * 3.4}" y2="${26 + i * 28 + j * 3.4}"/>`).join('')).join('');
    const page = c => `<div class="hm-sheet ${c}"><svg viewBox="0 0 216 305" preserveAspectRatio="none" aria-hidden="true"><g stroke="var(--pl)" stroke-width=".9">${st}</g></svg></div>`;
    const pen = `<svg class="hm-pen" viewBox="0 0 270 335" aria-hidden="true"><g transform="translate(192 312) rotate(40) scale(.9)"><path d="M-7.5 -22 V-108 Q-7.5 -112 -4 -112 H4 Q7.5 -112 7.5 -108 V-22 L0 1Z" fill="var(--paper, #fff)"/><path d="M-7.5 -22 V-108 Q-7.5 -112 -4 -112 H4 Q7.5 -112 7.5 -108 V-22 L0 1 Z M-7.5 -22 H7.5 M-7.5 -99 H7.5 M0 -30 V-91" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-3 -8.5 L0 1 L3 -8.5Z" fill="var(--blue)" stroke="var(--blue)" stroke-width="1.5" stroke-linejoin="round"/></g></svg>`;
    return page('s1') + page('s2') + pen;
  },
  icCam() { return '<svg viewBox="0 0 98 98" aria-hidden="true"><path d="M8 30 C20 28 24 29 30 29 L36 18 C46 17 54 18 62 18 L68 29 C78 28 84 29 91 30 C92 48 91 62 91 76 C60 78 34 77 8 76 C7 60 8 46 8 30Z"/><circle cx="49" cy="51" r="16"/><path d="M42 57 V45 L57 42 V54 M42 57 a3.5 3 0 1 1 -1 -2 M57 54 a3.5 3 0 1 1 -1 -2"/></svg>'; },
  icDoc() { return '<svg viewBox="0 0 98 98" aria-hidden="true"><path d="M16 8 C36 6 56 8 70 7 L86 24 C86 46 85 70 86 92 C60 94 36 91 15 92 C16 64 14 36 16 8Z M70 7 C70 14 69 20 70 25 L86 24"/><path stroke-width="1.2" d="M26 38H74M26 44H74M26 50H74M26 56H74M26 62H74"/><g transform="translate(38 57) scale(.6)"><path d="M-7 1 C-8 -6 5 -9 7 -2 C8 5 -5 8 -7 1Z" fill="currentColor"/><path d="M7 -2 C6.5 -14 7.5 -26 7 -36"/></g><path d="M54 80 H74 M67 73 L75 80 L67 87" stroke="var(--blue)" stroke-width="2.8"/></svg>'; },

  /* ---------- 아랫줄: 최근에 연 악보 3장 (폰은 1장) · 첫 쪽을 작게 ---------- */
  _thumbs: new Map(), _items: [], _shelfSeq: 0,
  /** 넓은 화면 (컴퓨터 전체 화면): 화면 모양은 그대로 두고 통째로 키워요 — 옆이나 아래가 화면 끝에 닿을 때까지 (스크롤은 생기지 않게) */
  zoom() {
    const w = $('#home .hm2'); if (!w) return;
    w.style.zoom = ''; w.style.minHeight = '';
    if (innerWidth < 1200 || innerHeight <= 560 || isTouchUI()) return;   // 휴대폰 · 태블릿은 style.css 가 화면에 맞춰요 (--u)
    const r = w.getBoundingClientRect(), pb = parseFloat(getComputedStyle(w).paddingBottom) || 0;
    const h = Math.max(...[...w.children].map(k => k.getBoundingClientRect().bottom)) - r.top + pb;
    const z = Math.min(innerWidth / r.width, innerHeight / h, 1.8);
    if (z > 1.02) { w.style.zoom = z.toFixed(3); w.style.minHeight = 'auto'; }
  },
  rezoom() { if (!this.on) return; clearTimeout(this._zt); this._zt = setTimeout(() => { if (this.on) this.zoom(); }, 100); },
  /** 아랫줄에 놓을 악보 3장: 이 기기에서 최근에 연 차례 (프로그램 악보 · PDF · 사진을 섞어서)
   *  → 모자라면 아직 안 열어 본 악보함 악보 (최근에 고친 차례) */
  async recent() {
    let all = [], files = []; const box = {};
    try { all = ((await Lib.list()).items || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)); } catch (e) { console.error(e); }
    try { files = await PdfRecent.list(); } catch (e) { console.error(e); }
    for (const k of ['pdf', 'photo']) try { box[k] = (await Box[k].list()).items; } catch (e) { console.error(e); box[k] = []; }
    // PDF함 · 사진함에서 연 것은 지금 이름으로 (지운 것은 빼고) · 파일로 열었던 PDF를 PDF함에 저장했으면 PDF함 것 하나만
    const inBox = f => box[f.kind].find(it => it.id === f.box), opened = new Set(files.filter(f => f.box).map(f => f.box));
    files = files.filter(f => f.box ? inBox(f) : !(f.kind || 'pdf').startsWith('pdf') || !box.pdf.some(it => opened.has(it.id) && it.parts.length === 1 && it.parts[0].name === f.file && it.size === f.size))
      .map(f => f.box ? Object.assign({}, f, { name: inBox(f).name }) : f);
    const at = LibRecent.map(), lib = all.map(it => ({ kind: 'score', lib: it, name: it.name || '', t: at[it.id] || 0 }));
    // 파일로 열었던 악보를 그 뒤에 악보함에 저장했으면 악보함 것 하나만 (같은 악보가 두 장 놓이지 않게)
    files = files.filter(f => f.kind !== 'score' || !lib.some(x => x.t >= f.t && (x.name === f.name || x.name === f.title)))
      .map(f => ({ kind: f.kind || 'pdf', file: f, name: f.name, t: f.t }));
    const rows = lib.filter(x => x.t).concat(files).sort((a, b) => b.t - a.t).concat(lib.filter(x => !x.t));
    return { rows: rows.slice(0, 3), saved: all.length, pdfs: box.pdf.length, photos: box.photo.length };
  },
  async shelf() {
    const g = $('#hmGrid'); if (!g) return;
    const seq = ++this._shelfSeq, { rows, saved, pdfs, photos } = await this.recent();
    if (seq !== this._shelfSeq || !this.on) return;
    const cnt = $('#hmLibN'); if (cnt) cnt.textContent = LG(`저장한 악보 ${saved}곡`, `${saved} saved`, `保存した楽譜 ${saved}曲`);
    const pn = $('#hmPdfN'), hn = $('#hmPhotoN');
    if (pn) pn.textContent = LG(`저장한 PDF ${pdfs}개`, `${pdfs} saved`, `保存したPDF ${pdfs}件`);
    if (hn) hn.textContent = LG(`저장한 사진 ${photos}개`, `${photos} saved`, `保存した写真 ${photos}件`);
    this._items = rows;
    const R = [-2, 1.5, -1], blank = this.blankSheet();
    let h = rows.map((x, i) => this.card(x, i, R[i], blank)).join('');
    for (let k = rows.length; k < 3; k++) h += `<button class="hm-bt hm-bl" data-hm="blank" style="--r:${R[k]}deg" aria-label="${LG('새 악보 만들기', 'New score', '新しい楽譜')}"><div class="hm-th">${blank}</div><b><span class="nm">${LG('빈 오선지', 'Blank staff paper', '白紙の五線紙')}</span></b></button>`;
    g.querySelectorAll('.hm-bt').forEach(e => e.remove());
    g.insertAdjacentHTML('beforeend', h);
    this.zoom();
    // 첫 쪽 그림은 하나씩 천천히 (화면이 멈추지 않게) · 한 번 그린 건 기억
    const need = rows.map((x, i) => [x, i]).filter(([x]) => x.kind === 'score' && !this._thumbs.has(this.tkey(x)));
    if (!need.length) return;
    await Viewer.fonts();
    for (const [x, i] of need) {
      if (seq !== this._shelfSeq || !this.on) return;
      await new Promise(r => setTimeout(r, 16));
      const svg = await this.thumb(x);
      if (seq !== this._shelfSeq || !this.on) return;
      const th = g.querySelector(`.hm-sc[data-i="${i}"] .pg`); if (th && svg) th.innerHTML = svg;
    }
  },
  /** 아랫줄 한 장 · 무엇으로 열었는지에 따라 종이와 이름 앞 그림이 조금씩 달라요
   *   프로그램 악보 = 반듯한 종이 + 8분음표 · PDF = 접힌 귀퉁이 + PDF · 사진 = 반듯한 종이 + '사진' 딱지 (책상 같은 바탕은 paperOnly 가 걷어 내요) */
  card(x, i, r, blank) {
    const K = {
      score: { c: 'hm-sc', ic: this.icNote(), nm: x.name || LG('제목 없음', 'Untitled', '無題'), say: LG('프로그램 악보', 'BFlat score', 'プログラムの楽譜') },
      pdf: { c: 'hm-pf', ic: this.icPdf(), nm: x.file && x.file.box ? x.name : x.name + '.pdf', say: 'PDF' },
      photo: { c: 'hm-ph', ic: this.icPhoto(), nm: x.name, say: LG('사진', 'Photo', '写真') }
    }[x.kind];
    const img = x.file && x.file.thumb ? `<img src="${x.file.thumb}" alt="">` : blank;
    const th = x.kind === 'score' ? `<div class="pg">${this._thumbs.get(this.tkey(x)) || blank}</div><span class="chip nt">${this.icEighth()}</span>`
      : x.kind === 'pdf' ? `${img}<svg class="dog" viewBox="0 0 24 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H24V24Z" fill="var(--hb)"/><path d="M0 0L24 24H0Z" fill="var(--pl)"/></svg><span class="chip">PDF</span>`
        : `${img}<span class="chip">${K.say}</span>`;
    return `<button class="hm-bt hm-rc ${K.c}" data-hm="rec" data-i="${i}" style="--r:${r}deg" title="${esc(K.say + ' · ' + K.nm)}"><div class="hm-th">${th}</div><b><span class="pi">${K.ic}</span><span class="nm" data-notr>${esc(K.nm)}</span></b></button>`;
  },
  openRecent(x) {
    if (!x) return;
    if (x.file) return PdfRecent.open(x.file);
    return Viewer.openLib(x.lib).then(() => { if (Viewer.on) Viewer.from = 'home'; });
  },
  tkey(x) { return x.lib ? `${x.lib.id}|${x.lib.updated}|${App.settings.scoreFont}` : `${x.file.id}|${x.file.t}|${App.settings.scoreFont}`; },
  async thumb(x) {
    const k = this.tkey(x); if (this._thumbs.has(k)) return this._thumbs.get(k);
    try {
      const doc = x.lib ? await Lib.load(x.lib.id) : await readScoreFile(PdfRecent.fileOf(x.file)), so = isBookDoc(doc) ? doc.songs[0] : doc;
      fixIds(so);
      const p = bookSongPages(so, VW_LOPT)[0]; if (!p) return '';
      const pw = p.pw || L.PW, h = Math.min(p.h, pw * 1.414);
      const svg = `<svg class="sc" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(pw)} ${f1(h)}" aria-hidden="true">${p.parts.join('')}</svg>`;
      if (this._thumbs.size > 40) this._thumbs.clear();
      this._thumbs.set(k, svg); return svg;
    } catch (e) { console.error('악보 그림을 만들지 못했어요', x.name, e); return ''; }
  },
  click(e) {
    const b = e.target.closest('[data-hm]'); if (!b || b.disabled) return;
    if (b.dataset.hm === 'make' || b.dataset.hm === 'blank') { this.hide(); scoreTypeDialog(App.blank); return; }
    if (b.dataset.hm === 'lib') { App.libQuery = ''; libraryDialog(); return; }
    if (b.dataset.hm === 'pdf') { pdfDialog(); return; }
    if (b.dataset.hm === 'pdfview') { Box.pdf.st.q = ''; Box.pdf.open(); return; }
    if (b.dataset.hm === 'photo') { Box.photo.st.q = ''; Box.photo.open(); return; }
    if (b.dataset.hm === 'rec') { this.openRecent(this._items[+b.dataset.i]); return; }
    if (b.dataset.hm === 'resume') {
      if (App.blank && App.saved) { App.s = App.saved; App.saved = null; leaveBlank(); if (Native()) Native().set_title(App.s.title); buildSubbar(); }
      LibRecent.touch(App.libId);
      this.hide(); render();
    }
  }
};

/* ---------- 블루투스 악보 페달 (키보드 신호) ---------- */
const Pedal = {
  NEXT: ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'MediaTrackNext'],
  PREV: ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'MediaTrackPrevious'],
  cfg: { next: [], prev: [], swap: false }, learn: null, last: { k: '', t: 0 },
  load() { try { const c = JSON.parse(localStorage.getItem('bflat.pedal') || '{}'); this.cfg = { next: Array.isArray(c.next) ? c.next : [], prev: Array.isArray(c.prev) ? c.prev : [], swap: !!c.swap }; } catch (e) { } },
  save() { try { localStorage.setItem('bflat.pedal', JSON.stringify(this.cfg)); } catch (e) { } },
  /** 키 이름 (안드로이드가 이름을 모르는 키는 번호로) */
  id(e) { return e.key && e.key !== 'Unidentified' && e.key !== 'Process' ? e.key : 'kc' + (e.keyCode || 0); },
  label(k) { return k === ' ' ? 'Space' : k; },
  /** 그 키가 다음(1) · 이전(-1) · 상관없음(0) — 직접 지정한 키가 먼저예요 */
  dir(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return 0;
    const k = this.id(e), c = this.cfg;
    let d = c.next.includes(k) ? 1 : c.prev.includes(k) ? -1 : 0;
    if (d) return d;                         // 밟아서 지정한 키는 "좌우 바꾸기"와 상관없이 지정한 대로
    d = this.NEXT.includes(k) ? (k === ' ' && e.shiftKey ? -1 : 1) : this.PREV.includes(k) ? -1 : 0;
    return c.swap ? -d : d;
  },
  /** 한 번 밟았는데 신호가 두 번 튀는 페달 · 꾹 밟아 반복되는 신호는 한 번만 */
  bounce(e) {
    const k = this.id(e), now = performance.now(), b = e.repeat || (this.last.k === k && now - this.last.t < 90);
    if (!e.repeat) this.last = { k, t: now };
    return b;
  },
  assign(side, k) {
    const c = this.cfg; ['next', 'prev'].forEach(s => { c[s] = c[s].filter(x => x !== k); });
    c[side] = [k]; this.save();
  },
  dialog() {
    const c = this.cfg, row = (side, t) => `<div class="pd-foot" data-side="${side}"><i></i><b>${t}</b><span data-notr>${c[side].length ? esc(this.label(c[side][0])) : LG('기본 키', 'Default keys', '標準キー')}</span><button class="btn" data-learn="${side}">${LG('밟아서 지정', 'Assign', '踏んで指定')}</button></div>`;
    modal(`<h2>${LG('블루투스 페달 연결 · 시험', 'Bluetooth pedal', 'Bluetoothペダル')}</h2>
      <ol class="pd-steps"><li>${LG('페달을 켜고 휴대폰·태블릿의 <b>설정 → 블루투스</b>에서 연결해요.', 'Turn the pedal on and pair it in your device’s <b>Settings → Bluetooth</b>.', 'ペダルの電源を入れ、端末の<b>設定 → Bluetooth</b>で接続します。')}</li>
      <li>${LG('이 창에서 페달을 밟아 보세요. 불이 들어오면 바로 쓸 수 있어요.', 'Press the pedal here. If a light turns on, it is ready.', 'ここでペダルを踏んでください。ランプがつけば使えます。')}</li>
      <li>${LG('불이 안 들어오거나 반대면 <b>밟아서 지정</b>을 누르고 그 페달을 밟아요.', 'If nothing lights up, or it is reversed, press <b>Assign</b> and then the pedal.', 'つかない・逆のときは<b>踏んで指定</b>を押してからそのペダルを踏みます。')}</li></ol>
      <div class="pd-feet">${row('prev', LG('◀ 이전 쪽', '◀ Previous', '◀ 前のページ'))}${row('next', LG('다음 쪽 ▶', 'Next ▶', '次のページ ▶'))}</div>
      <p class="pd-msg muted small" id="pdMsg">${LG('페달을 기다리는 중…', 'Waiting for the pedal…', 'ペダルを待っています…')}</p>
      <label class="chk"><input type="checkbox" id="pdSwap"${c.swap ? ' checked' : ''}> ${LG('왼쪽 · 오른쪽 바꾸기', 'Swap left and right', '左右を入れ替える')}</label>
      <div class="modal-btns"><button class="btn" id="pdReset">${LG('처음 설정으로', 'Reset', '初期設定に戻す')}</button><span class="grow"></span><button class="btn primary" data-close>${LG('닫기', 'Close', '閉じる')}</button></div>`, md => {
      $$('[data-learn]', md).forEach(b => b.addEventListener('click', () => { this.learn = b.dataset.learn; b.blur(); $$('.pd-foot', md).forEach(f => f.classList.toggle('wait', f.dataset.side === this.learn)); $('#pdMsg', md).textContent = LG('지금 그 페달을 밟으세요…', 'Press that pedal now…', '今そのペダルを踏んでください…'); }));
      $('#pdSwap', md).addEventListener('change', e => { c.swap = e.target.checked; this.save(); e.target.blur(); });
      $('#pdReset', md).addEventListener('click', () => { this.cfg = { next: [], prev: [], swap: false }; this.save(); this.dialog(); });
    }, 'pedal-modal');
    this.learn = null;
    if (document.activeElement) document.activeElement.blur();
  },
  /** 페달 창이 열려 있을 때 밟으면: 지정 또는 불 켜기 */
  test(e, md) {
    const k = this.id(e);
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(k)) return false;
    if (k === 'Escape' && !this.learn) return false;
    e.preventDefault(); e.stopPropagation();
    if (this.bounce(e)) return true;
    if (this.learn) {
      const side = this.learn; this.assign(side, k); this.dialog();
      md = $('#modalRoot .pedal-modal');
      $('#pdMsg', md).textContent = LG(`지정했어요 — ${this.label(k)} · 한 번 더 밟아서 확인해 보세요`, `Assigned — ${this.label(k)} · press again to check`, `指定しました — ${this.label(k)} · もう一度踏んで確認`);
      return true;
    }
    const d = this.dir(e), f = d ? $(`.pd-foot[data-side="${d > 0 ? 'next' : 'prev'}"]`, md) : null;
    $$('.pd-foot', md).forEach(x => x.classList.remove('hit'));
    if (f) { void f.offsetWidth; f.classList.add('hit'); }
    $('#pdMsg', md).textContent = f ? LG(`신호가 왔어요 — ${this.label(k)}`, `Signal received — ${this.label(k)}`, `信号を受信 — ${this.label(k)}`)
      : LG(`모르는 키예요 (${this.label(k)}) · "밟아서 지정"을 눌러 정해 주세요`, `Unknown key (${this.label(k)}) · use “Assign”`, `不明なキー (${this.label(k)}) ·「踏んで指定」で決めてください`);
    return true;
  }
};

/* ---------- 악보 넘겨 보기 ---------- */
const VW_LOPT = { noMr: false, lyrAll: false, slyrAll: 0 };
const VW_FX = { slide: 280, book: 620, none: 0 };        // 밀기(기본) = 필름처럼 두 쪽이 나란히 · 연주 중에 덜 거슬리게
const Viewer = {
  on: false, songs: [], pages: [], built: 0, cur: 0, id: null, name: '', live: false, from: '', pdf: null,
  sheets: new Map(), view: { z: 1, x: 0, y: 0 }, ptrs: new Map(), gest: null, flip: null, dirty: new Set(), undoS: [], redoS: [], ink: false, fx: 'slide', _seq: 0,

  init() {
    Pedal.load();
    // 예전 기본이던 '책 넘김'이 저장돼 있으면 새 기본(밀기)으로 · 그 뒤에 직접 고른 것(vwFx2)은 그대로 지켜요
    try { const o = localStorage.getItem('bflat.vwFx'), f = localStorage.getItem('bflat.vwFx2') || (o === 'book' ? '' : o); if (VW_FX[f] !== undefined) this.fx = f; } catch (e) { }
    $('#home').addEventListener('click', e => Home.click(e));
    window.addEventListener('keydown', e => this.key(e), true);
    window.addEventListener('keyup', e => { if (this.on && !$('#modalRoot .modal') && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '') && Pedal.dir(e)) e.preventDefault(); }, true);   // Space 를 뗄 때 단추가 눌리지 않게
    let rt = 0; const rs = () => { if (!this.on) return; clearTimeout(rt); rt = setTimeout(() => this.resize(), 60); };
    window.addEventListener('resize', rs); window.addEventListener('orientationchange', () => setTimeout(rs, 200));
    window.addEventListener('resize', () => Home.rezoom());
    document.addEventListener('visibilitychange', () => { if (!this.on) return; if (document.hidden) this.flush(); else this.awake(true); });
    window.addEventListener('pagehide', () => { if (this.on) this.flush(); });
    // 글꼴이 늦게 오면 글자 폭이 달라져요 → 쪽을 다시 나눠요
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (this.on) { clearTimeout(this._ft); this._ft = setTimeout(() => this.rebuild(), 80); } });
  },

  /* ---------- 열기 · 닫기 ---------- */
  async openLib(it) {
    // 편집 화면에 열려 있는 악보면 저장 안 한 고친 내용까지 그대로 보여요
    if (App.libId === it.id && !App.blank) { LibRecent.touch(it.id); return this.open(docOut(), { id: it.id, name: it.name, live: true }); }
    try { const doc = await Lib.load(it.id); LibRecent.touch(it.id); return await this.open(doc, { id: it.id, name: it.name }); }
    catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + e.message, 4000); }
  },
  openCurrent() {
    if (App.blank) { toast(LG('먼저 악보를 만들거나 여세요', 'Create or open a score first', '先に楽譜を作るか開いてください')); return; }
    return this.open(docOut(), { id: App.libId || null, name: docTitle(), live: true });
  },
  /**
   * PDF 파일을 그대로 넘겨 보기 (내 악보함에 없어도 · 파일 앱 · 카톡 "다른 앱으로 열기" · 윈도우 "연결 프로그램")
   *  쪽은 pdf.js 로 그때그때 그려요 (지금 쪽 · 앞뒤 쪽만) · 필기는 안 돼요 (PDF는 고치지 않아요)
   *  o.from: 'home' · 'lib' · 'pdf'(PDF함) · 'photo'(사진함) · 'edit' (닫으면 돌아갈 곳)
   *  o.parts: PDF함에서 합친 PDF들 [{ title, file }] → 악보집처럼 차례로 이어서 · o.name: 함에 적힌 이름
   */
  async openPdf(file, o = {}) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name || '') && file.type !== 'application/pdf') { toast(LG('PDF 파일만 넘겨 볼 수 있어요', 'Only PDF files can be viewed here', 'PDFファイルだけ表示できます'), 3200); return; }
    if (!window.pdfjsLib) { toast(LG('PDF를 열 수 없어요 (pdf.js)', 'Cannot open PDF (pdf.js)', 'PDFを開けません (pdf.js)'), 3600); return; }
    const seq = ++this._seq;
    toast(LG('PDF를 여는 중…', 'Opening the PDF…', 'PDFを開いています…'), 15000);
    const name = o.name || (file.name || 'PDF').replace(/\.pdf$/i, ''), parts = o.parts && o.parts.length > 1 ? o.parts : [{ title: name, file }];
    let docs = [], vs = [], worker = null; const drop = () => { docs.forEach(d => d.destroy()); if (worker) worker.destroy(); };
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
      if (parts.length > 1) worker = new pdfjsLib.PDFWorker();        // 여러 PDF가 일꾼 하나를 같이 써요 (휴대폰 메모리)
      for (const p of parts) { const d = await pdfjsLib.getDocument(Object.assign({ data: new Uint8Array(await p.file.arrayBuffer()) }, worker ? { worker } : {})).promise; docs.push(d); vs.push((await d.getPage(1)).getViewport({ scale: 1 })); }
    } catch (e) {
      console.error(e); drop();
      if (seq === this._seq) toast(LG('PDF를 열 수 없어요. 파일이 손상됐거나 암호가 걸린 PDF일 수 있어요.', 'Cannot open the PDF. It may be damaged or password-protected.', 'PDFを開けません。破損しているかパスワード付きの可能性があります。'), 5000);
      return;
    }
    if (seq !== this._seq) { drop(); return; }       // 그 사이 다른 걸 열었으면
    const from = o.from || (Home.on ? 'lib' : 'edit');
    if (this.on) this.close(true);
    this._seq = seq;
    stopPlay(); closeEditors(); closePop();
    if (App.ink) Ink.toggle(false);
    const songs = parts.map(p => ({ title: p.title }));
    this.pdf = { docs, drop, parts, file };
    const pages = docs.flatMap((doc, k) => Array.from({ length: doc.numPages }, (_, i) => ({ k, so: songs[k], doc, n: i + 1, p: { index: i, pw: vs[k].width, h: vs[k].height } })));
    Object.assign(this, { songs, pages, built: songs.length, cur: 0, id: null, name, live: false, from, view: { z: 1, x: 0, y: 0 }, undoS: [], redoS: [], ink: false, flip: null, gest: null });
    this.dirty = new Set(); this.ptrs.clear(); this.sheets.clear();
    $('#toast').classList.remove('show');
    this.on = true; document.body.classList.add('vw-on');
    $('#modalRoot').innerHTML = ''; App.onModalClose = null; this.mark();
    this.dom(); this.resize();
    this.awake(true);
    PdfRecent.add(file).catch(e => console.error('최근 PDF를 기억하지 못했어요', e));      // 처음 화면 아랫줄
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    let seen = false; try { seen = !!localStorage.getItem('bflat.vwTip'); localStorage.setItem('bflat.vwTip', '1'); } catch (e) { }
    if (!seen) { const t = $('#vwTip'); t.hidden = false; setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.hidden = true; }, 500); }, 2600); }
  },
  pdfEnd() { const P = this.pdf; this.pdf = null; if (P) try { P.drop(); } catch (e) { } },
  /** PDF 한 쪽 그리기: 다 그린 다음 바꿔 끼워요 (깜빡이지 않게) · px = 그림 가로 픽셀 (휴대폰 메모리를 생각해 1,600만 화소까지) */
  async pdfDraw(s, px) {
    const P = this.pdf; if (!P || !this.box) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    px = Math.round(px || Math.min(2400, this.box.W * dpr));
    const at = this.pages[s.i], ar = at.p.h / at.p.pw;
    px = Math.max(200, Math.min(px, 3600, Math.sqrt(16e6 / ar)));
    if (s.px && s.px >= px * 0.9) return;
    s.px = px;
    try {
      const page = await at.doc.getPage(at.n);
      if (this.pdf !== P || !s.el.isConnected) { s.px = 0; return; }
      const v = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: px / v.width });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      if (this.pdf !== P || !s.el.isConnected || s.px !== px) return;
      const old = $('canvas', s.inn); if (old) old.replaceWith(cv); else s.inn.appendChild(cv);
    } catch (e) { console.error('PDF 쪽을 그리지 못했어요', at.n, e); if (s.px === px) s.px = 0; }
  },
  /** 확대해서 보면 지금 쪽을 더 또렷하게 다시 그려요 */
  pdfSharp() {
    if (!this.pdf) return;
    clearTimeout(this._ps);
    this._ps = setTimeout(() => {
      const s = this.sheets.get(this.cur); if (!s || this.flip) return;
      this.pdfDraw(s, this.box.W * Math.min(3, window.devicePixelRatio || 1) * Math.max(1, this.view.z));
    }, 250);
  },
  async open(doc, o) {
    const seq = ++this._seq;
    stopPlay(); closeEditors(); closePop();
    if (App.ink) Ink.toggle(false);
    this.pdfEnd();
    const songs = isBookDoc(doc) ? doc.songs : [doc];
    if (!o.live) songs.forEach(fixIds);
    else songs.forEach(so => _bookPages.delete(so));
    await this.fonts();
    if (seq !== this._seq) return;           // 그 사이 다른 악보를 눌렀으면
    Object.assign(this, { songs, pages: [], built: 0, cur: 0, id: o.id, name: o.name || '', live: !!o.live, from: Home.on ? 'lib' : 'edit', view: { z: 1, x: 0, y: 0 }, undoS: [], redoS: [], ink: false, flip: null, gest: null });
    this.dirty = new Set(); this.ptrs.clear(); this.sheets.clear();
    $('#toast').classList.remove('show');
    this.on = true; document.body.classList.add('vw-on');
    $('#modalRoot').innerHTML = ''; App.onModalClose = null; this.mark();
    this.dom();
    this.build(); this.resize(); this.buildRest(seq);
    this.awake(true);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    let seen = false; try { seen = !!localStorage.getItem('bflat.vwTip'); localStorage.setItem('bflat.vwTip', '1'); } catch (e) { }
    if (!seen) { const t = $('#vwTip'); t.hidden = false; setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.hidden = true; }, 500); }, 2600); }
  },
  fonts() {
    if (!document.fonts) return Promise.resolve();
    const f = scoreFontFamily(), g = _tw.gen;
    return Promise.race([Promise.all([document.fonts.load(`16px ${f}`, '가'), document.fonts.load(`700 16px ${f}`, '가')]).then(() => new Promise(r => setTimeout(r, _tw.gen === g ? 0 : 30))), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  },
  close(quiet) {
    if (!this.on) return;
    this._seq++;
    if (VInk.cur) VInk.finish();
    VInk.closePop(); VInk.closePicker(); this.closeMenu(); this.endFlip();
    this.flush(); this.awake(false);
    const wrote = this.live && this.wrote; this.wrote = false;
    this.on = false; this.ink = false; document.body.classList.remove('vw-on');
    const el = $('#viewer'); el.hidden = true; el.innerHTML = ''; this.sheets.clear(); this.pages = [];
    this.pdfEnd(); clearTimeout(this._ps);
    $('#modalRoot').innerHTML = '';
    if (wrote && !App.blank) render();       // 고치던 악보에 쓴 필기가 편집 화면에도 바로 보이게
    if (!quiet && Home.on) Promise.resolve(this._saving).then(() => Home.shelf());      // 방금 본 악보가 처음 화면 아랫줄 맨 앞으로
    if (!quiet && this.from === 'lib') libraryDialog(true);
    if (!quiet && Box[this.from]) Box[this.from].open();
  },
  /** 뒤로: 열린 상자 → 필기 → 보기 순서로 닫아요 */
  back() {
    if ($('#inkPick')) return VInk.closePicker();
    if ($('#inkPop')) return VInk.closePop();
    if ($('#vwMenu')) return this.closeMenu();
    if (this.ink && !VInk.mini) return VInk.fold();
    if (this.ink) return this.setInk(false);
    this.close();
  },
  /** 안드로이드 뒤로 가기는 #modalRoot 에 뭔가 있으면 closeModal()을 불러요 → 보기 중에는 빈 표시를 넣어 둬요 (앱이 꺼지지 않게) */
  mark() { if (this.on && !$('#modalRoot').innerHTML) $('#modalRoot').innerHTML = '<i class="vw-mark" hidden></i>'; },
  /** 보는 동안 화면이 꺼지지 않게 */
  async awake(on) {
    try { if (window.AndroidBridge && AndroidBridge.keepAwake) AndroidBridge.keepAwake(!!on); } catch (e) { }
    try {
      if (on && navigator.wakeLock) { const w = await navigator.wakeLock.request('screen'); if (this.on) { if (this._wl) this._wl.release().catch(() => { }); this._wl = w; } else w.release(); }
      else if (!on && this._wl) { this._wl.release(); this._wl = null; }
    } catch (e) { }
  },

  /* ---------- 쪽 만들기 (악보집은 보이는 곡 먼저, 나머지는 뒤에서 차례로) ---------- */
  ready() { return this.built >= this.songs.length; },
  build() {
    if (this.ready()) return false;
    const k = this.built++, so = this.songs[k];
    try { const ps = bookSongPages(so, VW_LOPT); ps.forEach(p => this.pages.push({ k, so, lay: ps._lay, p })); }
    catch (e) { console.error('쪽을 만들지 못했어요', so && so.title, e); }
    return true;
  },
  buildRest(seq) {
    if (!this.on || seq !== this._seq) return;
    if (this.flip) { setTimeout(() => this.buildRest(seq), 60); return; }       // 넘기는 중에는 쉬어요 (끊기지 않게)
    const more = this.build(); if (!this.flip) this.label();
    if (more && !this.ready()) setTimeout(() => this.buildRest(seq), 12); else this.warm();
  },
  rebuild() {
    if (!this.on || this.pdf) return;
    if (VInk.cur) return void setTimeout(() => this.rebuild(), 300);           // 쓰는 중이면 다 쓴 뒤에
    this.endFlip();
    const at = this.pages[this.cur], k = at ? at.k : 0, n = at ? at.p.index : 0;
    this.pages = []; this.built = 0; this.sheets.forEach(s => s.el.remove()); this.sheets.clear();
    while (this.built <= k && this.build());
    const i = this.pages.findIndex(x => x.k === k && x.p.index === n);
    this.cur = i >= 0 ? i : Math.max(0, this.pages.length - 1);
    this.resize(); this.buildRest(this._seq);
  },
  page() { return this.pages[this.cur]; },

  /* ---------- 화면 ---------- */
  dom() {
    const el = $('#viewer'); el.hidden = false; el.classList.remove('inking');
    el.innerHTML = `<div id="vwStage"><div class="vw-zoom"><div class="vw-book">
        <div class="vw-clip"><i class="vw-shade"></i></div>
        <div class="vw-flap" hidden><div class="vw-flap-in"><i class="vw-curl"></i></div></div>
      </div></div></div>
      <div id="vwTop"><button class="vw-b" data-vw="back" aria-label="${LG('뒤로', 'Back', '戻る')}">←</button><span class="vw-title" data-notr></span>
        ${this.pdf ? '' : `<button class="vw-b vw-pen" data-vw="ink">✎ <span>${LG('필기', 'Write', '書き込み')}</span></button>`}<button class="vw-b" data-vw="menu" aria-label="${LG('더 보기', 'More', 'その他')}">⋯</button></div>
      <div id="vwNum" data-notr><button data-vw="prev" aria-label="${LG('이전 쪽', 'Previous page', '前のページ')}">◀</button><span></span><button data-vw="next" aria-label="${LG('다음 쪽', 'Next page', '次のページ')}">▶</button></div>
      <div id="vwTip" hidden><div><b>◀</b>${LG('왼쪽 터치<br>이전 쪽', 'Tap left<br>Previous', '左をタップ<br>前のページ')}</div><div><b>▶</b>${LG('오른쪽 터치<br>다음 쪽', 'Tap right<br>Next', '右をタップ<br>次のページ')}</div></div>
      <div id="vwInk" hidden></div>`;
    const st = $('#vwStage');
    st.addEventListener('pointerdown', e => this.down(e));
    st.addEventListener('pointermove', e => this.move(e));
    st.addEventListener('pointerup', e => this.up(e));
    st.addEventListener('pointercancel', e => this.up(e, true));
    st.addEventListener('contextmenu', e => e.preventDefault());
    st.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) this.zoomAt(this.view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY); else if (this.view.z > 1) { this.view.y -= e.deltaY; this.view.x -= e.deltaX; this.applyView(); } }, { passive: false });
    // iOS: 화면 전체가 확대되거나 끌려가지 않게
    st.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    $('#vwTop').addEventListener('click', e => {
      const b = e.target.closest('[data-vw]'); if (!b) return; b.blur();
      if (b.dataset.vw === 'back') { VInk.closePop(); this.closeMenu(); this.close(); }
      if (b.dataset.vw === 'ink') this.setInk(!this.ink);
      if (b.dataset.vw === 'menu') { if ($('#vwMenu')) this.closeMenu(); else this.menu(); }
    });
    $('#vwNum').addEventListener('click', e => { const b = e.target.closest('[data-vw]'); if (b) { b.blur(); this.go(b.dataset.vw === 'next' ? 1 : -1); } });   // 필기 중에는 여기로 쪽을 넘겨요
    VInk.wire($('#vwInk'));
  },
  /** 화면 크기에 맞춰 한 쪽이 다 보이게 */
  resize() {
    if (!this.on || !this.pages.length) return;
    this.endFlip();
    const st = $('#vwStage'), sw = st.clientWidth, sh = st.clientHeight, p = this.pages[0].p, ar = p.h / (p.pw || L.PW);
    const W = Math.floor(Math.min(sw, sh / ar)), H = Math.floor(W * ar), TOP = 50;
    // 위 단추 자리만큼 남으면 악보를 조금 내려서 단추에 안 가려지게
    const free = sh - H, y = free >= TOP ? Math.max(TOP, free / 2) : free / 2;
    this.box = { W, H, x: Math.round((sw - W) / 2), y: Math.round(Math.min(y, free)), D: Math.ceil(Math.hypot(W, H) * 2), sw, sh };
    const bk = $('.vw-book'); bk.style.cssText = `left:${this.box.x}px;top:${this.box.y}px;width:${W}px;height:${H}px;--vw:${W}px;--vh:${H}px`;
    this.sheets.forEach(s => { this.rest(s); if (this.pdf) this.pdfDraw(s); });     // PDF: 화면이 커졌으면 더 또렷하게
    this.settle(); this.applyView();
    if (this.ink) VInk.placeBox();
  },
  sheet(i) {
    let s = this.sheets.get(i); if (s) return s;
    const { so, lay, p, k } = this.pages[i], pw = p.pw || L.PW, el = document.createElement('div');
    el.className = 'vw-sheet';
    if (this.pdf) {
      el.innerHTML = '<div class="vw-half"><div class="vw-page vw-pdfpg"></div></div>';
      s = { i, k, el, half: el.firstChild, inn: el.firstChild.firstChild, px: 0 };
      this.rest(s); this.sheets.set(i, s); $('.vw-book').insertBefore(el, $('.vw-clip'));
      this.pdfDraw(s);
      return s;
    }
    el.innerHTML = `<div class="vw-half"><div class="vw-page"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(pw)} ${f1(p.h)}" width="100%" height="100%">${p.parts.join('')}${Ink.svg(so, lay, p.index, 'v' + k)}</svg></div></div>`;
    s = { i, k, el, half: el.firstChild, inn: el.firstChild.firstChild };
    this.rest(s); this.sheets.set(i, s); $('.vw-book').insertBefore(el, $('.vw-clip'));
    return s;
  },
  /** 접히지 않은 평평한 상태 */
  rest(s) {
    const { W, H } = this.box;
    s.el.style.transform = ''; s.half.style.cssText = `width:${W}px;height:${H}px`; s.inn.style.cssText = `width:${W}px;height:${H}px`;
  },
  /** 지금 쪽을 맨 위에 · 앞뒤 쪽은 미리 만들어 아래에 깔아 둬요 · 먼 쪽은 버려요 */
  settle() {
    const c = this.cur;
    this.sheet(c);
    this.sheets.forEach((s, i) => { if (Math.abs(i - c) > 1) { s.el.remove(); this.sheets.delete(i); } else s.el.style.zIndex = i === c ? 3 : 0; });
    this.label(); this.warm();
  },
  warm() {
    clearTimeout(this._wt);
    this._wt = setTimeout(() => {
      if (!this.on || this.flip) return;
      [this.cur + 1, this.cur - 1].forEach(i => { if (this.pages[i] && !this.sheets.has(i)) this.sheet(i).el.style.zIndex = 0; });
    }, 30);
  },
  label() {
    const at = this.page(); if (!at) return;
    $('#vwNum span').textContent = `${this.cur + 1} / ${this.pages.length}${this.ready() ? '' : '…'}`;
    $('.vw-title').textContent = this.songs.length > 1 ? `${at.k + 1}. ${at.so.title || ''}` : at.so.title || this.name;
    const r = $('#vwGo'); if (r) { r.max = this.pages.length; r.value = this.cur + 1; $('#vwGoN').textContent = `${this.cur + 1} / ${this.pages.length}`; }
  },

  /* ---------- 넘기기 ---------- */
  next() { return this.go(1); },
  prev() { return this.go(-1); },
  go(d) {
    if (!this.on) return false;
    const to = this.cur + d;
    while (d > 0 && to >= this.pages.length && this.build());
    if (to < 0 || to >= this.pages.length) {
      toast(d > 0 ? LG('마지막 쪽이에요', 'Last page', '最後のページです') : LG('첫 쪽이에요', 'First page', '最初のページです'), 1100);
      return false;
    }
    this.show(to); return true;
  },
  /** i 쪽으로 (넘기는 중이면 그 넘김은 바로 끝내고 이어서 — 빨리 여러 번 눌러도 빠뜨리지 않아요) */
  show(i) {
    if (VInk.cur) VInk.finish();
    const quick = !!this.flip; this.endFlip();
    const from = this.cur, fwd = i > from; if (i === from) return;
    if (this.view.z > 1) { this.view.y = 1e6; this.applyView(); }      // 확대해서 보는 중이면 새 쪽은 위에서부터
    const a = this.sheet(from), b = this.sheet(i);
    this.cur = i; this.label();
    const ms = VW_FX[this.fx] * (quick ? 0.6 : 1);
    if (!ms || document.hidden) return this.settle();
    const top = fwd ? a : b, low = fwd ? b : a;
    this.sheets.forEach(s => { s.el.style.zIndex = s === top ? 3 : s === low ? 1 : 0; });
    const F = this.flip = { top, low, fwd, t0: 0, ms, book: this.fx === 'book' };
    this.prep(F); this.pose(F, fwd ? 0 : 1);
    const step = t => {
      if (this.flip !== F) return;
      if (!F.t0) F.t0 = t;
      const u = Math.min(1, (t - F.t0) / ms), q = F.book ? this.ease(u) : this.easeFilm(u);
      this.pose(F, fwd ? q : 1 - q);
      if (u < 1) F.raf = requestAnimationFrame(step); else this.endFlip();
    };
    F.raf = requestAnimationFrame(step);
    F.tm = setTimeout(() => { if (this.flip === F) this.endFlip(); }, ms + 500);   // 화면이 멈춰 있어도 끝은 나게
  },
  /** 손끝으로 들어 올려 → 넘어가고 → 가볍게 내려앉는 빠르기 */
  ease(u) { return 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.85)); },
  /** 필름: 바로 움직이기 시작해서 → 끝에서 부드럽게 멈춰요 = cubic-bezier(.25,.8,.25,1) */
  easeFilm(u) {
    let a = 0, b = 1, s = u;
    for (let i = 0; i < 16; i++) { const r = 1 - s, x = 0.75 * r * s + s * s * s; if (x < u) a = s; else b = s; s = (a + b) / 2; }   // x(s) = 3·.25·r²s + 3·.25·r·s² + s³ = .75·r·s + s³
    return u >= 1 ? 1 : 2.4 * (1 - s) * (1 - s) * s + 3 * (1 - s) * s * s + s * s * s;
  },
  prep(F) {
    const { D } = this.box;
    $('#viewer').classList.add('flipping'); $('#viewer').classList.toggle('film', !F.book);
    if (!F.book) return;
    F.flap = $('.vw-flap'); F.flapIn = $('.vw-flap-in'); F.curl = $('.vw-curl'); F.shade = $('.vw-shade');
    F.flap.hidden = false; F.flap.style.width = F.flap.style.height = D + 'px';
    F.curl.style.height = F.shade.style.height = D + 'px';
  },
  /**
   * 넘김의 한 순간 (q: 0 = 안 넘김 · 1 = 다 넘김)
   * 접히는 선은 아래 모서리에서 시작해 왼쪽(책등)으로 가면서 점점 똑바로 서요.
   *  - 선 왼쪽 = 아직 안 넘어간 종이 (선까지만 잘라서)  - 선 오른쪽 = 선에 대고 뒤집힌 종이 뒷면  - 그 아래 = 다음 쪽 + 그림자
   */
  pose(F, q) {
    const { W, H, D } = this.box;
    if (!F.book) {   // 밀기: 필름처럼 두 쪽이 딱 붙어서 같이 (악보 자리 밖으로는 안 나가게 css .film 이 잘라요)
      F.top.el.style.transform = `translateX(${-q * 100}%)`; F.low.el.style.transform = `translateX(${(1 - q) * 100}%)`; return;
    }
    const th = 0.36 * Math.pow(1 - q, 1.3), x = W * (1 - q), lift = W - x;
    const P = `translate(${x}px,${H}px) rotate(${th}rad)`, iP = `rotate(${-th}rad) translate(${-x}px,${-H}px)`;
    // 남은 종이: 악보는 움직이지 않고 접힌 선까지만 보이게 잘라요 (넘기는 동안에도 오선이 또렷하게)
    const tx = x + H * Math.tan(th);          // 접힌 선이 위 끝과 만나는 곳
    F.top.half.style.clipPath = tx <= W ? `polygon(0 0,${f1(tx)}px 0,${f1(x)}px ${H}px,0 ${H}px)` : `polygon(0 0,${W}px 0,${W}px ${f1(H - (W - x) / Math.tan(th))}px,${f1(x)}px ${H}px,0 ${H}px)`;
    F.flap.style.transform = `${P} scale(-1,1) translate(0,${-D / 2}px)`;
    F.flapIn.style.transform = `translate(0,${D / 2}px) ${iP}`;
    F.flap.style.opacity = q > 0.84 ? Math.max(0, (1 - q) / 0.16) : 1;
    const cw = Math.max(8, Math.min(lift, W * 0.5)), sw = Math.max(4, Math.min(W * 0.16, lift * 0.6));
    F.curl.style.transform = `${P} translate(0,${-D / 2}px) scaleX(${cw / 100})`;
    F.shade.style.transform = `${P} translate(0,${-D / 2}px) scaleX(${sw / 100})`;
    F.shade.style.opacity = Math.min(1, (1 - q) * 4);
  },
  endFlip() {
    const F = this.flip; if (!F) return;
    this.flip = null; cancelAnimationFrame(F.raf); clearTimeout(F.tm);
    $('#viewer').classList.remove('flipping', 'film');
    $('.vw-flap').hidden = true;
    [F.top, F.low].forEach(s => this.rest(s));
    this.settle();
  },

  /* ---------- 손가락 · 펜 · 마우스 ---------- */
  down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.closeMenu();
    const touch = e.pointerType === 'touch';
    if (touch && e.isPrimary) this.ptrs.forEach((p, id) => { if (p.touch) this.ptrs.delete(id); });   // 뗌 신호를 놓친 손가락이 남아 있으면 정리
    if (touch && this.ink && (VInk.penDown || Date.now() - VInk.penUp < 500)) return;                // 펜으로 쓰는 중 손바닥 닿음 = 무시
    if (this.ink) VInk.fold();                                                                        // 펼친 채로 악보에 쓰기 시작하면 접혀요
    if (!this.ptrs.size) this.gest = null;
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, touch });
    try { $('#vwStage').setPointerCapture(e.pointerId); } catch (_) { }
    if (this.ptrs.size === 2) {                                   // 두 손가락 = 확대·축소 + 옮기기
      if (VInk.cur) VInk.cancel();
      const { c, d } = this.two();
      this.gest = { k: 'pinch', c, d, v: Object.assign({}, this.view) }; return;
    }
    if (this.ptrs.size > 2) return;
    if (this.ink) { this.endFlip(); const s = this.sheets.get(this.cur), r = s.inn.getBoundingClientRect(), at = this.page(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) VInk.begin(e, s.inn, at.p.index, r.width / (at.p.pw || L.PW)); this.gest = { k: 'ink' }; return; }
    this.gest = { k: 'tap', id: e.pointerId, x: e.clientX, y: e.clientY, v: Object.assign({}, this.view), moved: false };
  },
  two() { const a = [...this.ptrs.values()].slice(0, 2); return { c: { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }, d: Math.max(1, Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y)) }; },
  move(e) {
    const p = this.ptrs.get(e.pointerId), g = this.gest; if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (!g) return;
    if (g.k === 'ink') return VInk.strokeMove(e);
    if (g.k === 'pinch') {
      if (this.ptrs.size < 2) return;
      this.endFlip();
      const { c, d } = this.two(), z = this.clampZ(g.v.z * d / g.d), r = $('#vwStage').getBoundingClientRect();
      const fx = (g.c.x - r.left - g.v.x) / g.v.z, fy = (g.c.y - r.top - g.v.y) / g.v.z;
      this.view = { z, x: c.x - r.left - fx * z, y: c.y - r.top - fy * z }; this.applyView(); return;
    }
    if (g.k === 'tap') {
      if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 12) g.moved = true;
      if (g.moved && g.v.z > 1) { this.view.x = g.v.x + e.clientX - g.x; this.view.y = g.v.y + e.clientY - g.y; this.applyView(); }
    }
  },
  up(e, cancelled) {
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.delete(e.pointerId);
    const g = this.gest;
    if (g && g.k === 'ink') { VInk.strokeUp(e, cancelled); if (!this.ptrs.size) this.gest = null; return; }
    if (this.ptrs.size) return;               // 두 손가락 중 하나만 뗐으면 아직 (남은 손가락으로 넘어가지 않게)
    this.gest = null;
    if (!g || cancelled || g.k !== 'tap') { if (g && g.k === 'pinch' && this.view.z < 1.04) this.zoomReset(); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (g.moved) { if (g.v.z <= 1 && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) this.go(dx < 0 ? 1 : -1); return; }
    const r = $('#vwStage').getBoundingClientRect();
    this.go(e.clientX >= r.left + r.width / 2 ? 1 : -1);          // 화면 한가운데 기준 · 어디를 눌러도
  },
  clampZ(z) { return Math.max(1, Math.min(5, z)); },
  applyView() {
    const v = this.view, b = this.box, z = v.z;
    const lim = (o, size, off, stage) => { const s = size * z; if (s <= stage) return (stage - s) / 2 - off * z; return Math.max(stage - s - off * z, Math.min(-off * z, o)); };
    if (z <= 1) { v.z = 1; v.x = v.y = 0; } else { v.x = lim(v.x, b.W, b.x, b.sw); v.y = lim(v.y, b.H, b.y, b.sh); }
    $('.vw-zoom').style.transform = v.z === 1 ? '' : `translate(${v.x}px,${v.y}px) scale(${v.z})`;
    $('#viewer').classList.toggle('zoomed', v.z > 1);
    const l = $('#vwZ'); if (l) l.textContent = Math.round(v.z * 100) + '%';
    if (this.pdf && v.z > 1) this.pdfSharp();
  },
  zoomAt(z, cx, cy) {
    const r = $('#vwStage').getBoundingClientRect(), v = this.view; z = this.clampZ(z);
    const x = (cx === undefined ? r.width / 2 : cx - r.left), y = (cy === undefined ? r.height / 2 : cy - r.top);
    this.view = { z, x: x - (x - v.x) / v.z * z, y: y - (y - v.y) / v.z * z }; this.applyView();
  },
  zoomReset() { this.view = { z: 1, x: 0, y: 0 }; this.applyView(); },

  /* ---------- 키보드 · 페달 ---------- */
  key(e) {
    if (!this.on) return;
    const md = $('#modalRoot .modal');
    if (md) { if (md.classList.contains('pedal-modal')) Pedal.test(e, md); return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    e.stopPropagation();
    const ctrl = e.ctrlKey || e.metaKey, lk = (e.key || '').toLowerCase();
    if (ctrl) {
      if (lk === 'z' || lk === 'y') { e.preventDefault(); return lk === 'y' || e.shiftKey ? this.redo() : this.undo(); }
      if (lk === '=' || lk === '+') { e.preventDefault(); return this.zoomAt(this.view.z * 1.2); }
      if (lk === '-') { e.preventDefault(); return this.zoomAt(this.view.z / 1.2); }
      if (['s', 'p', 'o'].includes(lk)) e.preventDefault();
      return;
    }
    const d = Pedal.dir(e);
    if (d) { e.preventDefault(); if (!Pedal.bounce(e)) this.go(d); return; }     // 필기 중에도 페달로는 넘어가요
    if (e.key === 'Escape') { e.preventDefault(); return this.back(); }
    if (e.key === 'Home') { e.preventDefault(); return this.show(0); }
    if (e.key === 'End') { e.preventDefault(); while (this.build()); return this.show(this.pages.length - 1); }
  },

  /* ---------- ⋯ 메뉴 ---------- */
  closeMenu() { const m = $('#vwMenu'); if (m) m.remove(); },
  menu() {
    VInk.closePop(); if (this.ink) VInk.fold();
    const m = document.createElement('div'); m.id = 'vwMenu';
    const fx = [['slide', LG('밀기', 'Slide', 'スライド')], ['book', LG('책 넘김', 'Book', '本めくり')], ['none', LG('바로', 'Instant', 'すぐ')]];
    m.innerHTML = `<div class="vm-row"><span>${LG('쪽', 'Page', 'ページ')}</span><input type="range" id="vwGo" min="1" max="${this.pages.length}" value="${this.cur + 1}"><output id="vwGoN" data-notr>${this.cur + 1} / ${this.pages.length}</output></div>
      ${this.songs.length > 1 ? `<div class="vm-songs">${this.songs.map((s, k) => `<button data-song="${k}" class="${this.page().k === k ? 'on' : ''}" data-notr>${k + 1}. ${esc(s.title || LG('제목 없음', 'Untitled', '無題'))}</button>`).join('')}</div>` : ''}
      <div class="vm-row"><span>${LG('넘김', 'Turn', 'めくり')}</span><div class="vm-seg">${fx.map(([k, t]) => `<button data-fx="${k}" class="${this.fx === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="vm-row"><span>${LG('확대', 'Zoom', '拡大')}</span><div class="vm-seg"><button data-z="-">−</button><button data-z="1" id="vwZ">${Math.round(this.view.z * 100)}%</button><button data-z="+">＋</button></div></div>
      <button class="vm-item" data-vm="pedal">${LG('블루투스 페달 연결 · 시험', 'Bluetooth pedal', 'Bluetoothペダル')}</button>
      ${this.pdf && !this.pdf.file._box ? `<button class="vm-item" data-vm="keep">＋ ${LG(`${this.box4().T.box}에 저장`, `Save to ${this.box4().T.box}`, `${this.box4().T.box}に保存`)}</button>` : ''}
      ${this.pdf ? `<button class="vm-item" data-vm="pdfsrc">${LG('원본 창에서 열기 (계이름 넣기 · 자동 인식)', 'Open beside the editor (solfège · recognition)', '原本ウィンドウで開く (階名 · 自動認識)')}</button>`
        : `<button class="vm-item" data-vm="edit">${LG('이 악보 고치기 (편집 화면)', 'Edit this score', 'この楽譜を編集')}</button>`}`;
    $('#viewer').appendChild(m);
    $('#vwGo', m).addEventListener('input', e => { const i = +e.target.value - 1; this.endFlip(); if (VInk.cur) VInk.finish(); this.cur = i; this.settle(); });
    m.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; b.blur();
      if (b.dataset.song) { const k = +b.dataset.song; while (this.built <= k && this.build()); const i = this.pages.findIndex(x => x.k === k); this.closeMenu(); if (i >= 0) this.show(i); return; }
      if (b.dataset.fx) { this.fx = b.dataset.fx; try { localStorage.setItem('bflat.vwFx2', this.fx); } catch (_) { } $$('[data-fx]', m).forEach(x => x.classList.toggle('on', x === b)); return; }
      if (b.dataset.z) return b.dataset.z === '1' ? this.zoomReset() : this.zoomAt(this.view.z * (b.dataset.z === '+' ? 1.25 : 0.8));
      if (b.dataset.vm === 'pedal') { this.closeMenu(); return Pedal.dialog(); }
      if (b.dataset.vm === 'edit') return this.edit();
      if (b.dataset.vm === 'pdfsrc') { const f = this.pdf && this.pdf.parts[this.page().k].file; this.close(true); if (f) showSource(f); }
      if (b.dataset.vm === 'keep') return this.keep();
    });
  },
  /** 지금 보는 파일이 들어갈 함 */
  box4() { const rc = this.pdf && this.pdf.file._rc; return rc && rc.kind === 'photo' ? Box.photo : Box.pdf; },
  /** 밖에서 연 PDF · 사진을 PDF함 · 사진함에 (다음부터 파일을 찾지 않게) */
  async keep() {
    const P = this.pdf, bx = this.box4(); this.closeMenu(); if (!P || P.keeping) return; P.keeping = true;
    let r; try { r = await bx.keep(P.file); } catch (e) { console.error(e); r = { error: 'err' }; }
    P.keeping = false;
    if (r.error) { toast(`${P.file.name} — ${bx.why(r.error)}`, 4500); return; }
    P.file._box = { kind: bx.kind, id: r.id, name: r.name, rev: r.rev, first: P.file }; bx.last = r.id;
    // 최근 줄에는 이제 함에 든 것으로 (파일로 기억해 둔 것은 지워요 → 함에서 지우면 최근 줄에서도 빠지게)
    const was = (P.file._rc || {}).id; PdfRecent.add(P.file).then(() => was && PdfRecent.tx('readwrite', st => { st.delete(was); })).catch(e => console.error(e));
    toast(LG(`${bx.T.box}에 저장했어요 — ${r.name}`, `Saved to ${bx.T.box} — ${r.name}`, `${bx.T.box}に保存しました — ${r.name}`), 3200);
  },
  async edit() {
    const id = this.id, live = this.live, name = this.name;
    await this.flush(); this.close(true);
    if (live) { Home.hide(); render(); return; }
    try {
      const s = docIn(await Lib.load(id));
      if (!App.blank) History.push(App.s);
      App.s = s; App.sel = []; App.selMeasures = []; App.playStart = { m: 0, t: 0 }; App.verse = 0; App.fileHandle = null; App.nativePath = null; App.libId = id;
      LibRecent.touch(id); leavePdfOnly(); Home.hide(); if (App.blank) leaveBlank();
      if (Native()) Native().set_title(docTitle() || name);
      buildSubbar(); changed();
    } catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + e.message, 4000); if (App.blank) Home.show(); }
  },

  /* ---------- 필기 ---------- */
  setInk(on) {
    if (this.pdf) return;                    // PDF 넘겨 보기에는 필기가 없어요
    if (VInk.cur) VInk.finish();
    this.ink = !!on; this.closeMenu();
    if (on && !Ink.cfg.show) { Ink.cfg.show = true; Ink.save(); VInk.paint(); }
    if (!on) { VInk.closePop(); VInk.closePicker(); this.flush(); }
    $('#viewer').classList.toggle('inking', this.ink);
    $('.vw-pen').classList.toggle('on', this.ink);
    $('.vw-pen span').textContent = this.ink ? LG('필기 끝', 'Done', '終了') : LG('필기', 'Write', '書き込み');
    VInk.mini = true; VInk.buildBar();
  },
  step(from, to) {
    const x = from.pop(); if (!x) return;
    if (VInk.cur) VInk.cancel();
    const so = this.songs[x.k]; to.push({ k: x.k, ink: (so.ink || []).slice() });
    so.ink = x.ink; VInk.paint(); this.touch(x.k); VInk.buildBar();
  },
  undo() { this.step(this.undoS, this.redoS); },
  redo() { this.step(this.redoS, this.undoS); },
  /** 필기가 바뀜 → 잠깐 뒤 저장 */
  touch(k) {
    this.dirty.add(k); this.wrote = true;
    if (this.live) changed(true);
    clearTimeout(this._st); this._st = setTimeout(() => this.flush(), 1200);
  },
  /** 내 악보함의 그 악보에 필기만 바꿔 넣어요 (음표·가사는 저장된 그대로 — 그 사이 다른 기기에서 고친 것도 안 잃게) */
  flush() {
    clearTimeout(this._st);
    const ks = [...this.dirty], id = this.id, songs = this.songs;
    if (!ks.length || !id) return this._saving || Promise.resolve();
    this.dirty.clear();
    const inks = ks.map(k => ({ k, title: songs[k].title, ink: (songs[k].ink || []).slice() }));
    const job = async () => {
      try {
        const raw = await Lib.load(id), arr = isBookDoc(raw) ? raw.songs : [raw];
        inks.forEach(x => { const t = arr.length === songs.length ? arr[x.k] : arr.find(s => s.title === x.title); if (t) t.ink = x.ink; });
        const r = await Lib.save(raw, id);
        if (!r || r.error) throw new Error(r && r.error === 'full' ? LG('내 악보함이 꽉 찼어요', 'My scores is full', 'マイ楽譜がいっぱいです') : LG('저장 오류', 'save error', '保存エラー'));
      } catch (e) {
        console.error(e); if (this.songs === songs) ks.forEach(k => this.dirty.add(k));      // 다음 저장 때 다시
        toast(LG('필기를 저장하지 못했어요: ', 'Could not save handwriting: ', '書き込みを保存できませんでした: ') + e.message, 4000);
      }
    };
    return this._saving = (this._saving || Promise.resolve()).then(job);
  }
};

/* ---------- 악보함 악보를 이 기기에서 마지막으로 연 때 (처음 화면 아랫줄 차례) ---------- */
const LibRecent = {
  map() { try { const m = JSON.parse(localStorage.getItem('bflat.opened') || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } },
  touch(id) {
    if (!id) return;
    const m = this.map(); m[id] = Date.now();
    Object.keys(m).sort((a, b) => m[b] - m[a]).slice(60).forEach(k => delete m[k]);
    try { localStorage.setItem('bflat.opened', JSON.stringify(m)); } catch (e) { }
  }
};

/* ---------- 최근에 연 파일: PDF · 사진 · 악보 파일(.bflat · MusicXML) (처음 화면 아랫줄) ----------
 * 이 기기에만 (웹 저장공간 bflat-pdfs) · 파일 그대로 + 첫 쪽 작은 그림 · 최근 6개까지
 * kind: 'pdf' · 'photo' (사진을 모아 만든 PDF) · 'score' (악보 파일) · 옛 기록에는 kind 가 없어요 = PDF
 * 파일에 붙인 이름표 file._rc = { kind, id, label } → 원본 창 ↔ 넘겨 보기로 옮겨 다녀도 사진은 사진으로 남아요 */
const PdfRecent = {
  MAX: 6, _db: null,
  db() {
    return this._db || (this._db = new Promise((res, rej) => { const r = indexedDB.open('bflat-pdfs', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  },
  async tx(mode, fn) { const db = await this.db(); return new Promise((res, rej) => { const t = db.transaction('items', mode), r = fn(t.objectStore('items')); t.oncomplete = () => res(r && 'result' in r ? r.result : undefined); t.onerror = () => rej(t.error); }); },
  async list() { return ((await this.tx('readonly', st => st.getAll())) || []).sort((a, b) => b.t - a.t); },
  async put(x) {
    await this.tx('readwrite', st => st.put(x));
    const all = await this.list();
    if (all.length > this.MAX) await this.tx('readwrite', st => all.slice(this.MAX).forEach(y => st.delete(y.id)));
    if (Home.on && !Viewer.on) Home.shelf();
  },
  /** 사진으로 만든 PDF에 이름표 붙이기: 이름 = 사진 파일 이름 ("악보.jpg 외 2장") · id = 고른 사진들 (같은 사진을 또 열면 한 장만) · raw = 다듬지 않은 사진 (작은 그림에서 종이를 찾을 때) */
  photo(pdf, files, raw) { pdf._raw = raw; pdf._rc = { kind: 'photo', id: 'photo|' + files.map(f => `${f.name}|${f.size}`).join('|'), label: srcLabel(files) }; return pdf; },
  /** 첫 쪽 작은 그림 (가로 360) · 사진은 악보 종이만 남겨서 (책상 같은 바탕이 안 보이게 → PDF · 프로그램 악보와 같은 종이로) */
  async firstPage(file, kind) {
    let doc = null;
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
      doc = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pg = await doc.getPage(1), v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: (kind === 'photo' ? 1400 : 360) / v.width });
      let cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: ctx, viewport: vp, intent: 'print' }).promise;   // print = 화면 새로 그리기(rAF)를 기다리지 않아요 → 창이 가려져 있어도 그려져요
      if (kind === 'photo') {
        try { const b = paperOnly(cv, 720); this._found = b._found; cv = paperThumb(b); } catch (e) { console.error('사진에서 종이를 못 찾았어요', e); }
      }
      return cv.toDataURL('image/jpeg', .82);
    } catch (e) { console.error('PDF 첫 쪽 그림을 만들지 못했어요', e); return ''; }
    finally { if (doc) try { doc.destroy(); } catch (e) { } }
  },
  /** 연 PDF(사진) 기억 · 첫 쪽 그림은 따로 연 문서로 (넘겨 보기를 바로 닫아도 끊기지 않게) · fresh = 내용이 바뀌었으니 그림도 새로 */
  async add(file, fresh) {
    if (file && file._box) return this.addBox(file);
    if (!file || !file.size || file.size > 80e6) return;
    const t = Date.now(), rc = file._rc || {}, name = rc.label || (file.name || 'PDF').replace(/\.pdf$/i, ''), id = rc.id || name + '|' + file.size;
    file._rc = { kind: rc.kind || 'pdf', id, label: name };
    const was = await this.tx('readonly', st => st.get(id)), old = !fresh && was && was.size === file.size ? was : null;
    const thumb = old && old.thumb || await this.firstPage(file._raw || file, rc.kind);
    const blob = old && old.blob || new Blob([await file.arrayBuffer()], { type: 'application/pdf' });
    await this.put({ id, kind: rc.kind || 'pdf', name, file: file.name || 'PDF.pdf', size: file.size, t, thumb, blob });
  },
  /** PDF함 · 사진함에서 연 것: 내용은 함에 있으니 어느 것인지와 첫 쪽 그림만 */
  async addBox(file) {
    const b = file._box, t = Date.now(), id = `box|${b.kind}|${b.id}`, was = await this.tx('readonly', st => st.get(id));
    const thumb = was && was.rev === b.rev && was.thumb || await this.firstPage(b.first._raw || b.first, b.kind);
    await this.put({ id, kind: b.kind, box: b.id, rev: b.rev, name: b.name, t, thumb });
  },
  drop(kind, id) { return this.tx('readwrite', st => { st.delete(`box|${kind}|${id}`); }).catch(e => console.error(e)); },
  /** 연(저장한) 악보 파일 기억 · path = PC 프로그램에서 연 자리 (다시 열 때 그 파일을 새로 읽어요) */
  async addScore(file, path, title) {
    if (!file || !file.size || file.size > 80e6) return;
    const rc = file._rc || {};
    await this.put({ id: rc.id || 'score|' + (path || file.name), kind: 'score', name: file.name.replace(/\.(bflat|json|musicxml|mxl|xml)$/i, ''), title: title || '', file: file.name, path: path || '', size: file.size, t: Date.now(), thumb: '', blob: new Blob([await file.arrayBuffer()]) });
  },
  /** 기억한 것 → 파일 (이름표도 다시) */
  fileOf(p) {
    const f = new File([p.blob], p.file || p.name + '.pdf', p.kind === 'score' ? {} : { type: 'application/pdf' });
    f._rc = { kind: p.kind || 'pdf', id: p.id, label: p.name }; return f;
  },
  async open(p) {
    if (p && p.box) return Box[p.kind].view(p.box, 'home');
    if (!p || !p.blob) return;
    if (p.kind !== 'score') return Viewer.openPdf(this.fileOf(p), { from: 'home' });
    // 악보 파일: PC는 그 자리의 파일을 새로 읽어서 (다른 곳에서 고친 것까지) · 옮겼거나 지웠으면 · 휴대폰이면 기억해 둔 내용으로
    const api = Native(); let r = null;
    if (p.path && api && api.read_score) try { r = await api.read_score(p.path); } catch (e) { console.error(e); }
    return r ? openFile(b64ToFile(r), r.path) : openFile(this.fileOf(p));
  }
};

/* ---------- 밖에서 연 파일: 윈도우 "연결 프로그램" · 휴대폰 파일 앱 · 카톡 "다른 앱으로 열기"/공유 ----------
 * PDF = 바로 넘겨 보기 · 악보 파일(.bflat · MusicXML …) = 편집 화면
 * 로그인 화면이 끝나기 전에 오면 기다렸다가 열어요 */
const OpenQ = { ready: false, q: [] };
async function openExternal(file, path) {
  if (!OpenQ.ready) { OpenQ.q.push([file, path]); return; }
  try { file = await withProperName(file); } catch (e) { }
  if (/\.pdf$/i.test(file.name || '')) {
    if (!Viewer.on && App.blank && !Home.on && !App.pdfOnly) Home.show();
    return Viewer.openPdf(file, { from: Viewer.on ? Viewer.from : Home.on ? 'home' : 'edit' });
  }
  if (Viewer.on) Viewer.close(true);
  return openFile(file, path);
}
/** PC 프로그램: 켤 때 받은 파일 · 이미 켜져 있을 때 또 연 파일 (main.py take_open) */
async function pullNativeOpen() {
  const api = Native(); if (!OpenQ.ready || !api || !api.take_open) return;
  let r = null; try { r = await api.take_open(); } catch (e) { console.error(e); }
  if (!r) return;
  if (r.error) { toast(LG('파일을 열 수 없어요: ', 'Cannot open the file: ', 'ファイルを開けません: ') + (r.name || '') + ' (' + r.error + ')', 5000); return; }
  await openExternal(b64ToFile(r), r.path);
  pullNativeOpen();
}
function openReady() {
  OpenQ.ready = true;
  OpenQ.q.splice(0).forEach(([f, p]) => openExternal(f, p));
  pullNativeOpen();
}
window.__bflatOpenPending = () => pullNativeOpen();
/** 안드로이드 앱: 받은 파일을 앱 안 주소로 넘겨 줘요 (https://bflat.app/__open/…) */
window.__bflatOpenUrl = async (url, name) => {
  try {
    const b = await (await fetch(url, { cache: 'no-store' })).blob();
    if (!b.size) throw new Error('empty');
    openExternal(new File([b], name || 'score.pdf', { type: b.type || '' }));
  } catch (e) { console.error(e); toast(LG('받은 파일을 열 수 없어요', 'Cannot open the received file', '受け取ったファイルを開けません'), 4000); }
};

/* ---------- 필기 (ink.js 의 펜·획·지우개를 그대로 쓰고, 쓰는 곳과 막대만 바꿔요) ---------- */
const VInk = Object.assign(Object.create(Ink), {
  cur: null, pan: null, penDown: false, penUp: 0, raf: 0, mini: true,
  score() { return Viewer.page().so; },
  layNow() { return Viewer.page().lay; },
  before() { const k = Viewer.page().k; Viewer.undoS.push({ k, ink: (this.score().ink || []).slice() }); if (Viewer.undoS.length > 200) Viewer.undoS.shift(); Viewer.redoS = []; if (Viewer.live && this.score() === App.s) History.push(App.s); },
  after() { Viewer.touch(Viewer.page().k); this.buildBar(); },
  clearAll() {
    const s = this.score(); if (!s.ink || !s.ink.length) { toast(LG('지울 손글씨가 없어요', 'No handwriting to clear', '消す手書きがありません')); return; }
    this.before(); s.ink = []; this.paint(); this.after();
    toast(LG('이 곡 손글씨를 모두 지웠어요 · ↶ 로 살릴 수 있어요', 'Cleared · ↶ brings it back', 'この曲の手書きを消しました · ↶ で復元'));
  },
  paint() { Viewer.sheets.forEach(s => { const at = Viewer.pages[s.i], g = $('g.ink', s.el); if (g) g.innerHTML = this.inner(at.so, at.lay, at.p.index, g.dataset.ifid); }); },

  /* ----- 필기 동그라미: 평소에는 작은 동그라미 하나 · 톡 = 펼치기 · 끌기 = 옮기기 (가까운 옆 가장자리에 붙고 자리를 기억해요) ----- */
  pos: null, drag: null,
  loadPos() { let p = null; try { p = JSON.parse(localStorage.getItem('bflat.vwInk') || 'null'); } catch (e) { } this.pos = p && (p.s === 'l' || p.s === 'r') && p.t >= 0 && p.t <= 1 ? { s: p.s, t: +p.t } : { s: 'r', t: null }; },
  savePos() { try { localStorage.setItem('bflat.vwInk', JSON.stringify(this.pos)); } catch (e) { } },
  fold() { if (!this.mini) { this.mini = true; this.buildBar(); } },
  /** 동그라미 안 그림 = 그 펜으로 실제로 그은 선 (악보와 같은 획 그리기 · 지금 색) */
  mark(k, w) {
    if (k === 'eraser') return `<span class="vi-er">${this.eraserIcon()}</span>`;
    const pn = this.cfg.pens[k], sv = (g, vb) => `<svg class="vi-mark" width="${w}" height="${Math.round(w * .77)}" viewBox="${vb || '0 0 52 40'}" aria-hidden="true">${g}</svg>`;
    if (k === 'staff') return sv(`<g fill="none" stroke="${esc(pn.color)}" stroke-width="1.5" stroke-linecap="round">${[8, 14, 20, 26, 32].map((y, i) => `<path d="M5 ${y} Q26 ${y + 1.4 - i * .5} 47 ${y + .5}"/>`).join('')}</g>`);
    const pts = [], B = (a, b, c, d, u) => a * (1 - u) ** 3 + 3 * b * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + d * u ** 3;
    if (k === 'high') pts.push(6, 20, 55, 26, 20, 55, 46, 20, 55);
    else for (let i = 0; i <= 24; i++) {
      const s = i <= 12 ? [8, 16, 25, 25, 27, 8, 9, 20] : [25, 25, 36, 44, 20, 31, 31, 12], u = i <= 12 ? i / 12 : (i - 12) / 12;
      pts.push(B(s[0], s[1], s[2], s[3], u), B(s[4], s[5], s[6], s[7], u), k === 'brush' ? 35 + 60 * Math.sin(i / 24 * Math.PI) : 55);
    }
    const st = { t: k, c: esc(pn.color), w: { pen: 2.4, fountain: 5, pencil: 4.8, high: 15, brush: 9, marker: 8 }[k], a: Math.max(.5, pn.alpha / 100), p: pts }, id = 'vim_' + k + w;
    return sv((k === 'pencil' ? this.grainDefs(id) : '') + this.strokeSvg(st, 0, 0, id));
  },
  buildBar() {
    const bar = $('#vwInk'); if (!bar) return;
    bar.hidden = !Viewer.ink; $('#viewer').classList.toggle('vi-opened', Viewer.ink && !this.mini);
    if (!Viewer.ink) { bar.innerHTML = ''; return; }
    // 동그라미는 한 번만 만들고 안의 그림만 바꿔요 (끄는 중에 없어지면 손가락을 놓쳐요)
    if (!$('.vi-ball', bar)) bar.innerHTML = '<div class="vi-fan"></div><div class="vi-card"></div><button class="vi-ball"></button>';
    const cf = this.cfg, tool = cf.tool, er = tool === 'eraser', pn = er ? null : this.pen(), T = (a, b, c) => esc(LG(a, b, c)), ball = $('.vi-ball', bar);
    ball.classList.toggle('x', !this.mini);
    ball.setAttribute('aria-label', this.mini ? LG('필기 도구 펼치기 · 끌면 옮겨져요', 'Open pen tools · drag to move', 'ペンを開く · ドラッグで移動') : LG('접기', 'Close', '閉じる'));
    const ic = d => `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    ball.innerHTML = this.mini ? this.mark(tool, 48) : ic('<path d="M6 6l12 12M18 6L6 18"/>');
    const fan = $('.vi-fan', bar), card = $('.vi-card', bar);
    fan.hidden = card.hidden = this.mini;
    if (this.mini) { fan.innerHTML = card.innerHTML = ''; return this.placeBox(); }
    const near = pn ? INK_QUICK_SIZES.reduce((a, b) => Math.abs(b - pn.size) < Math.abs(a - pn.size) ? b : a) : 0;
    fan.innerHTML = INK_PENS.map(p => p[0]).concat('eraser').map(k => `<button class="vi-pen${tool === k ? ' on' : ''}" data-ink-tool="${k}" aria-label="${esc(this.penName(k))}">${this.mark(k, 40)}<span class="vi-nm">${esc(this.penName(k))}</span></button>`).join('');
    card.innerHTML = `<div class="vi-row">${cf.recent.map(c => `<button class="vi-dot${pn && pn.color.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-ink-color="${esc(c)}" style="--c:${esc(c)}" aria-label="${esc(c)}"><i></i></button>`).join('')}
        <button class="vi-b" data-ink="pick" aria-label="${T('색 추가 (팔레트)', 'Add a color', '色を追加')}">${this.paletteIcon()}</button>
        <button class="vi-b${tool === 'staff' ? ' on' : ''}" data-ink-tool="staff" aria-label="${esc(this.penName('staff'))}">${this.staffIcon()}</button></div>
      <div class="vi-row">${er ? [1, 2, 3].map(z => `<button class="vi-size${cf.eraser === z ? ' on' : ''}" data-ink-esize="${z}" aria-label="${T('지우개 크기', 'Eraser size', '消しゴムの大きさ')} ${z}"><i style="width:${4 + z * 4}px;height:${4 + z * 4}px;border:1.6px solid currentColor"></i></button>`).join('')
        : INK_QUICK_SIZES.map(z => `<button class="vi-size${near === z ? ' on' : ''}" data-ink-size="${z}" aria-label="${T('굵기', 'Thickness', '太さ')} ${z}"><i class="vi-fill" style="width:${2 + z * 1.75}px;height:${2 + z * 1.75}px;background:${esc(pn.color)}"></i></button>`).join('')}
        <button class="vi-b" data-vi="undo"${Viewer.undoS.length ? '' : ' disabled'} aria-label="${T('되돌리기', 'Undo', '元に戻す')}">${ic('<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>')}</button>
        <button class="vi-b" data-vi="redo"${Viewer.redoS.length ? '' : ' disabled'} aria-label="${T('다시', 'Redo', 'やり直し')}">${ic('<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5.5 5.5 0 0 0 0 11h5"/>')}</button>
        <button class="vi-b vi-gear" data-ink="more" aria-label="${T('펜 설정 (굵기 · 진하기 · 색)', 'Pen settings', 'ペン設定')}">⚙</button></div>`;
    this.placeBox();
  },
  toggle(on) { Viewer.setInk(on); },
  wire(bar) {
    this.loadPos(); this.mini = true; this.drag = null;
    bar.addEventListener('pointerdown', e => {
      const b = e.target.closest('.vi-ball'); if (!b || this.drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const r = b.getBoundingClientRect(); this.drag = { id: e.pointerId, dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2, x0: e.clientX, y0: e.clientY, moved: false };
      try { b.setPointerCapture(e.pointerId); } catch (_) { }
    });
    bar.addEventListener('pointermove', e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      const R = bar.getBoundingClientRect(); d.x = e.clientX - d.dx - R.left; d.y = e.clientY - d.dy - R.top;
      if (!d.moved) { d.moved = true; this.closePop(); bar.classList.add('drag'); this.fold(); }
      this.placeBox();
    });
    const flip = () => { this.closePop(); this.mini = !this.mini; this.buildBar(); };
    const end = e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      this.drag = null; bar.classList.remove('drag');
      // 손을 떼는 순간 바로 펼쳐요 (빨리 끌어 놓은 직후에는 브라우저가 클릭을 안 보내 줘요) · 뒤따라오는 클릭은 무시
      if (!d.moved) { if (e.type === 'pointerup') { bar._tap = Date.now(); flip(); } return; }
      bar._drag = Date.now();
      this.pos = { s: d.x < bar.clientWidth / 2 ? 'l' : 'r', t: Math.max(0, Math.min(1, d.y / bar.clientHeight)) }; this.savePos(); this.placeBox();
    };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    bar.addEventListener('click', e => {
      if (Date.now() - (bar._drag || 0) < 250 || Date.now() - (bar._tap || 0) < 150) return;              // 끌어서 옮긴 것은 누른 게 아니에요
      const b = e.target.closest('button'); if (!b || b.disabled) return; b.blur();
      if (b.classList.contains('vi-ball')) return flip();      // 키보드·읽어 주기 도구
      if (b.dataset.vi) return b.dataset.vi === 'undo' ? Viewer.undo() : Viewer.redo();
      if (b.dataset.inkTool) { this.cfg.tool = b.dataset.inkTool; this.save(); this.closePop(); return this.fold(); }      // 고르면 저절로 접혀요
      if (b.dataset.ink === 'more') { this.fold(); return this.openPop(); }
      this.barClick(e);
    });
  },
  /** 동그라미·펼친 도구 자리: 아래쪽에 있으면 위로, 위쪽이면 아래로 · 왼쪽이면 오른쪽으로 펼쳐요 · 휴대폰 가로처럼 낮은 화면은 옆으로 한 줄 */
  placeBox() {
    const bar = $('#vwInk'); if (!bar || bar.hidden) return;
    const ball = $('.vi-ball', bar); if (!ball) return;
    const W = bar.clientWidth, H = bar.clientHeight, R = 33, TOP = 50, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const put = (x, y) => { ball.style.left = Math.round(x - R) + 'px'; ball.style.top = Math.round(y - R) + 'px'; };
    const d = this.drag; if (d && d.moved) return put(cl(d.x, R, W - R), cl(d.y, TOP + R, H - R));
    const left = this.pos.s === 'l', x = left ? R + 9 : W - R - 9, dir = left ? 1 : -1;
    let y = cl(this.pos.t === null ? H - 62 : this.pos.t * H, TOP + R + 4, H - R - 6);
    if (this.mini) return put(x, y);
    const up = y >= H / 2, row = H < 491, pens = $$('.vi-pen', bar), card = $('.vi-card', bar), n = pens.length - 1, F = 64;
    bar.classList.toggle('left', left); bar.classList.toggle('row', row); bar.classList.toggle('up', up); bar.classList.toggle('two', W < 560);
    y = row ? cl(y, TOP + 46, H - 42) : up ? cl(y, TOP + 27 + F + n * 48, H - 62) : cl(y, 112, H - 33 - F - n * 48);
    put(x, y);
    const gap = Math.min(60, ((row ? W - 42 : up ? y - TOP : H - 6 - y) - 27 - F - (row ? 6 : 0)) / n), s = Math.min(54, gap - 3);
    pens.forEach((b, i) => {
      const o = F + i * gap, px = row ? x + dir * o : x, py = row ? y : y + (up ? -o : o);
      b.style.cssText = `left:${f1(px - s / 2)}px;top:${f1(py - s / 2)}px;width:${f1(s)}px;height:${f1(s)}px`;
    });
    card.style.maxWidth = (row ? W - 12 : W - 2 * R - 9 - 14 - 6) + 'px';
    const w = card.offsetWidth, h = card.offsetHeight, k = Math.min(h / 2, 48);
    const cx = row ? (left ? 9 : W - w - 9) : left ? x + R + 14 : x - R - 14 - w, nh = row ? Math.max(...$$('.vi-nm', bar).map(q => q.offsetHeight)) + 39 : 0, cy = row ? (up ? y - nh - h : y + nh) : up ? y - k : y + k - h;
    card.style.left = Math.round(cl(cx, 6, W - w - 6)) + 'px'; card.style.top = Math.round(cl(cy, TOP, H - h - 6)) + 'px';
  },
  openPop() {
    // ink.js 의 설정 창을 그대로 · 자리만 동그라미 위(자리가 없으면 아래)에
    Ink.openPop.call(this);
    const p = $('#inkPop'), r = $('#vwInk .vi-ball').getBoundingClientRect(), up = r.top > innerHeight - r.bottom;
    p.style.right = 'auto';
    if (Math.max(r.top, innerHeight - r.bottom) < 320) {              // 휴대폰 가로: 위아래 자리가 없으면 상자 옆에
      const l = r.left - p.offsetWidth - 6;
      p.style.top = '6px'; p.style.maxHeight = innerHeight - 12 + 'px'; p.style.left = (l >= 6 ? l : Math.max(6, Math.min(innerWidth - p.offsetWidth - 6, r.right + 6))) + 'px'; return;
    }
    p.style.maxHeight = Math.max(180, (up ? r.top : innerHeight - r.bottom) - 14) + 'px';
    p.style.left = Math.max(6, Math.min(innerWidth - p.offsetWidth - 6, r.left + (r.width - p.offsetWidth) / 2)) + 'px';
    if (up) { p.style.top = 'auto'; p.style.bottom = (innerHeight - r.top + 6) + 'px'; } else p.style.top = (r.bottom + 6) + 'px';
  }
});
