'use strict';
/* ===== BFlat Studio — 사진(JPG·PNG …) · 한글(HWP·HWPX) 악보를 PDF로 =====
 * 자동 인식(Audiveris)·옆에 띄워 보기·PDF 위 계이름은 모두 PDF를 다뤄요.
 * 그래서 사진과 한글 파일은 먼저 "그림 한 장 = 한 쪽"인 PDF로 바꿔서 같은 길로 보내요.
 *  - 사진·캡처: 작은 캡처는 키워요(오선 간격이 너무 좁으면 인식이 안 돼요) · 사진 방향(EXIF)은 그대로 반영
 *  - HWP(한글 5.0): 문서 안에 붙여 넣은 그림(BinData)을 꺼내요 · HWPX: zip 안의 BinData 그림
 *    (악보는 보통 그림으로 붙여 넣어요 · 아주 작은 그림(아이콘 등)은 빼요)
 */
const SCORE_IMG_EXT = /\.(png|jpe?g|bmp|gif|webp|tiff?|heic|heif|avif)$/i;
const SCORE_DOC_EXT = /\.(hwp|hwpx)$/i;
function isScoreSource(name) { return /\.pdf$/i.test(name) || SCORE_IMG_EXT.test(name) || SCORE_DOC_EXT.test(name); }
/**
 * 휴대폰(특히 안드로이드 "다운로드"·클라우드)에서 고른 파일은 이름에 확장자가 없을 때가 있어요 (예: "msf:1000034")
 * → 파일 앞부분(매직 넘버)·형식으로 종류를 알아내서 이름 끝에 붙여요
 */
async function withProperName(file) {
  const known = /\.(pdf|png|jpe?g|bmp|gif|webp|tiff?|heic|heif|avif|hwp|hwpx|bflat|json|musicxml|xml|mxl|midi?)$/i;
  if (known.test(file.name || '')) return file;
  const byType = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/heic': 'heic', 'image/heif': 'heic', 'image/avif': 'avif', 'audio/midi': 'mid', 'audio/x-midi': 'mid', 'application/vnd.recordare.musicxml': 'mxl', 'application/vnd.recordare.musicxml+xml': 'musicxml', 'application/x-hwp': 'hwp', 'application/haansofthwp': 'hwp', 'application/vnd.hancom.hwpx': 'hwpx' };
  let ext = byType[(file.type || '').toLowerCase()];
  if (!ext) {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const s = String.fromCharCode(...head);
    if (s.startsWith('%PDF')) ext = 'pdf';
    else if (head[0] === 0x89 && s.slice(1, 4) === 'PNG') ext = 'png';
    else if (head[0] === 0xFF && head[1] === 0xD8) ext = 'jpg';
    else if (s.startsWith('GIF8')) ext = 'gif';
    else if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') ext = 'webp';
    else if (s.startsWith('BM')) ext = 'bmp';
    else if (s.slice(4, 8) === 'ftyp' && /^(hei|hev|mif|msf)/.test(s.slice(8, 11))) ext = 'heic';   // 아이폰·갤럭시 고효율 사진
    else if (s.slice(4, 8) === 'ftyp' && /^avi/.test(s.slice(8, 11))) ext = 'avif';
    else if (head[0] === 0xD0 && head[1] === 0xCF && head[2] === 0x11 && head[3] === 0xE0) ext = 'hwp';
    else if (s.startsWith('MThd')) ext = 'mid';
    else if (s.startsWith('PK')) {
      // zip: 한글(HWPX)인지 MusicXML(.mxl)인지 안에 든 파일 이름으로
      const all = new Uint8Array(await file.arrayBuffer());
      let txt = ''; for (let i = 0; i < all.length; i += 0x8000) txt += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
      ext = /Contents\/section|version\.xml/.test(txt) && !/META-INF\/container\.xml[\s\S]*\.(musicxml|xml)/.test(txt) ? 'hwpx' : 'mxl';
    } else {
      const t = s.replace(/^﻿|^\xEF\xBB\xBF/, '').trimStart();
      if (t.startsWith('{')) ext = 'bflat';
      else if (t.startsWith('<')) ext = 'musicxml';
    }
  }
  if (!ext) return file;
  return new File([file], (file.name || 'file').replace(/[:/\\]/g, '_') + '.' + ext, { type: file.type });
}

/* ---------- zip (HWPX) ---------- */
function zipEntries(buf) {
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip');
  const cnt = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  for (let k = 0; k < cnt; k++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nlen));
    out.push({
      name, read: async () => {
        const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true);
        const data = new Uint8Array(buf, off + 30 + lnl + lel, csize);
        if (method === 0) return data.slice();
        return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      }
    });
    p += 46 + nlen + elen + clen;
  }
  return out;
}

/* ---------- OLE 복합 문서 (HWP 5.0) ---------- */
function cfbStreams(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  const sig = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];
  if (!sig.every((b, i) => u8[i] === b)) throw new Error('cfb');
  const ss = 1 << dv.getUint16(30, true), mss = 1 << dv.getUint16(32, true);
  const nFat = dv.getUint32(44, true), dirStart = dv.getUint32(48, true), cutoff = dv.getUint32(56, true);
  const miniFatStart = dv.getUint32(60, true), nMiniFat = dv.getUint32(64, true);
  let difatSec = dv.getUint32(68, true);
  const secOff = s => (s + 1) * ss;
  const fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(76 + i * 4, true));
  for (let g = 0; fatSecs.length < nFat && difatSec < 0xFFFFFFFA && g < 10000; g++) {
    for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(secOff(difatSec) + i * 4, true));
    difatSec = dv.getUint32(secOff(difatSec) + ss - 4, true);
  }
  const fat = new Uint32Array(fatSecs.length * ss / 4);
  fatSecs.forEach((s, k) => { for (let i = 0; i < ss / 4; i++) fat[k * ss / 4 + i] = dv.getUint32(secOff(s) + i * 4, true); });
  const chain = (start, table) => { const out = []; let s = start; for (let g = 0; s < 0xFFFFFFFA && g < table.length + 1; g++) { out.push(s); s = table[s]; } return out; };
  const readChain = (start, size) => {
    const secs = chain(start, fat), out = new Uint8Array(secs.length * ss);
    secs.forEach((s, k) => out.set(u8.subarray(secOff(s), secOff(s) + ss), k * ss));
    return size === undefined ? out : out.subarray(0, size);
  };
  const dir = readChain(dirStart);
  const ents = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const nl = dir[o + 64] | (dir[o + 65] << 8);
    let name = ''; for (let i = 0; i < Math.max(0, nl - 2); i += 2) name += String.fromCharCode(dir[o + i] | (dir[o + i + 1] << 8));
    const ddv = new DataView(dir.buffer, dir.byteOffset + o, 128);
    ents.push({ name, type: dir[o + 66], start: ddv.getUint32(116, true), size: ddv.getUint32(120, true) });
  }
  const root = ents[0];
  const miniStream = root ? readChain(root.start, root.size) : new Uint8Array(0);
  const miniFat = new Uint32Array(nMiniFat * ss / 4);
  if (nMiniFat) chain(miniFatStart, fat).forEach((s, k) => { for (let i = 0; i < ss / 4; i++) miniFat[k * ss / 4 + i] = dv.getUint32(secOff(s) + i * 4, true); });
  const readMini = (start, size) => { const secs = chain(start, miniFat), out = new Uint8Array(secs.length * mss); secs.forEach((s, k) => out.set(miniStream.subarray(s * mss, s * mss + mss), k * mss)); return out.subarray(0, size); };
  const streams = {};
  ents.forEach(e => { if (e.type === 2) streams[e.name] = () => (e.size < cutoff ? readMini(e.start, e.size) : readChain(e.start, e.size)); });
  return streams;
}
/** raw deflate 풀기 — 압축 끝 뒤에 남는 바이트가 있으면 브라우저가 오류를 내서, 그 전까지 푼 것을 써요 (압축 안 된 그림이면 그대로) */
async function inflateRaw(bytes) {
  const chunks = []; let total = 0;
  try {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); total += value.length; }
  } catch (e) { /* 끝 뒤 군더더기 */ }
  if (!total) return bytes;
  const out = new Uint8Array(total); let o = 0; chunks.forEach(c => { out.set(c, o); o += c.length; });
  return out;
}
/** 한글 파일 안의 그림들 → [{name, blob}] (문서에 넣은 차례대로) */
async function hwpImages(file) {
  const buf = await file.arrayBuffer();
  const u8 = new Uint8Array(buf);
  const mime = n => /\.png$/i.test(n) ? 'image/png' : /\.jpe?g$/i.test(n) ? 'image/jpeg' : /\.bmp$/i.test(n) ? 'image/bmp' : /\.gif$/i.test(n) ? 'image/gif' : /\.tiff?$/i.test(n) ? 'image/tiff' : '';
  const out = [];
  if (u8[0] === 0x50 && u8[1] === 0x4B) {
    // HWPX (zip)
    for (const e of zipEntries(buf)) if (/^BinData\//i.test(e.name) && mime(e.name)) out.push({ name: e.name.split('/').pop(), blob: new Blob([await e.read()], { type: mime(e.name) }) });
  } else {
    const st = cfbStreams(buf);
    const fh = st.FileHeader ? st.FileHeader() : null;
    const compressed = fh ? (fh[36] & 1) === 1 : true;
    for (const name of Object.keys(st)) {
      if (!/^BIN\w+\.\w+$/i.test(name) || !mime(name)) continue;
      let data = st[name]();
      if (compressed) data = await inflateRaw(data);
      out.push({ name, blob: new Blob([data], { type: mime(name) }) });
    }
  }
  out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return out;
}

/* ---------- 사진 → PDF 설정 (설정 → 사진 → PDF) ----------
 *  clean: 'clean' = 깔끔하게 (그림자·누런 빛을 걷어 내 종이처럼 하얗게 · 색은 남겨요) · 'bw' = 흑백 스캔처럼 · 'off' = 사진 그대로
 *  paper: 'a4' · 'letter' · 'orig' (PDF로 저장할 때 쪽 크기 · 사진 크기 그대로)
 *  자동 인식(Audiveris)에는 언제나 다듬지 않은 원래 사진을 보내요 (시험해 둔 인식 결과가 그대로이게)
 */
const PhotoPdf = {
  get() {
    let p = {}; try { p = JSON.parse(localStorage.getItem('bflat.photoPdf') || '{}'); } catch (e) { }
    return { clean: ['clean', 'bw', 'off'].includes(p.clean) ? p.clean : 'clean', paper: ['a4', 'letter', 'orig'].includes(p.paper) ? p.paper : 'a4' };
  },
  set(p) { try { localStorage.setItem('bflat.photoPdf', JSON.stringify(Object.assign(this.get(), p))); } catch (e) { } },
};

/* ---------- 그림 → PDF ---------- */
function loadImgEl(blob) {
  const url = URL.createObjectURL(blob);
  const img = new Image(); img.src = url;
  return img.decode().then(() => img).finally(() => setTimeout(() => URL.revokeObjectURL(url), 1000));
}
/** 이 화면(브라우저)이 못 읽는 사진(HEIC 고효율 사진 등) → 앱(PC 프로그램 · 안드로이드 앱)이 JPG로 바꿔 줘요 */
async function nativeDecode(blob) {
  try {
    const b64 = await blobToB64(blob);
    let out = null;
    if (window.AndroidBridge && window.AndroidBridge.decodeImage) out = window.AndroidBridge.decodeImage(b64);
    else if (typeof Native === 'function' && Native() && Native().decode_image) out = await Native().decode_image(b64);
    if (!out) return null;
    return new Blob([Uint8Array.from(atob(out), c => c.charCodeAt(0))], { type: 'image/jpeg' });
  } catch (e) { return null; }
}
async function loadBitmap(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { }   // 사진 방향(EXIF) 반영
  try { return await loadImgEl(blob); } catch (e) { }       // createImageBitmap 이 못 읽는 형식(일부 BMP·TIFF)은 <img>로
  const jpg = await nativeDecode(blob);
  if (!jpg) throw new Error('decode');
  try { return await createImageBitmap(jpg); } catch (e) { return await loadImgEl(jpg); }
}
/**
 * 사진 → 종이처럼 (캔버스를 그 자리에서 바꿔요)
 *  1) 종이 밝기 지도: 작게 줄인 그림을 40칸쯤으로 나눠 칸마다 가장 밝은 10% 점의 색 = 그 자리 종이 색
 *     (음표·오선은 가늘고 어두워서 빠져요) → 둘레 칸과 비교해 부드럽게
 *  2) 점마다 원래 색 ÷ 종이 색 → 그림자·누런 조명이 사라지고 종이는 하얗게
 *  3) 밝기 범위 늘리기: 종이에 남은 잡티는 흰색으로, 잉크는 더 진하게
 *  mode 'bw' 는 회색조(흑백 스캔처럼)
 */
function paperize(cv, mode) {
  const w = cv.width, h = cv.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const sc = Math.min(1, 600 / Math.max(w, h)), sw = Math.max(16, Math.round(w * sc)), sh = Math.max(16, Math.round(h * sc));
  const sm = document.createElement('canvas'); sm.width = sw; sm.height = sh;
  const sctx = sm.getContext('2d', { willReadFrequently: true });
  sctx.imageSmoothingQuality = 'high'; sctx.drawImage(cv, 0, 0, sw, sh);
  const sd = sctx.getImageData(0, 0, sw, sh).data;
  const B = Math.max(6, Math.round(Math.max(sw, sh) / 40)), gw = Math.ceil(sw / B), gh = Math.ceil(sh / B);
  let g = new Float32Array(gw * gh * 3);
  const L = new Float32Array(B * B), I = new Int32Array(B * B);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    let n = 0;
    for (let y = gy * B, y1 = Math.min(sh, y + B); y < y1; y++) for (let x = gx * B, x1 = Math.min(sw, x + B); x < x1; x++) {
      const i = (y * sw + x) * 4; L[n] = sd[i] * .299 + sd[i + 1] * .587 + sd[i + 2] * .114; I[n++] = i;
    }
    const thr = Float32Array.from(L.subarray(0, n)).sort()[Math.floor(n * 0.9)];
    let r = 0, gg = 0, b = 0, c = 0;
    for (let k = 0; k < n; k++) if (L[k] >= thr) { const i = I[k]; r += sd[i]; gg += sd[i + 1]; b += sd[i + 2]; c++; }
    const o = (gy * gw + gx) * 3; g[o] = r / c; g[o + 1] = gg / c; g[o + 2] = b / c;
  }
  // 둘레에서 가장 밝은 값(음표가 빽빽한 칸 보정) → 3×3 평균으로 부드럽게
  const pass = (src, fn) => {
    const out = new Float32Array(src.length);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) for (let ch = 0; ch < 3; ch++) {
      let acc = 0, cnt = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = gy + dy, xx = gx + dx; if (yy < 0 || xx < 0 || yy >= gh || xx >= gw) continue;
        const v = src[(yy * gw + xx) * 3 + ch]; if (fn === 'max') acc = Math.max(acc, v); else { acc += v; cnt++; }
      }
      out[(gy * gw + gx) * 3 + ch] = fn === 'max' ? acc : acc / cnt;
    }
    return out;
  };
  g = pass(pass(g, 'max'), 'mean');
  for (let k = 0; k < g.length; k++) g[k] = Math.max(60, g[k]);      // 아주 어두운 곳(책상 등)은 너무 밝히지 않게
  // 밝기 범위: 종이를 나눈 뒤의 밝기 분포에서 잉크(아래 0.5%)와 종이(가운데값)
  const hist = new Uint32Array(256);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const i = (y * sw + x) * 4, o = (Math.min(gh - 1, Math.floor(y / B)) * gw + Math.min(gw - 1, Math.floor(x / B))) * 3;
    const v = (sd[i] * .299 + sd[i + 1] * .587 + sd[i + 2] * .114) / (g[o] * .299 + g[o + 1] * .587 + g[o + 2] * .114) * 255;
    hist[Math.max(0, Math.min(255, v | 0))]++;
  }
  const tot = sw * sh, pct = p => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= tot * p) return v; } return 255; };
  let black = Math.min(110, pct(0.005)), white = Math.max(180, Math.min(245, pct(0.5) - 12));
  if (white - black < 60) { black = 0; white = 255; }
  const lut = new Uint8ClampedArray(512);
  for (let v = 0; v < 512; v++) lut[v] = Math.round((Math.min(255, v) - black) * 255 / (white - black));
  // 원래 크기로: 칸 가운데 사이를 이어서(쌍선형) 종이 색을 구해요 · 메모리를 아끼려고 256줄씩
  const cx0 = new Int32Array(w), cx1 = new Int32Array(w), fxA = new Float32Array(w);
  for (let x = 0; x < w; x++) { const u = Math.max(0, x * sc / B - 0.5), i0 = Math.min(gw - 1, Math.floor(u)); cx0[x] = i0 * 3; cx1[x] = Math.min(gw - 1, i0 + 1) * 3; fxA[x] = Math.min(1, u - i0); }
  const row = new Float32Array(gw * 3), bw = mode === 'bw';
  for (let y0 = 0; y0 < h; y0 += 256) {
    const sh2 = Math.min(256, h - y0), im = ctx.getImageData(0, y0, w, sh2), d = im.data;
    for (let yy = 0; yy < sh2; yy++) {
      const v = Math.max(0, (y0 + yy) * sc / B - 0.5), r0 = Math.min(gh - 1, Math.floor(v)), r1 = Math.min(gh - 1, r0 + 1), fy = Math.min(1, v - r0);
      for (let k = 0; k < gw * 3; k++) row[k] = g[r0 * gw * 3 + k] * (1 - fy) + g[r1 * gw * 3 + k] * fy;
      for (let x = 0, i = yy * w * 4; x < w; x++, i += 4) {
        const a = cx0[x], b2 = cx1[x], f = fxA[x];
        const br = row[a] + (row[b2] - row[a]) * f, bg = row[a + 1] + (row[b2 + 1] - row[a + 1]) * f, bb = row[a + 2] + (row[b2 + 2] - row[a + 2]) * f;
        if (bw) {
          const o = lut[Math.min(511, ((d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) * 255 / (br * .299 + bg * .587 + bb * .114)) | 0)];
          d[i] = d[i + 1] = d[i + 2] = o;
        } else {
          d[i] = lut[Math.min(511, (d[i] * 255 / br) | 0)]; d[i + 1] = lut[Math.min(511, (d[i + 1] * 255 / bg) | 0)]; d[i + 2] = lut[Math.min(511, (d[i + 2] * 255 / bb) | 0)];
        }
      }
    }
    ctx.putImageData(im, 0, y0);
  }
  sm.width = sm.height = 0;
}
/**
 * 악보를 찍은 사진(캔버스) → 악보 종이만 반듯하게 펴서 흰 종이 + 검은 잉크로 (처음 화면의 작은 그림용 · 새 캔버스를 돌려줘요)
 *  1) 작게 줄이고 음표를 메워서(밝은 쪽으로 넓혔다 되돌리기) 밝은 종이 ↔ 어두운 책상을 나눠요
 *  2) 가장 큰 밝은 덩어리 = 종이 → 네 귀퉁이를 찾아 반듯하게 펴요 (책상 · 나무 무늬가 안 남게)
 *  3) 네모로 안 보이면 펴지 않고 종이 밖만 하얗게 · 종이와 바탕이 안 나뉘면(화면 캡처 · 스캔) 그림 전체
 */
function paperOnly(src, W = 900) {
  const w0 = src.width, h0 = src.height, sc = Math.min(1, 240 / Math.max(w0, h0)), w = Math.max(8, Math.round(w0 * sc)), h = Math.max(8, Math.round(h0 * sc)), N = w * h;
  const mk = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; }, cx = c => c.getContext('2d', { willReadFrequently: true });
  // 한 번에 확 줄이면 얇은 줄이 들쭉날쭉해서 반씩 줄여요
  let half = src; while (half.width > w * 2) { const c = mk(Math.ceil(half.width / 2), Math.ceil(half.height / 2)); cx(c).drawImage(half, 0, 0, c.width, c.height); half = c; }
  const sm = mk(w, h); cx(sm).drawImage(half, 0, 0, w, h);
  const d = cx(sm).getImageData(0, 0, w, h).data; let v = new Uint8Array(N);
  for (let i = 0; i < N; i++) v[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);      // 누런 나무는 파랑이 낮아서 가장 낮은 색으로 봐요
  const run = (s, f, r) => {       // 가로 → 세로로 r칸 안의 가장 큰(작은) 값
    const a = new Uint8Array(N), b = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = s[y * w + x]; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = f(m, s[y * w + k]); a[y * w + x] = m; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = a[y * w + x]; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = f(m, a[k * w + x]); b[y * w + x] = m; }
    return b;
  };
  v = run(run(v, Math.max, 3), Math.min, 3);
  // 밝은 쪽 · 어두운 쪽 나누기 (오츠)
  const H = new Uint32Array(256); let sum = 0; for (const x of v) { H[x]++; sum += x; }
  let best = -1, th = 0, nb = 0, sb = 0, lo = 0, hi = 0, nlo = 0;
  for (let k = 0; k < 255; k++) { nb += H[k]; sb += k * H[k]; const nf = N - nb; if (!nb || !nf) continue; const a = sb / nb, b = (sum - sb) / nf, q = nb * nf * (b - a) * (b - a); if (q > best) { best = q; th = k; lo = a; hi = b; nlo = nb; } }
  let quad = null, mask = null;
  if (hi - lo > 40 && nlo > N * .015 && nlo < N * .8) {
    // 가장 큰 밝은 덩어리
    const id = new Int32Array(N), st = new Int32Array(N); let big = 0, bn = 0, c = 0;
    for (let i = 0; i < N; i++) if (v[i] > th && !id[i]) {
      let n = 0, s = 0; c++; id[i] = c; st[s++] = i;
      while (s) { const p = st[--s], x = p % w; n++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < N && v[q] > th && !id[q]) { id[q] = c; st[s++] = q; } }
      if (n > bn) { bn = n; big = c; }
    }
    if (bn > N * .2) {
      const C = [[1e9], [1e9], [1e9], [1e9]];     // 왼쪽 위 · 오른쪽 위 · 오른쪽 아래 · 왼쪽 아래
      for (let i = 0; i < N; i++) if (id[i] === big) { const x = i % w, y = (i / w) | 0; [x + y, y - x, -x - y, x - y].forEach((s, k) => { if (s < C[k][0]) C[k] = [s, x, y]; }); }
      const P = C.map(([, x, y]) => [x + (x > w / 2 ? 1 : 0), y + (y > h / 2 ? 1 : 0)]);
      const area = Math.abs(P.reduce((a, p, k) => { const q = P[(k + 1) % 4]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
      const len = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), side = [len(0, 1), len(1, 2), len(2, 3), len(3, 0)];
      if (bn > area * .88 && bn < area * 1.12 && Math.min(side[0], side[2]) > Math.max(side[0], side[2]) * .6 && Math.min(side[1], side[3]) > Math.max(side[1], side[3]) * .6) quad = { P, r: (side[1] + side[3]) / (side[0] + side[2]) };
      else if (bn > N * .4 && id[((h >> 1) * w) + (w >> 1)] === big) { mask = new Uint8Array(N); for (let i = 0; i < N; i++) mask[i] = id[i] === big ? 1 : 0; mask = run(mask, Math.min, 1); }
    }
  }
  const r = quad ? Math.max(.4, Math.min(2.5, quad.r)) : h0 / w0, S = cx(src).getImageData(0, 0, w0, h0).data, out = mk(W, Math.round(W * r)), oh = out.height, ox = cx(out), im = ox.createImageData(W, oh), o = im.data;
  // 네모(0~1) → 사진 속 네 귀퉁이 (원근까지)
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = (quad ? quad.P : [[0, 0], [w, 0], [w, h], [0, h]]).map(p => [p[0] / w * w0, p[1] / h * h0]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det, e = (dx1 * dy3 - dx3 * dy1) / det, A = x1 - x0 + g * x1, B = x3 - x0 + e * x3, D = y1 - y0 + g * y1, E = y3 - y0 + e * y3;
  const n = Math.max(1, Math.min(4, Math.round(w0 * (quad ? (Math.abs(x1 - x0) / w0) : 1) / W))), M = quad ? .005 : 0;   // 큰 사진은 여러 점을 평균 · 가장자리는 조금 안쪽으로
  for (let y = 0; y < oh; y++) for (let x = 0; x < W; x++) {
    let R = 0, G = 0, Bl = 0;
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const u = M + (x + (k + .5) / n) / W * (1 - 2 * M), t = M + (y + (j + .5) / n) / oh * (1 - 2 * M), z = g * u + e * t + 1;
      const px = Math.max(0, Math.min(w0 - 1.001, (A * u + B * t + x0) / z - .5)), py = Math.max(0, Math.min(h0 - 1.001, (D * u + E * t + y0) / z - .5)), ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy;
      const a = (iy * w0 + ix) * 4, b = a + 4, c = a + w0 * 4, q = c + 4, wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
      R += S[a] * wa + S[b] * wb + S[c] * wc + S[q] * wd; G += S[a + 1] * wa + S[b + 1] * wb + S[c + 1] * wc + S[q + 1] * wd; Bl += S[a + 2] * wa + S[b + 2] * wb + S[c + 2] * wc + S[q + 2] * wd;
    }
    const i = (y * W + x) * 4, nn = n * n; o[i] = R / nn; o[i + 1] = G / nn; o[i + 2] = Bl / nn; o[i + 3] = 255;
    if (mask && !mask[Math.min(h - 1, (y / oh * h) | 0) * w + Math.min(w - 1, (x / W * w) | 0)]) o[i] = o[i + 1] = o[i + 2] = 255;
  }
  ox.putImageData(im, 0, 0); paperize(out, 'bw');
  if (quad) {
    // 가장자리에 남은 책상 · 그림자 자국 지우기: 가장자리를 따라 길게(변의 5% 넘게) 이어진 어두운 띠만, 바깥 4% 안에서 (음자리표 · 제목처럼 가장자리에 닿은 글자는 남겨요)
    const q = ox.getImageData(0, 0, W, oh), p = q.data, b = Math.round(W * .04);
    for (const [len, at] of [[W, (i, k) => k * W + i], [W, (i, k) => (oh - 1 - k) * W + i], [oh, (i, k) => i * W + k], [oh, (i, k) => i * W + W - 1 - k]]) {
      const need = len * .05, dark = i => p[at(i, 0) * 4] <= 225 || p[at(i, 1) * 4] <= 225;
      for (let i = 0; i < len; i++) {
        if (!dark(i)) continue; let j = i; while (j < len && dark(j)) j++;
        if (j - i >= need) for (let x = i; x < j; x++) for (let k = 0; k < b; k++) { const a = at(x, k) * 4; if (k > 1 && p[a] > 225) break; p[a] = p[a + 1] = p[a + 2] = 255; }
        i = j;
      }
    }
    ox.putImageData(q, 0, 0);
  }
  out._found = quad ? 'quad' : mask ? 'mask' : 'all';
  return out;
}
/** 종이만 남긴 그림 → A4 작은 그림 (가로 w): 잉크가 있는 곳을 재서 여백을 늘 같게 · 위 10%는 비워서 왼쪽 위 딱지가 악보를 안 가려요 */
function paperThumb(cv, w = 360) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, row = new Uint32Array(H), col = new Uint32Array(W);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] < 140) { row[y]++; col[x]++; }
  const span = (a, n) => { let s = 0, e = n - 1; while (s < e && a[s] < 3) s++; while (e > s && a[e] < 3) e--; return e - s < n * .1 ? [0, n] : [Math.max(0, s - 3), Math.min(n, e + 4)]; };
  const [x0, x1] = span(col, W), [y0, y1] = span(row, H), h = Math.round(w * 1.4142), k = Math.min(w * .88 / (x1 - x0), h * .85 / (y1 - y0)), dw = (x1 - x0) * k, dh = (y1 - y0) * k;
  const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
  x.drawImage(cv, x0, y0, x1 - x0, y1 - y0, (w - dw) / 2, h * .1, dw, dh);
  return o;
}
const canvasJpeg = async (cv, q) => new Uint8Array(await (await new Promise(res => cv.toBlob(res, 'image/jpeg', q || 0.93))).arrayBuffer());
/** 사진 한 장 → 쪽 하나 { w, h, jpg(원래), clean(다듬은 것 · 끄면 null), space, srcW } · 못 쓰면 null */
async function imageToPage(blob, cleanMode) {
  let bmp;
  try { bmp = await loadBitmap(blob); } catch (e) { return null; }
  const w0 = bmp.width, h0 = bmp.height;
  if (w0 < 200 || h0 < 200) return null;          // 아주 작은 그림(아이콘·도장 등)은 빼요
  let sp = estimateInterline(bmp);
  if (!sp) {
    // 그림자·누런 조명이 진한 사진은 오선을 못 찾아요 → 종이처럼 다듬은 사본에서 다시 재요 (원래 사진에서 찾으면 예전과 똑같이)
    try {
      const k = Math.min(1, 2400 / w0), tc = document.createElement('canvas'); tc.width = Math.round(w0 * k); tc.height = Math.round(h0 * k);
      const tx = tc.getContext('2d', { willReadFrequently: true }); tx.fillStyle = '#fff'; tx.fillRect(0, 0, tc.width, tc.height); tx.drawImage(bmp, 0, 0, tc.width, tc.height);
      paperize(tc, 'bw'); const s2 = estimateInterline(tc); if (s2) sp = s2 / k;
      tc.width = tc.height = 0;
    } catch (e) { }
  }
  // 키우는 정도: 오선 간격이 약 18px가 되게 (시험: 이렇게 하면 같은 악보 PDF와 결과가 거의 같아요 ·
  //   가로 2000px에 맞추던 예전 방식은 어떤 크기(예: 가로 1500px 캡처)에서 줄을 잘못 묶었어요) · 오선을 못 찾으면 예전처럼 가로 2000px
  const scale = sp ? Math.min(4, Math.max(1, 18 / sp)) : Math.min(4, Math.max(1, 2000 / w0)), w = Math.round(w0 * scale), h = Math.round(h0 * scale);
  if (w * h > 40e6) return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);           // 투명한 PNG는 흰 바탕
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();
  const jpg = await canvasJpeg(cv);
  let clean = null;
  if (cleanMode && cleanMode !== 'off') { try { paperize(cv, cleanMode); clean = await canvasJpeg(cv, 0.92); } catch (e) { console.error(e); } }
  cv.width = cv.height = 0;
  return { w, h, jpg, clean, space: sp, srcW: w0 };
}
/** 이미 만든 쪽을 다른 방식으로 다시 다듬기 (설정을 바꿨을 때) */
async function recleanPage(p, cleanMode) {
  if (!cleanMode || cleanMode === 'off') return Object.assign({}, p, { clean: null });
  const bmp = await loadBitmap(new Blob([p.jpg], { type: 'image/jpeg' }));
  const cv = document.createElement('canvas'); cv.width = p.w; cv.height = p.h;
  cv.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, p.w, p.h);
  if (bmp.close) bmp.close();
  paperize(cv, cleanMode);
  const clean = await canvasJpeg(cv, 0.92); cv.width = cv.height = 0;
  return Object.assign({}, p, { clean });
}
const PAPER_PT = { a4: [595.28, 841.89], letter: [612, 792] };
/**
 * 쪽들 → PDF Blob
 *  which 'raw' = 원래 사진 (자동 인식용) · 'clean' = 다듬은 것 (없으면 원래 사진)
 *  paper 'orig' = 300dpi로 본 사진 크기 그대로 (자동 인식·계이름 넣기는 이 크기여야 위치가 맞아요)
 *        'a4' · 'letter' = 그 종이에 여백 두고 맞춰요 (가로로 긴 사진은 종이도 가로로)
 */
function pagesToPdf(pages, which, paper) {
  const sz = PAPER_PT[paper];
  return jpegPagesToPdf(pages.map(p => {
    const jpg = which === 'clean' && p.clean ? p.clean : p.jpg;
    if (!sz) return { w: p.w, h: p.h, jpg, pw: p.w * 72 / 300, ph: p.h * 72 / 300 };   // 쪽 크기: 300dpi로 보고 (가로 2000px ≈ 17cm)
    const land = p.w > p.h * 1.05, pw = land ? sz[1] : sz[0], ph = land ? sz[0] : sz[1], m = 22;
    const dw = Math.min(pw - 2 * m, (ph - 2 * m) * p.w / p.h), dh = dw * p.h / p.w;
    return { w: p.w, h: p.h, jpg, pw, ph, box: [(pw - dw) / 2, ph - m - dh, dw, dh] };   // 가운데 · 위쪽에 붙여서
  }));
}
/**
 * 그림들 → 한 장에 한 쪽인 PDF (JPEG로 넣어요)
 *  - 오선 간격이 18px보다 좁으면 그만큼 키워요 (캡처·작은 그림은 오선 간격이 좁아서 인식이 잘 안 돼요)
 *  - 아주 작은 그림(가로·세로 200px 미만: 아이콘·도장 등)은 빼요
 * → { blob, pages, skipped, data(쪽 목록) }
 */
async function imagesToPdf(blobs, cleanMode) {
  const data = [];
  let skipped = 0, space = null, srcW = 0;
  for (const b of blobs) {
    const p = await imageToPage(b, cleanMode);
    if (!p) { skipped++; continue; }
    if (p.space && (space === null || p.space < space)) { space = p.space; srcW = p.srcW; }          // 가장 작은 쪽 기준
    data.push(p);
  }
  if (!data.length) return { blob: null, pages: 0, skipped };
  return { blob: pagesToPdf(data, 'raw', 'orig'), pages: data.length, skipped, space, srcW, data };
}
/**
 * 그림에서 오선 간격(줄과 줄 사이, 원래 그림의 픽셀) 재기 → 숫자 또는 null(오선을 못 찾음)
 * 자동 인식(Audiveris)은 오선 간격이 너무 좁은 그림(인터넷에서 받은 작은 그림 등)을 잘 못 읽어요.
 * 시험해 보니: 약 9px 이상이면 잘 읽고, 6~7px 이하면 마디·박자·가사를 많이 틀려요 (키워서 넣어도 비슷해요)
 */
function estimateInterline(src) {
  try {
    const W0 = src.width, H0 = src.height, sc = Math.min(1, 2400 / W0), W = Math.round(W0 * sc), H = Math.round(H0 * sc);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(src, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    // 가로줄마다 어두운 점 비율 → 오선(길게 가로지르는 줄)이 있는 줄
    const rows = new Float32Array(H);
    for (let y = 0; y < H; y++) { let c = 0; for (let x = 0, i = y * W * 4; x < W; x++, i += 4) if (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114 < 185) c++; rows[y] = c / W; }
    const centers = []; let s = -1, ws = 0, ys = 0;
    for (let y = 0; y <= H; y++) {
      if (y < H && rows[y] > 0.22) { if (s < 0) { s = y; ws = 0; ys = 0; } ws += rows[y]; ys += rows[y] * y; }
      else if (s >= 0) { centers.push(ys / ws); s = -1; }
    }
    const diffs = []; for (let i = 1; i < centers.length; i++) { const g = centers[i] - centers[i - 1]; if (g > 1.5 && g < H / 15) diffs.push(g); }
    if (diffs.length < 4) return null;
    diffs.sort((a, b) => a - b);
    // 오선 안의 간격 = 가장 흔한 작은 간격
    const low = diffs.slice(0, Math.max(4, Math.ceil(diffs.length * 0.6))), med = low[Math.floor(low.length / 2)];
    const near = diffs.filter(g => Math.abs(g - med) <= med * 0.2);
    if (near.length < 4) return null;
    return near.reduce((a, b) => a + b, 0) / near.length / sc;
  } catch (e) { return null; }
}
function jpegPagesToPdf(pages) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (id, body, stream) => {
    offs[id] = len;
    if (stream) { push(`${id} 0 obj\n${body}\nstream\n`); push(stream); push('\nendstream\nendobj\n'); }
    else push(`${id} 0 obj\n${body}\nendobj\n`);
  };
  push(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));   // %PDF-1.4 + 이진 표시
  const n = pages.length, pageId = k => 3 + k * 3;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${pages.map((_, k) => `${pageId(k)} 0 R`).join(' ')}] >>`);
  pages.forEach((p, k) => {
    const id = pageId(k), pw = p.pw.toFixed(2), ph = p.ph.toFixed(2);
    const bx = p.box ? p.box.map(v => v.toFixed(2)) : ['0', '0', pw, ph];      // 그림 자리 (x y 폭 높이 · 없으면 쪽 전체)
    const content = enc.encode(`q ${bx[2]} 0 0 ${bx[3]} ${bx[0]} ${bx[1]} cm /Im0 Do Q`);
    obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    obj(id + 1, `<< /Length ${content.length} >>`, content);
    obj(id + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>`, p.jpg);
  });
  const size = 3 + n * 3, xref = len;
  let xr = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let id = 1; id < size; id++) xr += String(offs[id]).padStart(10, '0') + ' 00000 n \n';
  push(xr + `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
/** 다듬은 PDF(화면·계이름·저장용) · 원래 PDF(자동 인식용) 두 개 → File 들 */
function photoPdfFiles(data, base) {
  const raw = new File([pagesToPdf(data, 'raw', 'orig')], base + '.pdf', { type: 'application/pdf' });
  const cleaned = data.some(p => p.clean) ? new File([pagesToPdf(data, 'clean', 'orig')], base + '.pdf', { type: 'application/pdf' }) : raw;
  return { file: cleaned, omrFile: raw };
}
/**
 * 악보 파일(PDF · 사진 · 한글) → PDF 파일 · 사진 여러 장을 고르면 한 장에 한 쪽인 PDF 하나로
 * → { file: 보여 줄 PDF, omrFile: 자동 인식에 보낼 PDF, data: 쪽 목록, kind: 'pdf'|'image'|'hwp', pages, skipped }  (못 바꾸면 error)
 */
async function scoreSourceToPdf(files, cleanMode) {
  files = Array.isArray(files) ? files : [files];
  const first = files[0], name = first.name || 'score';
  if (/\.pdf$/i.test(name)) return { file: first, kind: 'pdf' };
  const base = name.replace(/\.[^.]+$/, '');
  let blobs = [], kind = 'image';
  for (const f of files) {
    const nm = f.name || '';
    if (SCORE_IMG_EXT.test(nm)) blobs.push(f);
    else if (SCORE_DOC_EXT.test(nm)) {
      kind = 'hwp';
      let imgs;
      try { imgs = (await hwpImages(f)).map(x => x.blob); }
      catch (e) { console.error(e); if (files.length === 1) return { error: 'hwpRead', kind }; continue; }
      if (!imgs.length && files.length === 1) return { error: 'hwpNoImage', kind };
      blobs.push(...imgs);
    }
  }
  if (!blobs.length) return { error: kind === 'hwp' ? 'hwpNoImage' : 'type', kind };
  const r = await imagesToPdf(blobs, cleanMode);
  if (!r.blob) return { error: kind === 'hwp' ? 'hwpNoImage' : (files.some(f => /\.(heic|heif|avif)$/i.test(f.name || '')) ? 'heic' : 'image'), kind, skipped: r.skipped };
  return Object.assign(photoPdfFiles(r.data, base), { data: r.data, base, kind, pages: r.pages, skipped: r.skipped, srcName: name, space: r.space, srcW: r.srcW });
}
