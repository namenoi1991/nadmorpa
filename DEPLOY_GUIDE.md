# คู่มือเปิดใช้งานและส่งลิงก์แอป **นัดหมอป๊า**

โปรเจกต์อยู่ที่: `D:\นัดหมอป๊า`

---

## 1. เปิดใช้งานในคอมทันที
1. ดับเบิลคลิกไฟล์ **`เปิดแอปในคอม.bat`**
2. เบราว์เซอร์จะเปิด `http://localhost:3000` ให้อัตโนมัติ
3. บน Chrome / Edge สามารถกดไอคอน **Install (ติดตั้งแอป)** บนแถบ URL เพื่อปัก **นัดหมอป๊า** เป็นแอปบนหน้าจอ/Taskbar ของคอมได้เลย

---

## 2. นำขึ้นออนไลน์ให้มือถือและ LINE เปิดได้จริง

แอปนี้มีทั้ง **Frontend (React + PWA)** และ **Backend (`server.ts` ที่ใช้ `GEMINI_API_KEY` สำหรับสแกนใบนัด AI)** จึงมีไฟล์ Deploy เตรียมไว้ให้ครบแล้ว 2 แบบ:

### แบบ A: Deploy ขึ้น **Render** (ง่ายสุด, มีแพ็กเกจฟรี)
1. Push โฟลเดอร์นี้ขึ้น GitHub repository ส่วนตัว (ไฟล์ `.env` ถูกกันไว้ใน `.gitignore` แล้ว ไม่หลุดแน่นอน)
2. สมัคร/ล็อกอิน [render.com](https://render.com) → **New → Blueprint** แล้วเลือก repo นี้ (ระบบจะอ่าน `render.yaml` ให้อัตโนมัติ)
3. ใส่ Environment Variable:
   - `GEMINI_API_KEY` = คีย์ Gemini API ของคุณ
   - `APP_URL` = URL ของเว็บที่ได้จาก Render (เช่น `https://nadmorpa.onrender.com`)
4. กด **Deploy** แล้วรอ ~2-3 นาที จะได้ลิงก์ `https://...onrender.com`

### แบบ B: Deploy ขึ้น **Google Cloud Run** (เร็ว ไม่มีสลีป อยู่โปรเจกต์เดียวกับ Firebase)
ติดตั้ง Google Cloud CLI (`gcloud`) แล้วรันในโฟลเดอร์โปรเจกต์:
```bash
gcloud config set project gen-lang-client-0795650565
gcloud run deploy nadmorpa \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```
หลังได้ URL แล้ว ให้อัปเดต `APP_URL` ด้วย URL ที่ Cloud Run ให้มา (เพื่อให้รูปปกพรีวิวตอนส่ง LINE ใช้ URL เต็มเสมอ — แต่ถึงไม่ใส่เซิร์ฟเวอร์ก็ดึงโดเมนจาก request ให้อัตโนมัติอยู่แล้วครับ)

---

## 3. เช็กลิสต์สำคัญหลัง Deploy (กันล็อกอิน Google พัง!)
1. เข้า **Firebase Console** → โปรเจกต์ `gen-lang-client-0795650565` → **Authentication → Settings → Authorized domains**
2. กด **Add domain** แล้วใส่โดเมนที่ได้ (เช่น `nadmorpa.onrender.com` หรือ `nadmorpa-xxxx.a.run.app`)
3. *(ถ้าเพิ่มคนในครอบครัว)* เปิดให้ทุกคนในครอบครัวเข้าสู่ระบบ Google ได้ตามสิทธิ์ใน `firestore.rules`

---

## 4. วิธีส่งลิงก์ใน **LINE** ให้เปิดลื่นที่สุด
- ส่งลิงก์โดย **ต่อท้าย `?openExternalBrowser=1`** เช่น:
  `https://โดเมนของคุณ/?openExternalBrowser=1`
- เวลาญาติกดลิงก์ใน LINE ระบบจะ:
  1. โชว์ **การ์ดพรีวิว `นัดหมอป๊า` พร้อมรูปปก** สวยงาม (จาก `og-image.png`)
  2. เด้งเปิดใน **Safari / Chrome** ให้อัตโนมัติ (แก้ปัญหา LINE บล็อก Google Sign-In!)
- *หากเผลอเปิดในเบราว์เซอร์ของ LINE โดยไม่ต่อท้ายพารามิเตอร์* แอปก็มีแถบเหลืองปุ่ม **“เปิดใน Safari / Chrome”** ขึ้นมาให้กด 1 ครั้งได้เลย

---

## 5. วิธีติดตั้งเป็นไอคอนแอปบนมือถือ (เหมือนแอปจริง)
- **iPhone / iPad (Safari):** แตะปุ่ม **แชร์ (Share)** → **เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)** → **เพิ่ม**
- **Android (Chrome):** แตะปุ่ม **ติดตั้งแอป** บนแถบด้านบน หรือเมนู `⋮` → **Add to Home screen / Install app**
- **คอม (Chrome / Edge):** กดไอคอนรูปจอ/ติดตั้งทางขวาของช่อง URL
