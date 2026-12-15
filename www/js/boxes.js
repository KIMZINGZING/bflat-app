'use strict';
/* ===== BFlat Studio — PDF함 · 사진함 =====
 * 내 파일에서 PDF · 사진을 한 번 불러오면 프로그램 안에 통째로 저장해 두고, 다음부터는 목록에서 눌러 바로 넘겨 봐요
 *  - 목록 화면 · 폴더 · 검색 · 휴지통은 내 악보함과 같은 것을 써요 (app.js shelfUi · folderNameDialog … · trashDialog)
 *  - 저장하는 곳: PC 프로그램 = %APPDATA%\BFlat Studio\box-pdf · box-photo (main.py box_*) · 휴대폰·태블릿·브라우저 = IndexedDB
 *  - 이 기기에만 저장돼요 (PDF · 사진은 커서 계정 연동에는 안 올려요)
 *  - 항목 하나 = 조각(parts) 여러 개를 이어 붙인 파일 하나 + 설명
 *      PDF  조각 = PDF 파일 하나 { name, title, pages, size }
 *      사진 조각 = 사진 한 장 { name, title, w, h, a: 원래 사진 크기, b: 다듬은 사진 크기(없으면 0), space, srcW, size } → 자동 인식에는 원래 사진을 써요
 *    그래서 합치기 · 순서 바꾸기는 조각 차례만 바꿔 다시 이어 붙이면 돼요 (PDF를 다시 만들지 않아 글자·선이 그대로 또렷해요) */
const BOX_LIMIT = 2 * 1024 * 1048576, BOX_FILE_MAX = 200 * 1048576, BOX_CHUNK = 3 * 1048576;
const boxId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
const baseName = n => (n || '').replace(/\.(pdf|png|jpe?g|bmp|gif|webp|tiff?|heic|heif|avif)$/i, '');
/** 나눠서 읽기 (PC 프로그램) → 조각들 */
async function boxReadChunks(size, get) {
  const out = []; let off = 0;
  while (off < size) { const u = b64ToBytes(await get(off, BOX_CHUNK)); if (!u.length) throw new Error('read'); out.push(u); off += u.length; }
  return out;
}

class FileBox {
  constructor(kind) {
    this.kind = kind; this.cls = `box-modal box-${kind}`; this.st = { fo: '', q: '' };
    this.last = null; this.fresh = []; this.busy = '';
    const box = this;
    this.F = Object.assign(Object.create(Folders), {
      KEY: 'bflat.folders.' + kind, cloud: false, st: null, _p: null, _w: Promise.resolve(),
      api() { const a = box.api(); return a ? { lib_folders: () => a.box_folders(kind), lib_folders_save: d => a.box_folders_save(kind, d) } : null; }
    });
    this.trash = {
      list: async () => { const items = (await this.all()).filter(it => it.deleted).sort((a, b) => b.deleted - a.deleted).map(it => Object.assign({ tid: it.id }, it)); return { items, used: items.reduce((a, it) => a + it.size, 0) }; },
      restore: id => this.patch(id, { deleted: 0 }),
      remove: id => this.erase(id),
      clear: async () => { for (const it of await this.all()) if (it.deleted) await this.erase(it.id); }
    };
  }
  /** 화면에 쓰는 말 */
  get T() {
    const pdf = this.kind === 'pdf', len = it => pdf ? LG(`${it.pages}쪽`, `${it.pages} p.`, `${it.pages}ページ`) : LG(`${it.pages}장`, `${it.pages}`, `${it.pages}枚`);
    return pdf ? { box: LG('PDF함', 'My PDFs', 'PDF箱'), n: 'PDF', one: 'PDF', ga: 'PDF가', neun: 'PDF는', reul: 'PDF를', unit: '개', len, ph: LG('이름 검색 (초성도 돼요: ㄴㄱ)', 'Search by name', '名前で検索') }
      : { box: LG('사진함', 'My photos', '写真箱'), n: LG('사진', 'photos', '写真'), one: LG('사진', 'photo', '写真'), ga: '사진이', neun: '사진은', reul: '사진을', unit: '개', len, ph: LG('이름 검색 (초성도 돼요: ㄴㄱ)', 'Search by name', '名前で検索') };
  }

  /* ---------- 저장공간 ---------- */
  api() { const a = Native(); return a && a.box_list ? a : null; }
  db() {
    return this._db || (this._db = new Promise((res, rej) => {
      const r = indexedDB.open('bflat-box-' + this.kind, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('data'); };      // 목록을 볼 때 내용까지 읽지 않게 따로
      r.onsuccess = () => res(r.result); r.onerror = () => { this._db = null; rej(r.error); };
    }));
  }
  async tx(mode, fn) {
    const db = await this.db();
    return new Promise((res, rej) => { const t = db.transaction(['meta', 'data'], mode), r = fn(t.objectStore('meta'), t.objectStore('data')); t.oncomplete = () => res(r ? r.result : undefined); t.onerror = t.onabort = () => rej(t.error || new Error('idb')); });
  }
  /** 모두 (휴지통 것까지) · 휴지통에서 30일이 지난 것은 지워요 */
  async all() {
    await Lib.nativeReady();
    const api = this.api(), items = (api ? await api.box_list(this.kind) : await this.tx('readonly', m => m.getAll())) || [], cut = Date.now() - TRASH_DAYS * DAY_MS;
    for (const it of items) if (it.deleted && it.deleted < cut) await this.erase(it.id);
    return items.filter(it => !it.deleted || it.deleted >= cut);
  }
  async list() {
    const all = await this.all(), items = all.filter(it => !it.deleted);
    items.forEach(it => { it.composer = this.kind === 'pdf' && it.parts.length > 1 ? LG(`PDF ${it.parts.length}개 묶음`, `${it.parts.length} PDFs`, `PDF ${it.parts.length}件`) : ''; });
    return { items: items.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko', { numeric: true })), used: items.reduce((a, it) => a + it.size, 0), trash: all.length - items.length };
  }
  async get(id) { return (await this.all()).find(it => it.id === id && !it.deleted) || null; }
  /** 조각들 → 항목 하나로 저장 (id 를 주면 그 자리에) → 항목 · 모자라면 { error: 'full' } */
  async save(pieces, name, id) {
    const blob = new Blob(pieces.map(x => x.blob)), all = await this.all(), old = id && all.find(it => it.id === id);
    if (all.reduce((a, it) => a + it.size, 0) - (old ? old.size : 0) + blob.size > BOX_LIMIT) return { error: 'full' };
    const now = Math.max(Date.now(), old ? old.updated + 1 : 0);
    const it = { id: id || boxId(), name, parts: pieces.map(x => Object.assign({}, x.p, { title: x.title, size: x.blob.size })), pages: pieces.reduce((a, x) => a + (x.p.pages || 1), 0), size: blob.size, added: old ? old.added : now, updated: now, rev: now };
    const api = this.api();
    if (api) {
      let off = 0;
      do { off = await api.box_write(this.kind, it.id, off, bytesToB64(new Uint8Array(await blob.slice(off, off + BOX_CHUNK).arrayBuffer()))); } while (off < blob.size);
      await api.box_commit(this.kind, it);
      return it;
    }
    if (!FileBox.kept && navigator.storage && navigator.storage.persist) { FileBox.kept = true; navigator.storage.persist().catch(() => { }); }      // 휴대폰이 저장공간을 저절로 비우지 않게
    try { const data = new Blob([await blob.arrayBuffer()]); await this.tx('readwrite', (m, d) => { m.put(it); d.put(data, it.id); }); }
    catch (e) { if (e && e.name === 'QuotaExceededError') return { error: 'full' }; throw e; }
    return it;
  }
  async patch(id, o) {
    const api = this.api(); if (api) return api.box_patch(this.kind, id, o);
    const it = await this.tx('readonly', m => m.get(id)); if (!it) return null;
    Object.assign(it, o); await this.tx('readwrite', m => { m.put(it); }); return it;
  }
  async read(it) {
    const api = this.api();
    if (api) return new Blob(await boxReadChunks(it.size, (o, n) => api.box_read(this.kind, it.id, o, n)));
    const b = await this.tx('readonly', (m, d) => d.get(it.id)); if (!b) throw new Error('no data'); return b;
  }
  async erase(id) { const api = this.api(); if (api) await api.box_delete(this.kind, id); else await this.tx('readwrite', (m, d) => { m.delete(id); d.delete(id); }); }
  /** 항목 → 조각들 (합치기 · 순서 바꾸기 · 복사) */
  async pieces(it) {
    const blob = await this.read(it); let off = 0;
    return it.parts.map(p => ({ title: it.parts.length === 1 ? it.name : p.title, p, blob: blob.slice(off, off += p.size) }));
  }

  /* ---------- 내 파일에서 불러오기 ---------- */
  /** 파일 고르는 창 (컴퓨터 · 휴대폰 · 태블릿의 내 파일) → [{ name, get(): File }] */
  async pick() {
    const api = this.api();
    if (api) return (await api.box_pick(this.kind) || []).map((x, i) => ({ name: x.name, size: x.size, get: async () => new File(await boxReadChunks(x.size, (o, n) => api.box_pick_read(i, o, n)), x.name) }));
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = this.kind === 'pdf' ? '.pdf,application/pdf' : 'image/*';
      inp.addEventListener('change', () => res([...inp.files].map(f => ({ name: f.name, size: f.size, get: async () => f }))));
      inp.addEventListener('cancel', () => res([]));
      inp.click();
    });
  }
  /** 파일 하나 → 조각 · 못 쓰면 { error } */
  async piece(src) {
    if (src.size > BOX_FILE_MAX) return { error: 'big' };
    const f = await withProperName(await src.get()), title = baseName(f.name) || LG('제목 없음', 'Untitled', '無題');
    if (this.kind === 'photo') {
      if (!SCORE_IMG_EXT.test(f.name)) return { error: 'type' };
      const clean = PhotoPdf.get().clean, g = await imageToPage(f, clean); if (!g) return { error: /\.(heic|heif|avif)$/i.test(f.name) ? 'heic' : 'image' };
      return this.photoPiece(g, f.name, title, clean);
    }
    if (!/\.pdf$/i.test(f.name)) return { error: 'type' };
    const buf = await f.arrayBuffer(), blob = new Blob([buf], { type: 'application/pdf' }); let doc = null;
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
      doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      return { title, blob, p: { name: f.name, pages: doc.numPages } };
    } catch (e) { console.error(e); return { error: e && e.name === 'PasswordException' ? 'pw' : 'bad' }; }
    finally { if (doc) doc.destroy(); }
  }
  photoPiece(g, name, title, clean) {
    const a = g.jpg.length, b = g.clean ? g.clean.length : 0;
    return { title, blob: new Blob(b ? [g.jpg, g.clean] : [g.jpg]), p: { name, pages: 1, w: g.w, h: g.h, a, b, space: g.space || 0, srcW: g.srcW || 0, clean: clean || 'off' } };
  }
  why(code) {
    return { big: LG('너무 큰 파일이에요 (200MB까지)', 'too large (max 200 MB)', '大きすぎます (200MBまで)'), type: this.kind === 'pdf' ? LG('PDF 파일이 아니에요', 'not a PDF', 'PDFではありません') : LG('사진이 아니에요', 'not a photo', '写真ではありません'),
      pw: LG('암호가 걸린 PDF예요', 'password-protected', 'パスワード付きです'), bad: LG('읽을 수 없는 PDF예요 (파일이 손상됐어요)', 'damaged PDF', '破損したPDFです'), image: LG('사진을 읽지 못했어요 (너무 작거나 지원하지 않는 형식)', 'cannot read the photo', '写真を読めません'),
      heic: LG('HEIC(고효율) 사진을 읽지 못했어요 · JPG로 바꿔 주세요', 'cannot read HEIC · use JPG', 'HEICを読めません · JPGにしてください'), full: LG('저장공간이 모자라요', 'not enough storage', '保存容量が足りません'), err: LG('저장하지 못했어요', 'could not be saved', '保存できませんでした') }[code] || code;
  }
  /** "불러오기" 상자를 눌렀을 때 */
  async importFiles() {
    if (this.busy) return;
    let src; try { src = await this.pick(); } catch (e) { console.error(e); toast(LG('파일 창을 열지 못했어요', 'Cannot open the file window', 'ファイル選択を開けません'), 4000); return; }
    if (!src.length || this.busy) return;
    if (this.kind === 'photo' && src.length > 1) return this.groupDialog(src);
    return this.add(src, false);
  }
  /** 사진을 여러 장 골랐을 때: 한 악보(여러 쪽)로 묶을지 · 한 장씩 따로 저장할지 */
  groupDialog(src) {
    const n = src.length;
    modal(`<h2>${LG(`사진 ${n}장을 어떻게 저장할까요?`, `How should the ${n} photos be saved?`, `写真${n}枚をどう保存しますか?`)}</h2>
      <div class="lf-pick"><button class="lf-opt bx-opt" data-g="1"><span><b>${LG(`한 악보로 묶기 (${n}장)`, `One score (${n} pages)`, `1つの楽譜にまとめる (${n}枚)`)}</b><i>${LG('여러 쪽짜리 악보 하나를 찍었을 때 · 차례로 넘겨 봐요', 'For one score photographed over several pages', '複数ページの楽譜を撮ったとき')}</i></span></button>
      <button class="lf-opt bx-opt" data-g=""><span><b>${LG(`한 장씩 따로 (${n}개)`, `Separately (${n} items)`, `1枚ずつ別々に (${n}件)`)}</b><i>${LG('서로 다른 악보를 한꺼번에 불러올 때', 'For different scores picked at once', '別々の楽譜をまとめて読み込むとき')}</i></span></button></div>
      <div class="modal-btns"><button class="btn" id="bxBack">${LG('취소', 'Cancel', 'キャンセル')}</button></div>`, md => {
      $('#bxBack', md).addEventListener('click', () => this.open());
      $$('[data-g]', md).forEach(b => b.addEventListener('click', async () => { await this.open(); this.add(src, !!b.dataset.g); }));
    }, 'lf-modal');
  }
  /** 고른 파일들을 저장 · one = 하나로 묶기 · 폴더를 열어 둔 채면 그 폴더에 */
  async add(src, one) {
    const n = src.length, fid = this.F.alive(this.st.fo) ? this.st.fo : '', bad = [], had = [], ids = [], pcs = [];
    const step = i => { this.busy = n > 1 ? LG(`저장하는 중… ${i} / ${n}`, `Saving… ${i} / ${n}`, `保存中… ${i} / ${n}`) : LG('저장하는 중…', 'Saving…', '保存中…'); this.paintIn(); };
    try {
      step(1);
      const cur = (await this.list()).items;
      for (let i = 0; i < n; i++) {
        step(i + 1);
        try {
          // 같은 파일을 또 고르면 두 개가 되지 않게
          const same = this.kind === 'pdf' && cur.find(it => it.parts.length === 1 && it.parts[0].name === src[i].name && it.size === src[i].size);
          if (same) { had.push(same); continue; }
          const x = await this.piece(src[i]);
          if (x.error) { bad.push([src[i].name, x.error]); continue; }
          if (one) { pcs.push(x); continue; }
          const r = await this.save([x], x.title);
          if (r.error) bad.push([src[i].name, r.error]); else ids.push(r);
        } catch (e) { console.error(e); bad.push([src[i].name, 'err']); }
      }
      if (pcs.length) {
        const t = pcs[0].title, r = await this.save(pcs, pcs.length > 1 ? LG(`${t} 외 ${pcs.length - 1}장`, `${t} + ${pcs.length - 1} more`, `${t} ほか${pcs.length - 1}枚`) : t);
        if (r.error) bad.push([t, r.error]); else ids.push(r);
      }
      if (fid && ids.length) await this.F.put(ids.map(x => x.id), fid);
    } catch (e) { console.error(e); bad.push([src[0].name, 'err']); }
    this.busy = '';
    this.fresh = ids.concat(had).map(x => x.id);
    const T = this.T, out = [];
    if (ids.length) out.push(ids.length === 1 ? LG(`${T.box}에 저장했어요 — ${ids[0].name}`, `Saved to ${T.box} — ${ids[0].name}`, `${T.box}に保存しました — ${ids[0].name}`) : LG(`${T.box}에 ${ids.length}개를 저장했어요`, `Saved ${ids.length} to ${T.box}`, `${T.box}に${ids.length}件を保存しました`));
    if (had.length) out.push(LG(`이미 있어요 — ${had[0].name}${had.length > 1 ? ` 외 ${had.length - 1}개` : ''}`, `Already saved — ${had[0].name}${had.length > 1 ? ` + ${had.length - 1}` : ''}`, `すでにあります — ${had[0].name}${had.length > 1 ? ` ほか${had.length - 1}件` : ''}`));
    if (bad.length) out.push(LG(`못 불러온 파일 ${bad.length}개: `, `${bad.length} not added: `, `読み込めなかったファイル ${bad.length}件: `) + `${bad[0][0]} (${this.why(bad[0][1])})`);
    toast(out.join(' · '), bad.length ? 6500 : 3600);
    // 그 사이 창을 닫았거나 다른 걸 보고 있으면 다시 띄우지 않아요
    if ($(`.lc-modal.box-${this.kind}`)) { this.st.q = ''; if (had.length && !fid) this.st.fo = ''; await this.open(); }
    else if (Home.on && !Viewer.on) Home.shelf();
  }
  /** "불러오기" 상자 글씨 (저장하는 중 · 어느 폴더에) */
  paintIn() {
    const b = $(`.lc-modal.box-${this.kind} #bxIn`); if (!b) return;
    const f = this.F.alive(this.st.fo), at = f && this.F.path(this.st.fo), pdf = this.kind === 'pdf';
    b.classList.toggle('busy', !!this.busy);
    $('b', b).textContent = this.busy || (pdf ? LG('PDF 불러오기', 'Add PDFs', 'PDFを読み込む') : LG('사진 불러오기', 'Add photos', '写真を読み込む'));
    $('i', b).textContent = this.busy ? LG('잠깐만 기다려 주세요', 'Please wait', '少しお待ちください') : f ? LG(`내 파일에서 골라 📂 ${at} 폴더에 저장`, `Pick from my files → 📂 ${at}`, `ファイルから選んで 📂 ${at} に保存`)
      : pdf ? LG('내 파일에서 골라 저장 · 여러 개도 돼요', 'Pick from my files and keep them here · several at once is fine', 'ファイルから選んでここに保存 · 複数もOK') : LG('내 사진에서 골라 저장 · 여러 장도 돼요', 'Pick from my photos and keep them here · several at once is fine', '写真から選んでここに保存 · 複数もOK');
  }

  /* ---------- 열기 ---------- */
  /** 항목 → 넘겨 볼 PDF 파일들 [{ title, file }] · 사진은 PDF 하나로 */
  async files(it) {
    const pcs = await this.pieces(it), kind = this.kind, rc = () => ({ kind, id: `${kind}|box|${it.id}`, label: it.name });
    let out;
    if (kind === 'photo') {
      const data = [];
      for (const x of pcs) { const u = new Uint8Array(await x.blob.arrayBuffer()), p = x.p; data.push({ w: p.w, h: p.h, jpg: u.subarray(0, p.a), clean: p.b ? u.subarray(p.a, p.a + p.b) : null, space: p.space || null, srcW: p.srcW }); }
      const f = photoPdfFiles(data, it.name); f.file._raw = f.omrFile; f.file._photo = { data, base: it.name, clean: pcs[0].p.clean };
      out = [{ title: it.name, file: f.file }];
    } else out = pcs.map(x => ({ title: x.title, file: new File([x.blob], x.title + '.pdf', { type: 'application/pdf' }) }));
    out.forEach(x => { x.file._rc = rc(); x.file._box = { kind, id: it.id, name: it.name, rev: it.rev, first: out[0].file }; });
    return out;
  }
  /** 넘겨 보기 · from = 닫으면 돌아갈 곳 ('home' · 안 주면 이 함) */
  async view(it, from) {
    if (typeof it === 'string') it = await this.get(it).catch(() => null);
    if (!it) { toast(LG(`${this.T.box}에 없어요 (지웠을 수 있어요)`, `No longer in ${this.T.box}`, `${this.T.box}にありません`), 3200); if (Home.on) Home.shelf(); return; }
    this.last = it.id;
    toast(LG('여는 중…', 'Opening…', '開いています…'), 15000);
    try { const fs = await this.files(it); return await Viewer.openPdf(fs[0].file, { from: from || this.kind, parts: fs, name: it.name }); }
    catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + (e && e.message || e), 4000); }
  }
  /** 원본 창에서 열기 (계이름 넣기 · 자동 인식) */
  async source(it) {
    this.last = it.id;
    try { const fs = await this.files(it); closeModal(); if (fs.length > 1) toast(LG('첫 번째 PDF를 열어요', 'Opening the first PDF', '最初のPDFを開きます')); showSource(fs[0].file); }
    catch (e) { console.error(e); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + (e && e.message || e), 4000); }
  }
  /** 지금 넘겨 보고 있는 PDF · 사진을 이 함에 (밖에서 연 파일) → 항목 */
  async keep(file) {
    if (this.kind === 'pdf') {
      const same = (await this.list()).items.find(it => it.parts.length === 1 && it.parts[0].name === file.name && it.size === file.size); if (same) return same;
      const x = await this.piece({ name: file.name, size: file.size, get: async () => file }); return x.error ? x : this.save([x], x.title);
    }
    const open = Pdf.file === file && Pdf.photo, data = open ? Pdf.photo.data : photoPdfPages(await file.arrayBuffer()); if (!data.length) return { error: 'image' };
    const name = baseName((file._rc && file._rc.label) || file.name.replace(/\.pdf$/i, ''));
    return this.save(data.map((g, k) => this.photoPiece(g, '', data.length > 1 ? `${name} ${k + 1}` : name, open ? Pdf.photo.clean : 'off')), name);
  }

  /* ---------- 목록 화면 ---------- */
  async open() {
    const T = this.T; let data;
    try { data = await this.list(); } catch (e) { console.error(e); toast(LG(`${T.box}을 열 수 없어요`, `Cannot open ${T.box}`, `${T.box}を開けません`)); return; }
    try { await this.F.load(); } catch (e) { console.error('폴더를 읽지 못했어요', e); if (!this.F.st) this.F.st = this.F.norm(null); }
    const items = data.items, fresh = new Set(this.fresh), pdf = this.kind === 'pdf'; let md = null; this.fresh = [];
    const ui = shelfUi(this, items, {
      row: (it, tag) => `<div class="lc-row${it.id === this.last ? ' cur' : ''}${fresh.has(it.id) ? ' new' : ''}" data-id="${esc(it.id)}" title="${LG('눌러서 보기', 'Click to view', 'クリックで表示')}">
      <b data-notr>${esc(it.name)}</b>
      ${it.composer ? `<span class="who" data-notr>${esc(it.composer)}</span>` : ''}
      ${tag}
      <span class="n" data-notr>${T.len(it)}</span>
      <span class="d" data-notr title="${esc(new Date(it.updated).toLocaleString())}">${esc(libDate(it.updated))}</span>
      <button class="btn icon lc-more" data-more title="${LG('더 보기', 'More', 'その他')}">⋯</button></div>`,
      none: () => `<p class="muted lc-empty">${pdf ? LG('아직 저장한 PDF가 없어요.<br>아래 "PDF 불러오기"를 눌러 내 파일에서 골라 주세요. 한 번 저장하면 다음부터는 여기서 바로 열려요.', 'No PDFs yet.<br>Press "Add PDFs" below and pick from your files. Once saved, they open right from here.', 'まだPDFがありません。<br>下の「PDFを読み込む」からファイルを選んでください。次からはここですぐ開けます。')
        : LG('아직 저장한 사진이 없어요.<br>아래 "사진 불러오기"를 눌러 악보 사진을 골라 주세요. 한 번 저장하면 다음부터는 여기서 바로 열려요.', 'No photos yet.<br>Press "Add photos" below and pick your score photos. Once saved, they open right from here.', 'まだ写真がありません。<br>下の「写真を読み込む」から楽譜の写真を選んでください。次からはここですぐ開けます。')}</p>`,
      pick: (it, more) => more ? this.menu(md, more, it, items) : this.view(it),
      drawn: () => this.paintIn()
    });
    modal(`${ui.head}
    <div class="lc-top">${ui.search}</div>
    <div class="bx-note small muted">${LG('이 기기에 저장 · 원래 파일을 지워도 열려요', 'Saved on this device · they still open here if you move or delete the original files', 'この端末に保存 · 元のファイルを移動・削除してもここで開けます')}</div>
    ${ui.body}
    <button class="bx-in" id="bxIn"><span class="ic">${pdf ? Home.icPdf() : Home.icPhoto()}</span><span class="tx"><b></b><i data-notr></i></span><span class="pl" aria-hidden="true">＋</span></button>
    <div class="lc-foot"><div class="lib-bar"><i style="width:${Math.min(100, data.used / BOX_LIMIT * 100).toFixed(1)}%"></i></div><span class="muted small" data-notr>${fmtSize(data.used)} / ${BOX_LIMIT / 1073741824} GB</span><span class="grow"></span>
      <button class="btn" id="lMerge" title="${LG('여러 개를 이어 붙여 하나로 · 순서 바꾸기', 'Join several into one · reorder', '複数をつなげる · 順番')}">${LG(`${T.n} 합치기`, 'Merge', '結合')}</button>
      <button class="btn" id="lTrash">🗑 ${LG('휴지통', 'Trash', 'ゴミ箱')}${data.trash ? ` (${data.trash})` : ''}</button>
      <button class="btn primary" data-close>${LG('닫기', 'Close', '閉じる')}</button></div>`, m => {
      md = m;
      $('#bxIn', md).addEventListener('click', () => this.importFiles());
      $('#lTrash', md).addEventListener('click', () => trashDialog(this));
      $('#lMerge', md).addEventListener('click', () => this.merge([]));
      const list = ui.wire(md), nw = $('.lc-row.new', list); if (nw) list.scrollTop = Math.max(0, nw.offsetTop - list.offsetTop - 60);
    }, `lib-modal lc-modal ${this.cls}`);
  }
  menu(md, btn, it, items) {
    const T = this.T, pdf = this.kind === 'pdf', many = it.parts.length > 1, fail = e => { console.error(e); toast(LG('하지 못했어요: ', 'Failed: ', 'できませんでした: ') + (e && e.message || e), 4000); };
    shelfMenu(md, btn, `<button data-a="view">📖 ${LG('보기 (넘겨 보기)', 'View (turn pages)', '見る (めくる)')}</button><button data-a="src">🎼 ${LG('원본 창에서 열기 (계이름 · 자동 인식)', 'Open beside the editor (solfège · recognition)', '原本ウィンドウで開く (階名 · 自動認識)')}</button><button data-a="ren">✎ ${LG('이름 바꾸기', 'Rename', '名前の変更')}</button><button data-a="fold">📁 ${LG('폴더로 옮기기', 'Move to folder', 'フォルダへ移動')}</button><button data-a="dup">⧉ ${LG('복사하기', 'Duplicate', '複製')}</button><button data-a="ord">↕ ${many ? LG('순서 바꾸기', 'Reorder', '順番') : LG(`다른 ${pdf ? 'PDF와' : '사진과'} 합치기`, 'Merge with others', '他と結合')}</button><button data-a="del" class="red">🗑 ${LG('휴지통으로', 'Move to trash', 'ゴミ箱へ')}</button>`, async a => {
      try {
        if (a === 'view') return this.view(it);
        if (a === 'src') return this.source(it);
        if (a === 'fold') return folderMoveDialog(it, this);
        if (a === 'ord') return this.merge(await this.pieces(it), many ? it : null);
        if (a === 'ren') return askText(LG(`${T.n} 이름`, 'Name', '名前'), '', it.name, async v => { v = v.trim(); if (v && v !== it.name) try { await this.patch(it.id, { name: v, updated: Math.max(Date.now(), it.updated + 1) }); } catch (e) { fail(e); } this.open(); });
        if (a === 'dup') return askText(LG(`복사한 ${T.n} 이름`, 'Name of the copy', 'コピーの名前'), '', copyNameOf(it.name, items), async v => {
          v = v.trim(); if (!v) return this.open();
          try {
            const r = await this.save(await this.pieces(it), v);
            if (r.error) toast(this.why(r.error), 4200); else { await this.F.follow(it.id, r.id); this.fresh = [r.id]; toast(LG(`복사했어요 — ${v}`, `Duplicated — ${v}`, `複製しました — ${v}`)); }
          } catch (e) { fail(e); }
          this.open();
        });
        await this.patch(it.id, { deleted: Date.now() }); PdfRecent.drop(this.kind, it.id);
        toast(LG(`"${it.name}"을(를) 휴지통으로 옮겼어요 · ${TRASH_DAYS}일 안에 되살릴 수 있어요`, `Moved "${it.name}" to the trash · restore it within ${TRASH_DAYS} days`, `「${it.name}」をゴミ箱へ移しました · ${TRASH_DAYS}日以内なら復元できます`), 3600);
        this.open();
      } catch (e) { fail(e); }
    });
  }

  /* ---------- 합치기 · 순서 바꾸기 ----------
   * pcs = 처음 조각들 · edit = 그 자리에서 고칠 항목 (없으면 새로 하나 · 원래 것은 그대로) */
  merge(pcs, edit) {
    const T = this.T, pdf = this.kind === 'pdf', minN = edit ? 1 : 2; let opened = false, libs = null, q = '', busy = false;
    const draw = md => {
      $('#mgList', md).innerHTML = pcs.length ? pcs.map((x, i) => `<li class="mg-item" data-i="${i}"><span class="mg-no">${i + 1}</span>${pdf ? '' : '<span class="bx-th"></span>'}
        <div class="mg-main"><b data-notr>${esc(x.title)}</b><span class="muted small" data-notr>${T.len({ pages: x.p.pages || 1 })} · ${fmtSize(x.blob.size)}</span></div>
        <button class="btn icon" data-mup title="${LG('위로', 'Up', '上へ')}"${i === 0 ? ' disabled' : ''}>▲</button><button class="btn icon" data-mdn title="${LG('아래로', 'Down', '下へ')}"${i === pcs.length - 1 ? ' disabled' : ''}>▼</button><button class="btn icon" data-mdel title="${LG('빼기', 'Remove', '外す')}">✕</button></li>`).join('')
        : `<li class="muted mg-empty">${LG(`아래에서 합칠 ${T.reul} 넣어 주세요 (2개 이상)`, 'Add the files to merge below (2 or more)', `下から結合する${T.n}を追加 (2つ以上)`)}</li>`;
      if (!pdf) $$('.bx-th', md).forEach((e, i) => this.thumb(pcs[i]).then(c => { if (c && e.isConnected) e.replaceChildren(c); }));
      $('#mgGo', md).disabled = busy || pcs.length < minN;
      $('#mgSum', md).textContent = pcs.length ? LG(`모두 ${T.len({ pages: pcs.reduce((a, x) => a + (x.p.pages || 1), 0) })}`, `${pcs.reduce((a, x) => a + (x.p.pages || 1), 0)} pages`, `計${T.len({ pages: pcs.reduce((a, x) => a + (x.p.pages || 1), 0) })}`) : '';
      $('#mgLib', md).hidden = !opened;
      const vis = libs ? libs.filter(it => !(edit && it.id === edit.id) && libMatch(it, q)) : [];
      $('#mgLibRows', md).innerHTML = vis.length ? vis.map(it => `<div class="mg-lib-row"><span data-notr>${esc(it.name)}</span><span class="muted small" data-notr>${T.len(it)}</span><button class="btn" data-ladd="${esc(it.id)}">＋ ${LG('넣기', 'Add', '追加')}</button></div>`).join('')
        : `<div class="muted small">${q ? LG(`"${esc(q)}"에 맞는 ${T.ga} 없어요`, `No ${T.n} match "${esc(q)}"`, `「${esc(q)}」に合う${T.n}はありません`) : LG(`넣을 ${T.ga} 없어요`, 'Nothing to add', '追加できるものがありません')}</div>`;
    };
    modal(`<h2>${edit ? `↕ ${LG('순서 바꾸기 · 넣기/빼기', 'Reorder · add/remove', '順番 · 追加/削除')}` : LG(`${T.n} 합치기 · 순서 바꾸기`, 'Merge · reorder', '結合 · 順番')}</h2>
      <p class="muted small">${edit ? LG('▲▼ = 순서 바꾸기 · ✕ = 빼기 · "저장"을 누르면 이 자리에서 바뀌어요', '▲▼ = reorder · ✕ = remove · "Save" updates it in place', '▲▼ = 順番 · ✕ = 外す · 「保存」でこの場所で変わります') : LG(`위에서부터 차례로 이어서 새로 하나를 만들어요 · 원래 ${T.neun} 그대로예요`, 'Joins them top to bottom into a new item · the originals are kept', '上から順につなげて新しく作ります · 元はそのまま')}</p>
      <ol class="mg-list" id="mgList"></ol>
      <div class="mg-add"><button class="btn" id="mgFromLib">＋ ${LG(`${T.box}에서…`, `From ${T.box}…`, `${T.box}から…`)}</button><button class="btn" id="mgFromFile">＋ ${LG('내 파일에서…', 'From my files…', 'ファイルから…')}</button><span class="grow"></span><span class="muted small" id="mgSum" data-notr></span></div>
      <div class="mg-lib" id="mgLib" hidden><input class="inp mg-lib-q" id="mgLibQ" placeholder="🔍 ${T.ph}" spellcheck="false"><div id="mgLibRows"></div></div>
      <label class="fld">${LG('이름', 'Name', '名前')}<input class="inp" id="mgTitle" placeholder="${LG('비우면 이름을 이어서', 'Empty = names joined', '空 = 名前をつなげる')}" value="${edit ? esc(edit.name) : ''}"></label>
      <div class="modal-btns"><button class="btn" id="mgBack">← ${T.box}</button><button class="btn primary" id="mgGo">${edit ? LG('저장', 'Save', '保存') : LG('합치기', 'Merge', '結合')}</button></div>`, md => {
      const end = () => { const l = $('#mgList', md); l.scrollTop = l.scrollHeight; };
      draw(md);
      $('#mgBack', md).addEventListener('click', () => this.open());
      $('#mgLibQ', md).addEventListener('input', e => { q = e.target.value; draw(md); });
      $('#mgList', md).addEventListener('click', e => {
        const li = e.target.closest('.mg-item'); if (!li || busy) return; const i = +li.dataset.i;
        if (e.target.closest('[data-mup]') && i > 0) [pcs[i - 1], pcs[i]] = [pcs[i], pcs[i - 1]];
        else if (e.target.closest('[data-mdn]') && i < pcs.length - 1) [pcs[i + 1], pcs[i]] = [pcs[i], pcs[i + 1]];
        else if (e.target.closest('[data-mdel]')) pcs.splice(i, 1); else return;
        draw(md);
      });
      $('#mgFromLib', md).addEventListener('click', async () => { opened = !opened; if (opened && !libs) try { libs = (await this.list()).items; } catch (e) { libs = []; } draw(md); });
      $('#mgLib', md).addEventListener('click', async e => {
        const b = e.target.closest('[data-ladd]'); if (!b) return; b.disabled = true;
        try { pcs.push(...await this.pieces(libs.find(x => x.id === b.dataset.ladd))); draw(md); end(); } catch (err) { console.error(err); toast(LG('열 수 없어요: ', 'Cannot open: ', '開けません: ') + err.message, 4000); b.disabled = false; }
      });
      $('#mgFromFile', md).addEventListener('click', async () => {
        for (const s of await this.pick()) { let x; try { x = await this.piece(s); } catch (e) { console.error(e); x = { error: 'err' }; } if (x.error) toast(`${s.name} — ${this.why(x.error)}`, 4200); else { pcs.push(x); draw(md); end(); } }
      });
      $('#mgGo', md).addEventListener('click', async () => {
        if (busy) return; busy = true; $('#mgGo', md).disabled = true;
        const name = $('#mgTitle', md).value.trim() || [...new Set(pcs.map(x => x.title))].join(' + ').slice(0, 120);
        try {
          const r = await this.save(pcs, name, edit && edit.id);
          if (!r.error) {
            if (!edit && this.F.alive(this.st.fo)) await this.F.put([r.id], this.st.fo);
            this.fresh = [r.id]; this.st.q = '';
            toast(edit ? LG(`저장했어요 — ${name}`, `Saved — ${name}`, `保存しました — ${name}`) : LG(`합쳤어요 — ${name} (${T.len(r)})`, `Merged — ${name} (${T.len(r)})`, `結合しました — ${name} (${T.len(r)})`), 3200);
            return this.open();
          }
          toast(this.why(r.error), 4200);
        } catch (e) { console.error(e); toast(LG('저장하지 못했어요: ', 'Could not save: ', '保存できませんでした: ') + e.message, 4000); }
        busy = false; draw(md);
      });
    }, 'merge-modal');
  }
  /** 사진 조각의 작은 그림 (순서를 바꿀 때 어느 사진인지 보이게) */
  async thumb(x) {
    if (!x._th) x._th = (async () => {
      try {
        const bmp = await createImageBitmap(x.p.b ? x.blob.slice(x.p.a, x.p.a + x.p.b, 'image/jpeg') : x.blob.slice(0, x.p.a, 'image/jpeg'), { resizeWidth: 96, resizeQuality: 'medium' });
        const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); bmp.close(); return c;
      } catch (e) { console.error(e); return null; }
    })();
    return x._th;
  }
}
/** 사진으로 만든 PDF(jpegPagesToPdf)에서 사진을 도로 꺼내요 → 쪽 목록 */
function photoPdfPages(buf) {
  const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  const out = [], re = /\/Subtype \/Image \/Width (\d+) \/Height (\d+) [^>]*\/DCTDecode \/Length (\d+) >>\nstream\n/g; let m;
  while ((m = re.exec(s))) { const at = m.index + m[0].length, n = +m[3]; out.push({ w: +m[1], h: +m[2], jpg: u.slice(at, at + n), clean: null, space: null, srcW: 0 }); re.lastIndex = at + n; }
  return out;
}
/** 원본 창에 띄우기 · 사진이면 원래 사진까지 (자동 인식 · ＋ 사진 · PDF 저장이 그대로 되게) */
function showSource(file) {
  const P = file._photo; showPdf(file); if (!P) return;
  const sm = P.data.filter(p => p.space).sort((a, b) => a.space - b.space)[0];
  Pdf.omrFile = file._raw; Pdf.photo = { data: P.data.slice(), base: P.base, kind: 'image', clean: P.clean, files: P.data.length };
  Pdf.srcName = P.base; Pdf.space = sm ? sm.space : null; Pdf.srcW = sm ? sm.srcW : 0;
  $('#pdfName').textContent = P.base; updatePhotoBtns(); showPdfBase();
}
const Box = { pdf: new FileBox('pdf'), photo: new FileBox('photo') };
