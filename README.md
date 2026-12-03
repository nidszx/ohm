# Once Human Builds

คลังเก็บ Build เกม Once Human พร้อมคำอธิบายภาษาไทย — https://nidszx.github.io/ohm/

แต่ละ Build มี: อาวุธหลัก / อาวุธรอง (Accessory, Mod), ชุดเกราะ (ช่อง, ชื่อ, Mod, Core effect, Skin), สรุป Key Effect และเอฟเฟกต์เซ็ต, Deviation, Cradle Override, อาหาร/บัฟ
ข้อมูลไอเทมและรูปภาพจาก [wikily.gg](https://wikily.gg/once-human)

## เพิ่ม Build ใหม่
1. ตั้งค่า secret `ANTHROPIC_API_KEY` (หรือ `CLAUDE_CODE_OAUTH_TOKEN`) ที่ Settings → Secrets and variables → Actions (ครั้งเดียว)
2. กด **+ เพิ่ม Build** บนเว็บ แปะลิงก์ YouTube ใน popup (ครั้งแรกใส่ GitHub fine-grained token ที่มีสิทธิ์ Issues: Read and write เฉพาะ repo นี้ เก็บในเบราว์เซอร์เท่านั้น) หรือเปิด Issue ด้วยฟอร์ม **เพิ่ม Build ใหม่** (หัวข้อต้องขึ้นต้นด้วย `[Build]`)
3. GitHub Action ให้ Claude อ่านคลิป + หาข้อมูลจาก wikily.gg → เขียน `data/builds/<id>.json` → push `main` → เว็บอัปเดตเอง

ทำมือได้: สร้างไฟล์ JSON ตามแม่แบบ `data/builds/qbj97-unstable-bomber-full-hp.json` แล้วเพิ่ม id ใน `data/builds/index.json`
