# 文華哈棒隊 (HotBone) 官方網站

> **揮灑費洛蒙汗汁，生氣勃勃走出校園！**
> 以球會友的幹話集散地 ✕ 逆風小人物的熱血敘事 ✕ 非正經職棒多元宇宙

---

## 官方網域
- 正式網址：[https://hot-bone.com](https://hot-bone.com)
- GitHub Pages：[https://hotbone.github.io](https://hotbone.github.io)

---

## 網站頁面架構
- `index.html`：**官方首頁**（賽事看板、Hero 主視覺、無縫幹話跑馬燈、可篩選最新情報門戶、周邊特區與品牌宣言）
- `roster.html`：**選手名鑑 (Roster)**（全隊 6 組選手 NPB SVG 背號徽章、Bento 智慧篩選重排、免費會員解鎖隊員獨家黑歷史）
- `legends.html`：**賽程傳奇與媒體庫**（2014 夏可盃、陳言愈滿貫全壘打、2026 熊甲 OB 賽、91Boner 搖滾專區、Firstory 官方嵌入 Podcast 播放器）
- `merch.html`：**HOTBONE BAYSTORE 官方商城 & 老司機深夜專欄**（5 款周邊一鍵帶入預約表單、會員限定 18+ 深夜專欄）
- `meet_the_team.html`：**怡園主場與基地指南**（球場分區、Google Maps、完整 Lv.1～Lv.5 會員特權表、「發射費洛蒙」聯絡與預約表單）
- `profile.html`：**會員中心 & 費洛蒙通行證**（專屬會員證、費洛蒙升等進度、8 款頭像切換與個人資料即時同步）
- `404.html`、`robots.txt`、`sitemap.xml`：自訂界外球 404 頁面與 SEO 設定

## 前端模組架構（零建置純靜態）
- `assets/css/custom.css`：NPB 橫濱 DeNA 規格設計系統與無障礙 `prefers-reduced-motion` 支援
- `assets/js/tailwind-config.js`：全站共用 Tailwind 主題色票設定
- `assets/js/layout.js`：全站統一渲染 Header、Footer、Auth Modal（含忘記密碼）、NPB Confirm Dialog 與 XSS-safe Toast
- `assets/js/supabase-auth.js`：Supabase 認證狀態管理（單一 `INITIAL_SESSION` 初始化、`ready` Promise、白名單 Profile 更新與表單入庫）
- `assets/js/main.js`：行動選單、跑馬燈暫停、老司機專欄解鎖／登出重鎖、Bento Grid 篩選重排與預約表單自動預填
- `assets/images/`：隊徽、橫幅、吉祥物、6 款球員背號 SVG 與 5 款周邊裝備 SVG

---

## 本地預覽與資料庫升級
1. **本地啟動預覽**：
   ```bash
   node server.js
   ```
   瀏覽器開啟 `http://localhost:3000`。
2. **Supabase 資料庫安全升級**：
   請將 [`supabase-schema.sql`](supabase-schema.sql) 複製至 Supabase SQL Editor 執行（非破壞性遷移，含 `profiles` 敏感欄位保護 RLS 及 `contact_messages` 表單收件匣）。

---

## 部署說明 (GitHub Pages)
本專案使用 GitHub Actions (`.github/workflows/pages.yml`) 自動部署：
1. 推送到 `main` 分支或手動觸發 `workflow_dispatch` 時執行。
2. 僅打包白名單公開靜態檔案（`*.html`、`assets/`、`CNAME`、`robots.txt`、`sitemap.xml`）至 `_site/` 上傳，避免暴露資料庫腳本與內部開發檔案。
