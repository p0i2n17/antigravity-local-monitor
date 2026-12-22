<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Monitor local standalone com zero injeção para Google Antigravity — Análise histórica completa de tokens/custos, contagem de Compact e tradução ao vivo da cadeia de pensamento (11 idiomas)**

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
  <a href="README_DE.md">Deutsch</a> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <strong>Português (BR)</strong>
</p>

</div>

---

## Prévia

<p align="center">
  <img src="images/demo-live.gif" alt="Demonstração ao vivo" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Cadeia de pensamento ao vivo (11 idiomas bilíngue + marcadores Compact)</th>
    <th width="50%">Painel histórico completo de tokens, cache e custos</th>
  </tr>
  <tr>
    <td><img src="images/thinking-pt-br.png" alt="Cadeia de pensamento bilíngue ao vivo" width="100%" /></td>
    <td><img src="images/usage-pt-br.png" alt="Painel de uso e custos" width="100%" /></td>
  </tr>
</table>

---

## Principais recursos

* **Zero injeção · Sem CDP · Somente leitura**: Nunca usa `--remote-debugging-port`, não altera `Antigravity.exe`, `app.asar` ou atalhos, e nunca lê tokens OAuth. Lê `conversations/*.db` sem bloqueio (`immutable=1` / snapshot temporário em conversas ativas).
* **Cobertura histórica de 100% em tokens e custos**: Recupera todos os modelos anteriores (Gemini 3.x / 4, Claude 4.6 / 5.5), taxa de cache, economia estimada e contagem de **compactações (`Compact`)**.
* **Multimoeda com câmbio automático**: Suporta `USD / EUR / TWD / CNY / JPY / KRW / HKD` com atualização automática a cada 24 h ou modo manual 100% offline.
* **Interface e tradução ao vivo para 11 idiomas**: Interface e tradução disponíveis em 11 idiomas com **Google Tradutor** (sem API key, protege código e caminhos) ou **Ollama local (`127.0.0.1`, 100% offline)** no modo bilíngue.
* **App Windows independente**: Zero dependências npm (Node.js `>= 22`). Compile `AntigravityMonitor.exe` com `.\build.ps1` ou baixe com `SHA256SUMS.txt` em [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases).

## Início rápido

**macOS / Linux (Node.js `>= 22`, sem `npm install`):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Abra http://127.0.0.1:19488 no navegador
```

**Windows (app independente):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

Consulte [SECURITY.md](../SECURITY.md) para detalhes de segurança e privacidade.
