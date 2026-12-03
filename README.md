# Once Human Builds

คลังเก็บ Build เกม Once Human พร้อมคำอธิบายภาษาไทย — https://nidszx.github.io/ohm/

แต่ละ Build มี: อาวุธหลัก / อาวุธรอง (Accessory, Mod), ชุดเกราะ (ช่อง, ชื่อ, Mod, Core effect, Skin), สรุป Key Effect และเอฟเฟกต์เซ็ต, Deviation, Cradle Override, อาหาร/บัฟ
ข้อมูลไอเทมและรูปภาพจาก [wikily.gg](https://wikily.gg/once-human)

## เพิ่ม Build ใหม่
1. ดับเบิลคลิก `start-local.cmd` (ต้องมี Python, Git, Node.js, ffmpeg, yt-dlp และ Claude Code ที่ล็อกอินแล้ว) เปิดหน้าต่างค้างไว้
2. กด **+ เพิ่ม Build** บนเว็บที่เปิดขึ้นมา (หรือบนเว็บ GitHub Pages ในเครื่องเดียวกัน) แล้วแปะลิงก์ YouTube
3. `tools/local_server.py` ดึงคลิป ตัดเฟรม ให้ Claude เขียนข้อมูล ตรวจ แล้ว commit + push `main` ให้เอง ไฟล์ชั่วคราวและผลของ Claude อยู่ใน `.work/`

ทางสำรอง: เปิด Issue ด้วยฟอร์ม **เพิ่ม Build ใหม่** ให้ GitHub Action ทำ (ต้องมี secret `ANTHROPIC_API_KEY` หรือ `CLAUDE_CODE_OAUTH_TOKEN`)

ทำมือได้: สร้างไฟล์ JSON ตามแม่แบบ `data/builds/qbj97-unstable-bomber-full-hp.json` แล้วเพิ่ม id ใน `data/builds/index.json`
