import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const TARGET_LANG_LABELS: Record<string, { name: string; scriptRule: string }> = {
    th: {
      name: 'Thai (ภาษาไทย)',
      scriptRule:
        'Transliterate person names into Thai script strictly by pronunciation (คำอ่าน/ทับศัพท์ภาษาไทย), e.g., "Dr. John White" -> "นพ. จอห์น ไวท์", "田中 太郎" -> "ทานากะ ทาโร่". NEVER translate the literal meaning of a name.',
    },
    zh: {
      name: 'Simplified Chinese (简体中文)',
      scriptRule:
        'Transliterate person names into Simplified Chinese characters strictly by pronunciation (音译), e.g., "Somchai Jaidee" -> "颂猜·猜迪", "Dr. John White" -> "约翰·怀特医生". NEVER translate the literal meaning of a name.',
    },
    en: {
      name: 'English',
      scriptRule:
        'Transliterate person names into Latin alphabet (Romanization) strictly by pronunciation, e.g., "นายสมชาย ใจดี" -> "Mr. Somchai Jaidee", "นพ.สมศักดิ์ รักษาดี" -> "Dr. Somsak Raksadee", "田中 花子" -> "Hanako Tanaka". NEVER translate the literal meaning of a name.',
    },
    ja: {
      name: 'Japanese (日本語)',
      scriptRule:
        'Transliterate foreign person names into Japanese Katakana strictly by pronunciation (カタカナ音訳), e.g., "Somchai Jaidee" -> "ソムチャイ・ジャイディー", "Dr. John White" -> "ジョン・ホワイト医師". Keep native Japanese names natural. NEVER translate the literal meaning of a name.',
    },
    ko: {
      name: 'Korean (한국어)',
      scriptRule:
        'Transliterate person names into Korean Hangul strictly by pronunciation (한글 음차), e.g., "Somchai Jaidee" -> "솜차이 자이디", "Dr. John White" -> "존 화이트 의사". NEVER translate the literal meaning of a name.',
    },
    ru: {
      name: 'Russian (Русский)',
      scriptRule:
        'Transliterate person names into Russian Cyrillic strictly by pronunciation (фонетическая транслитерация), e.g., "Somchai Jaidee" -> "Сомчай Джайди", "Dr. John White" -> "Д-р Джон Уайт". NEVER translate the literal meaning of a name.',
    },
  };

  app.post('/api/scan-slip', async (req, res) => {
    try {
      const { imageBase64, mimeType, existingPatients, appLang } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
        return res.status(400).json({
          error: 'ไม่พบข้อมูลรูปภาพใบนัด กรุณาอัปโหลดรูปใหม่อีกครั้ง',
        });
      }

      if (imageBase64.length > 9_000_000) {
        return res.status(400).json({
          error: 'ไฟล์รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปขนาดเล็กลง',
        });
      }

      const normalizedMime =
        typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType)
          ? mimeType
          : 'image/jpeg';

      // Strip data URL prefix if client sent full data URL
      const pureBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const sanitizedExistingPatients: Array<{
        id: string;
        fullName: string;
        altNames: string[];
        hns: string[];
      }> = Array.isArray(existingPatients)
        ? existingPatients
            .slice(0, 40)
            .map((p: Record<string, unknown>) => ({
              id: typeof p?.id === 'string' ? p.id.trim().slice(0, 128) : '',
              fullName: typeof p?.fullName === 'string' ? p.fullName.trim().slice(0, 120) : '',
              altNames: Array.isArray(p?.altNames)
                ? p.altNames
                    .filter((a): a is string => typeof a === 'string')
                    .map((a) => a.trim().slice(0, 120))
                    .filter(Boolean)
                    .slice(0, 10)
                : [],
              hns: Array.isArray(p?.hns)
                ? p.hns
                    .filter((h): h is string => typeof h === 'string')
                    .map((h) => h.trim().slice(0, 60))
                    .filter(Boolean)
                    .slice(0, 10)
                : [],
            }))
            .filter((p) => p.id && p.fullName)
        : [];

      const validPatientIds = new Set(sanitizedExistingPatients.map((p) => p.id));
      const noteLangName =
        typeof appLang === 'string' && TARGET_LANG_LABELS[appLang]
          ? TARGET_LANG_LABELS[appLang].name
          : 'Thai (ภาษาไทย)';

      const ai = getGeminiClient();

      const promptLines = [
        'You are an expert multilingual medical appointment slip OCR assistant supporting slips in ANY language (Thai, English, Chinese, Japanese, Korean, Russian, etc.).',
        'Extract fields accurately from this appointment slip image and return strict JSON:',
        '1. patientFullName: Exact patient full name as printed on the slip (keep the original script/language printed on the slip). Empty string "" if not found.',
        '2. patientHN: Patient Hospital Number / Medical Record Number (HN, MRN, ID, 診察券番号, 病历号, 등록번호) if printed. Empty string "" if not found.',
        '3. date: Appointment date strictly in Christian Era YYYY-MM-DD. Always convert Thai Buddhist Era years (e.g. 2569 -> 2026, 69 -> 2026 by subtracting 543) and Japanese Era years (e.g. 令和8年 -> 2026) into Christian Era YYYY-MM-DD. Empty string "" if unreadable.',
        '4. time: Start time in 24-hour HH:mm format (e.g. 08:30, 13:00). If a range like 08:30-11:00 is printed, use start time "08:30". Empty string "" if unreadable.',
        '5. hospital: Hospital or clinic name in the ORIGINAL language printed on the slip.',
        '6. department: Department or clinic name in the ORIGINAL language printed on the slip.',
        '7. clinicLocation: Building, floor, room, counter, or screening point in the ORIGINAL language printed on the slip. Empty string "" if not found.',
        '8. departmentPhone: Contact or rescheduling phone number (including extension if shown). Empty string "" if not found.',
        '9. doctorName: Attending physician name with title in the ORIGINAL language printed on the slip. Empty string "" if not found.',
        '10. instructions: Important preparation instructions and arrival-time reminders kept accurately in the ORIGINAL language printed on the slip (concise, readable). Empty string "" if none.',
        `11. note: Short warning in ${noteLangName} ONLY if any critical field was blurry or ambiguous; otherwise empty string "".`,
      ];

      if (sanitizedExistingPatients.length > 0) {
        promptLines.push(
          '12. matchedPatientId: Compare the scanned patientFullName and patientHN against the EXISTING_PATIENTS JSON list below.',
          '   - Match if the name equals fullName or any altNames, OR if HN matches any hns,',
          '   - OR if the scanned patientFullName is clearly a phonetic transliteration, Romanization, or cross-language version of an existing patient (e.g. "นายสมชาย ใจดี" <-> "SOMCHAI JAIDEE" <-> "ソムチャイ・ジャイディー" <-> "颂猜·猜迪" <-> "솜차이 자이디" <-> "Сомчай Джайди").',
          '   - If there is a confident match, set matchedPatientId to that exact patient "id" string. If no confident match (or different person), return "".',
          `13. matchReason: If matchedPatientId is non-empty, give a brief 1-sentence reason in ${noteLangName}; otherwise "".`,
          `EXISTING_PATIENTS: ${JSON.stringify(sanitizedExistingPatients)}`,
        );
      } else {
        promptLines.push(
          '12. matchedPatientId: Always return "".',
          '13. matchReason: Always return "".',
        );
      }

      const prompt = promptLines.join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          patientFullName: {
            type: Type.STRING,
            description: 'Patient full name as printed on the slip in original language. Empty string if not found.',
          },
          patientHN: {
            type: Type.STRING,
            description: 'Patient Hospital Number (HN / MRN) if printed. Empty string if not found.',
          },
          date: {
            type: Type.STRING,
            description:
              'Appointment date in Christian Era YYYY-MM-DD (convert Buddhist Era or Japanese Era to CE). Empty string if unreadable.',
          },
          time: {
            type: Type.STRING,
            description: 'Start time in 24-hour HH:mm format. Empty string if unreadable.',
          },
          hospital: {
            type: Type.STRING,
            description: 'Hospital or clinic name in original slip language.',
          },
          department: {
            type: Type.STRING,
            description: 'Department or clinic name in original slip language.',
          },
          clinicLocation: {
            type: Type.STRING,
            description: 'Building, floor, clinic counter, or screening point in original slip language. Empty string if not found.',
          },
          departmentPhone: {
            type: Type.STRING,
            description: 'Contact or rescheduling phone number. Empty string if not found.',
          },
          doctorName: {
            type: Type.STRING,
            description: 'Doctor full name with title in original slip language.',
          },
          instructions: {
            type: Type.STRING,
            description: 'Important preparation instructions and arrival-time reminders in original slip language.',
          },
          note: {
            type: Type.STRING,
            description: 'Short warning if any part of the slip was blurry or ambiguous, else empty string.',
          },
          matchedPatientId: {
            type: Type.STRING,
            description: 'Exact id from EXISTING_PATIENTS if the scanned patient is the same person (including cross-language transliteration), else empty string.',
          },
          matchReason: {
            type: Type.STRING,
            description: 'Brief reason for matching matchedPatientId, else empty string.',
          },
        },
        required: [
          'patientFullName',
          'patientHN',
          'date',
          'time',
          'hospital',
          'department',
          'clinicLocation',
          'departmentPhone',
          'doctorName',
          'instructions',
          'note',
          'matchedPatientId',
          'matchReason',
        ],
      };

      const requestContents = [
        {
          role: 'user' as const,
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: pureBase64,
              },
            },
            { text: prompt },
          ],
        },
      ];

      const modelsToTry: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.5-flash-lite' },
      ];

      let responseText: string | undefined;
      let lastError: unknown = null;

      for (const candidate of modelsToTry) {
        try {
          const response = await ai.models.generateContent({
            model: candidate.model,
            contents: requestContents,
            config: {
              ...(candidate.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          responseText = response.text;
          break;
        } catch (err: unknown) {
          lastError = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            errMsg.includes('503') ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('500') ||
            errMsg.includes('DEADLINE_EXCEEDED');
          if (!isTransient) {
            throw err;
          }
          console.warn(`Model ${candidate.model} transient error, trying fallback:`, errMsg);
        }
      }

      if (responseText === undefined) {
        throw lastError ?? new Error('EMPTY_GEMINI_RESPONSE');
      }

      const rawText = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText || '{}');
      } catch {
        return res.status(502).json({
          error: 'AI อ่านข้อมูลไม่สมบูรณ์ กรุณาลองถ่ายรูปให้ชัดขึ้นแล้วสแกนใหม่อีกครั้ง',
        });
      }

      // Defensive Buddhist Era fallback conversion in case model ever returned year >= 2400
      let dateStr = typeof parsed.date === 'string' ? parsed.date.trim() : '';
      const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
      if (dateMatch) {
        const yearNum = Number(dateMatch[1]);
        if (yearNum >= 2400) {
          dateStr = `${String(yearNum - 543).padStart(4, '0')}-${dateMatch[2]}-${dateMatch[3]}`;
        }
      } else {
        dateStr = '';
      }

      let timeStr = typeof parsed.time === 'string' ? parsed.time.trim().replace('.', ':') : '';
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)) {
        const hmMatch = /(\d{1,2})[:.](\d{2})/.exec(timeStr);
        if (hmMatch) {
          const h = Math.min(23, Math.max(0, Number(hmMatch[1])));
          const m = Math.min(59, Math.max(0, Number(hmMatch[2])));
          timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        } else {
          timeStr = '';
        }
      }

      const rawMatchedId =
        typeof parsed.matchedPatientId === 'string' ? parsed.matchedPatientId.trim() : '';
      const matchedPatientId = validPatientIds.has(rawMatchedId) ? rawMatchedId : '';

      return res.json({
        patientFullName:
          typeof parsed.patientFullName === 'string'
            ? parsed.patientFullName.trim().slice(0, 120)
            : '',
        patientHN:
          typeof parsed.patientHN === 'string'
            ? parsed.patientHN.trim().slice(0, 60)
            : '',
        date: dateStr,
        time: timeStr,
        hospital: typeof parsed.hospital === 'string' ? parsed.hospital.trim().slice(0, 150) : '',
        department: typeof parsed.department === 'string' ? parsed.department.trim().slice(0, 150) : '',
        clinicLocation:
          typeof parsed.clinicLocation === 'string'
            ? parsed.clinicLocation.trim().slice(0, 150)
            : '',
        departmentPhone:
          typeof parsed.departmentPhone === 'string'
            ? parsed.departmentPhone.trim().slice(0, 40)
            : '',
        doctorName: typeof parsed.doctorName === 'string' ? parsed.doctorName.trim().slice(0, 120) : '',
        instructions: typeof parsed.instructions === 'string' ? parsed.instructions.trim().slice(0, 1000) : '',
        note: typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 300) : '',
        matchedPatientId,
        matchReason:
          matchedPatientId && typeof parsed.matchReason === 'string'
            ? parsed.matchReason.trim().slice(0, 200)
            : '',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Error scanning appointment slip:', message);

      if (message === 'MISSING_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ กรุณาตรวจสอบที่ Settings > Secrets',
        });
      }

      if (message.includes('503') || message.includes('UNAVAILABLE')) {
        return res.status(503).json({
          error: 'ขณะนี้เซิร์ฟเวอร์ AI มีผู้ใช้งานหนาแน่นชั่วคราว กรุณารอสักครู่แล้วกดสแกนใหม่อีกครั้ง',
        });
      }

      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'โควต้าการใช้งาน AI เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
      }

      if (message.includes('403') || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
          error: 'API Key สำหรับ Gemini ไม่ถูกต้องหรือไม่มีสิทธิ์ใช้งาน กรุณาตรวจสอบที่ Settings > Secrets',
        });
      }

      return res.status(500).json({
        error: 'เกิดข้อผิดพลาดระหว่างสแกนใบนัด กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.post('/api/translate-appointment', async (req, res) => {
    try {
      const body = req.body ?? {};
      const targetLang = typeof body.targetLang === 'string' ? body.targetLang.trim() : '';
      const langSpec = TARGET_LANG_LABELS[targetLang];

      if (!langSpec) {
        return res.status(400).json({
          error: 'Unsupported target language',
        });
      }

      const payload = {
        patientName: typeof body.patientName === 'string' ? body.patientName.trim().slice(0, 120) : '',
        doctorName: typeof body.doctorName === 'string' ? body.doctorName.trim().slice(0, 120) : '',
        hospital: typeof body.hospital === 'string' ? body.hospital.trim().slice(0, 150) : '',
        department: typeof body.department === 'string' ? body.department.trim().slice(0, 150) : '',
        clinicLocation:
          typeof body.clinicLocation === 'string' ? body.clinicLocation.trim().slice(0, 150) : '',
        instructions:
          typeof body.instructions === 'string' ? body.instructions.trim().slice(0, 1000) : '',
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : '',
      };

      const ai = getGeminiClient();

      const prompt = [
        `You are a professional medical translator helping international patients and families read hospital appointment details in ${langSpec.name}.`,
        'Translate the JSON appointment fields below into natural, medically accurate text in the target language.',
        '',
        'STRICT RULES:',
        `1. Translate hospital, department, clinicLocation, instructions, and notes accurately into ${langSpec.name}. Keep all numbers, room/floor numbers, times, dates, and medical quantities exact.`,
        '2. CRITICAL RULE FOR PERSON NAMES (patientName and doctorName):',
        `   - ${langSpec.scriptRule}`,
        '   - For doctorName, adapt the medical title naturally in the target language (e.g. Dr. / นพ. / 医生 / 医師 / 의사 / Д-р) and phonetically transliterate the person name.',
        '   - NEVER translate the dictionary meaning of any surname or given name.',
        '3. If an input field is an empty string "", return "" for that field. Never invent information.',
        '',
        `INPUT_JSON: ${JSON.stringify(payload)}`,
      ].join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          patientName: {
            type: Type.STRING,
            description: 'Phonetically transliterated patient name in target script (NEVER semantic translation). Empty string if input empty.',
          },
          doctorName: {
            type: Type.STRING,
            description: 'Doctor title in target language + phonetically transliterated doctor name (NEVER semantic translation). Empty string if input empty.',
          },
          hospital: {
            type: Type.STRING,
            description: 'Translated or standard localized hospital name in target language.',
          },
          department: {
            type: Type.STRING,
            description: 'Translated medical department/clinic name in target language.',
          },
          clinicLocation: {
            type: Type.STRING,
            description: 'Translated building, floor, room, or counter location in target language.',
          },
          instructions: {
            type: Type.STRING,
            description: 'Translated preparation instructions in target language.',
          },
          notes: {
            type: Type.STRING,
            description: 'Translated additional notes in target language.',
          },
        },
        required: [
          'patientName',
          'doctorName',
          'hospital',
          'department',
          'clinicLocation',
          'instructions',
          'notes',
        ],
      };

      const modelsToTry: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.5-flash-lite' },
      ];

      let responseText: string | undefined;
      let lastError: unknown = null;

      for (const candidate of modelsToTry) {
        try {
          const response = await ai.models.generateContent({
            model: candidate.model,
            contents: prompt,
            config: {
              ...(candidate.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          responseText = response.text;
          break;
        } catch (err: unknown) {
          lastError = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            errMsg.includes('503') ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('500') ||
            errMsg.includes('DEADLINE_EXCEEDED');
          if (!isTransient) {
            throw err;
          }
          console.warn(`Translation model ${candidate.model} transient error, trying fallback:`, errMsg);
        }
      }

      if (responseText === undefined) {
        throw lastError ?? new Error('EMPTY_GEMINI_RESPONSE');
      }

      const rawText = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText || '{}');
      } catch {
        return res.status(502).json({ error: 'Invalid translation response from AI' });
      }

      return res.json({
        patientName:
          payload.patientName && typeof parsed.patientName === 'string'
            ? parsed.patientName.trim().slice(0, 160)
            : '',
        doctorName:
          payload.doctorName && typeof parsed.doctorName === 'string'
            ? parsed.doctorName.trim().slice(0, 160)
            : '',
        hospital:
          payload.hospital && typeof parsed.hospital === 'string'
            ? parsed.hospital.trim().slice(0, 200)
            : payload.hospital,
        department:
          payload.department && typeof parsed.department === 'string'
            ? parsed.department.trim().slice(0, 200)
            : payload.department,
        clinicLocation:
          payload.clinicLocation && typeof parsed.clinicLocation === 'string'
            ? parsed.clinicLocation.trim().slice(0, 200)
            : '',
        instructions:
          payload.instructions && typeof parsed.instructions === 'string'
            ? parsed.instructions.trim().slice(0, 1200)
            : '',
        notes:
          payload.notes && typeof parsed.notes === 'string'
            ? parsed.notes.trim().slice(0, 1200)
            : '',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Error translating appointment:', message);
      if (message === 'MISSING_GEMINI_API_KEY') {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured' });
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({ error: 'AI quota temporarily exceeded' });
      }
      return res.status(500).json({ error: 'Translation failed' });
    }
  });

  app.post('/api/scan-medication', async (req, res) => {
    try {
      const { imageBase64, mimeType, appLang } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
        return res.status(400).json({
          error: 'ไม่พบข้อมูลรูปภาพฉลากยา กรุณาอัปโหลดรูปใหม่อีกครั้ง',
        });
      }

      if (imageBase64.length > 9_000_000) {
        return res.status(400).json({
          error: 'ไฟล์รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปขนาดเล็กลง',
        });
      }

      const normalizedMime =
        typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType)
          ? mimeType
          : 'image/jpeg';

      const pureBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const noteLangName =
        typeof appLang === 'string' && TARGET_LANG_LABELS[appLang]
          ? TARGET_LANG_LABELS[appLang].name
          : 'Thai (ภาษาไทย)';

      const ai = getGeminiClient();

      const prompt = [
        'You are an expert multilingual pharmacist & medical label OCR assistant supporting medication labels, pill bags, tubes/creams, prescriptions, and pharmacy receipts in ANY language (Thai, English, Chinese, Japanese, Korean, Russian, etc.).',
        'Extract ALL distinct medications visible in this image (if it is a single drug label/bag/tube, return 1 item; if it is a prescription or receipt with multiple drugs, extract each medication up to 10 items) and return strict JSON:',
        'For each medication item:',
        '1. name: Medication brand/generic name and strength cleanly (e.g., "Amlodipine 5 mg", "Amoxicillin Syrup 125mg/5ml", "Hydrocortisone 1% Cream", "Paracetamol 500 mg"). Keep the drug name recognizable.',
        '2. type: Strictly one of "tablet" (tablets/capsules/pills), "liquid" (syrup/suspension/oral solution in mL), "drops" (eye/ear/nose drops), "topical" (cream, ointment, gel, lotion, balm, topical spray/solution, ยาทา, ครีม, ขี้ผึ้ง, เจลทาผิว), "injection" (insulin/syringe/ampoule), or "other" (inhaler/powder/patch/suppository).',
        '3. usageMode: Strictly one of "continuous" (regular scheduled course with counted supply where run-out date should be tracked) or "as_needed" (topical medications, PRN / ตามอาการ / เมื่อมีอาการ / ทาจนกว่าจะหาย / until symptoms resolve). IMPORTANT: Whenever type is "topical", ALWAYS set usageMode to "as_needed". Also set "as_needed" if the label says PRN, as needed, ตามอาการ, เมื่อมีอาการ, or until healed.',
        '4. doseAmount: Numeric quantity per single dose/application (e.g., 1, 0.5, 2, 5, 10). Default to 1 if unclear or for topical creams. IMPORTANT: If different time slots have DIFFERENT doses (e.g., morning 1 tablet and evening half tablet / เช้า 1 เม็ด เย็น ครึ่งเม็ด), set slotDoses accurately (e.g., {"morning": 1, "evening": 0.5}) and set doseAmount to the average per slot (e.g., 0.75). Thai fraction hints: "ครึ่งเม็ด" = 0.5, "1 เม็ดครึ่ง" = 1.5, "หนึ่งในสี่เม็ด" / "1/4 เม็ด" = 0.25.',
        '4b. slotDoses: Optional object mapping active timesOfDay keys ("morning", "noon", "evening", "bedtime") to exact numeric doses ONLY when the label specifies DIFFERENT amounts across time slots (e.g., เช้า 1 เม็ด เย็น ครึ่งเม็ด -> {"morning": 1, "evening": 0.5}). Omit or leave empty if every slot uses the same doseAmount.',
        '4c. slotTimes: Optional object mapping active timesOfDay keys ("morning", "noon", "evening", "bedtime") to exact 24-hour "HH:MM" clock times ONLY when printed on the label (e.g., "เวลา 08:00 น. 1 เม็ด และเวลา 16:00 น. ครึ่งเม็ด" -> {"morning": "08:00", "evening": "16:00"}). Omit if no exact clock times are printed.',
        `5. doseUnit: Short unit matching doseAmount & totalQuantity in ${noteLangName} or standard medical unit (e.g., for Thai: "เม็ด", "แคปซูล", "มล.", "หยด", "ครั้ง" for topical, "ยูนิต", "ซอง", "พ่น"; for English: "tablet", "capsule", "mL", "drops", "time" for topical, "unit"). IMPORTANT: For continuous meds, doseUnit MUST match the same unit as totalQuantity so totalQuantity / dailyDose works mathematically (for example, if 1 teaspoon = 5 mL and bottle is 60 mL, use doseAmount: 5, doseUnit: "มล." or "mL", totalQuantity: 60).`,
        '6. timesOfDay: Array of one or more values strictly from ["morning", "noon", "evening", "bedtime"] matching the dosage schedule:',
        '   - Once daily (วันละ 1 ครั้ง / OD) -> ["morning"] (or ["bedtime"] if bedtime/ก่อนนอน, ["evening"] if evening/เย็น).',
        '   - Twice daily (วันละ 2 ครั้ง เช้า-เย็น / BID) -> ["morning", "evening"].',
        '   - Three times daily (วันละ 3 ครั้ง เช้า-กลางวัน-เย็น / TID) -> ["morning", "noon", "evening"].',
        '   - Four times daily (วันละ 4 ครั้ง เช้า-กลางวัน-เย็น-ก่อนนอน / QID) -> ["morning", "noon", "evening", "bedtime"].',
        '7. mealTiming: Strictly one of "before_meal", "after_meal", "with_meal", "anytime", "bedtime". Use "anytime" for topical medications unless bedtime-only.',
        '8. frequencyDays: Integer number of days between doses (1 for daily, 2 for every other day, 7 for once weekly). Default 1.',
        '9. totalQuantity: Total dispensed quantity in the EXACT SAME UNIT as doseUnit (e.g., 30 tablets -> 30; 2 bottles x 60 mL -> 120; 1 bottle 60 mL -> 60). Set 0 if not printed or for topical creams/ointments.',
        '10. startDate: Dispense/start date strictly in Christian Era YYYY-MM-DD (convert Thai Buddhist Era e.g. 2569 -> 2026 by subtracting 543, and Japanese Reiwa Era -> CE). Empty string "" if not shown.',
        '11. expiryDate: Expiration date strictly in Christian Era YYYY-MM-DD if printed (e.g. EXP 05/2027 -> "2027-05-31", convert Buddhist Era -> CE). Empty string "" if not shown.',
        `12. instructions: Short helpful label directions (e.g., apply thinly to affected area, shake well, take with plenty of water, finish full course) in ${noteLangName}. Empty string "" if none.`,
        `Also include top-level "note": short warning in ${noteLangName} ONLY if the photo was blurry or any dosage/quantity could not be read clearly; otherwise "".`,
      ].join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          medications: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: 'Medication name and strength' },
                type: {
                  type: Type.STRING,
                  description: 'One of tablet, liquid, drops, topical, injection, other',
                },
                usageMode: {
                  type: Type.STRING,
                  description: 'One of continuous, as_needed',
                },
                doseAmount: { type: Type.NUMBER, description: 'Amount per single dose/application (or average if slotDoses differ)' },
                slotDoses: {
                  type: Type.OBJECT,
                  description: 'Optional per-slot doses ONLY when doses differ between time slots (e.g. morning 1, evening 0.5)',
                  properties: {
                    morning: { type: Type.NUMBER },
                    noon: { type: Type.NUMBER },
                    evening: { type: Type.NUMBER },
                    bedtime: { type: Type.NUMBER },
                  },
                },
                slotTimes: {
                  type: Type.OBJECT,
                  description: 'Optional 24-hour HH:MM clock times per slot ONLY when explicitly printed on the label (e.g. morning 08:00, evening 16:00)',
                  properties: {
                    morning: { type: Type.STRING },
                    noon: { type: Type.STRING },
                    evening: { type: Type.STRING },
                    bedtime: { type: Type.STRING },
                  },
                },
                doseUnit: {
                  type: Type.STRING,
                  description: 'Unit matching doseAmount and totalQuantity',
                },
                timesOfDay: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Subset of morning, noon, evening, bedtime',
                },
                mealTiming: {
                  type: Type.STRING,
                  description: 'One of before_meal, after_meal, with_meal, anytime, bedtime',
                },
                frequencyDays: { type: Type.INTEGER, description: 'Interval in days (1=daily)' },
                totalQuantity: {
                  type: Type.NUMBER,
                  description: 'Total dispensed quantity in same unit as doseUnit (0 if not shown or topical)',
                },
                startDate: {
                  type: Type.STRING,
                  description: 'Dispense/start date in Christian Era YYYY-MM-DD or empty string',
                },
                expiryDate: {
                  type: Type.STRING,
                  description: 'Expiry date in Christian Era YYYY-MM-DD or empty string',
                },
                instructions: {
                  type: Type.STRING,
                  description: 'Special label instructions or empty string',
                },
              },
              required: [
                'name',
                'type',
                'usageMode',
                'doseAmount',
                'doseUnit',
                'timesOfDay',
                'mealTiming',
                'frequencyDays',
                'totalQuantity',
                'startDate',
                'expiryDate',
                'instructions',
              ],
            },
          },
          note: {
            type: Type.STRING,
            description: 'Short warning if label was blurry or ambiguous, else empty string.',
          },
        },
        required: ['medications', 'note'],
      };

      const requestContents = [
        {
          role: 'user' as const,
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: pureBase64,
              },
            },
            { text: prompt },
          ],
        },
      ];

      const modelsToTry: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.5-flash-lite' },
      ];

      let responseText: string | undefined;
      let lastError: unknown = null;

      for (const candidate of modelsToTry) {
        try {
          const response = await ai.models.generateContent({
            model: candidate.model,
            contents: requestContents,
            config: {
              ...(candidate.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          responseText = response.text;
          break;
        } catch (err: unknown) {
          lastError = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            errMsg.includes('503') ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('500') ||
            errMsg.includes('DEADLINE_EXCEEDED');
          if (!isTransient) throw err;
          console.warn(`Medication scan model ${candidate.model} transient error:`, errMsg);
        }
      }

      if (responseText === undefined) {
        throw lastError ?? new Error('EMPTY_GEMINI_RESPONSE');
      }

      const rawText = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText || '{}');
      } catch {
        return res.status(502).json({
          error: 'AI อ่านข้อมูลฉลากยาไม่สมบูรณ์ กรุณาลองถ่ายรูปให้ชัดขึ้นแล้วสแกนใหม่อีกครั้ง',
        });
      }

      const normalizeDate = (val: unknown): string => {
        if (typeof val !== 'string') return '';
        const s = val.trim();
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        if (!m) return '';
        let y = Number(m[1]);
        if (y >= 2400) y -= 543;
        return `${String(y).padStart(4, '0')}-${m[2]}-${m[3]}`;
      };

      const validTypes = new Set(['tablet', 'liquid', 'drops', 'topical', 'injection', 'other']);
      const validUsageModes = new Set(['continuous', 'as_needed']);
      const validSlots = new Set(['morning', 'noon', 'evening', 'bedtime']);
      const validMeals = new Set(['before_meal', 'after_meal', 'with_meal', 'anytime', 'bedtime']);

      const rawList = Array.isArray(parsed.medications) ? parsed.medications : [];
      const medications = rawList
        .slice(0, 10)
        .map((item: Record<string, unknown>) => {
          const typeStr = typeof item?.type === 'string' ? item.type.trim().toLowerCase() : 'tablet';
          const medType = validTypes.has(typeStr) ? typeStr : 'other';
          const rawUsageMode =
            typeof item?.usageMode === 'string' ? item.usageMode.trim().toLowerCase() : '';
          const usageMode =
            medType === 'topical'
              ? 'as_needed'
              : validUsageModes.has(rawUsageMode)
                ? rawUsageMode
                : 'continuous';
          const rawDose = Number(item?.doseAmount);
          const doseAmount = Number.isFinite(rawDose) && rawDose > 0 ? Math.min(10000, rawDose) : 1;
          const rawQty = Number(item?.totalQuantity);
          const totalQuantity = Number.isFinite(rawQty) && rawQty >= 0 ? Math.min(100000, rawQty) : 0;
          const rawFreq = Math.round(Number(item?.frequencyDays));
          const frequencyDays =
            Number.isFinite(rawFreq) && rawFreq >= 1 && rawFreq <= 30 ? rawFreq : 1;
          const rawSlots = Array.isArray(item?.timesOfDay)
            ? item.timesOfDay
                .filter((s): s is string => typeof s === 'string')
                .map((s) => s.trim().toLowerCase())
                .filter((s) => validSlots.has(s))
            : [];
          const timesOfDay = rawSlots.length > 0 ? Array.from(new Set(rawSlots)) : ['morning'];

          // Extract optional unequal per-slot doses (e.g. morning: 1, evening: 0.5)
          let slotDoses: Record<string, number> | undefined;
          let effectiveDoseAmount = doseAmount;
          const rawSlotDoses =
            item?.slotDoses && typeof item.slotDoses === 'object'
              ? (item.slotDoses as Record<string, unknown>)
              : null;
          if (rawSlotDoses && timesOfDay.length >= 2) {
            const cleaned: Record<string, number> = {};
            const vals: number[] = [];
            for (const slot of timesOfDay) {
              const v = Number(rawSlotDoses[slot]);
              const resolved =
                Number.isFinite(v) && v > 0 ? Math.min(10000, Math.round(v * 10000) / 10000) : doseAmount;
              cleaned[slot] = resolved;
              vals.push(resolved);
            }
            const firstVal = vals[0];
            const isUnequal = vals.some((v) => Math.abs(v - firstVal) > 1e-6);
            if (isUnequal) {
              slotDoses = cleaned;
              const sum = vals.reduce((acc, v) => acc + v, 0);
              effectiveDoseAmount = Math.min(10000, Math.round((sum / vals.length) * 10000) / 10000);
            }
          }

          const rawMeal =
            typeof item?.mealTiming === 'string'
              ? item.mealTiming.trim().toLowerCase()
              : medType === 'topical'
                ? 'anytime'
                : 'after_meal';
          const mealTiming = validMeals.has(rawMeal)
            ? rawMeal
            : medType === 'topical'
              ? 'anytime'
              : 'after_meal';

          // Extract optional explicit clock times printed on label (e.g. morning: "08:00", evening: "16:00")
          let slotTimes: Record<string, string> | undefined;
          const rawSlotTimes =
            item?.slotTimes && typeof item.slotTimes === 'object'
              ? (item.slotTimes as Record<string, unknown>)
              : null;
          if (rawSlotTimes) {
            const hhmmRe = /^([01]?\d|2[0-3]):([0-5]\d)$/;
            const cleanedTimes: Record<string, string> = {};
            let count = 0;
            for (const slot of timesOfDay) {
              const rawVal = rawSlotTimes[slot];
              if (typeof rawVal === 'string') {
                const m = hhmmRe.exec(rawVal.trim());
                if (m) {
                  cleanedTimes[slot] = `${m[1].padStart(2, '0')}:${m[2]}`;
                  count += 1;
                }
              }
            }
            if (count > 0) {
              slotTimes = cleanedTimes;
            }
          }

          return {
            name: typeof item?.name === 'string' ? item.name.trim().slice(0, 150) : '',
            type: medType,
            usageMode,
            doseAmount: effectiveDoseAmount,
            ...(slotDoses ? { slotDoses } : {}),
            ...(slotTimes ? { slotTimes } : {}),
            doseUnit:
              typeof item?.doseUnit === 'string' && item.doseUnit.trim()
                ? item.doseUnit.trim().slice(0, 30)
                : medType === 'liquid'
                  ? 'มล.'
                  : medType === 'drops'
                    ? 'หยด'
                    : medType === 'topical'
                      ? 'ครั้ง'
                      : 'เม็ด',
            timesOfDay,
            mealTiming,
            frequencyDays,
            totalQuantity,
            startDate: normalizeDate(item?.startDate),
            expiryDate: normalizeDate(item?.expiryDate),
            instructions:
              typeof item?.instructions === 'string' ? item.instructions.trim().slice(0, 500) : '',
          };
        })
        .filter((m) => m.name.length > 0);

      return res.json({
        medications,
        note: typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 300) : '',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Error scanning medication label:', message);
      if (message === 'MISSING_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ กรุณาตรวจสอบที่ Settings > Secrets',
        });
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'โควต้าการใช้งาน AI เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
      }
      return res.status(500).json({
        error: 'เกิดข้อผิดพลาดระหว่างสแกนฉลากยา กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.post('/api/summarize-medication', async (req, res) => {
    try {
      const body = req.body ?? {};
      const medicationName =
        typeof body.medicationName === 'string' ? body.medicationName.trim().slice(0, 150) : '';
      const medicationType =
        typeof body.medicationType === 'string' ? body.medicationType.trim().slice(0, 40) : '';
      const instructions =
        typeof body.instructions === 'string' ? body.instructions.trim().slice(0, 300) : '';
      const targetLang = typeof body.targetLang === 'string' ? body.targetLang.trim() : 'th';
      const langSpec = TARGET_LANG_LABELS[targetLang] ?? TARGET_LANG_LABELS.th;

      if (!medicationName) {
        return res.status(400).json({ error: 'Medication name is required' });
      }

      const ai = getGeminiClient();

      const prompt = [
        `You are a trustworthy, compassionate clinical pharmacist helping patients and family caregivers understand a medication in plain, easy-to-read ${langSpec.name}.`,
        `Medication name: "${medicationName}"`,
        medicationType ? `Form/type: ${medicationType}` : '',
        instructions ? `Label notes: ${instructions}` : '',
        '',
        `Provide a concise, accurate, patient-friendly summary strictly in ${langSpec.name} divided into exactly 4 keys in a single valid JSON object (no markdown commentary outside the JSON):`,
        '{',
        '  "what": "1–2 short sentences explaining what drug/class this medication is (generic/active ingredient if brand name).",',
        '  "purpose": "1–2 short sentences explaining what condition or symptom it is commonly prescribed for.",',
        '  "effects": "2–3 short sentences covering expected benefits and common/important side effects to watch for.",',
        '  "precautions": "2–3 short sentences covering key warnings (e.g., drowsiness, alcohol, food interactions, do not stop abruptly, allergy signs, pregnancy/organ precautions)."',
        '}',
        'Keep each field concise (under 400 characters), clear, and free of raw markdown headings or bullet symbols. Return ONLY the raw JSON object.',
      ]
        .filter(Boolean)
        .join('\n');

      let parsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];

      const extractJsonObject = (text: string): Record<string, unknown> | null => {
        const cleaned = text
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        try {
          return JSON.parse(cleaned);
        } catch {
          const start = cleaned.indexOf('{');
          const end = cleaned.lastIndexOf('}');
          if (start >= 0 && end > start) {
            try {
              return JSON.parse(cleaned.slice(start, end + 1));
            } catch {
              return null;
            }
          }
          return null;
        }
      };

      // Primary: Gemini 4 Hydrogen with Google Search Grounding for verified medical information
      try {
        const groundedRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            tools: [{ googleSearch: {} }],
          },
        });
        const chunks = groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const seen = new Set<string>();
          for (const chunk of chunks) {
            const uri = chunk?.web?.uri;
            const title = chunk?.web?.title;
            if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
              seen.add(uri);
              sources.push({
                title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 100) : uri,
                uri,
              });
              if (sources.length >= 4) break;
            }
          }
        }
        if (groundedRes.text) {
          parsed = extractJsonObject(groundedRes.text);
        }
      } catch (err: unknown) {
        console.warn(
          'Grounded medication summary fallback to schema mode:',
          err instanceof Error ? err.message : String(err),
        );
      }

      // Fallback: strict JSON responseSchema if grounded response was unavailable or non-JSON
      if (!parsed) {
        const fallbackSchema = {
          type: Type.OBJECT,
          properties: {
            what: { type: Type.STRING, description: 'What this medication is (drug class/active ingredient)' },
            purpose: { type: Type.STRING, description: 'What it is taken for' },
            effects: { type: Type.STRING, description: 'Expected effects and common side effects' },
            precautions: { type: Type.STRING, description: 'Key precautions and warnings' },
          },
          required: ['what', 'purpose', 'effects', 'precautions'],
        };

        const modelsToTry: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
          { model: 'gemini-3.5-flash-lite' },
        ];

        let fallbackErr: unknown = null;
        for (const candidate of modelsToTry) {
          try {
            const resObj = await ai.models.generateContent({
              model: candidate.model,
              contents: prompt,
              config: {
                ...(candidate.thinkingLevel
                  ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
                  : {}),
                responseMimeType: 'application/json',
                responseSchema: fallbackSchema,
              },
            });
            if (resObj.text) {
              parsed = extractJsonObject(resObj.text);
              if (parsed) break;
            }
          } catch (err: unknown) {
            fallbackErr = err;
          }
        }
        if (!parsed) {
          throw fallbackErr ?? new Error('EMPTY_MEDICATION_SUMMARY');
        }
      }

      return res.json({
        what: typeof parsed.what === 'string' ? parsed.what.trim().slice(0, 500) : '',
        purpose: typeof parsed.purpose === 'string' ? parsed.purpose.trim().slice(0, 500) : '',
        effects: typeof parsed.effects === 'string' ? parsed.effects.trim().slice(0, 600) : '',
        precautions:
          typeof parsed.precautions === 'string' ? parsed.precautions.trim().slice(0, 600) : '',
        lang: targetLang,
        sources,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Error summarizing medication:', message);
      if (message === 'MISSING_GEMINI_API_KEY') {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured' });
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({ error: 'AI quota temporarily exceeded' });
      }
      return res.status(500).json({ error: 'Failed to summarize medication' });
    }
  });

  // In-memory cache for hospital geocoding (24h TTL) to respect OSM Nominatim rate limits
  const geocodeCache = new Map<
    string,
    { lat: number; lon: number; displayName: string; cachedAt: number } | null
  >();

  function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function geocodeThaiHospital(
    hospitalName: string,
  ): Promise<{ lat: number; lon: number; displayName: string } | null> {
    const normalizedKey = hospitalName.trim().toLowerCase().replace(/\s+/g, ' ');
    const cached = geocodeCache.get(normalizedKey);
    if (cached !== undefined) {
      if (cached === null || Date.now() - cached.cachedAt < 24 * 60 * 60 * 1000) {
        return cached;
      }
    }

    const cleaned = hospitalName.trim();
    const expanded = cleaned.replace(/^รพ\.\s*/i, 'โรงพยาบาล').trim();
    const stripped = expanded
      .replace(/^(โรงพยาบาล|คลินิก|ศูนย์การแพทย์|สถาบัน|ศูนย์)\s*/i, '')
      .trim();

    const candidates = Array.from(
      new Set(
        [
          cleaned,
          expanded,
          stripped ? `${stripped} โรงพยาบาล` : '',
          stripped,
        ].filter((q) => q.length >= 2),
      ),
    );

    const hasThai = /[\u0E00-\u0E7F]/.test(cleaned);
    const countryParam = hasThai ? '&countrycodes=th' : '';

    for (const q of candidates) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2${countryParam}&limit=3&q=${encodeURIComponent(q)}`;
        const res = await fetchWithTimeout(
          url,
          {
            headers: {
              'User-Agent': 'SamudNadMorApp/1.0 (Multilingual Medical Appointment Helper)',
              'Accept-Language': 'th,en,ja,zh,ko,ru',
              Accept: 'application/json',
            },
          },
          5500,
        );
        if (!res.ok) continue;
        const rows = (await res.json()) as Array<{
          lat?: string;
          lon?: string;
          display_name?: string;
        }>;
        if (Array.isArray(rows) && rows.length > 0 && rows[0].lat && rows[0].lon) {
          const lat = Number(rows[0].lat);
          const lon = Number(rows[0].lon);
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            const hit = {
              lat,
              lon,
              displayName: String(rows[0].display_name || cleaned),
              cachedAt: Date.now(),
            };
            geocodeCache.set(normalizedKey, hit);
            return hit;
          }
        }
      } catch {
        // Try next candidate query quietly
      }
    }

    geocodeCache.set(normalizedKey, null);
    return null;
  }

  app.post('/api/estimate-travel', async (req, res) => {
    try {
      const { originLat, originLng, hospital } = req.body ?? {};
      const lat = Number(originLat);
      const lng = Number(originLng);
      const hospitalName = typeof hospital === 'string' ? hospital.trim().slice(0, 150) : '';

      if (
        !hospitalName ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return res.status(400).json({
          found: false,
          reason: 'invalid_input',
        });
      }

      const dest = await geocodeThaiHospital(hospitalName);
      if (!dest) {
        return res.json({
          found: false,
          reason: 'destination_not_found',
        });
      }

      // Primary: OSRM public driving route for road distance & approximate travel time
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${lng},${lat};${dest.lon},${dest.lat}?overview=false`;
        const osrmRes = await fetchWithTimeout(
          osrmUrl,
          {
            headers: {
              'User-Agent': 'SamudNadMorApp/1.0',
              Accept: 'application/json',
            },
          },
          5500,
        );
        if (osrmRes.ok) {
          const osrmData = (await osrmRes.json()) as {
            code?: string;
            routes?: Array<{ distance?: number; duration?: number }>;
          };
          const route = osrmData.routes?.[0];
          if (
            osrmData.code === 'Ok' &&
            route &&
            typeof route.distance === 'number' &&
            typeof route.duration === 'number'
          ) {
            const distanceKm = Math.max(0.1, Math.round((route.distance / 1000) * 10) / 10);
            // Apply modest urban traffic buffer (~1.25x OSRM free-flow) for realistic Thai city ETA
            const durationMin = Math.max(1, Math.round((route.duration / 60) * 1.25));
            return res.json({
              found: true,
              source: 'osrm',
              distanceKm,
              durationMin,
              destinationLabel: dest.displayName,
            });
          }
        }
      } catch {
        // Fall through to Haversine road-factor estimate
      }

      // Fallback: straight-line Haversine distance * 1.35 road factor @ ~30 km/h urban speed
      const straightKm = haversineKm(lat, lng, dest.lat, dest.lon);
      const roadKm = Math.max(0.2, Math.round(straightKm * 1.35 * 10) / 10);
      const durationMin = Math.max(2, Math.round((roadKm / 30) * 60));

      return res.json({
        found: true,
        source: 'approx',
        distanceKm: roadKm,
        durationMin,
        destinationLabel: dest.displayName,
      });
    } catch (err: unknown) {
      console.warn('Travel estimation fallback:', err instanceof Error ? err.message : String(err));
      return res.json({
        found: false,
        reason: 'service_unavailable',
      });
    }
  });

  // Ensure unknown /api/* routes always return JSON instead of falling through to index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'ไม่พบเส้นทาง API ที่ร้องขอ กรุณารีเฟรชหน้าเว็บแล้วลองใหม่อีกครั้ง',
    });
  });

  // Ensure Express body-parser or middleware errors on /api/* return JSON instead of HTML
  app.use(
    (
      err: { status?: number; type?: string; message?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.path.startsWith('/api')) {
        if (err?.type === 'entity.too.large' || err?.status === 413) {
          return res.status(413).json({
            error: 'รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปที่ขนาดเล็กลงแล้วลองใหม่',
          });
        }
        return res.status(err?.status || 400).json({
          error: 'ข้อมูลที่ส่งไปยังเซิร์ฟเวอร์ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
        });
      }
      return next(err);
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const candidateDistPaths = [
      path.resolve(__dirname, 'dist'),
      path.resolve(__dirname, '../dist'),
      path.resolve(process.cwd(), 'dist'),
    ];
    const distPath =
      candidateDistPaths.find((p) => fs.existsSync(path.join(p, 'index.html'))) ??
      candidateDistPaths[0];
    const indexHtmlPath = path.join(distPath, 'index.html');
    const rawIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';

    app.get('/sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.type('application/javascript; charset=utf-8');
      res.sendFile(path.join(distPath, 'sw.js'));
    });

    app.get('/manifest.json', (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.type('application/manifest+json; charset=utf-8');
      res.sendFile(path.join(distPath, 'manifest.json'));
    });

    app.use(
      express.static(distPath, {
        index: false,
      }),
    );

    app.get('*', (req, res) => {
      if (!rawIndexHtml) {
        return res.status(500).send('Build output missing. Run npm run build first.');
      }
      const envUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
      const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0]?.trim() || req.protocol || 'https';
      const host = req.headers['x-forwarded-host']?.toString().split(',')[0]?.trim() || req.get('host') || '';
      const baseOrigin = envUrl && !envUrl.includes('MY_APP_URL')
        ? envUrl
        : host
          ? `${proto}://${host}`
          : '';
      const ogImageUrl = baseOrigin ? `${baseOrigin}/og-image.png` : '/og-image.png';
      const ogUrl = baseOrigin ? `${baseOrigin}/` : '/';

      const html = rawIndexHtml
        .replaceAll('__OG_IMAGE_URL__', ogImageUrl)
        .replaceAll('__OG_URL__', ogUrl);

      res.setHeader('Cache-Control', 'no-cache');
      res.type('html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
