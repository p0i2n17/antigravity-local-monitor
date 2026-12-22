<div align="center">

<img src="assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Zero-Injection, Read-Only Local Desktop Monitor for Google Antigravity — Full Historical Token/Cost Analytics, Compaction Tracking & Live Chain-of-Thought Translation (11 Languages)**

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
  <a href="README.md">繁體中文</a> |
  <strong>English</strong> |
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

## Preview

> Captured with synthetic `--demo` data; zero personal conversation data is included.

<p align="center">
  <img src="docs/images/demo-live.gif" alt="Split-screen live demo: Antigravity on left, live bilingual chain-of-thought & token/cost dashboard on right" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Live Chain-of-Thought (11-Language Bilingual + Compaction Markers)</th>
    <th width="50%">Full Historical Token, Cache Savings & Cost Dashboard</th>
  </tr>
  <tr>
    <td><img src="docs/images/thinking-en.png" alt="Live Bilingual Chain of Thought" width="100%" /></td>
    <td><img src="docs/images/usage-en.png" alt="Token and Cost Dashboard" width="100%" /></td>
  </tr>
</table>

---

## Key Features

* **Zero Injection · No CDP · Strictly Read-Only**
  * Never launches Antigravity with `--remote-debugging-port`, never injects scripts into renderer memory, never patches `Antigravity.exe`, `app.asar`, or shortcuts, and never touches OAuth tokens or private Google RPCs.
  * Reads closed `conversations/*.db` files via SQLite `?mode=ro&immutable=1` (zero locks) and copies active WAL databases to an ephemeral temp folder before reading so Antigravity is never blocked.
* **100% Historical Token & Cost Coverage**
  * Parses `conversations/*.db` (`gen_metadata` + `steps`) alongside `brain/*/transcript.jsonl` to recover complete historical usage across Gemini 3.x / 4 and Claude 4.6 / 5.5 models.
  * Time ranges (`Today`, `24h`, `7d`, `30d`, `All`), daily trend bar chart, model cost share, cache hit rate & cache savings, **context compaction (`Compact`) counts**, top conversations ranking, and filterable per-request ledger.
  * **Multi-Currency + Auto FX Rates**: Supports `TWD / USD / CNY / JPY / KRW / HKD / EUR` with optional 24-hour automatic exchange rate refresh (`open.er-api.com`) or fully offline manual rates.
* **Live Chain-of-Thought + 11-Language UI & Translation**
  * Streams new steps via Server-Sent Events (SSE) with inline amber `Compact #N` dividers and per-step token/cost badges.
  * Both the **interface and thought translation** support **11 languages** (`zh-TW`, `zh-CN`, `en`, `ja`, `ko`, `es`, `fr`, `de`, `vi`, `th`, `pt-BR`) in **Bilingual** or **Translated-only** view.
  * **Opt-In Privacy Gate on First Launch (Zero Unconsented Outbound Text)**: Starts strictly offline (`off`) and prompts you first to choose between **No Translation (100% offline original)**, **Local Ollama (`127.0.0.1`, 100% offline)**, or **Google Translate (no API key, code/URL/path masked)** — changeable anytime by clicking the top status badge.
* **True Standalone Windows App**
  * Includes a lightweight C# launcher (`launcher/AntigravityMonitor.cs`) compiled with Windows' built-in `.NET Framework` into `AntigravityMonitor.exe` — isolated app window (no browser tabs/address bar) + Windows system tray icon.

---

## Security & Verifiable Builds

See [SECURITY.md](SECURITY.md) for the complete security boundary and outbound network disclosure.

* **Zero npm dependencies**: Built on native Node.js (`>= 22`) built-ins (`node:http`, `node:sqlite`, `node:fs`) and vanilla JS.
* **Automated CI Guardrails**: Every commit is verified by [.github/workflows/ci.yml](.github/workflows/ci.yml) to ensure no CDP injection, no `app.asar` patching, no `0.0.0.0` binding, and no private cache files committed.
* **Reproducible GitHub Releases**: Official Windows packages and `SHA256SUMS.txt` are compiled directly on GitHub `windows-latest` runners via [.github/workflows/release.yml](.github/workflows/release.yml).

---

## Quick Start

### Option 1: Windows Standalone App (Prebuilt Release)
1. Download `antigravity-local-monitor-v*-win-x64.zip` from [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases) and verify against `SHA256SUMS.txt`.
2. Ensure **Node.js `>= 22`** is installed.
3. Double-click **`AntigravityMonitor.exe`** (or run `.\build.ps1 -CreateDesktopShortcut` to add a Desktop shortcut).

### Option 2: macOS / Linux (Cross-Platform Node.js — No `npm install` Needed)
The core `src/server.mjs` is 100% pure, zero-dependency cross-platform Node.js reading `~/.gemini/antigravity/`:
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Open http://127.0.0.1:19488 in your browser
```

### Option 3: Windows Build Locally from Source (Zero Dependencies)
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

## License

[MIT License](LICENSE)
