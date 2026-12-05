# Once Human Builds

เว็บ static (HTML/CSS/JS ล้วน ไม่มี build step) โฮสต์บน GitHub Pages จาก branch `main`
- `index.html` รายการ Build, `build.html?id=<id>` หน้ารายละเอียด
- `assets/js/app.js` render ข้อมูลจาก `data/builds/index.json` และ `data/builds/<id>.json`
- ตัวอย่างสคีมาครบ: `data/builds/qbj97-unstable-bomber-full-hp.json` (ใช้เป็นแม่แบบเสมอ)

## กติกาภาษา
- คำอธิบายทุกอย่างเป็นภาษาไทย (ฟิลด์ลงท้าย `_th` และ `desc_th`)
- ห้ามแปลชื่อ Item, Mod, Deviation, Cradle, Accessory, ชื่อเซ็ตเกราะ — ใช้ชื่ออังกฤษตามเกม/wikily
- ชื่อสถิติในเกม (Weapon DMG, Psi Intensity, Status DMG ฯลฯ) คงเป็นอังกฤษได้

## เพิ่ม Build ใหม่ (จากลิงก์ YouTube)
1. ดึงข้อมูลคลิป (ไม่ต้องดาวน์โหลดวิดีโอ):
   `yt-dlp --skip-download --write-info-json --write-auto-subs --sub-langs en -o v <URL>`
   ใช้ title, description, chapters (timestamp ของแต่ละ section) และ transcript ระบุอาวุธ, accessory, mod, เกราะ, deviation, cradle, อาหาร, หนัง
   ถ้าดาวน์โหลดวิดีโอได้ (`yt-dlp -f "bv*[height<=1080]"` + `ffmpeg -ss <t> -frames:v 1`) ให้ดูเฟรมช่วง chapter เพิ่มเพื่อหาชื่อที่ไม่ได้พูดในคลิป
2. หาข้อมูลไอเทมจาก wikily.gg (`https://wikily.gg/once-human/...`): ใช้ WebSearch `site:wikily.gg <ชื่อ>` แล้ว WebFetch หน้า item/mod
   - เก็บ `wiki` = URL หน้า item
   - รูป: wikily ห้าม hotlink (Cross-Origin) ต้องดาวน์โหลดเก็บเอง — ถ้า URL เป็น `img.wikily.gg/unsafe/<opts>/<base64>` ให้ decode base64 ได้ URL `media.wikily.gg/...` แล้ว `curl -sf -o assets/img/items/<slug>.webp <url>` และใส่ `image` เป็น path นั้น (ถ้าโหลดไม่ได้ใส่ `""`)
   - คำอธิบาย Mod ใช้เอฟเฟกต์เลเวลสูงสุด แล้วแปลไทย
3. อะไรที่ไม่แน่ใจ/ไม่มีในคลิป ห้ามเดา: ใส่ `"name": "ไม่ระบุชื่อในเสียงพากย์ (ดูในคลิป)"` และ `timestamp` (วินาที) ของ chapter นั้น
4. เขียน `data/builds/<id>.json` (id เป็น kebab-case อังกฤษ เช่น `<อาวุธ>-<สาย>-<hp>`) ตามสคีมาแม่แบบ แล้วเพิ่ม id ไว้ต้น `data/builds/index.json`
   - คลิปเดียวมีหลายบิลด์ (เช่นมีป้าย/ช่วง Low HP, Max HP, Beginner Mods แยกกัน) ห้ามแยกไฟล์: ทำไฟล์เดียว ใส่ฟิลด์ meta (`id`, `title`, `youtube`, `source_title`, `author`, `author_url`, `tags`, `added`, `sources`, `primary` สำหรับการ์ดหน้ารวม) แล้วใส่ `variants: [{ "label": "...", summary_th, primary, secondary, armor, armor_note_th, armor_timestamp, set_effects_th, deviation, cradle, food, hides }]` เรียงตามลำดับในคลิป หน้าเว็บแสดงเป็นแท็บ (ตัวอย่าง: `data/builds/ebr14-octopus-burn-full-hp.json`) — ดูป้ายข้อความบนจอทุกช่วงเพื่อแยกบิลด์ให้ถูก
   - `cradle.rows` คือผัง Cradle Override 5 แถว × 5 ช่องตามในเกม: ลอกทั้งผังจากแม่แบบ แล้วใส่ `"used": true` เฉพาะช่องที่คลิปใช้ (ถ้าอ่านจากคลิปไม่ได้ ให้ใช้ `cradle.items` แทน)
5. ตรวจ JSON: `python3 -c "import json,sys;[json.load(open(f)) for f in sys.argv[1:]]" data/builds/*.json`
6. commit ข้อความ `feat(build): add <id>` แล้ว push ขึ้น `main`

## ทดสอบในเครื่อง
`python3 -m http.server 8000` แล้วเปิด `http://localhost:8000/`
