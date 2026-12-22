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

All outbound network features are optional and clearly controllable in the UI:

| Feature | Destination | Data Sent | How to Disable (100% Offline) |
| :--- | :--- | :--- | :--- |
| **Google Translate** (default) | `translate-pa.googleapis.com` / `translate.googleapis.com` | Thinking text only (code blocks, inline code, URLs, and Windows paths are masked with placeholders before sending) | Uncheck **自動翻譯** in the top bar, or switch engine to **本機 Ollama (`127.0.0.1`)** |
| **Auto FX Rate** (optional, once per 24h) | `open.er-api.com/v6/latest/USD` | None (plain GET for public USD exchange rates) | Turn off **自動更新公開匯率** in Settings to use manual offline rates |

> **Recommendation for Confidential / Enterprise Workspaces:** When working on proprietary source code, client records, or trading strategies, disable **自動翻譯** or switch the translation engine to **Local Ollama (`127.0.0.1`)** so zero conversation text ever leaves your machine.

## Reproducible Releases & Verification

Official Windows release binaries (`AntigravityMonitor.exe`) are compiled directly on GitHub-hosted `windows-latest` runners from the public source code via `.github/workflows/release.yml` and published with `SHA256SUMS.txt`. You can verify any downloaded release against both the Actions build log and its SHA-256 checksum, or compile locally in 2 seconds with `.\build.ps1`.

## Reporting a Vulnerability

If you discover a security or privacy issue, please open a private security advisory or report it via [GitHub Issues](https://github.com/p0i2n17/antigravity-local-monitor/issues).
