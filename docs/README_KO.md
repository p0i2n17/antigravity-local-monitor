<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Google Antigravity 전용 제로 인젝션 로컬 독립 모니터 — 전체 토큰/비용 통계, 압축(Compact) 횟수 및 실시간 사고 과정 번역 (11개 언어 이중 언어 대조)**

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
  <strong>한국어</strong> |
  <a href="README_ES.md">Español</a> |
  <a href="README_FR.md">Français</a> |
  <a href="README_DE.md">Deutsch</a> |
  <a href="README_VI.md">Tiếng Việt</a> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## 미리보기

<p align="center">
  <img src="images/demo-live.gif" alt="실시간 분할 화면 데모" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">실시간 사고 과정 (11개 언어 이중 언어 대조 + 압축 마커)</th>
    <th width="50%">전체 토큰·캐시 절약·추정 비용 대시보드</th>
  </tr>
  <tr>
    <td><img src="images/thinking-ko.png" alt="실시간 이중 언어 사고 과정" width="100%" /></td>
    <td><img src="images/usage-ko.png" alt="사용량 및 비용 대시보드" width="100%" /></td>
  </tr>
</table>

---

## 주요 기능

* **제로 인젝션 · No CDP · 읽기 전용**: `--remote-debugging-port`를 열거나 `Antigravity.exe` / `app.asar` / 바로가기를 수정하지 않습니다. `conversations/*.db`를 잠금 없는 읽기 전용(`immutable=1` / 활성 대화는 임시 스냅샷)으로 안전하게 분석합니다.
* **전체 과거 토큰 및 API 비용 집계**: 과거 모든 대화의 모델과 토큰을 누락 없이 복원하며, 캐시 적중률·절약액·컨텍스트 압축(Compact) 횟수를 한눈에 보여줍니다.
* **다중 통화 + 자동 환율 업데이트**: `KRW / USD / TWD / CNY / JPY / HKD / EUR` 지원 및 24시간 주기 공개 환율 자동 갱신(오프라인 수동 환율 전환 가능).
* **11개 언어 UI 및 실시간 사고 과정 번역**: 인터페이스와 번역 대상 모두 11개 언어를 지원하며, 로그인 없는 **Google 번역**(코드/경로 자동 보호 및 로컬 캐시)과 100% 오프라인 **로컬 Ollama(`127.0.0.1`)** 중 자유롭게 선택할 수 있습니다.
* **독립 Windows 데스크톱 앱**: 외부 npm 의존성 없음(Node.js `>= 22`). `.\build.ps1`로 독립 창과 시스템 트레이를 지원하는 `AntigravityMonitor.exe`를 즉시 빌드할 수 있습니다.

## 빠른 시작

**macOS / Linux (Node.js `>= 22`, `npm install` 불필요):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# 브라우저에서 http://127.0.0.1:19488 열기
```

**Windows (독립 실행 앱):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

보안 경계 및 외부 통신 내역은 [SECURITY.md](../SECURITY.md)에서 확인할 수 있습니다.
