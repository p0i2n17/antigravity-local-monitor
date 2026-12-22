<div align="center">

<img src="assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Google Antigravity 純本機獨立監控面板 — 完整歷史 Token 費用、壓縮次數與即時思考鏈翻譯（11 語系雙語對照）**

<p>
  <img src="https://img.shields.io/badge/Zero_Injection-No_CDP-16a34a?style=flat-square" alt="Zero Injection No CDP" />
  <img src="https://img.shields.io/badge/Read--Only-Local--First-2563eb?style=flat-square" alt="Read-Only Local-First" />
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/p0i2n17/antigravity-local-monitor/ci.yml?label=CI%20%26%20Security&style=flat-square" alt="CI" /></a>
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/releases"><img src="https://img.shields.io/github/v/release/p0i2n17/antigravity-local-monitor?label=Release&style=flat-square" alt="Release" /></a>
  <a href="https://www.virustotal.com/gui/file/73cece8b5d669431be3f68ce07ce70d46b80841cbdfab5deb2071f00870143b0"><img src="https://img.shields.io/badge/VirusTotal-0%2F70_Clean-16a34a?style=flat-square" alt="VirusTotal 0/70 Clean" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-475569?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square" alt="Node.js >= 22" />
  <img src="https://img.shields.io/badge/Platform-Windows_%7C_macOS_%7C_Linux-0f172a?style=flat-square" alt="Windows macOS Linux" />
</p>

<p>
  <strong>繁體中文</strong> |
  <a href="README_EN.md">English</a> |
  <a href="docs/README_ZH_CN.md">简体中文</a> |
  <a href="docs/README_JA.md">日本語</a> |
  <a href="docs/README_KO.md">한국어</a> |
  <a href="docs/README_ES.md">Español</a> |
  <a href="docs/README_FR.md">Français</a> |
  <a href="docs/README_DE.md">Deutsch</a> |
  <a href="docs/README_VI.md">Tiếng Việt</a> |
  <a href="docs/README_TH.md">ไทย</a> |
  <a href="docs/README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## 介面預覽

> 以下動圖與截圖皆使用 `--demo` 合成範例資料製作，不涉及任何真實對話內容。

<p align="center">
  <img src="docs/images/demo-live.gif" alt="左邊執行 Antigravity、右邊即時同步雙語思考鏈與 Token／費用儀表板" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">即時思考鏈（11 語系雙語對照 ＋ 壓縮節點標記）</th>
    <th width="50%">完整歷史用量、快取節省與模型費用概覽</th>
  </tr>
  <tr>
    <td><img src="docs/images/thinking-zh-tw.png" alt="即時雙語思考鏈與壓縮節點" width="100%" /></td>
    <td><img src="docs/images/usage-zh-tw.png" alt="用量與費用儀表板" width="100%" /></td>
  </tr>
</table>

---

## 核心特色

* **零注入 · 零 CDP · 唯讀架構**
  * **完全不掛載 Antigravity**：不開啟 `--remote-debugging-port`、不注入渲染層記憶體、不修改 `Antigravity.exe` / `app.asar` / 桌面捷徑，也不呼叫任何官方私有 RPC 或讀取 OAuth 憑證。
  * **無鎖唯讀解析**：已關閉的歷史對話 `conversations/*.db` 採 SQLite `immutable=1` 無鎖讀取；進行中對話自動複製臨時快照再解析，絕不鎖定 Antigravity。
* **完整歷史 Token 與費用統計（0 遺漏）**
  * 直接解析 `conversations/*.db` 的 `gen_metadata` 與 `brain/*/transcript.jsonl`，完整覆蓋所有歷史對話與模型（Gemini 3.x / 4 全系列、Claude 4.6 / 5.5 系列等）。
  * 支援 **今日 / 24 小時 / 近 7 天 / 近 30 天 / 全部**，以及 **`K/M`** / **`萬億`** 單位切換。
  * **多幣別 ＋ 自動匯率更新**：內建 `TWD / USD / CNY / JPY / KRW / HKD / EUR` 7 種幣別，支援每 24 小時自動更新公開匯率（可一鍵手動更新，也可關閉維持純離線固定匯率）。
  * 顯示總 Token 拆解（輸入／快取讀取／輸出）、參考 API 費用、快取省下金額、每日趨勢長條圖、各模型費用占比、**上下文壓縮（Compact）次數**與最燒額度對話排行。
* **即時思考鏈 ＋ 11 語系介面與翻譯（雙引擎）**
  * 透過 SSE 即時同步最新對話的思考過程（`thinking`），並在時間軸清楚標出每一次上下文壓縮（`Compact #N`）發生位置。
  * 介面與翻譯皆支援 **11 種語言**（`繁體中文 / 简体中文 / English / 日本語 / 한국어 / Español / Français / Deutsch / Tiếng Việt / ไทย / Português`），並可自由切換 **雙語對照 / 僅譯文**。
  * **首次啟動先詢問、預設純離線（零未授權外傳）**：開啟時絕不自動將文字送往 Google 翻譯，會先跳出選擇視窗讓你決定使用 **不翻譯（100% 離線原文）**、**本機 Ollama（`127.0.0.1` 100% 離線）** 或 **Google 翻譯（免登入、批次 POST、程式碼與路徑遮罩保護）**，且點擊頂部狀態標籤隨時可切換。
* **真正獨立的 Windows 桌面程式**
  * 內附原生 C# 桌面啟動器（`launcher/AntigravityMonitor.cs`），透過 Windows 內建 `.NET Framework` 即可編譯出 `AntigravityMonitor.exe`。
  * 獨立 App 視窗（無瀏覽器分頁與網址列）、右下角系統匣常駐，右鍵選「結束監控程式」即可完整關閉本機伺服器。

---

## 安全與可驗證建置

詳細安全邊界與資料流向說明請見 [SECURITY.md](SECURITY.md)。

* **零外部 npm 依賴**：後端與前端皆為純原生 Node.js（`>= 22`）與 Vanilla JS，無複雜依賴鏈。
* **CI 自動安全守門**：每次推送由 GitHub Actions（[.github/workflows/ci.yml](.github/workflows/ci.yml)）自動驗證語法與安全邊界（嚴禁出現 `--remote-debugging-port`、`app.asar`、`0.0.0.0` 或私有 RPC 呼叫）。
* **雲端透明編譯發布**：[Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases) 內的 `AntigravityMonitor.exe` 與攜帶版 ZIP 皆由 GitHub `windows-latest` 雲端建置並附帶 `SHA256SUMS.txt` 校驗碼，可供比對或提交 VirusTotal 檢驗。

---

## 快速開始

### 方式一：Windows 獨立程式（免編譯下載）
1. 前往 [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases) 下載最新 `antigravity-local-monitor-v*-win-x64.zip` 並解壓縮（可用 `SHA256SUMS.txt` 核對雜湊值）。
2. 確認電腦已安裝 **Node.js `>= 22`**。
3. 直接雙擊 **`AntigravityMonitor.exe`** 即可啟動（若想建桌面捷徑可執行 `.\build.ps1 -CreateDesktopShortcut`）。

### 方式二：macOS / Linux（純 Node.js 跨平台，免 `npm install`）
核心後端 `src/server.mjs` 為零依賴原生跨平台 Node.js 程式（直接讀取 `~/.gemini/antigravity/`）：
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# 在瀏覽器開啟 http://127.0.0.1:19488 即可使用
```

### 方式三：Windows 從原始碼本機編譯（推薦給重視可稽核性的開發者）
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor

# 編譯 AntigravityMonitor.exe 並建立桌面捷徑（約 2 秒，不需 npm install）
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

---

## 專案結構

```text
├── src/
│   ├── server.mjs        # 127.0.0.1 本機 HTTP + SSE 伺服器
│   ├── log-reader.mjs    # 無鎖唯讀 conversations/*.db 與 transcript.jsonl 解析器
│   ├── pricing.mjs       # 模型公開 API 單價參考表與快取節省計算
│   ├── translator.mjs    # 11 語 Google 翻譯（批次＋節流）與本機 Ollama 離線翻譯
│   ├── fx.mjs            # 多幣別公開匯率自動更新（可關閉改純離線）
│   └── demo-data.mjs     # 截圖與測試用合成範例資料（AGY_MONITOR_DEMO=1）
├── public/
│   ├── index.html        # 原生 Antigravity 風格介面
│   ├── styles.css        # 深色 / 淺色雙主題樣式
│   └── app.js            # 前端互動、趨勢圖表與 SSE 即時更新
├── launcher/
│   └── AntigravityMonitor.cs  # Windows 獨立視窗與系統匣啟動器
├── .github/workflows/    # 自動安全檢查 CI 與雲端編譯 Release
├── build.ps1             # 一鍵編譯 AntigravityMonitor.exe 與建立桌面捷徑
└── SECURITY.md           # 安全邊界與外聯透明揭露
```

## License

[MIT License](LICENSE)
