<div align="center">

<img src="../assets/logo.svg" width="76" height="76" alt="Antigravity Local Monitor Logo" />

# Antigravity Local Monitor

**แอปมอนิเตอร์เดสก์ท็อปแบบอ่านอย่างเดียวและไม่แทรกโค้ดสำหรับ Google Antigravity — สรุปโทเค็น/ค่าใช้จ่ายย้อนหลังครบทุกประวัติ, นับจำนวน Compact และแปลกระบวนการคิดแบบเรียลไทม์ 11 ภาษา (เทียบ 2 ภาษา)**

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
  <strong>ไทย</strong> |
  <a href="README_PT_BR.md">Português (BR)</a>
</p>

</div>

---

## ตัวอย่างหน้าจอ

<p align="center">
  <img src="images/demo-live.gif" alt="เดโมการทำงานแบบเรียลไทม์" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">กระบวนการคิดแบบเรียลไทม์ (แปล 2 ภาษาได้ 11 ภาษา + แถบ Compact)</th>
    <th width="50%">แดชบอร์ดโทเค็น ประหยัดแคช และค่าใช้จ่ายย้อนหลังทั้งหมด</th>
  </tr>
  <tr>
    <td><img src="images/thinking-th.png" alt="กระบวนการคิดสองภาษาแบบเรียลไทม์" width="100%" /></td>
    <td><img src="images/usage-th.png" alt="แดชบอร์ดโทเค็นและค่าใช้จ่าย" width="100%" /></td>
  </tr>
</table>

---

## ฟีเจอร์หลัก

* **ไม่แทรกโค้ด · ไม่ใช้ CDP · อ่านอย่างเดียว**: ไม่เปิด `--remote-debugging-port` ไม่แก้ไข `Antigravity.exe`, `app.asar` หรือชอร์ตคัต และไม่แตะ OAuth Token อ่านไฟล์ `conversations/*.db` โดยไม่ล็อกฐานข้อมูล (`immutable=1` และใช้สำเนาชั่วคราวสำหรับบทสนทนาที่กำลังทำงาน)
* **คำนวณโทเค็นและค่าใช้จ่ายย้อนหลังครบ 100%**: ครอบคลุมโมเดลทั้งหมด (Gemini 3.x / 4, Claude 4.6 / 5.5) แสดงอัตราแคช ยอดประหยัด และจำนวนครั้งของการบีบอัดบริบท (**Compact**)
* **หลายสกุลเงิน + อัปเดตอัตราแลกเปลี่ยนอัตโนมัติ**: รองรับ `USD / TWD / CNY / JPY / KRW / HKD / EUR` อัปเดตทุก 24 ชม. หรือปิดเพื่อใช้งานแบบออฟไลน์ล้วน
* **อินเทอร์เฟซและแปล Chain-of-Thought 11 ภาษา**: รองรับทั้งภาษาหน้าจอและภาษาแปล 11 ภาษา เลือกใช้ **Google Translate** (ไม่ต้องใช้ API Key และปกป้องโค้ด/พาธไฟล์) หรือ **Ollama ในเครื่อง (`127.0.0.1`, ออฟไลน์ 100%)**
* **แอป Windows แบบสแตนด์อโลน**: ไม่มีแพ็กเกจ npm ภายนอก (ใช้ Node.js `>= 22`) คอมไพล์เป็น `AntigravityMonitor.exe` ด้วย `.\build.ps1` หรือดาวน์โหลดพร้อม `SHA256SUMS.txt` จาก [Releases](https://github.com/p0i2n17/antigravity-local-monitor/releases)

## เริ่มใช้งานอย่างรวดเร็ว

**macOS / Linux (Node.js `>= 22` ไม่ต้องรัน `npm install`):**
```bash
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
npm start
# เปิด http://127.0.0.1:19488 ในเบราว์เซอร์
```

**Windows (แอปแบบสแตนด์อโลน):**
```powershell
git clone https://github.com/p0i2n17/antigravity-local-monitor.git
cd antigravity-local-monitor
powershell -ExecutionPolicy Bypass -File .\build.ps1 -CreateDesktopShortcut
```

ดูรายละเอียดด้านความปลอดภัยได้ที่ [SECURITY.md](../SECURITY.md)
