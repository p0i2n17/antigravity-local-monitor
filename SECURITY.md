# Security & Privacy Policy

## Architecture Guardrails (Zero Injection · No CDP · Read-Only)

**Antigravity Local Monitor** is designed from the ground up as a strictly external, non-invasive companion monitor:

1. **Zero Binary / Runtime Injection**
   - Never launches Antigravity with `--remote-debugging-port`.
   - Never connects via Chrome DevTools Protocol (CDP) or injects scripts/CSS into Antigravity renderer memory.
   - Never modifies `Antigravity.exe`, `app.asar`, `config.json`, hooks, or desktop shortcuts.
2. **Read-Only Local File Access**
   - Reads only local conversation logs under `%USERPROFILE%\.gemini\antigravity\`:
     - `conversations/*.db` — closed DBs opened with SQLite `?mode=ro&immutable=1` (zero locks); active DBs with a WAL file are copied to a temporary directory before read-only parsing so Antigravity is never blocked or locked.
     - `brain/*/.system_generated/logs/transcript.jsonl` & `transcript_full.jsonl` — read-only.
     - `chapter_titles/*.pb` — read-only.
   - Never reads OAuth tokens, Google credentials, API keys, or OS keyrings.
   - Never calls any Antigravity or Google private internal RPCs.
3. **Loopback-Only Server (`127.0.0.1`)**
   - The local HTTP/SSE server binds strictly to `127.0.0.1` and rejects non-loopback `Host` headers to prevent DNS rebinding and LAN exposure.
   - Local Ollama translation enforces a strict loopback host allowlist (`127.0.0.1`, `localhost`, `::1`).

## Outbound Network Connections (Full Disclosure)

All outbound network features are strictly opt-in or clearly controllable in the UI:

| Feature | Destination | Data Sent | How to Disable (100% Offline) |
| :--- | :--- | :--- | :--- |
| **Translation (First-Run Opt-In)** | Disabled (`off`) by default on first launch; only sends to `translate-pa.googleapis.com` / `translate.googleapis.com` **after you explicitly choose Google Translate** | Thinking prose only when Google Translate is opted in (code blocks, inline code, URLs, and Windows paths are masked with placeholders before sending) | Choose **不啟用翻譯（純離線原文）** or **本機 Ollama (`127.0.0.1`)** in the startup dialog (or click the top translation status pill anytime). Backend enforces HTTP `403` against unconsented Google translation requests. |
| **Auto FX Rate** (optional, once per 24h) | `open.er-api.com/v6/latest/USD` | None (plain GET for public USD exchange rates) | Turn off **自動更新公開匯率** in Settings to use manual offline rates |

> **Recommendation for Confidential / Enterprise Workspaces:** When working on proprietary source code, client records, or trading strategies, disable **自動翻譯** or switch the translation engine to **Local Ollama (`127.0.0.1`)** so zero conversation text ever leaves your machine.

## Reproducible Releases & Verification

Official Windows release binaries (`AntigravityMonitor.exe`) are compiled deterministically with Roslyn (`/deterministic /pathmap`) directly on GitHub-hosted `windows-latest` runners from the public source code via `.github/workflows/release.yml` and published with `SHA256SUMS.txt`. The launcher itself imports **zero network APIs** (verifying the local Node.js server strictly via `runtime-url.txt` + PID), includes full Windows PE metadata and an `asInvoker` UAC manifest, and never elevates privileges.

### Verified VirusTotal Reports (`v1.2.2`)

| Artifact | SHA-256 | VirusTotal Result | Report |
| :--- | :--- | :--- | :--- |
| `AntigravityMonitor.exe` | `73cece8b5d669431be3f68ce07ce70d46b80841cbdfab5deb2071f00870143b0` | **0 / 70 Clean** | [View VirusTotal Report](https://www.virustotal.com/gui/file/73cece8b5d669431be3f68ce07ce70d46b80841cbdfab5deb2071f00870143b0) |
| `antigravity-local-monitor-v1.2.2-win-x64.zip` | `133fbebc8de21fc4aa034740222868c11cce470a4d1949771c1b1795b26af4a6` | **0 / 67 Clean** | [View VirusTotal Report](https://www.virustotal.com/gui/file/133fbebc8de21fc4aa034740222868c11cce470a4d1949771c1b1795b26af4a6) |

You can verify any downloaded release against both the GitHub Actions build log and `SHA256SUMS.txt`, or compile locally in 2 seconds with `.\build.ps1`.

## Reporting a Vulnerability

If you discover a security or privacy issue, please open a private security advisory or report it via [GitHub Issues](https://github.com/p0i2n17/antigravity-local-monitor/issues).
