<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**Công cụ giám sát cục bộ độc lập không tiêm mã cho Google Antigravity — Thống kê đầy đủ Token/Chi phí lịch sử, số lần Compact và dịch chuỗi suy nghĩ trực tiếp (11 ngôn ngữ song ngữ)**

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
  <strong>Tiếng Việt</strong> |
  <a href="README_TH.md">ไทย</a> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## Xem trước

<p align="center">
  <img src="images/demo-live.gif" alt="Demo trực tiếp" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Chuỗi suy nghĩ thời gian thực (song ngữ 11 ngôn ngữ + mốc Compact)</th>
    <th width="50%">Tổng quan Token lịch sử, tiết kiệm Cache và chi phí</th>
  </tr>
  <tr>
    <td><img src="images/thinking-vi.png" alt="Chuỗi suy nghĩ song ngữ thời gian thực" width="100%" /></td>
    <td><img src="images/usage-vi.png" alt="Tổng quan Token và chi phí" width="100%" /></td>
  </tr>
</table>

---

## Tính năng nổi bật

* **Không tiêm mã · Không CDP · Chỉ đọc**: Không bật `--remote-debugging-port`, không sửa `Antigravity.exe`, `app.asar` hay shortcut, không đọc OAuth token. Đọc `conversations/*.db` không khóa tệp (`immutable=1` / bản chụp tạm cho phiên đang chạy).
* **Thống kê 100% lịch sử Token & Chi phí**: Phục hồi đầy đủ mọi mô hình trước đây (Gemini 3.x / 4, Claude 4.6 / 5.5), tỷ lệ trúng cache, chi phí tiết kiệm và số lần **nén ngữ cảnh (`Compact`)**.
* **Đa tiền tệ + tự động cập nhật tỷ giá**: Hỗ trợ `USD / TWD / CNY / JPY / KRW / HKD / EUR`, tự động cập nhật mỗi 24 giờ hoặc chạy ngoại tuyến hoàn toàn.
* **Giao diện & dịch chuỗi suy nghĩ trực tiếp 11 ngôn ngữ**: Cả giao diện và bản dịch đều hỗ trợ 11 ngôn ngữ với **Google Dịch** (không cần API key, bảo vệ mã nguồn và đường dẫn) hoặc **Ollama cục bộ (`127.0.0.1`, 100% ngoại tuyến)**.
* **Ứng dụng Windows độc lập**: Không cần cài gói npm (Node.js `>= 22`). Chạy `.\build.ps1` để tạo `AntigravityMonitor.exe` hoặc tải bản phát hành kèm `SHA256SUMS.txt` tại [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases).

## Khởi chạy nhanh

**macOS / Linux (Node.js `>= 22`, không cần `npm install`):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# Mở http://127.0.0.1:19488 trên trình duyệt
```

**Windows (ứng dụng độc lập):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

Xem chi tiết ranh giới bảo mật tại [SECURITY.md](../SECURITY.md).
