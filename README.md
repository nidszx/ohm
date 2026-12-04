# Once Human Builds

คลังเก็บ Build เกม Once Human พร้อมคำอธิบายภาษาไทย — https://nidszx.github.io/ohm/

แต่ละ Build มี: อาวุธหลัก / อาวุธรอง (Accessory, Mod), ชุดเกราะ (ช่อง, ชื่อ, Mod, Core effect, Skin), สรุป Key Effect และเอฟเฟกต์เซ็ต, Deviation, Cradle Override, อาหาร/บัฟ
ข้อมูลไอเทมและรูปภาพจาก [wikily.gg](https://wikily.gg/once-human)

## เพิ่ม Build ใหม่
1. ดับเบิลคลิก `Add_Build_OHM.cmd` (ต้องมี Python, Git, Node.js, ffmpeg, yt-dlp และ Claude Code ที่ล็อกอินแล้ว) เปิดหน้าต่างค้างไว้
2. กด **+ เพิ่ม Build** บนเว็บที่เปิดขึ้นมา (เว็บบน GitHub Pages ไม่มีปุ่มนี้) แล้วแปะลิงก์ YouTube
3. `tools/local_server.py` ดึงคลิป ตัดเฟรม ให้ Claude เขียนข้อมูล ตรวจ แล้ว commit + push `main` ให้เอง ไฟล์ชั่วคราวและผลของ Claude อยู่ใน `.work/`
4. ถ้า limit ของ Claude เต็มกลางทาง ระบบสลับไปใช้ Codex ทำต่อ (ถ้ามี Codex CLI บน PATH หรือแอป Codex ที่ล็อกอินแล้ว) ถ้าเต็มทั้งคู่จะรอจน limit รีเซ็ตแล้วทำต่อจากจุดเดิมเอง ปิดหน้าต่างหรือรีสตาร์ตเครื่องระหว่างนั้นได้ เปิด `Add_Build_OHM.cmd` ใหม่แล้วทำต่อให้ (งานค้างอยู่ใน `.build-job.json`) กด **ยกเลิกงานนี้** ใน popup ได้ตอนกำลังรอ

ทำมือได้: สร้างไฟล์ JSON ตามแม่แบบ `data/builds/qbj97-unstable-bomber-full-hp.json` แล้วเพิ่ม id ใน `data/builds/index.json`
