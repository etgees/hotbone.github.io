/**
 * HotBone 文華哈棒隊 - 全站共用 Tailwind CSS 主題設定
 * 單一來源管理品牌色票，取代過去 6 份 HTML 重複貼上的設定區塊
 */
if (typeof tailwind !== 'undefined') {
  tailwind.config = {
    darkMode: 'class',
    theme: {
      extend: {
        colors: {
          hb: {
            burgundy: '#800020',
            'burgundy-light': '#9d1135',
            'burgundy-dark': '#4a0013',
            gold: '#D4AF37',
            'gold-light': '#f3cf65',
            dark: '#111111',
            surface: '#1A1416',
            card: '#1F171A'
          }
        }
      }
    }
  };
}
