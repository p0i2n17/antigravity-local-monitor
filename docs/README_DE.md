<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Zero-Injection, schreibgeschützter lokaler Desktop-Monitor für Google Antigravity — Vollständige Token-/Kostenanalyse, Compact-Zähler & Live-Übersetzung der Gedankenkette (11 Sprachen)**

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
  <a href="README_JA.md">日本語</a> |
  <a href="README_KO.md">한국어</a> |
  <a href="README_ES.md">Español</a> |
  <a href="README_FR.md">Français</a> |
  <strong>Deutsch</strong> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## Vorschau

<p align="center">
  <img src="images/demo-live.gif" alt="Live-Demo" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Live-Gedankenkette (11 Sprachen zweisprachig + Compact-Marker)</th>
    <th width="50%">Vollständige Token-, Cache- & Kostenübersicht</th>
  </tr>
  <tr>
    <td><img src="images/thinking-de.png" alt="Zweisprachige Live-Gedankenkette" width="100%" /></td>
    <td><img src="images/usage-de.png" alt="Verbrauch- und Kostenübersicht" width="100%" /></td>
  </tr>
</table>

---

## Hauptfunktionen

* **Zero Injection · Kein CDP · Nur Lesezugriff**: Kein `--remote-debugging-port`, keine Änderungen an `Antigravity.exe`, `app.asar` oder Verknüpfungen, kein Zugriff auf OAuth-Tokens. Sperrfreies Lesen von `conversations/*.db` (`immutable=1` / temporärer Snapshot für aktive Sitzungen).
* **100 % historische Token- & Kostenabdeckung**: Erfasst alle früheren Modelle (Gemini 3.x / 4, Claude 4.6 / 5.5), Cache-Trefferquote, Einsparungen und **Kontext-Komprimierungen (`Compact`)**.
* **Mehrwährungsfähig + automatische Wechselkurse**: Unterstützt `EUR / USD / TWD / CNY / JPY / KRW / HKD` mit automatischer 24h-Aktualisierung oder vollständig offline.
* **11-Sprachen-UI & Live-Übersetzung**: Sowohl Oberfläche als auch Übersetzung unterstützen 11 Sprachen per **Google Translate** (ohne API-Key, schützt Code und Dateipfade) oder **lokales Ollama (`127.0.0.1`, 100 % offline)** im zweisprachigen Modus.
* **Eigenständige Windows-App**: Null npm-Abhängigkeiten (Node.js `>= 22`). Mit `.\build.ps1` als `AntigravityMonitor.exe` kompilierbar oder direkt unter [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases) inkl. `SHA256SUMS.txt` herunterladbar.

## Schnellstart

**macOS / Linux (Node.js `>= 22`, kein `npm install` nötig):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Im Browser http://127.0.0.1:19488 öffnen
```

**Windows (eigenständige Desktop-App):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

Details zu Sicherheitsgrenzen und Datenschutz finden Sie in [SECURITY.md](../SECURITY.md).
