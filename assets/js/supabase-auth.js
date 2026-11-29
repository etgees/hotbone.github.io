/**
 * HotBone 文華哈棒隊 - Supabase 客戶端與認證整合模組
 * 重構重點：
 *   1. 單一初始化路徑（消除 INITIAL_SESSION 重複查 DB 與重複渲染）
 *   2. 提供 ready Promise 與 onChange 訂閱，徹底取代 500ms Race Condition
 *   3. XSS-safe DOM 操作（不再用 innerHTML 拼接使用者暱稱與頭像網址）
 *   4. 符合 DESIGN.md 直角 Neo-Brutalism 按鈕規範（移除 rounded-full 與 Emoji）
 *   5. 支援忘記密碼、登入後自動執行待辦動作（如解鎖老司機專欄）與表單入庫
 */
(function () {
  const SUPABASE_CONFIG = {
    url: 'https://egtvqsmdlcogmqdutktk.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVndHZxc21kbGNvZ21xZHV0a3RrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5Njk3MzMsImV4cCI6MjEwMzU0NTczM30.W9fSDGjEkFxtH7ShJDCdSfqQ5tEaf1-58eDfMxp243E'
  };

  const PHEROMONE_LEVELS = [
    { level: 1, title: '費洛蒙初號機', minSpent: 0, nextThreshold: 500 },
    { level: 2, title: '生氣勃勃主力', minSpent: 500, nextThreshold: 1500 },
    { level: 3, title: '大蟒蛇資深幹部', minSpent: 1500, nextThreshold: 3000 },
    { level: 4, title: '滿貫傳奇元老', minSpent: 3000, nextThreshold: 5000 },
    { level: 5, title: '終極哈棒之神', minSpent: 5000, nextThreshold: null }
  ];

  let supabaseClient = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    supabaseClient = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
  }

  let resolveReady;
  const readyPromise = new Promise((resolve) => {
    resolveReady = resolve;
  });

  const authListeners = new Set();
  let initialized = false;
  let pendingAfterAuth = null;

  function notifyToast(opts) {
    if (window.HotBoneUI && typeof window.HotBoneUI.toast === 'function') {
      window.HotBoneUI.toast(opts);
    }
  }

  function sanitizeAvatar(url) {
    if (window.HotBoneUI && typeof window.HotBoneUI.sanitizeAvatarUrl === 'function') {
      return window.HotBoneUI.sanitizeAvatarUrl(url);
    }
    return 'assets/images/logo-emblem.png';
  }

  window.HotBoneAuth = {
    user: null,
    profile: null,
    client: supabaseClient,
    ready: readyPromise,
    levels: PHEROMONE_LEVELS,

    isAuthenticated() {
      return Boolean(this.client && this.user);
    },

    onChange(listener) {
      if (typeof listener === 'function') {
        authListeners.add(listener);
      }
      return () => authListeners.delete(listener);
    },

    getLevelInfo(spent = 0) {
      const safeSpent = Math.max(0, Number(spent) || 0);
      let currentLevel = PHEROMONE_LEVELS[0];
      for (let i = PHEROMONE_LEVELS.length - 1; i >= 0; i--) {
        if (safeSpent >= PHEROMONE_LEVELS[i].minSpent) {
          currentLevel = PHEROMONE_LEVELS[i];
          break;
        }
      }

      let progressPercent = 100;
      let needed = 0;
      if (currentLevel.nextThreshold) {
        const range = currentLevel.nextThreshold - currentLevel.minSpent;
        const currentProgress = safeSpent - currentLevel.minSpent;
        progressPercent = Math.min(100, Math.max(0, Math.round((currentProgress / range) * 100)));
        needed = Math.max(0, currentLevel.nextThreshold - safeSpent);
      }

      return {
        ...currentLevel,
        spent: safeSpent,
        progressPercent,
        needed
      };
    },

    async init() {
      if (initialized) return;
      initialized = true;

      this.bindModalEvents();

      if (!supabaseClient) {
        this.updateUI();
        resolveReady(this);
        return;
      }

      let settledInitial = false;

      const handleSession = async (session) => {
        if (session && session.user) {
          const userChanged = !this.user || this.user.id !== session.user.id;
          this.user = session.user;
          if (userChanged || !this.profile) {
            await this.loadProfile(this.user.id);
          }
        } else {
          this.user = null;
          this.profile = null;
        }

        this.updateUI();

        if (!settledInitial) {
          settledInitial = true;
          resolveReady(this);
        }

        if (this.user && typeof pendingAfterAuth === 'function') {
          const action = pendingAfterAuth;
          pendingAfterAuth = null;
          action();
        }
      };

      // Supabase JS v2 會立即派發 INITIAL_SESSION，單一入口避免重複查詢
      supabaseClient.auth.onAuthStateChange((event, session) => {
        // 避免在 auth callback 內阻塞 Supabase 內部鎖，改排入微任務/下一輪
        Promise.resolve().then(() => handleSession(session));
      });

      // 保險機制：若超過 2 秒仍未收到 INITIAL_SESSION，主動補拉一次
      setTimeout(async () => {
        if (!settledInitial) {
          try {
            const { data: { session } } = await supabaseClient.auth.getSession();
            await handleSession(session);
          } catch {
            settledInitial = true;
            this.updateUI();
            resolveReady(this);
          }
        }
      }, 2000);
    },

    async loadProfile(userId) {
      if (!supabaseClient || !userId) return;
      try {
        const { data, error } = await supabaseClient
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error && error.code === 'PGRST116') {
          const defaultNickname = this.user?.user_metadata?.full_name
            || this.user?.email?.split('@')[0]
            || '熱血球友';
          const defaultAvatar = sanitizeAvatar(this.user?.user_metadata?.avatar_url);

          const { data: newProfile } = await supabaseClient
            .from('profiles')
            .insert([
              {
                id: userId,
                email: this.user.email,
                nickname: defaultNickname,
                avatar_url: defaultAvatar,
                role: 'fan',
                pheromone_level: 1,
                total_spent: 0,
                favorite_player: 'Angus 隊長',
                bio: '揮灑費洛蒙汗汁，生氣勃勃走出校園！'
              }
            ])
            .select()
            .single();
          this.profile = newProfile || null;
        } else if (data) {
          this.profile = data;
        }
      } catch (e) {
        console.warn('載入 Profile 異常:', e);
      }
    },

    async updateProfile(updates) {
      if (!this.user || !supabaseClient) throw new Error('請先登入會員');

      // 前端亦僅允許更新白名單個人欄位（後端 RLS/Trigger 同樣有保護）
      const safePayload = {
        updated_at: new Date().toISOString()
      };
      if (typeof updates.nickname === 'string') safePayload.nickname = updates.nickname.trim().slice(0, 40) || '熱血球友';
      if (typeof updates.instagram_handle === 'string') safePayload.instagram_handle = updates.instagram_handle.trim().slice(0, 50);
      if (typeof updates.favorite_player === 'string') safePayload.favorite_player = updates.favorite_player.trim().slice(0, 50);
      if (typeof updates.bio === 'string') safePayload.bio = updates.bio.trim().slice(0, 300);
      if (typeof updates.avatar_url === 'string') safePayload.avatar_url = sanitizeAvatar(updates.avatar_url);

      const { data, error } = await supabaseClient
        .from('profiles')
        .update(safePayload)
        .eq('id', this.user.id)
        .select()
        .single();

      if (error) throw error;
      this.profile = data;
      this.updateUI();
      return data;
    },

    async submitContactMessage({ senderName, contactInfo, category, message, sourcePage }) {
      if (!supabaseClient) {
        throw new Error('Supabase 尚未就緒，請改用 Instagram 私訊 @hotbone_whsh');
      }

      const payload = {
        user_id: this.user ? this.user.id : null,
        sender_name: String(senderName || '').trim().slice(0, 100),
        contact_info: String(contactInfo || '').trim().slice(0, 200),
        category: String(category || 'chat').trim().slice(0, 50),
        message: String(message || '').trim().slice(0, 2000),
        source_page: sourcePage || window.location.pathname.split('/').pop() || 'meet_the_team.html'
      };

      const { error } = await supabaseClient
        .from('contact_messages')
        .insert([payload]);

      if (error) throw error;
      return true;
    },

    async signUpWithEmail(email, password, nickname) {
      if (!supabaseClient) throw new Error('會員系統尚未就緒');
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: (nickname || '熱血球友').trim().slice(0, 40)
          }
        }
      });
      if (error) throw error;
      return data;
    },

    async signInWithEmail(email, password) {
      if (!supabaseClient) throw new Error('會員系統尚未就緒');
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      return data;
    },

    async resetPassword(email) {
      if (!supabaseClient) throw new Error('會員系統尚未就緒');
      const redirectTo = window.location.origin + '/profile.html';
      const { data, error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      return data;
    },

    async signInWithGoogle() {
      if (!supabaseClient) throw new Error('會員系統尚未就緒');
      const redirectUrl = window.location.origin + window.location.pathname + window.location.hash;
      const { data, error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl
        }
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      if (!supabaseClient) return;
      await supabaseClient.auth.signOut();
      this.user = null;
      this.profile = null;
      pendingAfterAuth = null;
      this.updateUI();
      if (window.location.pathname.toLowerCase().includes('profile.html')) {
        window.location.href = 'index.html';
      } else {
        notifyToast({
          title: '已登出哈棒會員',
          message: '下次想解鎖隊員秘辛或老司機專欄時，歡迎隨時再回來登入！',
          type: 'info'
        });
      }
    },

    openModal(tab = 'login', promptMessage = '', onSuccessCallback = null) {
      pendingAfterAuth = typeof onSuccessCallback === 'function' ? onSuccessCallback : null;

      const modal = document.getElementById('auth-modal');
      const promptEl = document.getElementById('auth-modal-prompt');
      if (promptEl) {
        if (promptMessage) {
          promptEl.textContent = promptMessage;
          promptEl.classList.remove('hidden');
        } else {
          promptEl.classList.add('hidden');
        }
      }
      if (modal) {
        this.switchTab(tab);
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        const firstInput = modal.querySelector('form:not(.hidden) input');
        if (firstInput) firstInput.focus();
      }
    },

    closeModal() {
      const modal = document.getElementById('auth-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    switchTab(tab) {
      const loginForm = document.getElementById('auth-login-form');
      const registerForm = document.getElementById('auth-register-form');
      const resetForm = document.getElementById('auth-reset-form');
      const oauthSection = document.getElementById('auth-oauth-section');
      const tabLoginBtn = document.getElementById('tab-login-btn');
      const tabRegisterBtn = document.getElementById('tab-register-btn');
      const modalTitle = document.getElementById('auth-modal-title');
      const errorMsg = document.getElementById('auth-error-msg');
      const infoMsg = document.getElementById('auth-info-msg');

      if (errorMsg) errorMsg.classList.add('hidden');
      if (infoMsg) infoMsg.classList.add('hidden');

      const setActiveBtn = (btn, active) => {
        if (!btn) return;
        btn.setAttribute('aria-selected', String(active));
        if (active) {
          btn.classList.add('text-[#D4AF37]', 'border-[#D4AF37]', 'bg-[#800020]/30');
          btn.classList.remove('text-gray-400', 'border-transparent');
        } else {
          btn.classList.remove('text-[#D4AF37]', 'border-[#D4AF37]', 'bg-[#800020]/30');
          btn.classList.add('text-gray-400', 'border-transparent');
        }
      };

      if (loginForm) loginForm.classList.toggle('hidden', tab !== 'login');
      if (registerForm) registerForm.classList.toggle('hidden', tab !== 'register');
      if (resetForm) resetForm.classList.toggle('hidden', tab !== 'reset');
      if (oauthSection) oauthSection.classList.toggle('hidden', tab === 'reset');

      setActiveBtn(tabLoginBtn, tab === 'login');
      setActiveBtn(tabRegisterBtn, tab === 'register');

      if (modalTitle) {
        if (tab === 'register') modalTitle.textContent = '加入哈棒兄弟會 (註冊)';
        else if (tab === 'reset') modalTitle.textContent = '重設會員密碼';
        else modalTitle.textContent = '哈棒會員登入';
      }
    },

    bindModalEvents() {
      const modal = document.getElementById('auth-modal');
      const closeBtn = document.getElementById('auth-modal-close');
      const tabLoginBtn = document.getElementById('tab-login-btn');
      const tabRegisterBtn = document.getElementById('tab-register-btn');
      const openResetBtn = document.getElementById('open-reset-btn');
      const backToLoginBtn = document.getElementById('back-to-login-btn');
      const googleLoginBtn = document.getElementById('google-login-btn');
      const loginForm = document.getElementById('auth-login-form');
      const registerForm = document.getElementById('auth-register-form');
      const resetForm = document.getElementById('auth-reset-form');
      const errorMsg = document.getElementById('auth-error-msg');
      const infoMsg = document.getElementById('auth-info-msg');

      const showError = (msg) => {
        if (infoMsg) infoMsg.classList.add('hidden');
        if (errorMsg) {
          errorMsg.textContent = msg;
          errorMsg.classList.remove('hidden');
        }
      };

      const showInfo = (msg) => {
        if (errorMsg) errorMsg.classList.add('hidden');
        if (infoMsg) {
          infoMsg.textContent = msg;
          infoMsg.classList.remove('hidden');
        }
      };

      if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) this.closeModal();
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
          this.closeModal();
        }
      });

      if (tabLoginBtn) tabLoginBtn.addEventListener('click', () => this.switchTab('login'));
      if (tabRegisterBtn) tabRegisterBtn.addEventListener('click', () => this.switchTab('register'));
      if (openResetBtn) openResetBtn.addEventListener('click', () => this.switchTab('reset'));
      if (backToLoginBtn) backToLoginBtn.addEventListener('click', () => this.switchTab('login'));

      if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', async () => {
          try {
            await this.signInWithGoogle();
          } catch (err) {
            showError('Google 登入失敗：' + (err.message || '請稍後再試'));
          }
        });
      }

      if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const email = document.getElementById('login-email').value.trim();
          const password = document.getElementById('login-password').value;
          const submitBtn = loginForm.querySelector('button[type="submit"]');

          try {
            if (submitBtn) submitBtn.disabled = true;
            if (errorMsg) errorMsg.classList.add('hidden');
            await this.signInWithEmail(email, password);
            this.closeModal();
            notifyToast({
              title: '登入成功！',
              message: '哈棒會員通行證已啟動，全站秘辛與深夜專欄皆可解鎖。',
              type: 'success'
            });
          } catch (err) {
            showError('登入失敗：' + (err.message || '帳號或密碼錯誤'));
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }

      if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const nickname = document.getElementById('register-nickname').value.trim();
          const email = document.getElementById('register-email').value.trim();
          const password = document.getElementById('register-password').value;
          const submitBtn = registerForm.querySelector('button[type="submit"]');

          try {
            if (submitBtn) submitBtn.disabled = true;
            if (errorMsg) errorMsg.classList.add('hidden');
            const res = await this.signUpWithEmail(email, password, nickname);
            this.closeModal();
            const needsConfirm = !res?.session;
            notifyToast({
              title: '註冊成功！',
              message: needsConfirm
                ? '請前往您的電子信箱點擊驗證連結，完成後即可登入。'
                : '歡迎加入哈棒兄弟會，費洛蒙通行證已立即生效！',
              type: 'success'
            });
          } catch (err) {
            showError('註冊失敗：' + (err.message || '請確認信箱格式或密碼長度'));
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }

      if (resetForm) {
        resetForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const email = document.getElementById('reset-email').value.trim();
          const submitBtn = resetForm.querySelector('button[type="submit"]');

          try {
            if (submitBtn) submitBtn.disabled = true;
            await this.resetPassword(email);
            showInfo('重設密碼連結已寄出，請至信箱查收！');
            resetForm.reset();
          } catch (err) {
            showError('寄送失敗：' + (err.message || '請稍後再試'));
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }
    },

    updateUI() {
      const isLoggedIn = this.isAuthenticated();
      const authButtons = document.querySelectorAll('.auth-btn-container');
      const nickname = this.profile?.nickname
        || this.user?.user_metadata?.full_name
        || this.user?.email?.split('@')[0]
        || '哈棒隊友';
      const spent = this.profile?.total_spent || 0;
      const levelInfo = this.getLevelInfo(spent);
      const avatarUrl = sanitizeAvatar(this.profile?.avatar_url);

      // 1. 使用 DOM API 安全重建導覽列會員區塊（杜絕 Stored XSS + 符合直角設計系統）
      authButtons.forEach((container) => {
        container.textContent = '';

        if (isLoggedIn) {
          const group = document.createElement('div');
          group.className = 'flex items-center space-x-2';

          const profileLink = document.createElement('a');
          profileLink.href = 'profile.html';
          profileLink.title = '進入會員中心';
          profileLink.className = 'flex items-center space-x-2 bg-[#1F171A] hover:bg-[#281B20] border-2 border-[#D4AF37] px-2.5 py-1.5 text-xs text-[#D4AF37] transition group';

          const avatarImg = document.createElement('img');
          avatarImg.src = avatarUrl;
          avatarImg.alt = '會員頭像';
          avatarImg.className = 'w-5 h-5 object-cover border border-[#D4AF37]/70 bg-[#111111]';
          avatarImg.addEventListener('error', () => {
            avatarImg.src = 'assets/images/logo-emblem.png';
          });

          const nameSpan = document.createElement('span');
          nameSpan.className = 'font-bold max-w-[84px] truncate group-hover:text-yellow-300';
          nameSpan.textContent = nickname;

          const lvSpan = document.createElement('span');
          lvSpan.className = 'text-[10px] bg-[#800020] text-[#f3cf65] border border-[#D4AF37]/60 px-1.5 py-0.5 font-mono font-bold leading-none';
          lvSpan.textContent = `Lv.${levelInfo.level}`;

          profileLink.appendChild(avatarImg);
          profileLink.appendChild(nameSpan);
          profileLink.appendChild(lvSpan);

          const signOutBtn = document.createElement('button');
          signOutBtn.type = 'button';
          signOutBtn.className = 'text-xs font-bold text-gray-400 hover:text-red-400 border border-gray-700 hover:border-red-500 px-2 py-1.5 transition';
          signOutBtn.title = '登出';
          signOutBtn.textContent = '登出';
          signOutBtn.addEventListener('click', () => this.signOut());

          group.appendChild(profileLink);
          group.appendChild(signOutBtn);
          container.appendChild(group);
        } else {
          const loginBtn = document.createElement('button');
          loginBtn.type = 'button';
          loginBtn.className = 'px-3.5 py-2 text-xs font-black tracking-wider uppercase bg-[#1A1416] hover:bg-[#800020] text-[#D4AF37] border-2 border-[#D4AF37] transition';
          loginBtn.textContent = '會員登入 / 註冊';
          loginBtn.addEventListener('click', () => this.openModal('login'));
          container.appendChild(loginBtn);
        }
      });

      // 2. 同步球員卡限定秘辛狀態 (roster.html)
      const secretBoxes = document.querySelectorAll('.player-secret-box');
      secretBoxes.forEach((box) => {
        const lockedEl = box.querySelector('.secret-locked-state');
        const unlockedEl = box.querySelector('.secret-unlocked-state');
        if (lockedEl) lockedEl.classList.toggle('hidden', isLoggedIn);
        if (unlockedEl) unlockedEl.classList.toggle('hidden', !isLoggedIn);
      });

      // 3. 呼叫 profile.html 專屬渲染函式
      if (typeof window.renderProfilePage === 'function') {
        window.renderProfilePage();
      }

      // 4. 通知其他訂閱模組（例如 merch.html 登出時自動重新上鎖 #secret）
      authListeners.forEach((fn) => {
        try {
          fn({ isLoggedIn, user: this.user, profile: this.profile });
        } catch (err) {
          console.warn('Auth listener 錯誤:', err);
        }
      });
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.HotBoneAuth.init();
  });
})();
