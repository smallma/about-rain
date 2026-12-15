# 林靜賢 Rain Lin

[個人網站](https://rainlin.taiwanno1.cc/) · [一頁履歷](https://rainlin.taiwanno1.cc/portfolio/Rain-Lin-Resume.pdf)

以 Vite 建置靜態頁面。首頁先顯示文字與靜態造型，Three.js 獨立載入。裝置不支援 WebGL 時仍能切換造型、瀏覽案例和下載履歷。

## 本機開發

```sh
npm ci
npm run dev
```

## 更新內容

- `index.html` 包含首屏、帶隊案例摘要、產品網站、個人作品、經歷與聯絡方式。
- `src/portfolio/cases.json` 收錄三則帶隊案例的取捨、做法與結果。
- `src/portfolio/projects.json` 保存專案分類、技術、詳情與作品連結。編號與作品冊一致，清單中有連結的項目優先。精選作品保留搜尋入口，預設清單不重複列出。
- `src/portfolio/main.js` 負責篩選、閱讀器、粒子效果和導覽。`sculpt.js` 包含曲面建模與著色器。
- `public/images` 沿用原站產品頁與經歷圖片。`public/portfolio` 提供截圖、桌寵動作示範、分享預覽及履歷。
- 舊版 Vue 元件保留在 `src/components`，新版從 `src/portfolio/main.js` 啟動。

## 建置與檢查

```sh
npm run build
npm run check
npm run serve
```

檢查程式會核對專案代碼、圖檔、三步流程、頁內連結、精選清單和網域。發布前另以手機寬度檢查選單、鍵盤操作、減少動態、案例切換與履歷下載。

原始碼位於 `main`，GitHub Pages 使用 `gh-pages` 根目錄。只發布建置產物，保留原站的 `CNAME` 和 `ads.txt`。
