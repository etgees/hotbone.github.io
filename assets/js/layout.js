/**
 * HotBone 文華哈棒隊 - 全站共用佈局與 UI 元件模組
 * 統一渲染 Header、Footer、Auth Modal、Confirm Dialog 與 XSS-safe Toast
 * 消除 6 頁重複維護與社群連結／按鈕樣式不一致問題
 */
(function () {
  const SOCIAL_LINKS = {
    instagram: 'https://www.instagram.com/hotbone_whsh',
    facebook: 'https://www.facebook.com/whshhotboner',
    podcast: 'https://open.firstory.me/user/hotbone/episodes'
  };

  const NAV_ITEMS = [
    { href: 'index.html', zh: '首頁', en: 'TOP', mobileLabel: '首頁 (TOP)' },
    { href: 'roster.html', zh: '選手名鑑', en: 'ROSTER', mobileLabel: '選手名鑑 (ROSTER)' },
    { href: 'legends.html', zh: '賽程・傳奇', en: 'GAME & LORE', mobileLabel: '賽程・傳奇 (GAME & LORE)' },
    { href: 'merch.html', zh: '官方商城', en: 'BAYSTORE', mobileLabel: '官方商城 (BAYSTORE)' },
    { href: 'meet_the_team.html', zh: '怡園主場', en: 'STADIUM', mobileLabel: '怡園主場與基地 (STADIUM)' }
  ];

  function getCurrentPage() {
    const raw = window.location.pathname.split('/').pop();
    return raw && raw.length > 0 ? raw.toLowerCase() : 'index.html';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * 僅允許本站 assets/images/* 相對路徑或合法 https:// 圖片網址，防止 XSS / javascript: 注入
   */
  function sanitizeAvatarUrl(url) {
    const fallback = 'assets/images/logo-emblem.png';
    if (typeof url !== 'string') return fallback;
    const trimmed = url.trim();
    if (/^assets\/images\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      // ignore invalid URL
    }
    return fallback;
  }

  function renderSocialIcons(sizeClass) {
    return `
      <a href="${SOCIAL_LINKS.instagram}" target="_blank" rel="noopener noreferrer" class="hover:text-pink-400 transition" aria-label="HotBone Instagram" title="Instagram">
        <svg class="${sizeClass} fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
      </a>
      <a href="${SOCIAL_LINKS.facebook}" target="_blank" rel="noopener noreferrer" class="hover:text-blue-400 transition" aria-label="HotBone Facebook" title="Facebook">
        <svg class="${sizeClass} fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.5 5H18V0h-3.808C10.595 0 9 1.583 9 4.615V8z"/></svg>
      </a>
      <a href="${SOCIAL_LINKS.podcast}" target="_blank" rel="noopener noreferrer" class="hover:text-yellow-400 transition" aria-label="HotBone Firstory Podcast" title="Firstory Podcast">
        <svg class="${sizeClass} fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1a9 9 0 0 0-9 9v7a3 3 0 0 0 3 3h1a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H5v-4a7 7 0 1 1 14 0v4h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1a3 3 0 0 0 3-3v-7a9 9 0 0 0-9-9z"/></svg>
      </a>
    `;
  }

  function renderHeader() {
    const mount = document.getElementById('site-header');
    if (!mount) return;

    const currentPage = getCurrentPage();
    const badge = mount.dataset.utilityBadge || 'NPB OFFICIAL PORTAL';
    const label = mount.dataset.utilityLabel || '球隊快報：';
    const text = mount.dataset.utilityText || '文華高中第 14 屆校友業餘棒球隊 ✕ 2026 熊甲 OB 賽備戰中';

    const desktopLinks = NAV_ITEMS.map(item => {
      const active = currentPage === item.href;
      return `
        <a href="${item.href}" class="nav-link ${active ? 'is-active' : ''} px-3.5 py-2 text-center group transition"${active ? ' aria-current="page"' : ''}>
          <span class="nav-label-zh block text-sm font-black text-gray-200 group-hover:text-[#D4AF37] tracking-wider">${item.zh}</span>
          <span class="nav-label-en block text-[10px] font-mono text-gray-400 uppercase -mt-0.5">${item.en}</span>
        </a>
      `;
    }).join('');

    const mobileLinks = NAV_ITEMS.map(item => {
      const active = currentPage === item.href;
      const cls = active
        ? 'block px-3 py-2 text-base font-bold text-[#D4AF37] bg-[#800020]/20 border-l-4 border-[#D4AF37]'
        : 'block px-3 py-2 text-base font-bold text-gray-200 hover:text-[#D4AF37] hover:bg-[#800020]/20';
      return `<a href="${item.href}" class="${cls}"${active ? ' aria-current="page"' : ''}>${item.mobileLabel}</a>`;
    }).join('');

    mount.innerHTML = `
      <a href="#main-content" class="skip-link">跳至主要內容</a>
      <header class="sticky top-0 z-50 bg-[#111111] border-b-2 border-[#D4AF37] shadow-xl">
        <div class="bg-[#1A1416] border-b border-[#800020]/50 text-xs py-1.5 px-4 hidden sm:block">
          <div class="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div class="flex items-center space-x-3 text-gray-300 min-w-0">
              <span class="npb-badge-burgundy text-[10px] py-0.5 px-2 flex-shrink-0">${escapeHtml(badge)}</span>
              <span class="font-bold text-[#f3cf65] flex-shrink-0">${escapeHtml(label)}</span>
              <span class="text-gray-300 truncate">${escapeHtml(text)}</span>
            </div>
            <div class="flex items-center space-x-4 flex-shrink-0">
              <a href="meet_the_team.html#fanclub" class="text-gray-300 hover:text-[#D4AF37] transition font-semibold">
                哈棒兄弟會 (Fan Club)
              </a>
              <a href="merch.html" class="text-[#D4AF37] hover:text-yellow-300 font-bold">
                BAYSTORE 官方商城
              </a>
              <div class="flex items-center space-x-2.5 pl-2 border-l border-gray-700 text-gray-400">
                ${renderSocialIcons('w-3.5 h-3.5')}
              </div>
            </div>
          </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-20">
            <a href="index.html" class="flex items-center space-x-3.5 group">
              <img src="assets/images/logo-emblem.png" alt="HotBone 文華哈棒隊隊徽" class="w-12 h-12 object-contain group-hover:scale-105 transition-transform duration-300">
              <div class="flex flex-col">
                <span class="text-2xl sm:text-3xl font-black tracking-wider text-[#D4AF37] font-bebas leading-none group-hover:text-yellow-300 transition-colors">
                  HOTBONE
                </span>
                <span class="text-[10px] tracking-widest text-gray-400 font-bold uppercase mt-0.5">
                  文華哈棒隊 官方門戶
                </span>
              </div>
            </a>

            <nav class="hidden md:flex items-center space-x-1 lg:space-x-2" aria-label="主要導覽">
              ${desktopLinks}
              <button id="easter-egg-btn" type="button" class="ml-2 px-3.5 py-2 bg-[#800020] text-[#D4AF37] border-2 border-[#D4AF37] text-xs font-black tracking-wider uppercase hover:bg-[#9d1135] transition shadow-[2px_2px_0px_0px_#D4AF37] flex items-center space-x-1.5">
                <span class="px-1.5 py-0.5 bg-red-950 text-red-300 border border-red-500 text-[10px] font-mono font-bold leading-none">18+</span>
                <span>老司機機密</span>
              </button>
              <div class="auth-btn-container pl-2"></div>
            </nav>

            <div class="md:hidden flex items-center">
              <button id="mobile-menu-btn" type="button" class="text-gray-300 hover:text-white p-2 border-2 border-gray-700 hover:border-[#D4AF37] bg-[#1A1416] transition" aria-expanded="false" aria-controls="mobile-menu" aria-label="開啟或關閉行動版導覽選單">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <nav id="mobile-menu" class="hidden md:hidden bg-[#1A1416] border-b-2 border-[#D4AF37] px-4 pt-3 pb-6 space-y-2.5" aria-label="行動版導覽">
          ${mobileLinks}
          <button type="button" class="easter-egg-trigger w-full text-left px-3 py-2 text-sm font-bold bg-red-950/60 border border-red-600 text-red-300 flex items-center justify-between">
            <span>老司機深夜機密 (未滿 18 歲止步)</span>
            <span class="text-xs bg-red-800 text-white px-2 py-0.5 font-mono">18+</span>
          </button>
          <div class="auth-btn-container pt-2"></div>
        </nav>
      </header>
    `;
  }

  function renderFooter() {
    const mount = document.getElementById('site-footer');
    if (!mount) return;

    mount.innerHTML = `
      <footer class="mt-auto bg-[#0E0A0C] border-t-2 border-[#D4AF37] text-gray-400 text-sm">
        <div class="bg-[#1A1416] border-b border-gray-800 py-4 px-4 text-center">
          <span class="text-xs sm:text-sm font-black text-[#D4AF37] tracking-widest uppercase font-bebas">
            HOTBONE BASEBALL CLUB // 揮灑費洛蒙汗汁，生氣勃勃走出校園！
          </span>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div class="space-y-4">
            <div class="flex items-center space-x-3">
              <img src="assets/images/logo-emblem.png" alt="HotBone Logo" class="w-10 h-10 object-contain">
              <div>
                <span class="text-xl font-black text-[#D4AF37] font-bebas tracking-wider block">HOTBONE</span>
                <span class="text-[10px] text-gray-400 font-bold block -mt-1">文華哈棒隊 官方網站</span>
              </div>
            </div>
            <p class="text-xs text-gray-400 leading-relaxed">
              文華高中第 14 屆校友業餘棒球隊。以球會友的幹話集散地，逆風小人物的熱血逆襲，非正經職棒多元宇宙。
            </p>
            <div class="pt-2 flex items-center space-x-3 text-gray-400">
              ${renderSocialIcons('w-4 h-4')}
            </div>
          </div>

          <div class="space-y-3">
            <h4 class="text-xs font-black text-[#D4AF37] uppercase tracking-wider font-mono border-l-2 border-[#800020] pl-2">
              TEAM &amp; SCHEDULE // 球隊與賽事
            </h4>
            <ul class="space-y-2 text-xs">
              <li><a href="index.html" class="hover:text-[#D4AF37] transition">門戶首頁 (Top)</a></li>
              <li><a href="roster.html" class="hover:text-[#D4AF37] transition">選手名鑑 (Roster)</a></li>
              <li><a href="legends.html" class="hover:text-[#D4AF37] transition">賽程與戰報 (Schedule)</a></li>
              <li><a href="meet_the_team.html" class="hover:text-[#D4AF37] transition">文華怡園球場 (Stadium Guide)</a></li>
            </ul>
          </div>

          <div class="space-y-3">
            <h4 class="text-xs font-black text-[#D4AF37] uppercase tracking-wider font-mono border-l-2 border-[#800020] pl-2">
              FAN CLUB &amp; MEDIA // 俱樂部與媒體
            </h4>
            <ul class="space-y-2 text-xs">
              <li><a href="meet_the_team.html#fanclub" class="hover:text-[#D4AF37] transition">哈棒兄弟會 (Fan Club)</a></li>
              <li><a href="legends.html#podcast" class="hover:text-[#D4AF37] transition">官方 Podcast《文華哈棒隊》</a></li>
              <li><a href="legends.html#91boner" class="hover:text-[#D4AF37] transition">91Boner 搖滾龐克聯名專區</a></li>
              <li><a href="profile.html" class="hover:text-[#D4AF37] transition">費洛蒙會員通行證</a></li>
            </ul>
          </div>

          <div class="space-y-3">
            <h4 class="text-xs font-black text-[#D4AF37] uppercase tracking-wider font-mono border-l-2 border-[#800020] pl-2">
              BAYSTORE &amp; SECRET // 商城與合作
            </h4>
            <ul class="space-y-2 text-xs">
              <li><a href="merch.html" class="hover:text-[#D4AF37] transition">HOTBONE BAYSTORE 官方商城</a></li>
              <li><a href="merch.html#secret" class="hover:text-red-400 transition">老司機深夜專欄 (18+)</a></li>
              <li><a href="meet_the_team.html#contact" class="hover:text-[#D4AF37] transition">發射費洛蒙 (Contact Us)</a></li>
            </ul>
          </div>
        </div>

        <div class="border-t border-gray-900 py-6 px-4">
          <div class="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-gray-500">
            <div>© 2026 HOTBONE Baseball Club. All Rights Reserved. 文華哈棒隊 版權所有</div>
            <div class="font-mono text-[11px] text-gray-500">
              Official Domain: <a href="https://hot-bone.com" class="text-yellow-500/80 hover:text-yellow-400">hot-bone.com</a> ✕ Hosted on GitHub Pages
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function renderModals() {
    if (document.getElementById('auth-modal')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <!-- 全站通用 Supabase 會員認證彈窗 (Auth Modal) -->
      <div id="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" class="fixed inset-0 z-[100] bg-black/90 hidden items-center justify-center p-4">
        <div class="bg-[#1A1416] border-2 border-[#D4AF37] shadow-[6px_6px_0px_0px_#800020] w-full max-w-md p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto">
          <button id="auth-modal-close" type="button" aria-label="關閉會員認證視窗" class="absolute top-4 right-4 text-gray-400 hover:text-white px-2.5 py-1 border border-gray-700 hover:border-[#D4AF37] transition">✕</button>

          <div class="text-center mb-6">
            <img src="assets/images/logo-emblem.png" alt="HotBone" class="w-12 h-12 mx-auto mb-2">
            <h3 id="auth-modal-title" class="text-2xl font-black text-white font-headline">哈棒會員登入</h3>
            <p id="auth-modal-prompt" class="text-xs text-[#D4AF37] mt-2 bg-[#800020]/70 py-1.5 px-3 inline-block hidden font-bold border border-[#D4AF37]/60"></p>
          </div>

          <div id="auth-error-msg" role="alert" class="hidden mb-4 p-3 bg-red-950/90 border border-red-500 text-red-200 text-xs text-center"></div>
          <div id="auth-info-msg" role="status" class="hidden mb-4 p-3 bg-emerald-950/90 border border-emerald-500 text-emerald-200 text-xs text-center"></div>

          <div class="flex border-b border-gray-800 mb-6" role="tablist">
            <button id="tab-login-btn" type="button" role="tab" aria-selected="true" class="flex-1 py-2 text-sm font-bold text-[#D4AF37] border-b-2 border-[#D4AF37] bg-[#800020]/30 transition">會員登入</button>
            <button id="tab-register-btn" type="button" role="tab" aria-selected="false" class="flex-1 py-2 text-sm font-bold text-gray-400 border-b-2 border-transparent hover:text-white transition">免費註冊</button>
          </div>

          <div id="auth-oauth-section">
            <div class="mb-5">
              <button id="google-login-btn" type="button" class="w-full py-3 px-4 bg-white hover:bg-gray-100 text-gray-900 font-bold text-sm flex items-center justify-center space-x-3 border-2 border-gray-300 transition">
                <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>使用 Google 帳號一鍵登入</span>
              </button>
            </div>

            <div class="relative flex py-2 items-center mb-5">
              <div class="flex-grow border-t border-gray-800"></div>
              <span class="flex-shrink mx-4 text-gray-500 text-xs uppercase font-mono">OR EMAIL</span>
              <div class="flex-grow border-t border-gray-800"></div>
            </div>
          </div>

          <form id="auth-login-form" class="space-y-4">
            <div>
              <label for="login-email" class="block text-xs font-bold text-gray-300 mb-1">電子信箱 (Email)</label>
              <input type="email" id="login-email" autocomplete="email" required placeholder="your@email.com" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <div>
              <div class="flex justify-between items-center mb-1">
                <label for="login-password" class="block text-xs font-bold text-gray-300">密碼</label>
                <button id="open-reset-btn" type="button" class="text-[11px] text-[#D4AF37] hover:underline">忘記密碼？</button>
              </div>
              <input type="password" id="login-password" autocomplete="current-password" required placeholder="••••••••" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <button type="submit" class="w-full py-3 bg-[#800020] text-[#D4AF37] font-bold text-sm border-2 border-[#D4AF37] hover:bg-[#9d1135] transition">
              登入哈棒會員
            </button>
          </form>

          <form id="auth-register-form" class="space-y-4 hidden">
            <div>
              <label for="register-nickname" class="block text-xs font-bold text-gray-300 mb-1">球友暱稱 / 綽號</label>
              <input type="text" id="register-nickname" autocomplete="nickname" maxlength="40" required placeholder="例如：文華大谷翔平" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <div>
              <label for="register-email" class="block text-xs font-bold text-gray-300 mb-1">電子信箱 (Email)</label>
              <input type="email" id="register-email" autocomplete="email" required placeholder="your@email.com" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <div>
              <label for="register-password" class="block text-xs font-bold text-gray-300 mb-1">設定密碼 (至少 6 碼)</label>
              <input type="password" id="register-password" autocomplete="new-password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <button type="submit" class="w-full py-3 bg-[#800020] text-[#D4AF37] font-bold text-sm border-2 border-[#D4AF37] hover:bg-[#9d1135] transition">
              免費註冊加入
            </button>
          </form>

          <form id="auth-reset-form" class="space-y-4 hidden">
            <p class="text-xs text-gray-400 leading-relaxed">
              請輸入註冊時使用的電子信箱，系統將寄送密碼重設連結至您的信箱。
            </p>
            <div>
              <label for="reset-email" class="block text-xs font-bold text-gray-300 mb-1">電子信箱 (Email)</label>
              <input type="email" id="reset-email" autocomplete="email" required placeholder="your@email.com" class="w-full px-4 py-2.5 bg-[#111111] border border-gray-700 text-white text-sm focus:border-[#D4AF37] focus:outline-none">
            </div>
            <button type="submit" class="w-full py-3 bg-[#800020] text-[#D4AF37] font-bold text-sm border-2 border-[#D4AF37] hover:bg-[#9d1135] transition">
              寄送重設密碼信
            </button>
            <button id="back-to-login-btn" type="button" class="w-full py-2 text-xs text-gray-400 hover:text-white transition">
              ← 返回會員登入
            </button>
          </form>
        </div>
      </div>

      <!-- 全站 NPB 風格自訂確認彈窗 (取代原生 window.confirm) -->
      <div id="hb-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="hb-confirm-title" aria-describedby="hb-confirm-message" class="fixed inset-0 z-[110] bg-black/90 hidden items-center justify-center p-4">
        <div class="bg-[#1A1416] border-2 border-red-600 shadow-[6px_6px_0px_0px_#800020] w-full max-w-md p-6 sm:p-8 relative">
          <div class="w-full h-2.5 bg-hazard-tape mb-5 border border-black"></div>
          <span id="hb-confirm-badge" class="inline-block px-2 py-0.5 bg-red-950 text-red-300 border border-red-600 text-[10px] font-mono font-bold uppercase mb-2">18+ WARNING</span>
          <h3 id="hb-confirm-title" class="text-xl font-black text-white font-headline">老司機警示</h3>
          <p id="hb-confirm-message" class="text-sm text-gray-300 mt-3 leading-relaxed whitespace-pre-line"></p>
          <div class="mt-6 flex flex-col-reverse sm:flex-row gap-3 justify-end">
            <button id="hb-confirm-cancel" type="button" class="px-5 py-2.5 bg-[#111111] text-gray-300 border border-gray-700 hover:border-gray-400 text-xs font-bold uppercase tracking-wider transition">
              先退場
            </button>
            <button id="hb-confirm-ok" type="button" class="px-5 py-2.5 bg-[#800020] text-[#D4AF37] border-2 border-[#D4AF37] hover:bg-[#9d1135] text-xs font-black uppercase tracking-wider transition">
              確定進入
            </button>
          </div>
        </div>
      </div>
    `;

    while (wrapper.firstElementChild) {
      document.body.appendChild(wrapper.firstElementChild);
    }
  }

  // XSS-safe Toast（修復文案錯植與連續觸發計時器互相覆蓋 Bug）
  let toastHideTimer = null;
  let toastShowTimer = null;

  function showToast(options) {
    const opts = typeof options === 'string'
      ? { title: 'HOTBONE 通知', message: options, type: 'info' }
      : options || {};

    const title = opts.title || 'HOTBONE 通知';
    const message = opts.message || '';
    const type = opts.type || 'info'; // info | success | error | pheromone

    let toast = document.getElementById('hb-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'hb-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.className = 'fixed bottom-6 right-6 z-[120] transform translate-y-24 opacity-0 transition-all duration-300 ease-out max-w-md w-[calc(100vw-3rem)] sm:w-auto pointer-events-none';
      document.body.appendChild(toast);
    }

    const borderClass = type === 'error'
      ? 'border-red-500'
      : type === 'success'
        ? 'border-emerald-400'
        : 'border-[#D4AF37]';

    const badgeText = type === 'error'
      ? 'ALERT'
      : type === 'success'
        ? 'SUCCESS'
        : type === 'pheromone'
          ? 'SIGNAL SENT'
          : 'NOTICE';

    const badgeColor = type === 'error'
      ? 'bg-red-950 text-red-300 border-red-500'
      : type === 'success'
        ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
        : 'bg-[#800020] text-[#D4AF37] border-[#D4AF37]';

    toast.textContent = '';

    const box = document.createElement('div');
    box.className = `bg-[#1A1416] border-2 ${borderClass} text-white p-4 sm:p-5 shadow-[4px_4px_0px_0px_#800020] pointer-events-auto`;

    const headerRow = document.createElement('div');
    headerRow.className = 'flex items-center justify-between gap-3 mb-1.5';

    const badge = document.createElement('span');
    badge.className = `px-2 py-0.5 text-[10px] font-mono font-bold border uppercase ${badgeColor}`;
    badge.textContent = badgeText;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'text-gray-400 hover:text-white text-xs px-1';
    closeBtn.setAttribute('aria-label', '關閉通知');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => {
      if (toastHideTimer) clearTimeout(toastHideTimer);
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-24', 'opacity-0');
    });

    headerRow.appendChild(badge);
    headerRow.appendChild(closeBtn);

    const heading = document.createElement('h4');
    heading.className = 'font-black text-[#D4AF37] text-base font-headline';
    heading.textContent = title;

    const body = document.createElement('p');
    body.className = 'text-xs sm:text-sm text-gray-300 mt-1 leading-relaxed';
    body.textContent = message;

    box.appendChild(headerRow);
    box.appendChild(heading);
    if (message) box.appendChild(body);
    toast.appendChild(box);

    if (toastShowTimer) clearTimeout(toastShowTimer);
    if (toastHideTimer) clearTimeout(toastHideTimer);

    toastShowTimer = setTimeout(() => {
      toast.classList.remove('translate-y-24', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');
    }, 30);

    toastHideTimer = setTimeout(() => {
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-24', 'opacity-0');
    }, opts.duration || 4500);
  }

  function showConfirm({ title = '確認操作', message = '', badge = 'CONFIRM', confirmText = '確定', cancelText = '取消' } = {}) {
    return new Promise((resolve) => {
      const modal = document.getElementById('hb-confirm-modal');
      if (!modal) {
        resolve(window.confirm(message || title));
        return;
      }

      const titleEl = document.getElementById('hb-confirm-title');
      const msgEl = document.getElementById('hb-confirm-message');
      const badgeEl = document.getElementById('hb-confirm-badge');
      const okBtn = document.getElementById('hb-confirm-ok');
      const cancelBtn = document.getElementById('hb-confirm-cancel');

      titleEl.textContent = title;
      msgEl.textContent = message;
      badgeEl.textContent = badge;
      okBtn.textContent = confirmText;
      cancelBtn.textContent = cancelText;

      const cleanup = (result) => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKeydown);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => {
        if (e.target === modal) cleanup(false);
      };
      const onKeydown = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKeydown);

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      okBtn.focus();
    });
  }

  window.HotBoneUI = {
    escapeHtml,
    sanitizeAvatarUrl,
    toast: showToast,
    confirm: showConfirm,
    SOCIAL_LINKS
  };

  // 向後相容既有全域函式（修正過去「感謝 已成功登出」的荒謬文案）
  window.showPheromoneToast = function (titleOrMessage, customBody) {
    if (customBody) {
      showToast({ title: titleOrMessage, message: customBody, type: 'pheromone' });
    } else {
      showToast({ title: 'HOTBONE 系統通知', message: titleOrMessage, type: 'success' });
    }
  };

  // 立即渲染共用佈局（script 置於頁面底部，此時 #site-header / #site-footer 已存在）
  renderHeader();
  renderFooter();
  renderModals();
})();
