<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Moniteur de bureau local sans injection pour Google Antigravity — Analytique historique complète des jetons/coûts, suivi des compactions et traduction en direct de la chaîne de pensée (11 langues)**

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
  <strong>Français</strong> |
  <a href="README_DE.md">Deutsch</a> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## Aperçu

<p align="center">
  <img src="images/demo-live.gif" alt="Démo en direct" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Chaîne de pensée en direct (11 langues + repères Compact)</th>
    <th width="50%">Tableau de bord complet des jetons, du cache et des coûts</th>
  </tr>
  <tr>
    <td><img src="images/thinking-fr.png" alt="Chaîne de pensée bilingue en direct" width="100%" /></td>
    <td><img src="images/usage-fr.png" alt="Tableau de bord usage et coûts" width="100%" /></td>
  </tr>
</table>

---

## Fonctionnalités clés

* **Zéro injection · Sans CDP · Lecture seule** : N'active jamais `--remote-debugging-port`, ne modifie ni `Antigravity.exe`, ni `app.asar`, ni les raccourcis, et n'accède jamais aux jetons OAuth. Lecture sans verrou de `conversations/*.db` (`immutable=1` / instantané temporaire pour les sessions actives).
* **Couverture historique complète des jetons et coûts** : Restitue tous les modèles historiques (Gemini 3.x / 4, Claude 4.6 / 5.5), le taux de cache, les économies estimées et le nombre de **compactions (`Compact`)**.
* **Multi-devises + taux de change automatiques** : Prend en charge `EUR / USD / TWD / CNY / JPY / KRW / HKD` avec actualisation automatique toutes les 24 h (ou mode hors ligne manuel).
* **Interface et traduction en direct en 11 langues** : L'interface et la traduction prennent toutes deux en charge 11 langues via **Google Traduction** (sans clé API, préserve code et chemins) ou **Ollama local (`127.0.0.1`, 100 % hors ligne)** en vue bilingue.
* **Application Windows autonome** : Zéro dépendance npm (Node.js `>= 22`). Compilez `AntigravityMonitor.exe` avec `.\build.ps1` ou téléchargez la version compilée sur GitHub Actions avec `SHA256SUMS.txt` dans [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases).

## Démarrage rapide

**macOS / Linux (Node.js `>= 22`, sans `npm install`) :**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Ouvrez http://127.0.0.1:19488 dans votre navigateur
```

**Windows (application autonome) :**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

Consultez [SECURITY.md](../SECURITY.md) pour la politique de sécurité et de confidentialité.
