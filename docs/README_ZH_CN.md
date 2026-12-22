<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Google Antigravity 纯本地独立监控面板 — 完整历史 Token 费用、压缩次数与实时思考链翻译（11 语双语对照）**

<p>
  <img src="https://img.shields.io/badge/Zero_Injection-No_CDP-16a34a?style=flat-square" alt="Zero Injection No CDP" />
  <img src="https://img.shields.io/badge/Read--Only-Local--First-2563eb?style=flat-square" alt="Read-Only Local-First" />
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/p0i2n17/antigravity-local-monitor/ci.yml?label=CI%20%26%20Security&style=flat-square" alt="CI" /></a>
  <a href="https://github.com/p0i2n17/antigravity-local-monitor/releases"><img src="https://img.shields.io/github/v/release/p0i2n17/antigravity-local-monitor?label=Release&style=flat-square" alt="Release" /></a>
  <a href="https://www.virustotal.com/gui/file/73cece8b5d669431be3f68ce07ce70d46b80841cbdfab5deb2071f00870143b0"><img src="https://img.shields.io/badge/VirusTotal-0%2F70_Clean-16a34a?style=flat-square" alt="VirusTotal 0/70 Clean" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-475569?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square" alt="Node.js >= 22" />
</p>

<p>
  <a href="../README.md">繁體中文</a> |
  <a href="../README_EN.md">English</a> |
  <strong>简体中文</strong> |
  <a href="README_JA.md">日本語</a> |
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

## 界面预览

> 以下动图与截图均使用 `--demo` 合成示例数据制作，不含任何真实对话隐私。

<p align="center">
  <img src="images/demo-live.gif" alt="实时分屏演示：左侧 Antigravity 运行，右侧实时同步双语思考链与费用面板" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">实时思考链（11 语双语对照 + 压缩节点标记）</th>
    <th width="50%">完整历史用量、缓存节省与模型费用概览</th>
  </tr>
  <tr>
    <td><img src="images/thinking-zh-cn.png" alt="实时双语思考链" width="100%" /></td>
    <td><img src="images/usage-zh-cn.png" alt="用量与费用面板" width="100%" /></td>
  </tr>
</table>

---

## 核心特性

* **零注入 · 零 CDP · 纯只读架构**：不开启 `--remote-debugging-port`，不修改 `Antigravity.exe`、`app.asar` 或快捷方式，不触碰 OAuth 凭据与私有 RPC。已关闭的历史数据库以 `immutable=1` 无锁读取，活跃对话自动复制临时快照解析。
* **完整历史 Token 与费用统计**：直接解析 `conversations/*.db`（`gen_metadata`）与 `brain/*/transcript.jsonl`，完整覆盖全部历史对话与模型费用，同步统计 **上下文压缩（Compact）次数**、缓存命中率与缓存节省金额。
* **多币种 + 自动更新汇率**：内置 `TWD / USD / CNY / JPY / KRW / HKD / EUR`，支持每 24 小时自动抓取公开汇率（也可关闭改为纯离线手动汇率）。
* **11 语界面与实时思考链翻译**：界面语言与思考链翻译均支持 11 种语言，提供 **Google 翻译（免登录、批量 POST + 代码/路径遮罩保护）** 与 **本地 Ollama（强制锁定 `127.0.0.1`，100% 离线）**，支持双语对照与单语显示。
* **独立 Windows 桌面程序**：附带 C# 源码（`launcher/AntigravityMonitor.cs`）与 `build.ps1`，零 npm 依赖，2 秒编译生成独立窗口与系统托盘程序 `AntigravityMonitor.exe`。

## 快速开始

**macOS / Linux（纯 Node.js `>= 22`，免 `npm install`）：**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# 浏览器打开 http://127.0.0.1:19488
```

**Windows 独立程序：**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

或前往 [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases) 下载 GitHub Actions 自动编译的便携包并核对 `SHA256SUMS.txt`。安全边界详见 [SECURITY.md](../SECURITY.md)。
