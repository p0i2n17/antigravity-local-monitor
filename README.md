# Antigravity Local Monitor（純本機獨立監控面板）

一套獨立於 Antigravity 主程式之外的 **Windows 純本機桌面監控工具**，零外部 npm 依賴、視覺風格對齊原生 Antigravity 2.0（支援深色／淺色切換），專門用來檢視 **Token 用量與參考費用** 以及 **即時思考鏈（Chain of Thought）**。

## 主要功能

1. **即時思考鏈檢視器**
   - 透過 SSE 即時監看本機對話紀錄，每完成一個思考／工具步驟自動刷新，並於時間軸標記每次上下文壓縮（Compact）節點與總壓縮次數。
   - 支援 **Google 翻譯（繁體中文、自動批次、保護程式碼與路徑不被翻壞、內建快取與限流退避）** 與 **本機 Ollama（100% 離線不離機）** 雙模式切換。
   - 頂部內建一鍵開關：**自動翻譯**、**雙語對照 / 僅中文**、**翻譯全部**、**全部收合**。
2. **用量與費用概覽**
   - 支援 **今日 / 24 小時 / 近 7 天 / 近 30 天 / 全部** 區間篩選。
   - 支援 **`NT$` / `US$`** 幣別切換（可自訂離線匯率）與 **`K/M` / `萬億`** 單位切換。
   - 包含 4 張核心統計卡（總 Token 拆解、參考 API 費用與快取節省金額、快取命中率、請求／對話／壓縮數）、每日消耗趨勢圖、各模型費用占比，以及最燒額度對話排行（點擊任一列直接檢視完整思考鏈）。
   - 直接唯讀解析本機 `conversations/*.db` 的 `gen_metadata` 與 `brain/*/transcript.jsonl`，完整覆蓋全部歷史對話與模型費用。
3. **請求紀錄明細**
   - 依時間、對話、模型或工具篩選每筆 API 請求的 Input / Cache Read / Output Token、快取率與參考費用。
4. **真正獨立的 Windows 桌面程式**
   - 內附 C# 啟動器原始碼（`launcher/AntigravityMonitor.cs`），可透過 Windows 內建 `.NET Framework` 編譯成 `AntigravityMonitor.exe`。
   - 獨立 App 視窗（無網址列與分頁列、不與一般瀏覽器混在一起），常駐右下角系統匣，右鍵即可完整退出伺服器。

## 安全與合規設計

- **不掛載 Antigravity 主程式**：不開啟 `--remote-debugging-port`（無 CDP 注入），不修改 `Antigravity.exe`、`app.asar` 或任何 Antigravity 捷徑。
- **純唯讀本機紀錄**：唯讀解析 `%USERPROFILE%\.gemini\antigravity\conversations\*.db`（已關閉對話用 `immutable=1` 無鎖讀取，活躍對話先複製臨時快照再讀，完全不鎖定 Antigravity）與 `brain\` 下的 `transcript.jsonl`，不讀取任何 Google OAuth Token 或帳號憑證。
- **僅監聽回環位址**：本機伺服器嚴格綁定 `127.0.0.1` 並驗證 `Host` 標頭，拒絕外部網路存取。
- **翻譯可隨時切為 100% 離線**：預設使用免費免登入 Google 翻譯；處理敏感或機密專案時，可於頂部取消勾選「自動翻譯」，或於「單價與設定」改用本機 Ollama（強制鎖定 `127.0.0.1`）。

## 環境需求

- **Node.js `>= 22`**（零外部套件，不需要 `npm install`）
- **Windows 10 / 11**（含內建 Microsoft Edge 與 .NET Framework 4）

## 快速開始

### 方式一：直接啟動網頁版
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
node src/server.mjs
```
瀏覽器開啟 `http://127.0.0.1:19488`。

### 方式二：編譯成獨立 Windows 桌面程式（推薦）
```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```
執行後會在本目錄產生 `AntigravityMonitor.exe`，並於桌面建立 **「Antigravity 獨立監控面板」** 捷徑。雙擊即可開啟獨立桌面視窗，右下角系統匣右鍵選「結束監控程式」即可完整關閉。

## 專案結構

```text
├── src/
│   ├── server.mjs        # 本機 127.0.0.1 HTTP + SSE 伺服器
│   ├── log-reader.mjs    # 純唯讀 transcript.jsonl / chapter_titles 解析與統計
│   ├── pricing.mjs       # 模型公開 API 單價參考表與快取節省試算
│   └── translator.mjs    # Google 翻譯（批次＋備援＋節流）與本機 Ollama 翻譯
├── public/
│   ├── index.html        # 原生 Antigravity 風格介面
│   ├── styles.css        # 深色 / 淺色主題樣式
│   └── app.js            # 前端互動、圖表與 SSE 即時更新
├── launcher/
│   └── AntigravityMonitor.cs  # Windows 獨立視窗與系統匣啟動器
├── build.ps1             # 一鍵編譯 AntigravityMonitor.exe 與建立捷徑
├── start.bat / stop.ps1  # 輔助啟動與停止腳本
└── open-monitor.vbs      # 無編譯 VBS 獨立視窗啟動器
```

## License

MIT
