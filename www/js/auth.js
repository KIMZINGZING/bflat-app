'use strict';
/* ===== BFlat Studio — 회원 가입 · 로그인 (이메일 + 비밀번호 · 이메일 인증) =====
 * Firebase Authentication 의 REST 주소를 바로 불러요 (따로 받을 프로그램 없음 · PC 프로그램 · 안드로이드 앱 · 아이폰 웹 앱 똑같이)
 *  - 처음 켤 때: 회원 가입 → 입력한 주소로 인증 메일 → 메일의 링크를 누르면 가입 완료 → 바로 시작
 *  - 한 번 로그인하면 이 기기에 기억해요 → 다음부터는 바로 시작 (인터넷이 없어도 돼요)
 *  - 비밀번호를 잊으면: 로그인 화면 → "비밀번호를 잊었어요" → 가입한 이메일로 재설정 메일
 *  - 설정 → 계정: 이메일 바꾸기(새 주소로 인증 메일 → 링크를 눌러야 바뀜) · 비밀번호 바꾸기 · 로그아웃 · 회원 탈퇴
 * 개인정보: 받는 건 이메일·비밀번호뿐 · 비밀번호는 Google 이 되돌릴 수 없게 암호화(해시)해서 개발자도 못 봐요
 *   이 앱은 비밀번호를 어디에도 저장하지 않아요 (기억하는 건 이메일 · 계정 번호 · 로그인 열쇠(refreshToken) 뿐)
 * 설정은 js/auth-config.js (apiKey 가 비어 있으면 가입 없이 바로 써요)
 */
const Auth = {
  KEY: 'bflat.auth',
  key() { return (window.BFLAT_AUTH && window.BFLAT_AUTH.apiKey || '').trim(); },
  on() { return !!this.key(); },
  get() { try { const a = JSON.parse(localStorage.getItem(this.KEY) || 'null'); return a && a.email && a.refreshToken ? a : null; } catch (e) { return null; } },
  set(a) {
    try {
      const keep = a || this.get();
      if (keep && keep.email) localStorage.setItem(this.KEY + '.last', keep.email);
      if (a) localStorage.setItem(this.KEY, JSON.stringify(a)); else localStorage.removeItem(this.KEY);
    } catch (e) { }
    this.mirror();
  },

  /* ---------- 앱 자체에도 백업: 업데이트로 웹 저장공간이 비어도 로그인 유지 ----------
   * PC 프로그램: %APPDATA%\BFlat Studio\account.dat (윈도우 계정으로 암호화) · 안드로이드: 앱 전용 저장소
   * 지워지는 때: 로그아웃 · 회원 탈퇴 · 앱 삭제 (안드로이드는 앱을 지우면 같이 지워져요) */
  nativeApi(wait) {
    const now = () => {
      const ab = window.AndroidBridge; if (ab && ab.authLoad) return { android: true, b: ab };
      const n = window.pywebview && window.pywebview.api; return n && n.auth_load ? { android: false, b: n } : null;
    };
    const got = now();
    // PC 프로그램은 화면이 뜬 조금 뒤에 연결돼요 (127.0.0.1:5179) → 잠깐 기다려요
    if (got || !wait || !(window.pywebview || /^(127\.0\.0\.1|localhost)$/.test(location.hostname))) return Promise.resolve(got);
    return new Promise(res => {
      const t = setTimeout(() => res(now()), wait);
      window.addEventListener('pywebviewready', () => { clearTimeout(t); res(now()); }, { once: true });
    });
  },
  /** 지금 기억한 계정(없으면 빈 값)을 앱 쪽 백업에 똑같이 써요 */
  async mirror() {
    const n = await this.nativeApi(8000); if (!n) return;
    let s = ''; try { s = localStorage.getItem(this.KEY) || ''; } catch (e) { }
    try { if (n.android) n.b.authSave(s); else await n.b.auth_save(s); } catch (e) { }
  },
  /** 웹 저장공간에 계정이 없을 때: 앱 쪽 백업에서 되살리기 */
  async restore() {
    const n = await this.nativeApi(2500); if (!n) return null;
    let s = ''; try { s = n.android ? n.b.authLoad() : await n.b.auth_load(); } catch (e) { }
    let a = null; try { a = JSON.parse(s || 'null'); } catch (e) { }
    if (!a || !a.email || !a.refreshToken) return null;
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); localStorage.setItem(this.KEY + '.last', a.email); } catch (e) { }
    return a;
  },
  /** 로그아웃한 뒤에도 로그인 칸에 넣어 둘 마지막 이메일 */
  lastEmail() { const a = this.get(); if (a) return a.email; try { return localStorage.getItem(this.KEY + '.last') || ''; } catch (e) { return ''; } },
  lang() { const l = (typeof App !== 'undefined' && App.settings && App.settings.lang) || 'ko'; return /^(en|ja)$/.test(l) ? l : 'ko'; },

  /** Firebase 부르기 → 성공 { ...응답 } · 실패 { error: 'EMAIL_EXISTS' 같은 이름 } */
  async call(path, body, base) {
    const headers = { 'Content-Type': 'application/json', 'X-Firebase-Locale': this.lang() };   // 인증 메일도 화면 언어로
    let res;
    try {
      res = await fetch(`${base || 'https://identitytoolkit.googleapis.com/v1/'}${path}?key=${encodeURIComponent(this.key())}`, { method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store' });
    } catch (e) { return { error: 'NETWORK' }; }
    let data = {}; try { data = await res.json(); } catch (e) { }
    if (!res.ok) {
      const m = (data.error && data.error.message) || ('HTTP_' + res.status);
      return { error: /API key not valid/i.test(m) ? 'BAD_API_KEY' : m.split(/[ :]/)[0] };
    }
    return data;
  },
  signUp(email, password) { return this.call('accounts:signUp', { email, password, returnSecureToken: true }); },
  signIn(email, password) { return this.call('accounts:signInWithPassword', { email, password, returnSecureToken: true }); },
  sendVerify(idToken) { return this.call('accounts:sendOobCode', { requestType: 'VERIFY_EMAIL', idToken }); },
  sendReset(email) { return this.call('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email }); },
  async lookup(idToken) { const r = await this.call('accounts:lookup', { idToken }); return r.error ? r : ((r.users || [])[0] || { error: 'USER_NOT_FOUND' }); },
  deleteAccount(idToken) { return this.call('accounts:delete', { idToken }); },
  /** 비밀번호 바꾸기 (현재 비밀번호로 막 로그인한 출입증 필요) → 새 출입증·열쇠가 와요 · 다른 기기는 다시 로그인 */
  changePassword(idToken, password) { return this.call('accounts:update', { idToken, password, returnSecureToken: true }); },
  /** 이메일 바꾸기: 새 주소로 인증 메일만 보내요 → 그 메일의 링크를 눌러야 실제로 바뀌어요 (예전 주소로는 알림 메일) */
  sendChangeEmail(idToken, newEmail) { return this.call('accounts:sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken, newEmail }); },
  /** 로그인을 풀어야 하는 오류 (계정이 지워짐 · 정지 · 다른 곳에서 비밀번호·이메일이 바뀌어 열쇠가 무효) */
  fatal(code) { return /^(USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN|TOKEN_EXPIRED)$/.test(code || ''); },
  /** 열쇠가 무효가 됐을 때: 로그아웃하고 이유와 함께 로그인 화면 (이메일을 바꾼 중이었으면 새 주소를 넣어 둬요) */
  lost(code) {
    const a = this.get(); if (!a) return;
    const ne = a.newEmail;
    clearInterval(this._ew);
    this.set(null);
    if (ne) { try { localStorage.setItem(this.KEY + '.last', ne); } catch (e) { } }
    const t = code === 'USER_DISABLED' || code === 'USER_NOT_FOUND' ? this.errText(code)
      : ne ? LG(`이메일이 ${ne} 로 바뀌었어요 · 새 이메일로 다시 로그인해 주세요`, `Your email is now ${ne} · please log in with the new email`, `メールアドレスが ${ne} に変わりました · 新しいメールで再ログインしてください`)
        : this.errText('TOKEN_EXPIRED');
    this.show('login', null, t);
  },
  /** 기억해 둔 열쇠(refreshToken)로 새 출입증(idToken) 받기 */
  async refresh(refreshToken) {
    let res;
    try {
      res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(this.key())}`, { method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refreshToken) });
    } catch (e) { return { error: 'NETWORK' }; }
    let d = {}; try { d = await res.json(); } catch (e) { }
    if (!res.ok) return { error: ((d.error && d.error.message) || 'HTTP_' + res.status).split(/[ :]/)[0] };
    return { idToken: d.id_token, refreshToken: d.refresh_token, localId: d.user_id };
  },

  errText(code) {
    const t = {
      EMAIL_EXISTS: LG('이미 가입한 이메일이에요 · "로그인"에서 들어가 주세요 (인증을 아직 안 했으면 로그인하면 인증 메일을 다시 보낼 수 있어요)', 'This email is already registered · please log in (if you have not verified yet, log in to resend the email)', 'このメールは登録済みです · ログインしてください (未認証ならログイン後に認証メールを再送できます)'),
      INVALID_EMAIL: LG('이메일 주소가 올바르지 않아요', 'The email address is not valid', 'メールアドレスが正しくありません'),
      MISSING_EMAIL: LG('이메일을 넣어 주세요', 'Enter your email', 'メールアドレスを入れてください'),
      WEAK_PASSWORD: LG('비밀번호가 너무 짧아요 (8자 이상)', 'Password is too short (8+ characters)', 'パスワードが短すぎます (8文字以上)'),
      MISSING_PASSWORD: LG('비밀번호를 넣어 주세요', 'Enter your password', 'パスワードを入れてください'),
      EMAIL_NOT_FOUND: LG('이메일 또는 비밀번호가 맞지 않아요', 'Wrong email or password', 'メールアドレスまたはパスワードが違います'),
      INVALID_PASSWORD: LG('이메일 또는 비밀번호가 맞지 않아요', 'Wrong email or password', 'メールアドレスまたはパスワードが違います'),
      INVALID_LOGIN_CREDENTIALS: LG('이메일 또는 비밀번호가 맞지 않아요 (아직 가입하지 않았다면 "회원 가입"으로)', 'Wrong email or password (not registered yet? use "Sign up")', 'メールアドレスまたはパスワードが違います (未登録なら「会員登録」へ)'),
      USER_DISABLED: LG('사용이 정지된 계정이에요', 'This account has been disabled', 'このアカウントは停止されています'),
      USER_NOT_FOUND: LG('계정을 찾을 수 없어요 (탈퇴했거나 지워진 계정)', 'Account not found (deleted)', 'アカウントが見つかりません (削除済み)'),
      TOO_MANY_ATTEMPTS_TRY_LATER: LG('너무 여러 번 시도했어요 · 잠시 뒤에 다시 해 주세요', 'Too many attempts · please try again later', '試行回数が多すぎます · しばらくしてからお試しください'),
      NETWORK: LG('인터넷에 연결할 수 없어요 · 처음 가입·로그인할 때는 인터넷이 필요해요', 'No internet · signing up or logging in needs the internet', 'インターネットに接続できません · 登録・ログインにはインターネットが必要です'),
      OPERATION_NOT_ALLOWED: LG('회원 가입 서버 설정이 아직 안 됐어요 (Firebase에서 이메일/비밀번호 로그인을 켜 주세요)', 'Sign-up is not enabled on the server (enable Email/Password in Firebase)', '登録サーバーの設定がまだです (FirebaseでEmail/Passwordを有効に)'),
      PASSWORD_LOGIN_DISABLED: LG('회원 가입 서버 설정이 아직 안 됐어요 (Firebase에서 이메일/비밀번호 로그인을 켜 주세요)', 'Sign-up is not enabled on the server (enable Email/Password in Firebase)', '登録サーバーの設定がまだです (FirebaseでEmail/Passwordを有効に)'),
      BAD_API_KEY: LG('회원 가입 서버 주소(API 키)가 맞지 않아요', 'The sign-up server key (API key) is wrong', '登録サーバーのキー(APIキー)が正しくありません'),
      CREDENTIAL_TOO_OLD_LOGIN_AGAIN: LG('보안을 위해 비밀번호를 다시 넣어 주세요', 'For security, enter your password again', 'セキュリティのため、パスワードをもう一度入れてください'),
      TOKEN_EXPIRED: LG('계정의 비밀번호나 이메일이 바뀌어서 다시 로그인해야 해요', 'Your password or email was changed · please log in again', 'パスワードまたはメールが変更されました · 再ログインしてください'),
      INVALID_REFRESH_TOKEN: LG('계정의 비밀번호나 이메일이 바뀌어서 다시 로그인해야 해요', 'Your password or email was changed · please log in again', 'パスワードまたはメールが変更されました · 再ログインしてください'),
      INVALID_ID_TOKEN: LG('로그인이 오래됐어요 · 다시 시도해 주세요', 'Your login is out of date · please try again', 'ログインが古くなりました · もう一度お試しください'),
      EMAIL_IN_USE: LG('다른 계정이 이미 쓰고 있는 이메일이에요', 'Another account already uses this email', 'このメールは別のアカウントで使われています'),
      SAME_EMAIL: LG('지금 쓰는 이메일과 같아요', 'That is already your email', '今のメールアドレスと同じです'),
      SAME_PASSWORD: LG('지금 비밀번호와 다른 새 비밀번호를 넣어 주세요', 'Choose a new password different from the current one', '今と違う新しいパスワードを入れてください'),
      PW_MISMATCH: LG('새 비밀번호 두 칸이 서로 달라요', 'The two new passwords do not match', '新しいパスワードが一致しません'),
      WRONG_PASSWORD: LG('지금 비밀번호가 맞지 않아요', 'The current password is wrong', '現在のパスワードが違います'),
    }[code];
    return t || LG('잠시 문제가 생겼어요', 'Something went wrong', '問題が発生しました') + ` (${code})`;
  },

  /* ---------- 시작할 때: 로그인돼 있으면 바로 next() · 아니면 가입·로그인 화면 ---------- */
  gate(next) {
    if (!this.on()) { next(); return; }
    const a = this.get();
    if (a) { this.mirror(); this.go(a, next); return; }        // 예전 버전에서 로그인한 것도 앱 쪽에 백업
    // 웹 저장공간이 비었으면(업데이트 등) 앱 쪽 백업에서 되살려요 → 그래도 없을 때만 가입·로그인 화면
    this.restore().then(r => {
      this.go(r, next);
      if (r && r.verified && typeof Cloud !== 'undefined') Cloud.soon(800);
    });
  },
  go(a, next) {
    if (a && a.verified) { next(); this.recheck(); if (a.newEmail) this.watchEmail(); return; }    // 인터넷이 없어도 바로 시작 · 뒤에서 계정 확인
    this.show(a ? 'verify' : 'signup', next);
  },
  /** 뒤에서 조용히: 계정이 지워졌거나 정지됐으면 로그아웃 (인터넷이 없으면 그냥 두기) */
  async recheck() {
    const a = this.get(); if (!a) return;
    const r = await this.refresh(a.refreshToken);
    if (r.error) { if (this.fatal(r.error)) this.lost(r.error); return; }
    const b = Object.assign({}, this.get() || a, { refreshToken: r.refreshToken, checked: Date.now() });
    // 이메일을 바꾸는 중이면: 새 주소의 링크를 눌렀는지 확인 (열쇠가 그대로 살아 있는 경우)
    if (a.newEmail) {
      const u = await this.lookup(r.idToken);
      if (!u.error && u.email && u.email.toLowerCase() !== a.email.toLowerCase()) {
        b.email = u.email; delete b.newEmail; delete b.newEmailAt; clearInterval(this._ew);
        if (typeof toast === 'function') toast(LG(`이메일이 ${u.email} 로 바뀌었어요`, `Your email is now ${u.email}`, `メールアドレスが ${u.email} に変わりました`), 5000);
      } else if (Date.now() - (a.newEmailAt || 0) > 3 * 864e5) { delete b.newEmail; delete b.newEmailAt; clearInterval(this._ew); }   // 3일이 지나면 기다리지 않아요
    }
    this.set(b);
  },
  /** 이메일 바꾸기를 기다리는 동안: 15초마다(화면이 보일 때만) 바뀌었는지 확인 */
  watchEmail() {
    clearInterval(this._ew);
    const a = this.get(); if (!a || !a.newEmail) return;
    this._ew = setInterval(() => { if (!document.hidden) this.recheck(); }, 15000);
  },

  /* ---------- 화면 ---------- */
  root: null, next: null, timer: 0, pending: null,
  show(view, next, msg) {
    if (next !== undefined && next !== null) this.next = next;
    if (!this.root) {
      this.root = document.createElement('div');
      this.root.id = 'authRoot';
      // 이 화면에서 누른 키가 악보 편집 단축키로 가지 않게
      this.root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const b = this.root.querySelector('[data-go]'); if (b) { e.preventDefault(); b.click(); } } });
      this.root.addEventListener('mousedown', e => e.stopPropagation());
      document.body.appendChild(this.root);
    }
    document.body.classList.add('auth-open');
    clearInterval(this.timer);
    this['v_' + view](msg);
    const ins = [...this.root.querySelectorAll('input:not([type=checkbox])')];
    const f = ins.find(i => !i.value) || ins[0]; if (f && !('ontouchstart' in window)) f.focus();
  },
  done() {
    clearInterval(this.timer);
    if (this.root) { this.root.remove(); this.root = null; }
    document.body.classList.remove('auth-open');
    const n = this.next; this.next = null;
    if (n) n();
  },
  frame(title, body) {
    this.root.innerHTML = `<div class="auth-card">
      <div class="auth-logo"><img src="assets/logo.svg" alt=""><b>BFlat Studio</b></div>
      <h2>${title}</h2>${body}</div>`;
  },
  msg(t, bad) { const m = this.root && this.root.querySelector('.auth-msg'); if (m) { m.textContent = t || ''; m.classList.toggle('bad', !!bad); } },
  busy(on) { if (!this.root) return; this.root.querySelectorAll('button,input').forEach(x => { x.disabled = !!on; }); },
  val(id) { const e = this.root.querySelector('#' + id); return e ? e.value.trim() : ''; },

  v_signup(m) {
    this.frame(LG('회원 가입', 'Sign up', '会員登録'), `
      <p class="auth-sub">${LG('이메일과 비밀번호만 있으면 돼요. 가입하면 입력한 이메일로 <b>인증 메일</b>이 가요.', 'Just an email and a password. We will send a <b>verification email</b>.', 'メールアドレスとパスワードだけでOK。登録すると<b>認証メール</b>が届きます。')}</p>
      <label class="fld">${LG('이메일', 'Email', 'メールアドレス')}<input class="inp" id="aEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" placeholder="name@example.com"></label>
      <label class="fld">${LG('비밀번호 (8자 이상)', 'Password (8+ characters)', 'パスワード (8文字以上)')}<span class="auth-pw"><input class="inp" id="aPw" type="password" autocomplete="new-password"><button type="button" class="btn" data-eye>👁</button></span></label>
      <label class="fld">${LG('비밀번호 확인', 'Confirm password', 'パスワード確認')}<input class="inp" id="aPw2" type="password" autocomplete="new-password"></label>
      <label class="chk auth-agree"><input type="checkbox" id="aAgree"> <span>${LG('<b>(필수)</b> 개인정보 수집·이용에 동의해요', '<b>(Required)</b> I agree to the collection and use of personal data', '<b>(必須)</b> 個人情報の収集・利用に同意します')} <a href="#" data-privacy>${LG('내용 보기', 'Details', '内容')}</a></span></label>
      <div class="auth-privacy" hidden>${LG('받는 정보: <b>이메일 주소와 비밀번호뿐</b>이에요 (이름·전화번호·생일 같은 건 받지 않아요) · 비밀번호: 되돌릴 수 없게 암호화(해시)되어 저장돼서 <b>개발자(운영자)를 포함해 아무도 볼 수 없어요</b> · 이메일: 인증 메일·비밀번호 찾기·이메일 변경 메일을 보내는 데만 쓰고, 광고나 다른 곳에 주지 않아요 (메일을 보내야 해서 Google Firebase에 보관돼요) · "내 악보함"에 저장한 악보: 같은 계정의 PC·휴대폰·태블릿끼리 맞추려고 계정에 올라가요 (설정 → 계정에서 끌 수 있어요) · 보관: 회원 탈퇴할 때까지 (설정 → 계정 → 회원 탈퇴로 계정과 올린 악보가 바로 지워져요) · 이메일과 비밀번호는 설정 → 계정에서 언제든 바꿀 수 있어요. 동의하지 않으면 가입할 수 없어요.',
        'We collect <b>only your email address and password</b> (no name, phone number or birthday) · Password: stored with one-way encryption (hashing), so <b>nobody, including the developer, can read it</b> · Email: used only to send verification, password reset and email change emails, never for ads or shared with anyone (it is kept by Google Firebase so those emails can be sent) · Scores in "My scores": uploaded to your account to sync your PC, phone and tablet (can be turned off in Settings → Account) · Kept until you delete your account (Settings → Account → Delete account removes the account and uploaded scores at once) · You can change your email and password any time in Settings → Account. You cannot sign up without agreeing.',
        '収集するのは<b>メールアドレスとパスワードだけ</b>です (名前・電話番号・誕生日などは受け取りません) · パスワード: 元に戻せない暗号化(ハッシュ)で保存され、<b>開発者を含め誰も見ることができません</b> · メール: 認証・パスワード再設定・メール変更のメール送信にのみ使い、広告や第三者には提供しません (メール送信のため Google Firebase に保管されます) · 「マイ楽譜」の楽譜: 同じアカウントのPC・スマホ・タブレット間で同期するためアカウントにアップロードされます (設定 → アカウントでオフにできます) · 保管: 退会まで (設定 → アカウント → 退会でアカウントとアップロードした楽譜がすぐ削除) · メールとパスワードは設定 → アカウントでいつでも変更できます。同意しないと登録できません。')}</div>
      <p class="auth-msg"></p>
      <button class="btn primary auth-go" data-go>${LG('가입하고 인증 메일 받기', 'Sign up & send email', '登録して認証メールを受け取る')}</button>
      <p class="auth-alt">${LG('이미 계정이 있나요?', 'Already have an account?', 'アカウントをお持ちですか?')} <a href="#" data-view="login">${LG('로그인', 'Log in', 'ログイン')}</a></p>`);
    this.common(m);
    this.root.querySelector('[data-privacy]').addEventListener('click', e => { e.preventDefault(); const p = this.root.querySelector('.auth-privacy'); p.hidden = !p.hidden; });
    this.root.querySelector('[data-go]').addEventListener('click', async () => {
      const email = this.val('aEmail'), pw = this.root.querySelector('#aPw').value, pw2 = this.root.querySelector('#aPw2').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.msg(this.errText('INVALID_EMAIL'), true);
      if (pw.length < 8) return this.msg(this.errText('WEAK_PASSWORD'), true);
      if (pw !== pw2) return this.msg(LG('비밀번호 두 칸이 서로 달라요', 'The two passwords do not match', 'パスワードが一致しません'), true);
      if (!this.root.querySelector('#aAgree').checked) return this.msg(LG('개인정보 수집·이용에 동의해야 가입할 수 있어요', 'Please agree to the privacy terms to sign up', '個人情報の収集・利用に同意してください'), true);
      this.busy(true); this.msg(LG('가입하는 중…', 'Signing up…', '登録中…'));
      const r = await this.signUp(email, pw);
      if (r.error) { this.busy(false); return this.msg(this.errText(r.error), true); }
      const s = await this.sendVerify(r.idToken);
      this.pending = { email: r.email || email, uid: r.localId, idToken: r.idToken, refreshToken: r.refreshToken, at: Date.now() };
      this.set({ email: this.pending.email, uid: r.localId, refreshToken: r.refreshToken, verified: false, agreedAt: Date.now() });
      this.show('verify', null, s.error ? this.errText(s.error) : '');
    });
  },

  v_login(m) {
    this.frame(LG('로그인', 'Log in', 'ログイン'), `
      <label class="fld">${LG('이메일', 'Email', 'メールアドレス')}<input class="inp" id="aEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" value="${esc(this.lastEmail())}"></label>
      <label class="fld">${LG('비밀번호', 'Password', 'パスワード')}<span class="auth-pw"><input class="inp" id="aPw" type="password" autocomplete="current-password"><button type="button" class="btn" data-eye>👁</button></span></label>
      <p class="auth-msg"></p>
      <button class="btn primary auth-go" data-go>${LG('로그인', 'Log in', 'ログイン')}</button>
      <p class="auth-alt"><a href="#" data-reset>${LG('비밀번호를 잊었어요', 'Forgot password?', 'パスワードを忘れた')}</a> · <a href="#" data-view="signup">${LG('회원 가입', 'Sign up', '会員登録')}</a></p>`);
    this.common(m);
    this.root.querySelector('[data-reset]').addEventListener('click', e => {
      e.preventDefault();
      this.resetEmail = this.val('aEmail');     // 넣어 둔 이메일을 비밀번호 찾기 칸에 그대로
      this.show('reset');
    });
    this.root.querySelector('[data-go]').addEventListener('click', async () => {
      const email = this.val('aEmail'), pw = this.root.querySelector('#aPw').value;
      if (!email) return this.msg(this.errText('MISSING_EMAIL'), true);
      if (!pw) return this.msg(this.errText('MISSING_PASSWORD'), true);
      this.busy(true); this.msg(LG('로그인하는 중…', 'Logging in…', 'ログイン中…'));
      const r = await this.signIn(email, pw);
      if (r.error) { this.busy(false); return this.msg(this.errText(r.error), true); }
      const u = await this.lookup(r.idToken);
      if (u.error) { this.busy(false); return this.msg(this.errText(u.error), true); }
      const acc = { email: r.email || email, uid: r.localId, refreshToken: r.refreshToken, verified: !!u.emailVerified, agreedAt: (this.get() || {}).agreedAt || Date.now() };
      this.set(acc);
      if (acc.verified) { this.welcome(LG('로그인했어요', 'Logged in', 'ログインしました')); return; }
      this.pending = { email: acc.email, uid: acc.uid, idToken: r.idToken, refreshToken: r.refreshToken, at: Date.now() };
      this.show('verify', null, LG('이메일 인증을 아직 안 했어요 · 메일함을 확인하거나 아래에서 다시 보내 주세요', 'Your email is not verified yet · check your inbox or resend below', 'メール認証がまだです · 受信箱を確認するか下から再送してください'));
    });
  },

  /** 비밀번호 찾기: 가입한 이메일로 재설정 링크 → 링크에서 새 비밀번호 → 다시 로그인 */
  v_reset(m) {
    const email0 = this.resetEmail || this.lastEmail(); this.resetEmail = '';
    this.frame(LG('비밀번호 찾기', 'Reset password', 'パスワード再設定'), `
      <p class="auth-sub">${LG('가입한 이메일을 넣으면 <b>비밀번호 재설정 메일</b>을 보내 드려요. 메일의 링크를 눌러 새 비밀번호를 정한 다음, 여기서 새 비밀번호로 로그인하면 돼요.', 'Enter the email you signed up with and we will send a <b>password reset email</b>. Set a new password from the link, then log in here with it.', '登録したメールアドレスを入れると<b>パスワード再設定メール</b>を送ります。リンクで新しいパスワードを決めてから、ここでログインしてください。')}</p>
      <label class="fld">${LG('가입한 이메일', 'Your email', '登録したメールアドレス')}<input class="inp" id="aEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" placeholder="name@example.com" value="${esc(email0)}"></label>
      <p class="auth-hint">${LG('메일이 안 보이면 <b>스팸함·프로모션함</b>도 확인해 주세요. 링크는 한 시간 동안만 쓸 수 있어요.', 'No email? Check your <b>spam / promotions</b> folder. The link works for one hour.', 'メールが見当たらない場合は<b>迷惑メール</b>も確認してください。リンクの有効期限は1時間です。')}</p>
      <p class="auth-msg"></p>
      <button class="btn primary auth-go" data-go>${LG('재설정 메일 보내기', 'Send reset email', '再設定メールを送る')}</button>
      <p class="auth-alt"><a href="#" data-view="login">${LG('로그인으로 돌아가기', 'Back to log in', 'ログインに戻る')}</a></p>`);
    this.common(m);
    this.root.querySelector('[data-go]').addEventListener('click', async () => {
      const email = this.val('aEmail');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.msg(this.errText('INVALID_EMAIL'), true);
      this.busy(true); this.msg(LG('보내는 중…', 'Sending…', '送信中…'));
      const r = await this.sendReset(email);
      this.busy(false);
      // 가입하지 않은 주소여도 똑같이 알려요 (다른 사람이 가입 여부를 알아내지 못하게)
      if (r.error && r.error !== 'EMAIL_NOT_FOUND') return this.msg(this.errText(r.error), true);
      if (!this.get()) { try { localStorage.setItem(this.KEY + '.last', email); } catch (e) { } }   // 로그인 칸에 미리 넣어 둬요
      this.msg(LG(`${email} 로 재설정 메일을 보냈어요 (가입한 주소라면) · 메일의 링크에서 새 비밀번호를 정한 다음 "로그인으로 돌아가기"를 눌러요`, `If ${email} is registered, a reset email is on its way · set a new password from the link, then go "Back to log in"`, `${email} が登録済みなら再設定メールを送りました · リンクで新しいパスワードを決めてから「ログインに戻る」を押してください`));
      const b = this.root.querySelector('[data-go]'); if (b) b.textContent = LG('메일 다시 보내기', 'Send again', 'もう一度送る');
    });
  },

  v_verify(m) {
    const a = this.get() || {};
    const email = (this.pending && this.pending.email) || a.email || '';
    this.frame(LG('이메일 인증', 'Verify your email', 'メール認証'), `
      <div class="auth-mail">✉️</div>
      <p class="auth-sub">${LG(`<b data-notr>${esc(email)}</b> 로 인증 메일을 보냈어요.<br>메일의 <b>링크를 누르고</b>, 열린 페이지에서 <b>"인증 완료" 버튼</b>까지 누르면 가입이 끝나요. 이 화면은 저절로 넘어가요.`, `We sent a verification email to <b data-notr>${esc(email)}</b>.<br><b>Tap the link</b> in it, then press the <b>"Verify" button</b> on the page that opens. This screen continues by itself.`, `<b data-notr>${esc(email)}</b> に認証メールを送りました。<br>メールの<b>リンクを押し</b>、開いたページの<b>「確認」ボタン</b>まで押すと登録完了です。この画面は自動で進みます。`)}</p>
      <p class="auth-hint">${LG('메일이 안 보이면 <b>스팸함·프로모션함</b>도 확인해 주세요. 보낸 곳: noreply@…firebaseapp.com', 'No email? Check your <b>spam / promotions</b> folder. Sender: noreply@…firebaseapp.com', 'メールが見当たらない場合は<b>迷惑メール</b>も確認してください。送信元: noreply@…firebaseapp.com')}</p>
      <p class="auth-msg"></p>
      <button class="btn primary auth-go" data-go>${LG('인증했어요 · 확인하기', 'I verified · check now', '認証しました · 確認する')}</button>
      <div class="auth-row"><button class="btn" data-resend>${LG('메일 다시 보내기', 'Resend email', 'メールを再送')}</button><button class="btn" data-other>${LG('다른 이메일로', 'Use another email', '別のメールで')}</button></div>`);
    this.common(m);
    const check = async quiet => {
      const tok = await this.idToken(); if (tok.error) { if (!quiet) this.msg(this.errText(tok.error), true); return; }
      const u = await this.lookup(tok.idToken);
      if (u.error) { if (!quiet) this.msg(this.errText(u.error), true); return; }
      if (u.emailVerified) {
        this.set(Object.assign({}, this.get(), { verified: true, verifiedAt: Date.now() }));
        this.pending = null;
        this.welcome(LG('가입이 끝났어요 🎉 환영해요!', 'You are all set 🎉 Welcome!', '登録完了 🎉 ようこそ!'));
      } else if (!quiet) this.msg(LG('아직 인증 전이에요 · 메일의 링크를 열고 "인증 완료" 버튼까지 누른 다음 다시 눌러 주세요', 'Not verified yet · open the link in the email and press its "Verify" button, then try again', 'まだ認証されていません · メールのリンクを開いて「確認」ボタンまで押してからもう一度'), true);
    };
    this.root.querySelector('[data-go]').addEventListener('click', () => check(false));
    this.root.querySelector('[data-resend]').addEventListener('click', async () => {
      const tok = await this.idToken(); if (tok.error) return this.msg(this.errText(tok.error), true);
      const r = await this.sendVerify(tok.idToken);
      this.msg(r.error ? this.errText(r.error) : LG('다시 보냈어요 · 가장 최근 메일의 링크를 눌러 주세요', 'Sent again · use the link in the newest email', '再送しました · 最新のメールのリンクを押してください'), !!r.error);
    });
    this.root.querySelector('[data-other]').addEventListener('click', () => { this.set(null); this.pending = null; this.show('signup'); });
    // 메일 앱에 갔다 돌아오면 · 5초마다 저절로 확인
    this.timer = setInterval(() => { if (!document.hidden) check(true); }, 5000);
    if (!this._vis) { this._vis = true; document.addEventListener('visibilitychange', () => { if (!document.hidden && this.root && this.root.querySelector('[data-resend]')) check(true); }); }
  },
  /** 인증 확인에 쓸 출입증 (가입 직후 받은 것 → 없으면 기억한 열쇠로 새로) */
  async idToken(fresh) {
    if (!fresh && this.pending && this.pending.idToken && Date.now() - (this.pending.at || 0) < 50 * 60000) return { idToken: this.pending.idToken };   // 출입증은 1시간짜리
    const a = this.get(); if (!a) return { error: 'USER_NOT_FOUND' };
    const r = await this.refresh(a.refreshToken);
    if (r.error) { if (this.fatal(r.error)) this.lost(r.error); return r; }
    this.set(Object.assign({}, a, { refreshToken: r.refreshToken }));
    this.pending = Object.assign({}, this.pending || { email: a.email }, { idToken: r.idToken, at: Date.now() });
    return { idToken: r.idToken };
  },
  welcome(text) {
    clearInterval(this.timer);
    if (typeof Cloud !== 'undefined') Cloud.soon(1200);     // 로그인하자마자 다른 기기의 내 악보함 받아오기
    this.frame(text, `<p class="auth-sub" data-notr>${esc((this.get() || {}).email || '')}</p><button class="btn primary auth-go" data-go>${LG('시작하기', 'Start', 'はじめる')}</button>`);
    this.root.querySelector('[data-go]').addEventListener('click', () => this.done());
    setTimeout(() => { if (this.root && this.root.querySelector('[data-go]')) this.done(); }, 1600);
  },
  common(m) {
    if (m) this.msg(m, true);
    this.root.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); this.show(b.dataset.view); }));
    this.root.querySelectorAll('[data-eye]').forEach(b => b.addEventListener('click', () => {
      this.root.querySelectorAll('#aPw,#aPw2').forEach(i => { i.type = i.type === 'password' ? 'text' : 'password'; });
    }));
  },

  /* ---------- 설정 → 계정 ---------- */
  pane(el) {
    if (!this.on()) { el.innerHTML = `<p class="muted">${LG('회원 가입 기능이 꺼져 있어요 (설정 파일 js/auth-config.js).', 'Accounts are turned off (js/auth-config.js).', 'アカウント機能はオフです (js/auth-config.js)。')}</p>`; return; }
    const a = this.get();
    el.innerHTML = `<div class="pl-box">
      <div>${LG('로그인한 계정', 'Signed in as', 'ログイン中のアカウント')}: <b data-notr>${esc(a ? a.email : '-')}</b> ${a && a.verified ? '✓' : ''}</div>
      <label class="chk" style="margin-top:10px"><input type="checkbox" id="acSync"${App.settings.cloudSync === false ? '' : ' checked'}> <b>${LG('내 악보함 계정 연동', 'Sync My scores with this account', 'マイ楽譜をアカウントで同期')}</b></label>
      <p class="muted small" style="margin:2px 0 6px 22px">${LG('같은 계정으로 로그인한 PC·휴대폰·태블릿의 "내 악보함"이 똑같이 맞춰져요 (저장·지우기·이름 바꾸기 모두). 끄면 이 기기에만 저장돼요.', 'My scores stays the same on every PC, phone and tablet logged in with this account (saves, deletes and renames). Turn off to keep scores on this device only.', '同じアカウントでログインしたPC・スマホ・タブレットのマイ楽譜が同じになります (保存・削除・名前変更)。オフにするとこの端末だけに保存されます。')}</p>
      <div class="small lib-cloud" style="margin:0 0 10px 22px">${typeof Cloud !== 'undefined' ? Cloud.statusHtml() : ''}</div>
      ${a && a.newEmail ? `<p class="small ac-wait">✉️ ${LG(`<b data-notr>${esc(a.newEmail)}</b> 로 보낸 인증 메일의 링크를 누르면 이메일이 바뀌어요 · 그 전까지는 지금 이메일 그대로예요`, `Tap the link in the email sent to <b data-notr>${esc(a.newEmail)}</b> to finish changing your email · until then your current email stays`, `<b data-notr>${esc(a.newEmail)}</b> に送ったメールのリンクを押すとメールアドレスが変わります · それまでは今のメールのままです`)}</p>` : ''}
      <details class="ac-sec"><summary>${LG('이메일(아이디) 바꾸기', 'Change email (ID)', 'メールアドレス(ID)の変更')}</summary>
        <p class="small muted">${LG('새 이메일로 <b>인증 메일</b>이 가요. 그 메일의 링크를 눌러야 바뀌어서, 실제로 받을 수 있는 이메일만 쓸 수 있어요. 바뀌면 지금 이메일로도 알림 메일이 가고, 모든 기기에서 새 이메일로 다시 로그인해요. 내 악보함은 그대로예요.', 'A <b>verification email</b> goes to the new address, and the change happens only when you tap its link, so only an email you can receive works. Your current email gets a notice, and every device logs in again with the new email. My scores stay as they are.', '新しいアドレスに<b>認証メール</b>が届き、そのリンクを押して初めて変わるので、受信できるメールしか使えません。変更後は今のメールにも通知が届き、すべての端末で新しいメールで再ログインします。マイ楽譜はそのままです。')}</p>
        <div class="ac-form">
          <input class="inp" id="acNewMail" type="email" autocomplete="email" inputmode="email" spellcheck="false" placeholder="${LG('새 이메일', 'New email', '新しいメールアドレス')}">
          <input class="inp" id="acMailPw" type="password" autocomplete="current-password" placeholder="${LG('지금 비밀번호 (본인 확인)', 'Current password (to confirm)', '現在のパスワード (本人確認)')}">
          <button class="btn primary" id="acMailGo">${LG('새 이메일로 인증 메일 보내기', 'Send verification to new email', '新しいメールに認証メールを送る')}</button>
        </div>
      </details>
      <details class="ac-sec"><summary>${LG('비밀번호 바꾸기', 'Change password', 'パスワードの変更')}</summary>
        <p class="small muted">${LG('바꾸면 이 기기는 그대로 로그인돼 있고, 다른 기기에서는 새 비밀번호로 다시 로그인해요.', 'This device stays logged in; other devices log in again with the new password.', 'この端末はログインしたまま、他の端末は新しいパスワードで再ログインします。')}</p>
        <div class="ac-form">
          <input class="inp" id="acPwCur" type="password" autocomplete="current-password" placeholder="${LG('지금 비밀번호', 'Current password', '現在のパスワード')}">
          <input class="inp" id="acPwNew" type="password" autocomplete="new-password" placeholder="${LG('새 비밀번호 (8자 이상)', 'New password (8+ characters)', '新しいパスワード (8文字以上)')}">
          <input class="inp" id="acPwNew2" type="password" autocomplete="new-password" placeholder="${LG('새 비밀번호 확인', 'Confirm new password', '新しいパスワード確認')}">
          <button class="btn primary" id="acPwGo">${LG('비밀번호 바꾸기', 'Change password', 'パスワードを変更')}</button>
        </div>
        <p class="small muted" style="margin-top:8px">${LG('지금 비밀번호가 기억나지 않으면', 'Forgot your current password?', '現在のパスワードを忘れた場合')} <button class="btn" id="acReset">${LG('메일로 재설정하기', 'Reset by email', 'メールで再設定')}</button></p>
      </details>
      <div class="row2" style="margin-top:10px"><button class="btn" id="acOut">${LG('로그아웃', 'Log out', 'ログアウト')}</button></div>
      <details style="margin-top:12px"><summary class="small">${LG('회원 탈퇴', 'Delete account', '退会')}</summary>
        <p class="small muted">${LG('계정(이메일)과 계정에 올린 악보가 바로 지워지고 되돌릴 수 없어요. 이 기기의 내 악보함은 그대로 남아요. 확인을 위해 비밀번호를 넣어 주세요.', 'Your account (email) and the scores uploaded to it are deleted immediately and cannot be restored. My scores on this device stay. Enter your password to confirm.', 'アカウント(メール)とアップロードした楽譜はすぐ削除され、元に戻せません。この端末のマイ楽譜は残ります。確認のためパスワードを入れてください。')}</p>
        <div class="row2"><input class="inp" id="acPw" type="password" autocomplete="current-password" placeholder="${LG('비밀번호', 'Password', 'パスワード')}"><button class="btn danger" id="acDel">${LG('탈퇴하기', 'Delete', '退会する')}</button></div>
      </details>
      <p class="small" id="acMsg"></p></div>`;
    const msg = (t, bad) => { const m = el.querySelector('#acMsg'); m.textContent = t; m.style.color = bad ? '#dc2626' : ''; };
    el.querySelector('#acSync').addEventListener('change', e => {
      App.settings.cloudSync = e.target.checked; saveSettings();
      if (e.target.checked && typeof Cloud !== 'undefined') Cloud.sync(); else if (typeof Cloud !== 'undefined') Cloud.onStatus();
    });
    const busy = (on, ids) => ids.forEach(i => { const x = el.querySelector(i); if (x) x.disabled = !!on; });
    el.querySelector('#acReset').addEventListener('click', async () => {
      if (!a) return;
      const r = await this.sendReset(a.email);
      msg(r.error ? this.errText(r.error) : LG(`${a.email} 로 비밀번호 재설정 메일을 보냈어요 · 링크에서 새 비밀번호를 정하면 모든 기기에서 다시 로그인해요`, `Password reset email sent to ${a.email} · after setting a new password, every device logs in again`, `${a.email} にパスワード再設定メールを送りました · 新しいパスワードを決めると全端末で再ログインします`), !!r.error);
    });
    // 이메일 바꾸기: 지금 비밀번호로 본인 확인 → 새 주소로 인증 메일 (링크를 눌러야 바뀜)
    const mailIds = ['#acNewMail', '#acMailPw', '#acMailGo'];
    el.querySelector('#acMailGo').addEventListener('click', async () => {
      if (!a) return;
      const ne = el.querySelector('#acNewMail').value.trim(), pw = el.querySelector('#acMailPw').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ne)) return msg(this.errText('INVALID_EMAIL'), true);
      if (ne.toLowerCase() === a.email.toLowerCase()) return msg(this.errText('SAME_EMAIL'), true);
      if (!pw) return msg(this.errText('MISSING_PASSWORD'), true);
      busy(true, mailIds); msg(LG('보내는 중…', 'Sending…', '送信中…'));
      const s = await this.signIn(a.email, pw);
      if (s.error) { busy(false, mailIds); return msg(this.errText(/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD)$/.test(s.error) ? 'WRONG_PASSWORD' : s.error), true); }
      const r = await this.sendChangeEmail(s.idToken, ne);
      busy(false, mailIds);
      if (r.error) return msg(this.errText(r.error === 'EMAIL_EXISTS' ? 'EMAIL_IN_USE' : r.error), true);
      this.set(Object.assign({}, this.get() || a, { refreshToken: s.refreshToken, newEmail: ne, newEmailAt: Date.now() }));
      this.watchEmail();
      this.pane(el);
      msg(LG(`${ne} 로 인증 메일을 보냈어요 · 메일의 링크를 누르면 이메일이 바뀌어요 (스팸함도 확인해 주세요)`, `Verification email sent to ${ne} · tap its link to change your email (check spam too)`, `${ne} に認証メールを送りました · リンクを押すとメールアドレスが変わります (迷惑メールも確認)`));
    });
    // 비밀번호 바꾸기: 지금 비밀번호로 본인 확인 → 새 비밀번호 · 이 기기는 새 열쇠로 계속 로그인
    const pwIds = ['#acPwCur', '#acPwNew', '#acPwNew2', '#acPwGo'];
    el.querySelector('#acPwGo').addEventListener('click', async () => {
      if (!a) return;
      const cur = el.querySelector('#acPwCur').value, n1 = el.querySelector('#acPwNew').value, n2 = el.querySelector('#acPwNew2').value;
      if (!cur) return msg(this.errText('MISSING_PASSWORD'), true);
      if (n1.length < 8) return msg(this.errText('WEAK_PASSWORD'), true);
      if (n1 !== n2) return msg(this.errText('PW_MISMATCH'), true);
      if (n1 === cur) return msg(this.errText('SAME_PASSWORD'), true);
      busy(true, pwIds); msg(LG('바꾸는 중…', 'Changing…', '変更中…'));
      const s = await this.signIn(a.email, cur);
      if (s.error) { busy(false, pwIds); return msg(this.errText(/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD)$/.test(s.error) ? 'WRONG_PASSWORD' : s.error), true); }
      const r = await this.changePassword(s.idToken, n1);
      busy(false, pwIds);
      if (r.error) return msg(this.errText(r.error), true);
      this.set(Object.assign({}, this.get() || a, { refreshToken: r.refreshToken || s.refreshToken }));
      this.pending = { email: a.email, uid: a.uid, idToken: r.idToken || s.idToken, refreshToken: r.refreshToken || s.refreshToken, at: Date.now() };
      pwIds.slice(0, 3).forEach(i => { el.querySelector(i).value = ''; });
      msg(LG('비밀번호를 바꿨어요 ✓ 다른 기기에서는 새 비밀번호로 다시 로그인해 주세요', 'Password changed ✓ Log in again on your other devices with the new password', 'パスワードを変更しました ✓ 他の端末では新しいパスワードで再ログインしてください'));
    });
    el.querySelector('#acOut').addEventListener('click', () => {
      try { if (!App.blank) localStorage.setItem('bflat.autosave', JSON.stringify(typeof docOut === 'function' ? docOut() : App.s)); } catch (e) { }
      this.set(null); closeModal(); this.show('login', () => { });
    });
    el.querySelector('#acDel').addEventListener('click', async () => {
      if (!a) return;
      const pw = el.querySelector('#acPw').value;
      if (!pw) return msg(this.errText('MISSING_PASSWORD'), true);
      if (!confirm(LG('정말 탈퇴할까요? 계정이 바로 지워지고 되돌릴 수 없어요.', 'Really delete your account? This cannot be undone.', '本当に退会しますか? 元に戻せません。'))) return;
      const s = await this.signIn(a.email, pw);
      if (s.error) return msg(this.errText(s.error), true);
      // 계정에 올린 악보부터 지워요 (연동 서버가 없거나 올린 게 없으면 그냥 넘어가요 · 인터넷이 끊겼으면 멈춰요)
      if (typeof Cloud !== 'undefined' && Cloud.acct()) {
        msg(LG('계정에 올린 악보를 지우는 중…', 'Deleting uploaded scores…', 'アップロードした楽譜を削除中…'));
        const w = await Cloud.wipe();
        if (w.error === 'NETWORK') return msg(this.errText('NETWORK'), true);
      }
      const d = await this.deleteAccount(s.idToken);
      if (d.error) return msg(this.errText(d.error), true);
      this.set(null); try { localStorage.removeItem(this.KEY + '.last'); } catch (e) { } closeModal();
      this.show('signup', () => { }, LG('탈퇴했어요 · 계정이 지워졌어요', 'Your account has been deleted', '退会しました · アカウントは削除されました'));
    });
  },
};
