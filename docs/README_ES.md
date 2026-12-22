<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Monitor local de escritorio con cero inyección para Google Antigravity — Analítica histórica completa de tokens/costos, seguimiento de compactaciones y traducción en vivo de la cadena de pensamiento (11 idiomas)**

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
  <strong>Español</strong> |
  <a href="README_FR.md">Français</a> |
  <a href="README_DE.md">Deutsch</a> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## Vista previa

<p align="center">
  <img src="images/demo-live.gif" alt="Demostración en vivo" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Cadena de pensamiento en vivo (11 idiomas + marcadores Compact)</th>
    <th width="50%">Panel histórico completo de tokens, caché y costos</th>
  </tr>
  <tr>
    <td><img src="images/thinking-es.png" alt="Cadena de pensamiento bilingüe en vivo" width="100%" /></td>
    <td><img src="images/usage-es.png" alt="Panel de uso y costos" width="100%" /></td>
  </tr>
</table>

---

## Características principales

* **Cero inyección · Sin CDP · Solo lectura**: Nunca usa `--remote-debugging-port`, no modifica `Antigravity.exe`, `app.asar` ni accesos directos, y nunca lee tokens OAuth ni llama RPCs privados. Lee `conversations/*.db` sin bloqueos (`immutable=1` en historial y copia temporal en conversaciones activas).
* **Cobertura histórica completa de tokens y costos**: Recupera todos los modelos y solicitudes pasadas (Gemini 3.x / 4, Claude 4.6 / 5.5), tasa de acierto de caché, ahorro estimado y conteo de **compactaciones (`Compact`)**.
* **Multimoneda con tasa de cambio automática**: Soporta `USD / EUR / TWD / CNY / JPY / KRW / HKD` con actualización automática cada 24 h (o modo manual 100% sin conexión).
* **Interfaz y traducción en vivo a 11 idiomas**: Tanto la interfaz como la traducción soportan 11 idiomas mediante **Google Translate** (sin clave API, protege código y rutas) o **Ollama local (`127.0.0.1`, 100% offline)** en vista bilingüe o traducida.
* **Aplicación independiente para Windows**: Cero dependencias npm (Node.js `>= 22`). Compila `AntigravityMonitor.exe` en segundos con `.\build.ps1` o descarga el paquete verificable con `SHA256SUMS.txt` desde [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases).

## Inicio rápido

**macOS / Linux (Node.js `>= 22`, sin `npm install`):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Abre http://127.0.0.1:19488 en tu navegador
```

**Windows (app independiente):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

Consulta [SECURITY.md](../SECURITY.md) para los límites de seguridad y transparencia de red.
