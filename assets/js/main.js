/**
 * HotBone 文華哈棒隊 - 主核心互動腳本
 * 包含：老司機彩蛋與深夜專欄解鎖（無 Race Condition）、跑馬燈暫停、
 * 行動版導覽列、Bento Grid 智慧篩選重排、周邊預購預填與 Supabase 聯絡表單送出
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initMarqueeHover();
  initEasterEgg();
  initSecretSection();
  initPheromoneForm();
  initRosterFilter();
  initNewsFilter();
});

/**
 * 1. 行動版選單開關
 */
function initMobileMenu() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  if (!menuBtn || !mobileMenu) return;

  menuBtn.addEventListener('click', () => {
    const isExpanded = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', String(!isExpanded));
    mobileMenu.classList.toggle('hidden');
  });
}

/**
 * 2. 跑馬燈 Hover 暫停邏輯
 */
function initMarqueeHover() {
  const marquees = document.querySelectorAll('.marquee-wrapper');
  marquees.forEach((marquee) => {
    const contents = marquee.querySelectorAll('.marquee-content');
    marquee.addEventListener('mouseenter', () => {
      contents.forEach((c) => c.classList.add('marquee-paused'));
    });
    marquee.addEventListener('mouseleave', () => {
      contents.forEach((c) => c.classList.remove('marquee-paused'));
    });
  });
}

/**
 * 3. 老司機彩蛋按鈕監聽（使用自訂 NPB 彈窗 + Fail-Closed 認證檢查）
 */
function initEasterEgg() {
  const eggButtons = document.querySelectorAll('#easter-egg-btn, .easter-egg-trigger');

  const proceedToSecret = async () => {
    const confirmed = await window.HotBoneUI.confirm({
      badge: '18+ SECRET VAULT',
      title: '【老司機警示】確定進入深夜機密領域？',
      message: '未滿 18 歲請由大蟒蛇陪同觀看！\n此區域包含過量直男費洛蒙與不可外流的群組黑歷史。',
      confirmText: '直視費洛蒙',
      cancelText: '先退場'
    });

    if (!confirmed) return;

    const onMerchPage = window.location.pathname.toLowerCase().includes('merch.html');
    if (onMerchPage) {
      unlockSecretArea();
      const secretEl = document.getElementById('secret');
      if (secretEl) {
        secretEl.scrollIntoView({ behavior: 'smooth' });
      }
      if (window.location.hash !== '#secret') {
        history.replaceState(null, '', '#secret');
      }
    } else {
      window.location.href = 'merch.html#secret';
    }
  };

  eggButtons.forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();

      if (!window.HotBoneAuth) {
        window.HotBoneUI.toast({
          title: '系統載入中',
          message: '會員認證模組尚未就緒，請稍候再試。',
          type: 'error'
        });
        return;
      }

      await window.HotBoneAuth.ready;

      if (!window.HotBoneAuth.isAuthenticated()) {
        window.HotBoneAuth.openModal(
          'login',
          '【老司機專屬】請先登入免費哈棒會員以解鎖深夜專欄！',
          proceedToSecret
        );
        return;
      }

      await proceedToSecret();
    });
  });
}

/**
 * 4. 老司機深夜專欄解鎖／重鎖邏輯 (merch.html)
 * 徹底移除 500ms setTimeout Race Condition，並監聽登出自動重新上鎖
 */
function initSecretSection() {
  const secretSection = document.getElementById('secret');
  const unlockBtn = document.getElementById('unlock-secret-btn');
  if (!secretSection) return;

  const tryUnlockFromHash = async () => {
    if (window.location.hash !== '#secret') return;
    if (!window.HotBoneAuth) return;

    await window.HotBoneAuth.ready;

    if (!window.HotBoneAuth.isAuthenticated()) {
      window.HotBoneAuth.openModal(
        'login',
        '【老司機專屬】請先登入免費哈棒會員以解鎖深夜專欄！',
        () => {
          unlockSecretArea();
          secretSection.scrollIntoView({ behavior: 'smooth' });
        }
      );
      return;
    }

    unlockSecretArea();
    secretSection.scrollIntoView({ behavior: 'smooth' });
  };

  // 初次載入等待 Auth 就緒再檢查 #secret
  tryUnlockFromHash();

  // 監聽 hashchange
  window.addEventListener('hashchange', tryUnlockFromHash);

  // 登出時自動重新上鎖，避免未授權狀態殘留解鎖內容
  if (window.HotBoneAuth && typeof window.HotBoneAuth.onChange === 'function') {
    window.HotBoneAuth.onChange(({ isLoggedIn }) => {
      if (!isLoggedIn) {
        lockSecretArea();
      }
    });
  }

  // 專欄內「點此驗證並解除封印」按鈕
  if (unlockBtn) {
    unlockBtn.addEventListener('click', async () => {
      if (!window.HotBoneAuth) return;
      await window.HotBoneAuth.ready;

      const askAndUnlock = async () => {
        const confirmed = await window.HotBoneUI.confirm({
          badge: '18+ SECRET VAULT',
          title: '解除大蟒蛇封印確認',
          message: '未滿 18 歲請由大蟒蛇陪同觀看！\n您已做好直視費洛蒙的心理準備了嗎？',
          confirmText: '解除封印',
          cancelText: '再想想'
        });
        if (confirmed) {
          unlockSecretArea();
        }
      };

      if (!window.HotBoneAuth.isAuthenticated()) {
        window.HotBoneAuth.openModal(
          'login',
          '【老司機專屬】請先登入免費哈棒會員以解鎖深夜專欄！',
          askAndUnlock
        );
        return;
      }

      await askAndUnlock();
    });
  }
}

function unlockSecretArea() {
  const secretSection = document.getElementById('secret');
  const overlay = document.getElementById('secret-lock-overlay');
  const statusBadge = document.getElementById('secret-status-badge');

  if (!secretSection) return;
  if (secretSection.classList.contains('secret-unlocked')) return;

  secretSection.classList.remove('secret-locked');
  secretSection.classList.add('secret-unlocked');

  if (overlay) {
    overlay.classList.add('opacity-0', 'pointer-events-none', 'hidden');
  }

  if (statusBadge) {
    statusBadge.textContent = '';
    const span = document.createElement('span');
    span.className = 'inline-flex items-center px-3.5 py-1 text-xs font-black bg-emerald-950 text-emerald-300 border border-emerald-500 uppercase font-mono';
    span.textContent = 'UNLOCKED // 已解鎖老司機視角';
    statusBadge.appendChild(span);
  }
}

function lockSecretArea() {
  const secretSection = document.getElementById('secret');
  const overlay = document.getElementById('secret-lock-overlay');
  const statusBadge = document.getElementById('secret-status-badge');

  if (!secretSection) return;

  secretSection.classList.remove('secret-unlocked');
  secretSection.classList.add('secret-locked');

  if (overlay) {
    overlay.classList.remove('opacity-0', 'pointer-events-none', 'hidden');
  }

  if (statusBadge) {
    statusBadge.textContent = '';
    const span = document.createElement('span');
    span.className = 'inline-flex items-center px-3.5 py-1 text-xs font-black bg-red-950 text-red-400 border border-red-700 uppercase font-mono';
    span.textContent = 'LOCKED // 未解鎖機密領域 (會員限定)';
    statusBadge.appendChild(span);
  }
}

/**
 * 5. 合作／周邊預約表單「發射費洛蒙」
 * 支援 URL 參數自動預填（例如 merch.html 預約按鈕帶入 ?category=sponsor&item=...）
 * 並真正寫入 Supabase contact_messages 資料表
 */
function initPheromoneForm() {
  const form = document.getElementById('pheromone-form');
  if (!form) return;

  const nameInput = document.getElementById('form-name');
  const contactInput = document.getElementById('form-contact');
  const typeSelect = document.getElementById('form-type');
  const messageInput = document.getElementById('form-message');

  // 讀取 URL Query 參數預填商品預約或合作分類
  const params = new URLSearchParams(window.location.search);
  const prefillCategory = params.get('category');
  const prefillItem = params.get('item');

  if (prefillCategory && typeSelect) {
    const hasOption = Array.from(typeSelect.options).some((opt) => opt.value === prefillCategory);
    if (hasOption) {
      typeSelect.value = prefillCategory;
    }
  }

  if (prefillItem && messageInput && !messageInput.value.trim()) {
    messageInput.value = `您好，我想登記預約【${prefillItem}】\n數量：1\n尺寸／備註：`;
  }

  // 若已登入會員，自動帶入暱稱與 Email 減少重複輸入
  if (window.HotBoneAuth && window.HotBoneAuth.ready) {
    window.HotBoneAuth.ready.then((auth) => {
      if (!auth.isAuthenticated()) return;
      if (nameInput && !nameInput.value.trim()) {
        nameInput.value = auth.profile?.nickname || auth.user.email?.split('@')[0] || '';
      }
      if (contactInput && !contactInput.value.trim()) {
        contactInput.value = auth.profile?.instagram_handle || auth.user.email || '';
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const senderName = nameInput ? nameInput.value.trim() : '';
    const contactInfo = contactInput ? contactInput.value.trim() : '';
    const category = typeSelect ? typeSelect.value : 'chat';
    const message = messageInput ? messageInput.value.trim() : '';
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!senderName || !contactInfo) {
      window.HotBoneUI.toast({
        title: '請補齊必填欄位',
        message: '請填寫您的大名與聯絡方式，隊長才找得到您！',
        type: 'error'
      });
      return;
    }

    const originalText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '費洛蒙發射中...';
    }

    try {
      await window.HotBoneAuth.submitContactMessage({
        senderName,
        contactInfo,
        category,
        message,
        sourcePage: 'meet_the_team.html'
      });

      window.HotBoneUI.toast({
        title: '費洛蒙已全力發射！',
        message: `感謝 ${senderName}！您的訊號已寫入球隊收件匣，隊長 Angus 與不焚者蔡仲將盡速聯繫您。`,
        type: 'pheromone'
      });
      form.reset();
    } catch (err) {
      console.warn('表單寫入 Supabase 失敗:', err);
      window.HotBoneUI.toast({
        title: '雲端收件匣暫時未回應',
        message: '請確認管理員已執行最新版 supabase-schema.sql，或直接於 Instagram 私訊 @hotbone_whsh 聯繫隊長！',
        type: 'error',
        duration: 6500
      });
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

/**
 * 共用 Bento Grid 篩選重排工具
 * 當篩選特定分類時自動重新分配 12 欄寬度，徹底解決原版篩選後出現大片空白洞的問題
 */
function applyBentoFilter(cards, filterValue) {
  const colSpanPattern = /(^|\s)(sm:|md:|lg:|xl:)?col-span-\d+/g;
  const visibleCards = [];

  cards.forEach((card) => {
    // 第一次執行時記錄原始 Bento 欄寬類別
    if (!card.dataset.originalBento) {
      const matches = card.className.match(colSpanPattern) || [];
      card.dataset.originalBento = matches.map((s) => s.trim()).join(' ');
    }

    const category = card.getAttribute('data-category');
    const isVisible = filterValue === 'all' || category === filterValue;

    if (isVisible) {
      card.classList.remove('hidden');
      card.classList.add('animate-fadeIn');
      visibleCards.push(card);
    } else {
      card.classList.add('hidden');
      card.classList.remove('animate-fadeIn');
    }
  });

  // 清除所有 col-span 類別後依模式重新配置
  visibleCards.forEach((card) => {
    card.className = card.className.replace(colSpanPattern, '').replace(/\s+/g, ' ').trim();

    if (filterValue === 'all') {
      if (card.dataset.originalBento) {
        card.className += ' ' + card.dataset.originalBento;
      }
    } else {
      const count = visibleCards.length;
      if (count === 1) {
        card.className += ' col-span-12';
      } else if (count === 2) {
        card.className += ' col-span-12 md:col-span-6';
      } else if (count % 3 === 0) {
        card.className += ' col-span-12 md:col-span-6 lg:col-span-4';
      } else {
        card.className += ' col-span-12 md:col-span-6';
      }
    }
  });
}

/**
 * 6. 球員名冊篩選器 (roster.html)
 */
function initRosterFilter() {
  const filterButtons = document.querySelectorAll('.roster-filter-btn');
  const playerCards = document.querySelectorAll('.player-card-item');
  if (!filterButtons.length || !playerCards.length) return;

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter') || 'all';

      filterButtons.forEach((b) => {
        const active = b === btn;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('bg-[#800020]', active);
        b.classList.toggle('text-[#D4AF37]', active);
        b.classList.toggle('border-[#D4AF37]', active);
        b.classList.toggle('shadow-[2px_2px_0px_0px_#D4AF37]', active);
        b.classList.toggle('bg-[#1A1416]', !active);
        b.classList.toggle('text-gray-400', !active);
        b.classList.toggle('border-gray-700', !active);
      });

      applyBentoFilter(playerCards, filter);
    });
  });
}

/**
 * 7. 最新情報分類標籤篩選器 (index.html)
 */
function initNewsFilter() {
  const tabs = document.querySelectorAll('.news-tab-btn');
  const newsCards = document.querySelectorAll('.news-item-card');
  if (!tabs.length || !newsCards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.getAttribute('data-filter') || 'all';

      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-pressed', String(active));
        t.classList.toggle('bg-[#800020]', active);
        t.classList.toggle('text-[#D4AF37]', active);
        t.classList.toggle('border-[#D4AF37]', active);
        t.classList.toggle('shadow-[2px_2px_0px_0px_#D4AF37]', active);
        t.classList.toggle('bg-[#140e10]', !active);
        t.classList.toggle('text-gray-400', !active);
        t.classList.toggle('border-gray-700', !active);
      });

      applyBentoFilter(newsCards, filter);
    });
  });
}
