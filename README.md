# SubBricks

เรียนคำศัพท์อังกฤษจากคลิปและซีรีส์ที่ดูอยู่แล้ว เก็บคำจากซับ YouTube (และจาก Netflix, Disney+, HBO Max ผ่านส่วนขยาย Chrome) ทบทวนแบบกล่อง 1/3/7 วัน คำที่จำได้จริงกลายเป็นอิฐ ค่อยๆ สร้างบ้านพิกเซลทีละก้อน

*Learn English words from what you watch: save words from subtitles, review them in 1/3/7-day boxes, and every word you really know becomes a brick for a pixel house. Thai UI, runs on your own computer.*

| คอมพิวเตอร์ | มือถือ |
|---|---|
| ![หน้าคลิป: วิดีโอ ซับอังกฤษ บรรทัดแปลไทย และรายการคำยาก](docs/portfolio/desktop/07-clip-stage.jpg) | ![หน้าแรกบนมือถือ](docs/portfolio/phone/02-home.png) |

## ทำอะไรได้บ้าง

- **วัดระดับคำศัพท์** 48 คำ 3 นาที แอปจะขีดเส้นใต้เฉพาะคำที่น่าจะยังไม่รู้
- **คลิป YouTube:** วางลิงก์คลิปที่มีซับอังกฤษ ดูไปแตะคำไป ได้ความหมายพร้อมประโยค มีบรรทัดแปลไทย วนประโยค เล่นช้า และฝึกพูดตาม
- **ส่วนขยาย Chrome:** ซับบน YouTube และ Netflix กดได้ทีละคำ มีบรรทัดแปลไทย และเลือกเสียงกับซับอังกฤษให้เอง
- **ทบทวนการ์ด** 3 กล่อง ทุก 1, 3, 7 วัน ฟังเสียงได้ทั้งสำเนียง US และ UK
- **เควสประจำวัน** ตั้งเป้าว่าจะทบทวนวันละกี่ใบ ทำติดกันนับเป็นวันต่อเนื่อง
- **ต่ออิฐสร้างบ้าน** การ์ดที่ขึ้นกล่อง 3 ได้อิฐ 1 ก้อน มีแบบแปลน 4 แบบ
- **จัดการการ์ด** ค้นหา แก้ ลบ สำรองข้อมูล และส่งออกไป Anki

ข้อมูลทั้งหมดเก็บในเบราว์เซอร์ของคุณเอง ไม่มีบัญชี ไม่มีการส่งการ์ดขึ้นเซิร์ฟเวอร์

## ดาวน์โหลดแอป (ไม่ต้องลงอะไรเพิ่ม)

ไปที่หน้า [Releases](https://github.com/Chinjuku/SubBrick/releases) แล้วโหลดไฟล์ตามเครื่อง

| เครื่อง | ไฟล์ |
|---|---|
| Mac ชิป Apple (M1 ขึ้นไป) | `SubBricks-…-mac-arm64.zip` |
| Mac ชิป Intel | `SubBricks-…-mac-x64.zip` |
| Windows | `SubBricks-…-win-portable.exe` |

- **Mac:** แตกไฟล์ zip แล้วลาก SubBricks ไปไว้ในโฟลเดอร์ Applications ครั้งแรกที่เปิด macOS จะบอกว่าตรวจสอบแอปไม่ได้ (เพราะแอปไม่ได้จ่ายค่าเซ็นชื่อกับ Apple) ให้ไปที่ System Settings > Privacy & Security เลื่อนลงไปกด **Open Anyway** แล้วเปิดอีกครั้ง
- **Windows:** ดับเบิลคลิกไฟล์ .exe ถ้าขึ้นหน้าจอสีฟ้า "Windows protected your PC" ให้กด **More info** แล้วกด **Run anyway**

แอปจะเปิด SubBricks เป็นหน้าต่างของตัวเอง และมีไอคอน SubBricks ที่แถบด้านบน (Mac) หรือมุมขวาล่าง (Windows) กดไอคอนนี้เพื่อเปิดหน้าต่างอีกครั้ง ใส่ AI key หรือปิดแอป

- ถ้าเครื่องมี Google Chrome แอปจะเปิดหน้าต่างผ่าน Chrome ทำให้ใช้การ์ดชุดเดียวกับใน Chrome ใช้ส่วนขยายได้ และมีตัวแปลไทยในเครื่องกับเสียง Google
- ถ้าไม่มี Chrome แอปจะเปิดหน้าต่างของตัวเอง ทบทวนการ์ดได้ตามปกติ แต่ไม่มีส่วนขยายและตัวแปลในเครื่อง
- ส่วนขยาย Chrome ยังต้องติดตั้งเองตามหัวข้อ "ติดตั้งส่วนขยาย Chrome" ด้านล่าง

## ลองใช้จากโค้ด (สำหรับนักพัฒนา)

ต้องมี [Node.js](https://nodejs.org) 18 ขึ้นไป และ Google Chrome บนคอมพิวเตอร์

```bash
git clone https://github.com/Chinjuku/SubBrick.git
cd SubBrick
npm install
npm start
```

แล้วเปิด **http://localhost:5188** ใน Chrome ครั้งแรกจะเจอหน้า "ยินดีต้อนรับ" ที่พาไปทีละขั้น (เปิดดูอีกได้จากปุ่ม "? วิธีใช้ SubBricks" ในหน้าแรก)

- `npm start` สร้างแอปและส่วนขยาย แล้วเปิดเซิร์ฟเวอร์ที่พอร์ต 5188 (พอร์ตนี้ตายตัว เพราะข้อมูลในเบราว์เซอร์ผูกกับที่อยู่นี้) บน Windows ขั้นสร้างไฟล์ zip ของส่วนขยายต้องใช้คำสั่ง `zip` จึงควรรันใน Git Bash หรือ WSL
- `npm run dev` เปิดแบบนักพัฒนา แก้โค้ดแล้วหน้าเปลี่ยนทันที
- `npm test` รันเทสต์
- `npm run app` เปิดเป็นแอปเดสก์ท็อป (Electron) จากโค้ด
- `npm run dist:mac` / `npm run dist:win` สร้างไฟล์แอปไว้ในโฟลเดอร์ `release/`

### ความหมายและคำแปล (ไม่ใส่ key ก็ใช้ได้)

- **ไม่มี key:** Chrome รุ่นใหม่มีตัวแปลในเครื่อง (Translator API) แอปใช้แปลบรรทัดไทยและความหมายคำได้ฟรี แต่แปลทีละคำ ไม่ดูบริบท
- **มี key:** ความหมายดีกว่า ดูบริบทในประโยค คัดลอก `.env.example` เป็น `.env` แล้วใส่ `ANTHROPIC_API_KEY` หรือ `GEMINI_API_KEY` อย่างใดอย่างหนึ่ง key อยู่แค่บนเซิร์ฟเวอร์ในเครื่อง ไม่ถูกส่งไปที่เบราว์เซอร์หรือส่วนขยาย

```bash
cp .env.example .env
```

### ติดตั้งส่วนขยาย Chrome

เปิดแอปแล้วไปที่ **ตั้งค่า > วิธีติดตั้งส่วนขยายทีละขั้น และดาวน์โหลด** (หรือ http://localhost:5188/#/install) มีปุ่มดาวน์โหลดไฟล์ zip และภาพประกอบทุกขั้น สรุปสั้นๆ:

1. ดาวน์โหลด `subbricks-extension.zip` แล้วแตกไฟล์ (เก็บโฟลเดอร์ไว้ ห้ามลบ)
2. เปิด `chrome://extensions` แล้วเปิด **Developer mode**
3. กด **Load unpacked** แล้วเลือกโฟลเดอร์ที่แตกไว้
4. เปิดคลิป YouTube ที่มีซับอังกฤษ ซับจะกดได้ทีละคำ

ส่วนขยายลงแบบโหมดนักพัฒนา ใช้ได้ไม่จำกัดเวลา แต่ไม่อัปเดตเอง ทุกครั้งที่มีเวอร์ชันใหม่ต้องแตกไฟล์ทับแล้วกด reload ส่วนขยายต่อกับเซิร์ฟเวอร์ที่ `http://localhost:5188` เป็นค่าเริ่มต้น เปลี่ยนได้ในป๊อปอัปของส่วนขยาย

## ภาพหน้าจอ

| | |
|---|---|
| ![หน้าแนะนำ: แผน 7 ขั้น](docs/portfolio/desktop/01-welcome.png) | ![ทบทวนการ์ด ด้านหลัง](docs/portfolio/desktop/05-review-back.png) |
| ![หน้าแรก: เป้าวันนี้และบ้านที่กำลังสร้าง](docs/portfolio/desktop/02-home.png) | ![รายการการ์ด](docs/portfolio/desktop/08-cards.png) |
| ![ซับของ SubBricks บน YouTube กับบรรทัดแปลไทย](docs/portfolio/extension/youtube-subtitles.png) | ![กล่องความหมายเมื่อกดคำบนวิดีโอ](docs/portfolio/extension/youtube-word-popup.png) |

ภาพทั้งหมด (คอมพิวเตอร์ มือถือ และส่วนขยาย) อยู่ใน [docs/portfolio](docs/portfolio)

ภาพวิดีโอในภาพหน้าจอมาจาก TED Talk "Inside the Mind of a Master Procrastinator" โดย Tim Urban ([youtube.com/watch?v=arj7oStGLkU](https://www.youtube.com/watch?v=arj7oStGLkU)) © TED Conferences, LLC ใช้เพื่อแสดงการทำงานของแอปเท่านั้น SubBricks ไม่มีส่วนเกี่ยวข้องกับ TED

## ข้อจำกัด

- ส่วนขยายใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์ Safari ยังไม่รองรับ
- ทดสอบกับหน้าจริงแล้วเฉพาะ YouTube และ Netflix ส่วน Disney+ กับ HBO Max ยังไม่ได้ทดสอบกับหน้าจริง
- ส่วนขยายอ่านเฉพาะข้อความซับที่อยู่บนจอ ไม่ดาวน์โหลดวิดีโอ ไม่แตะ DRM ใช้ส่วนตัวเท่านั้น
- ฝึกพูดตามใช้ระบบรู้จำเสียงของ Chrome ซึ่งส่งเสียงไปที่เซิร์ฟเวอร์ของ Google และเสียงสำเนียง UK ใช้เสียงของ Google ที่ต้องต่ออินเทอร์เน็ต

## เทคโนโลยี

Vite 6 + JavaScript ล้วน (ไม่มีเฟรมเวิร์ก), vitest, Electron (แอปเดสก์ท็อป), ส่วนขยาย Chrome Manifest V3, Web Speech API, Chrome Translator API, เซิร์ฟเวอร์ Node ในตัว Vite สำหรับเรียก AI

ฟอนต์: [Silver](https://poppyworks.itch.io/silver) โดย Poppy Works (CC BY 4.0) และ IBM Plex Sans Thai (SIL OFL 1.1) รายละเอียดใน [public/fonts/CREDITS.md](public/fonts/CREDITS.md)

## License

โค้ดใช้สัญญาอนุญาต [MIT](LICENSE) ฟอนต์ใช้สัญญาอนุญาตของแต่ละฟอนต์ตามที่เขียนไว้ด้านบน
