<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Google Antigravity 向けゼロインジェクション・ローカル専用モニター — 全履歴トークン／コスト集計・圧縮回数・リアルタイム思考プロセス翻訳（11 言語対訳）**

<p>
  <img src="https://img.shields.io/badge/Zero_Injection-No_CDP-16a34a?style=flat-square" alt="Zero Injection No CDP" />
  <img src="https://img.shields.io/badge/Read--Only-Local--First-2563eb?style=flat-square" alt="Read-Only Local-First" />
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/p0i2n17/antigravity-local-monitor/ci.yml?label=CI%20%26%20Security&style=flat-square" alt="CI" /></a>
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/releases"><img src="https://img.shields.io/github/v/release/p0i2n17/antigravity-local-monitor?label=Release&style=flat-square" alt="Release" /></a>
  <a href="https://www.virustotal.com/gui/file/73cece8b5d669431be3f68ce07ce70d46b80841cbdfab5deb2071f00870143b0"><img src="https://img.shields.io/badge/VirusTotal-0%2F70_Clean-16a34a?style=flat-square" alt="VirusTotal 0/70 Clean" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-475569?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="../README.md">繁體中文</a> |
  <a href="../README_EN.md">English</a> |
  <a href="README_ZH_CN.md">简体中文</a> |
  <strong>日本語</strong> |
  <a href="README_KO.md">한국어</a> |
  <a href="README_ES.md">Español</a> |
  <a href="README_FR.md">Français</a> |
  <a href="README_DE.md">Deutsch</a> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## プレビュー

<p align="center">
  <img src="images/demo-live.gif" alt="リアルタイム画面デモ" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">リアルタイム思考プロセス（11 言語バイリンガル＋圧縮マーカー）</th>
    <th width="50%">全履歴トークン・キャッシュ節約・推定コスト一覧</th>
  </tr>
  <tr>
    <td><img src="images/thinking-ja.png" alt="リアルタイム思考プロセス（日本語対訳）" width="100%" /></td>
    <td><img src="images/usage-ja.png" alt="使用量と推定コストダッシュボード" width="100%" /></td>
  </tr>
</table>

---

## 主な機能

* **ゼロインジェクション・CDP 不使用・読み取り専用**：`--remote-debugging-port` の有効化や `Antigravity.exe` / `app.asar` / ショートカットの変更は一切行いません。`conversations/*.db` をロックレス読み取り（履歴は `immutable=1`、アクティブ会話は一時スナップショット）で安全に解析します。
* **全履歴のトークン＆推定 API コスト集計**：過去すべての会話とモデル（Gemini 3.x / 4、Claude 4.6 / 5.5 など）を漏れなく集計し、キャッシュヒット率・節約額・コンテキスト圧縮（Compact）回数を可視化します。
* **多通貨＆自動為替更新**：`JPY / USD / TWD / CNY / KRW / HKD / EUR` に対応し、24 時間ごとの公開為替レート自動更新（オフライン固定レート切替可）を備えています。
* **11 言語 UI＆リアルタイム思考プロセス翻訳**：UI 表示と翻訳先のどちらも 11 言語に対応。ログイン不要の **Google 翻訳**（コード・パス保護＋ローカルキャッシュ付き）と、完全オフラインの **ローカル Ollama (`127.0.0.1`)** をワンクリックで切り替え可能です。
* **独立 Windows デスクトップアプリ**：外部 npm パッケージ不要（Node.js `>= 22` 標準機能のみ）。`.\build.ps1` で独立ウィンドウ＆タスクトレイ常駐の `AntigravityMonitor.exe` を即座にビルドできます。

## クイックスタート

**macOS / Linux（Node.js `>= 22`、`npm install` 不要）：**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# ブラウザで http://127.0.0.1:19488 を開く
```

**Windows（スタンドアロンアプリ）：**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

セキュリティ設計とネットワーク通信の詳細は [SECURITY.md](../SECURITY.md) をご覧ください。
