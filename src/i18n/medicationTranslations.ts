import { AppLanguage } from './translations';
import { MealTiming, MedicationTimeSlot, MedicationType } from '../types/medication';

export interface MedicationTranslations {
  // Navigation & Primary Actions
  navTabLabel: string;
  addOrScanBtn: string;
  titleList: string;
  subtitleList: string;
  emptyTitle: string;
  emptyDesc: string;

  // Medication Types
  typeTablet: string;
  typeLiquid: string;
  typeDrops: string;
  typeTopical: string;
  typeInjection: string;
  typeOther: string;

  // Usage Mode
  usageModeLabel: string;
  usageModeContinuous: string;
  usageModeAsNeeded: string;
  asNeededBadge: string;
  asNeededQuantityOptionalHint: string;

  // Time Slots
  slotMorning: string;
  slotNoon: string;
  slotEvening: string;
  slotBedtime: string;

  // Meal Timings
  mealBefore: string;
  mealAfter: string;
  mealWith: string;
  mealAnytime: string;
  mealBedtime: string;

  // Form & Scanner Modal
  formTitleCreate: string;
  formTitleEdit: string;
  scanCardTitle: string;
  scanCardDesc: string;
  takePhotoBtn: string;
  chooseGalleryBtn: string;
  manualEntryBtn: string;
  scanningTitle: string;
  scanningDesc: string;
  scanAgainBtn: string;
  multiDetectedTitle: string;
  multiDetectedHint: string;
  nameLabel: string;
  namePlaceholder: string;
  typeLabel: string;
  doseAmountLabel: string;
  doseUnitLabel: string;
  doseUnitPlaceholder: string;
  timesOfDayLabel: string;
  mealTimingLabel: string;
  frequencyDaysLabel: string;
  freqDaily: string;
  freqEveryNDays: string;
  totalQuantityLabel: string;
  totalQuantityHint: string;
  startDateLabel: string;
  expiryDateLabel: string;
  expiryOptionalHint: string;
  instructionsLabel: string;
  instructionsPlaceholder: string;
  activeToggleLabel: string;
  saveMedBtn: string;
  savingMedBtn: string;

  // AI Summary & Google Search
  summaryCardTitle: string;
  generateSummaryBtn: string;
  regenerateSummaryBtn: string;
  summarizingBtn: string;
  summaryWhatTitle: string;
  summaryPurposeTitle: string;
  summaryEffectsTitle: string;
  summaryPrecautionsTitle: string;
  summaryEmptyHint: string;
  summaryErrorText: string;
  summarySourcesLabel: string;
  googleSearchBtn: string;
  medicalDisclaimer: string;
  showSummaryBtn: string;
  hideSummaryBtn: string;

  // Supply & Run-out vs Appointment Comparison
  runsOutOnLabel: string;
  daysLeftLabel: string; // "{n} วัน"
  ranOutBadge: string;
  noQuantityBadge: string;
  expiresOnLabel: string;
  expiredWarning: string;
  expiresBeforeRunOutWarning: string;
  shortBeforeApptTemplate: string; // "ยาจะหมดก่อนนัด {days} วัน"
  enoughUntilApptTemplate: string; // "ยาพอใช้ถึงวันนัด (หมดหลังนัด {days} วัน)"
  exactUntilApptText: string;
  nextApptLabel: string;
  perDayRateLabel: string;
  totalSupplyDaysLabel: string;
  dayUnit: string;

  // 4-View Schedule
  scheduleSectionTitle: string;
  viewDay: string;
  viewWeek: string;
  viewMonth: string;
  viewYear: string;
  dailyProgressLabel: string;
  dosesTakenUnit: string;
  markTaken: string;
  takenDone: string;
  noMedsOnDate: string;
  runOutPinPrefix: string;
  apptPinLabel: string;
  weekRangeLabel: string;
  prevWeek: string;
  nextWeek: string;
  activeMonthsTitle: string;
  expiryShortLabel: string;
  runOutShortLabel: string;
  clickMonthHint: string;

  // Inventory / Confirm
  inventoryTitle: string;
  showInactiveToggle: string;
  pausedBadge: string;
  stopMedicationBtn: string;
  resumeMedicationBtn: string;
  confirmStopMedPrompt: string;
  confirmStopMedCalWarn: string;
  confirmStopMedBtn: string;
  medStoppedToast: string;
  medResumedToast: string;
  confirmDeleteMedPrompt: string;
  medSavedToast: string;
  medUpdatedToast: string;
  medDeletedToast: string;
}

export const MEDICATION_TRANSLATIONS: Record<AppLanguage, MedicationTranslations> = {
  th: {
    navTabLabel: 'ตารางกิน/ใช้ยา',
    addOrScanBtn: '+ เพิ่มยา / สแกนฉลากยา',
    titleList: 'รายการยาและตารางกิน/ใช้ยา',
    subtitleList: 'ติดตามการกิน/ใช้ยา คำนวณวันยาหมดเทียบวันนัดหมอ และสรุปข้อมูลยาด้วย AI',
    emptyTitle: 'ยังไม่มีรายการยาสำหรับผู้ป่วยนี้',
    emptyDesc: 'ถ่ายรูปฉลากยา ใบสั่งยา หรือใบเสร็จรับยา เพื่อให้ AI อ่านข้อมูลและคำนวณวันยาหมดให้อัตโนมัติ',

    typeTablet: 'ยาเม็ด / แคปซูล',
    typeLiquid: 'ยาน้ำ',
    typeDrops: 'ยาหยอด',
    typeTopical: 'ยาทา (ครีม / เจล / ขี้ผึ้ง)',
    typeInjection: 'ยาฉีด',
    typeOther: 'อื่นๆ',

    usageModeLabel: 'รูปแบบการใช้ยา',
    usageModeContinuous: 'ใช้ต่อเนื่อง (คำนวณวันยาหมด)',
    usageModeAsNeeded: 'ใช้ตามอาการ / ใช้จนกว่าจะหาย (ไม่คำนวณวันยาหมด)',
    asNeededBadge: 'ใช้ตามอาการ / จนกว่าจะหาย',
    asNeededQuantityOptionalHint: 'ไม่บังคับกรอกสำหรับยาทาหรือยาใช้ตามอาการ',

    slotMorning: 'เช้า',
    slotNoon: 'กลางวัน',
    slotEvening: 'เย็น',
    slotBedtime: 'ก่อนนอน',

    mealBefore: 'ก่อนอาหาร',
    mealAfter: 'หลังอาหาร',
    mealWith: 'พร้อมอาหาร',
    mealAnytime: 'เวลาใดก็ได้',
    mealBedtime: 'ก่อนนอน',

    formTitleCreate: 'เพิ่มยา / สแกนฉลากยา',
    formTitleEdit: 'แก้ไขข้อมูลยา',
    scanCardTitle: 'สแกนฉลากยา ใบสั่งยา หรือใบเสร็จด้วย AI',
    scanCardDesc: 'ถ่ายรูปหรือเลือกรูปฉลากยา ระบบจะกรอกชื่อยา วิธีกิน/ใช้ จำนวนยา วันหมดอายุ และสรุปสรรพคุณให้อัตโนมัติ',
    takePhotoBtn: 'ถ่ายรูปฉลากยา',
    chooseGalleryBtn: 'เลือกรูปจากแกลเลอรี',
    manualEntryBtn: 'กรอกข้อมูลยาด้วยตัวเอง',
    scanningTitle: 'AI กำลังอ่านข้อมูลฉลากยา...',
    scanningDesc: 'กำลังวิเคราะห์ชื่อยา ปริมาณและวิธีใช้ จำนวนทั้งหมด และวันหมดอายุ',
    scanAgainBtn: 'สแกนรูปใหม่',
    multiDetectedTitle: 'พบยาหลายรายการจากรูปภาพ',
    multiDetectedHint: 'เลือกทีละรายการเพื่อตรวจสอบและบันทึกเข้าระบบ',
    nameLabel: 'ชื่อยา',
    namePlaceholder: 'เช่น Amlodipine 5 mg, Hydrocortisone 1% Cream',
    typeLabel: 'ประเภทยา',
    doseAmountLabel: 'ปริมาณต่อครั้ง',
    doseUnitLabel: 'หน่วย',
    doseUnitPlaceholder: 'เม็ด, มล., หยด, ครั้ง',
    timesOfDayLabel: 'ช่วงเวลาที่ต้องกิน/ใช้',
    mealTimingLabel: 'มื้ออาหาร / วิธีใช้',
    frequencyDaysLabel: 'ความถี่ (ทุกกี่วัน)',
    freqDaily: 'ทุกวัน',
    freqEveryNDays: 'ทุก {n} วัน',
    totalQuantityLabel: 'จำนวนยาทั้งหมดที่ได้รับ (หน่วยเดียวกับปริมาณต่อครั้ง)',
    totalQuantityHint: 'เช่น ยาเม็ด 30 เม็ด หรือ ยาน้ำ 1 ขวด = 60 มล.',
    startDateLabel: 'วันที่เริ่มกิน/ใช้',
    expiryDateLabel: 'วันหมดอายุของยา (ถ้ามี)',
    expiryOptionalHint: 'ไม่บังคับ',
    instructionsLabel: 'คำแนะนำเพิ่มเติมจากฉลาก',
    instructionsPlaceholder: 'เช่น ทาบางๆ บริเวณที่เป็น, เขย่าขวดก่อนใช้, กิน/ใช้ให้ครบตามแพทย์สั่ง',
    activeToggleLabel: 'กำลังใช้ยานี้อยู่',
    saveMedBtn: 'บันทึกข้อมูลยา',
    savingMedBtn: 'กำลังบันทึก...',

    summaryCardTitle: 'สรุปข้อมูลยาอัตโนมัติ (AI)',
    generateSummaryBtn: 'สรุปข้อมูลยาด้วย AI',
    regenerateSummaryBtn: 'สรุปใหม่ตามภาษานี้',
    summarizingBtn: 'กำลังค้นหาและสรุปข้อมูลยา...',
    summaryWhatTitle: '1. คือยาอะไร',
    summaryPurposeTitle: '2. ใช้เพื่ออะไร',
    summaryEffectsTitle: '3. ผลที่คาดว่าจะได้รับ / ผลข้างเคียงที่อาจพบ',
    summaryPrecautionsTitle: '4. ข้อควรระวัง',
    summaryEmptyHint: 'กรอกชื่อยาแล้วกดปุ่มด้านบน เพื่อให้ AI ช่วยสรุปข้อมูลยาอย่างกระชับและเข้าใจง่าย',
    summaryErrorText: 'ไม่สามารถสรุปข้อมูลยาได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
    summarySourcesLabel: 'แหล่งอ้างอิง',
    googleSearchBtn: 'ค้นหาข้อมูลเพิ่มเติมบน Google',
    medicalDisclaimer: 'หมายเหตุ: ข้อมูลนี้เพื่อช่วยทำความเข้าใจเบื้องต้นเท่านั้น ควรยึดตามคำสั่งแพทย์และเภสัชกรเป็นหลัก',
    showSummaryBtn: 'ดูสรุปข้อมูลยา AI',
    hideSummaryBtn: 'ซ่อนสรุปข้อมูลยา',

    runsOutOnLabel: 'ยาจะหมดวันที่',
    daysLeftLabel: 'เหลืออีก {n} วัน',
    ranOutBadge: 'ยาหมดแล้ว',
    noQuantityBadge: 'ยังไม่ระบุจำนวนยา',
    expiresOnLabel: 'หมดอายุยา',
    expiredWarning: 'ยาหมดอายุแล้ว',
    expiresBeforeRunOutWarning: 'ยาจะหมดอายุก่อนใช้หมด',
    shortBeforeApptTemplate: 'ยาจะหมดก่อนนัด {days} วัน',
    enoughUntilApptTemplate: 'ยาพอใช้ถึงวันนัด (หมดหลังนัด {days} วัน)',
    exactUntilApptText: 'ยาพอดีถึงวันนัด',
    nextApptLabel: 'นัดถัดไป',
    perDayRateLabel: 'ใช้วันละ',
    totalSupplyDaysLabel: 'ใช้ได้ทั้งหมด',
    dayUnit: 'วัน',

    scheduleSectionTitle: 'ตารางกิน/ใช้ยา',
    viewDay: 'รายวัน (1 วัน)',
    viewWeek: 'รายสัปดาห์ (7 วัน)',
    viewMonth: 'รายเดือน (1 เดือน)',
    viewYear: 'รายปี (ทั้งปี)',
    dailyProgressLabel: 'กิน/ใช้ยาแล้ววันนี้',
    dosesTakenUnit: 'ครั้ง',
    markTaken: 'ติ๊กว่ากิน/ใช้แล้ว',
    takenDone: 'กิน/ใช้แล้ว',
    noMedsOnDate: 'ไม่มีรายการยาที่ต้องกิน/ใช้ในวันนี้',
    runOutPinPrefix: 'ยาหมด',
    apptPinLabel: 'นัดหมอ',
    weekRangeLabel: 'ภาพรวม 7 วัน',
    prevWeek: 'สัปดาห์ก่อน',
    nextWeek: 'สัปดาห์ถัดไป',
    activeMonthsTitle: 'ช่วงเวลาการใช้ยาและวันหมดอายุทั้งปี',
    expiryShortLabel: 'หมดอายุ',
    runOutShortLabel: 'ยาหมด',
    clickMonthHint: 'คลิกเดือนเพื่อดูปฏิทินรายเดือน',

    inventoryTitle: 'รายการยาของผู้ป่วย',
    showInactiveToggle: 'แสดงยาที่หยุดใช้แล้ว',
    pausedBadge: 'หยุดใช้แล้ว',
    stopMedicationBtn: 'หายแล้ว / หยุดใช้ยานี้',
    resumeMedicationBtn: 'กลับมาใช้อีกครั้ง',
    confirmStopMedPrompt: 'ยืนยันหยุดใช้ยานี้และย้ายไปเก็บในประวัติ?',
    confirmStopMedCalWarn: 'ระบบจะลบกิจกรรมแจ้งเตือนใน Google Calendar ({count} รายการ) ของคุณออกโดยอัตโนมัติ',
    confirmStopMedBtn: 'ยืนยันหยุดใช้ยา',
    medStoppedToast: 'ย้ายยาไปเก็บในประวัติ (หยุดใช้) แล้ว',
    medResumedToast: 'เปิดใช้งานยานี้อีกครั้งแล้ว',
    confirmDeleteMedPrompt: 'ยืนยันลบรายการยานี้หรือไม่?',
    medSavedToast: 'เพิ่มรายการยาเรียบร้อยแล้ว',
    medUpdatedToast: 'บันทึกการแก้ไขข้อมูลยาแล้ว',
    medDeletedToast: 'ลบรายการยาเรียบร้อยแล้ว',
  },
  en: {
    navTabLabel: 'Medications',
    addOrScanBtn: '+ Add / Scan Medication',
    titleList: 'Medications & Dosing Schedule',
    subtitleList: 'Track daily doses, calculate run-out dates vs. next appointment, and review AI drug summaries',
    emptyTitle: 'No medications recorded yet',
    emptyDesc: 'Take a photo of a medication label, prescription, or pharmacy receipt to auto-fill dosage and calculate run-out dates.',

    typeTablet: 'Tablet / Capsule',
    typeLiquid: 'Liquid',
    typeDrops: 'Drops',
    typeTopical: 'Topical (Cream / Ointment / Gel)',
    typeInjection: 'Injection',
    typeOther: 'Other',

    usageModeLabel: 'Usage Mode',
    usageModeContinuous: 'Continuous (calculates run-out date)',
    usageModeAsNeeded: 'As needed / Until healed (no run-out calc)',
    asNeededBadge: 'As needed / Until healed',
    asNeededQuantityOptionalHint: 'Optional for topical or as-needed medications',

    slotMorning: 'Morning',
    slotNoon: 'Noon',
    slotEvening: 'Evening',
    slotBedtime: 'Bedtime',

    mealBefore: 'Before meal',
    mealAfter: 'After meal',
    mealWith: 'With meal',
    mealAnytime: 'Anytime',
    mealBedtime: 'At bedtime',

    formTitleCreate: 'Add / Scan Medication Label',
    formTitleEdit: 'Edit Medication',
    scanCardTitle: 'AI Medication Label & Prescription Scanner',
    scanCardDesc: 'Upload or capture a photo of a drug bag, label, or receipt to auto-fill dosage, quantity, expiry, and AI summary.',
    takePhotoBtn: 'Take Photo',
    chooseGalleryBtn: 'Choose from Gallery',
    manualEntryBtn: 'Enter Manually',
    scanningTitle: 'AI is reading medication label...',
    scanningDesc: 'Extracting drug name, dosage schedule, total quantity, and expiry date',
    scanAgainBtn: 'Scan Another Photo',
    multiDetectedTitle: 'Multiple medications detected',
    multiDetectedHint: 'Select each item to review and save',
    nameLabel: 'Medication Name',
    namePlaceholder: 'e.g., Amlodipine 5 mg, Amoxicillin Syrup 125mg/5ml',
    typeLabel: 'Form / Type',
    doseAmountLabel: 'Dose per Time',
    doseUnitLabel: 'Unit',
    doseUnitPlaceholder: 'tablet, mL, drops, time',
    timesOfDayLabel: 'Times of Day (Take / Use)',
    mealTimingLabel: 'Meal / Usage Timing',
    frequencyDaysLabel: 'Frequency (Every N days)',
    freqDaily: 'Daily',
    freqEveryNDays: 'Every {n} days',
    totalQuantityLabel: 'Total Quantity Received (same unit as dose)',
    totalQuantityHint: 'e.g., 30 tablets, or 1 bottle = 60 mL',
    startDateLabel: 'Start Date',
    expiryDateLabel: 'Expiry Date (optional)',
    expiryOptionalHint: 'Optional',
    instructionsLabel: 'Label Instructions',
    instructionsPlaceholder: 'e.g., Apply thinly to affected area, shake well before use',
    activeToggleLabel: 'Currently using this medication',
    saveMedBtn: 'Save Medication',
    savingMedBtn: 'Saving...',

    summaryCardTitle: 'AI Medication Summary',
    generateSummaryBtn: 'Summarize with AI',
    regenerateSummaryBtn: 'Update in current language',
    summarizingBtn: 'Searching & summarizing medication...',
    summaryWhatTitle: '1. What is this medication?',
    summaryPurposeTitle: '2. What is it used for?',
    summaryEffectsTitle: '3. Expected effects & possible side effects',
    summaryPrecautionsTitle: '4. Precautions',
    summaryEmptyHint: 'Enter a medication name to generate a concise 4-point patient summary.',
    summaryErrorText: 'Could not summarize medication right now. Please try again.',
    summarySourcesLabel: 'Sources',
    googleSearchBtn: 'Search more on Google',
    medicalDisclaimer: 'Note: This summary is for general understanding only. Always follow your doctor and pharmacist’s instructions.',
    showSummaryBtn: 'View AI Drug Summary',
    hideSummaryBtn: 'Hide Summary',

    runsOutOnLabel: 'Runs out on',
    daysLeftLabel: '{n} days left',
    ranOutBadge: 'Out of supply',
    noQuantityBadge: 'Quantity not set',
    expiresOnLabel: 'Expires',
    expiredWarning: 'Expired',
    expiresBeforeRunOutWarning: 'Expires before supply finishes',
    shortBeforeApptTemplate: 'Runs out {days} days before appointment',
    enoughUntilApptTemplate: 'Enough until appointment ({days} days spare)',
    exactUntilApptText: 'Lasts right until appointment',
    nextApptLabel: 'Next appointment',
    perDayRateLabel: 'Daily usage',
    totalSupplyDaysLabel: 'Total supply',
    dayUnit: 'days',

    scheduleSectionTitle: 'Medication Schedule',
    viewDay: 'Daily (1 Day)',
    viewWeek: 'Weekly (7 Days)',
    viewMonth: 'Monthly (1 Month)',
    viewYear: 'Yearly (12 Months)',
    dailyProgressLabel: 'Doses taken / used',
    dosesTakenUnit: 'doses',
    markTaken: 'Mark as done',
    takenDone: 'Done',
    noMedsOnDate: 'No medications scheduled on this day',
    runOutPinPrefix: 'Runs out',
    apptPinLabel: 'Appointment',
    weekRangeLabel: '7-Day Overview',
    prevWeek: 'Previous week',
    nextWeek: 'Next week',
    activeMonthsTitle: 'Annual Medication Timeline & Expiry',
    expiryShortLabel: 'EXP',
    runOutShortLabel: 'Ends',
    clickMonthHint: 'Click a month to open monthly schedule',

    inventoryTitle: 'Patient Medications',
    showInactiveToggle: 'Show stopped medications',
    pausedBadge: 'Stopped',
    stopMedicationBtn: 'Recovered / Stop Using',
    resumeMedicationBtn: 'Resume Using',
    confirmStopMedPrompt: 'Mark this medication as stopped and move to history?',
    confirmStopMedCalWarn: 'This will also automatically delete {count} reminder event(s) from your Google Calendar.',
    confirmStopMedBtn: 'Confirm Stop',
    medStoppedToast: 'Medication moved to stopped history',
    medResumedToast: 'Medication resumed',
    confirmDeleteMedPrompt: 'Delete this medication?',
    medSavedToast: 'Medication added',
    medUpdatedToast: 'Medication updated',
    medDeletedToast: 'Medication deleted',
  },
  zh: {
    navTabLabel: '用药计划',
    addOrScanBtn: '+ 添加药品 / 扫描药签',
    titleList: '药品清单与服药计划',
    subtitleList: '追踪每日服药、对比下次复诊计算断药日期，并用 AI 生成简明药品说明',
    emptyTitle: '该患者暂无药品记录',
    emptyDesc: '拍摄药袋标签、处方或药房收据，AI 将自动识别用法用量并计算药量剩余天数。',

    typeTablet: '片剂 / 胶囊',
    typeLiquid: '口服液 / 糖浆',
    typeDrops: '滴剂',
    typeTopical: '外用药（药膏 / 凝胶 / 软膏）',
    typeInjection: '注射剂',
    typeOther: '其他',

    usageModeLabel: '用药模式',
    usageModeContinuous: '持续使用（计算用完日期）',
    usageModeAsNeeded: '按症状使用 / 用至痊愈（不计算用完日期）',
    asNeededBadge: '按症状使用 / 用至痊愈',
    asNeededQuantityOptionalHint: '外用药或按需用药可不填总量',

    slotMorning: '早',
    slotNoon: '午',
    slotEvening: '晚',
    slotBedtime: '睡前',

    mealBefore: '饭前',
    mealAfter: '饭后',
    mealWith: '随餐',
    mealAnytime: '随时',
    mealBedtime: '睡前',

    formTitleCreate: '添加药品 / 扫描药签',
    formTitleEdit: '编辑药品信息',
    scanCardTitle: 'AI 扫描药签、处方或药费单',
    scanCardDesc: '拍照或上传图片，自动识别药名、每次用量、总量、有效期并生成药品摘要。',
    takePhotoBtn: '拍摄药签',
    chooseGalleryBtn: '从相册选择',
    manualEntryBtn: '手动填写',
    scanningTitle: 'AI 正在识别药签...',
    scanningDesc: '正在提取药名、服药频次、总数量和有效期',
    scanAgainBtn: '重新扫描',
    multiDetectedTitle: '检测到多种药品',
    multiDetectedHint: '请逐一核对并保存',
    nameLabel: '药品名称',
    namePlaceholder: '例如 Amlodipine 5 mg, 阿莫西林口服液',
    typeLabel: '剂型',
    doseAmountLabel: '每次用量',
    doseUnitLabel: '单位',
    doseUnitPlaceholder: '片, 毫升, 滴, 次',
    timesOfDayLabel: '服用/使用时段',
    mealTimingLabel: '餐次 / 使用方式',
    frequencyDaysLabel: '频次（每几天一次）',
    freqDaily: '每天',
    freqEveryNDays: '每 {n} 天',
    totalQuantityLabel: '总药量（与每次用量单位一致）',
    totalQuantityHint: '例如 30 片，或 1 瓶 = 60 毫升',
    startDateLabel: '开始日期',
    expiryDateLabel: '药品有效期（选填）',
    expiryOptionalHint: '选填',
    instructionsLabel: '标签说明',
    instructionsPlaceholder: '例如 患处薄涂、使用前摇匀、按医嘱用完',
    activeToggleLabel: '正在使用此药',
    saveMedBtn: '保存药品',
    savingMedBtn: '保存中...',

    summaryCardTitle: 'AI 药品简明摘要',
    generateSummaryBtn: 'AI 生成药品摘要',
    regenerateSummaryBtn: '以当前语言重新生成',
    summarizingBtn: '正在查询并生成摘要...',
    summaryWhatTitle: '1. 这是什么药',
    summaryPurposeTitle: '2. 治疗用途',
    summaryEffectsTitle: '3. 预期效果与常见副作用',
    summaryPrecautionsTitle: '4. 注意事项',
    summaryEmptyHint: '填写药名后点击上方按钮，自动生成简明易懂的 4 项药品说明。',
    summaryErrorText: '暂时无法生成药品摘要，请稍后重试。',
    summarySourcesLabel: '参考来源',
    googleSearchBtn: '在 Google 搜索更多信息',
    medicalDisclaimer: '提示：本内容仅供参考，具体用药请务必遵照医生与药师指导。',
    showSummaryBtn: '查看 AI 药品摘要',
    hideSummaryBtn: '收起摘要',

    runsOutOnLabel: '预计用完日期',
    daysLeftLabel: '剩余 {n} 天',
    ranOutBadge: '已用完',
    noQuantityBadge: '未填写总量',
    expiresOnLabel: '有效期至',
    expiredWarning: '药品已过期',
    expiresBeforeRunOutWarning: '将在服完前过期',
    shortBeforeApptTemplate: '将于复诊前 {days} 天用完',
    enoughUntilApptTemplate: '足够用到复诊（复诊后余 {days} 天）',
    exactUntilApptText: '刚好够用到复诊日',
    nextApptLabel: '下次复诊',
    perDayRateLabel: '每日用量',
    totalSupplyDaysLabel: '总可用',
    dayUnit: '天',

    scheduleSectionTitle: '服药时间表',
    viewDay: '按天 (1天)',
    viewWeek: '按周 (7天)',
    viewMonth: '按月 (1个月)',
    viewYear: '按年 (全年)',
    dailyProgressLabel: '当日用药进度',
    dosesTakenUnit: '次',
    markTaken: '标记已用',
    takenDone: '已用',
    noMedsOnDate: '当天暂无安排用药',
    runOutPinPrefix: '药尽',
    apptPinLabel: '复诊',
    weekRangeLabel: '7 天用药总览',
    prevWeek: '上一周',
    nextWeek: '下一周',
    activeMonthsTitle: '全年用药周期与有效期',
    expiryShortLabel: '过期',
    runOutShortLabel: '用完',
    clickMonthHint: '点击月份查看月历',

    inventoryTitle: '患者药品清单',
    showInactiveToggle: '显示已停用药品',
    pausedBadge: '已停用',
    stopMedicationBtn: '已痊愈 / 停止使用',
    resumeMedicationBtn: '重新启用',
    confirmStopMedPrompt: '确定停止使用此药并移至历史记录吗？',
    confirmStopMedCalWarn: '系统将自动删除您 Google 日历中的 {count} 条用药提醒。',
    confirmStopMedBtn: '确认停用',
    medStoppedToast: '已将药品移至停用记录',
    medResumedToast: '已重新启用此药品',
    confirmDeleteMedPrompt: '确定删除此药品吗？',
    medSavedToast: '已添加药品',
    medUpdatedToast: '已更新药品信息',
    medDeletedToast: '已删除药品',
  },
  ja: {
    navTabLabel: '服薬管理',
    addOrScanBtn: '+ 薬を追加 / ラベル撮影',
    titleList: 'お薬リストと服薬スケジュール',
    subtitleList: '毎日の服薬チェック、次回診察日までの残日数計算、AIによるお薬要約',
    emptyTitle: '登録されているお薬はありません',
    emptyDesc: '薬袋・処方箋・お薬手帳を撮影すると、AIが用法用量と残日数を自動で読み取ります。',

    typeTablet: '錠剤・カプセル',
    typeLiquid: 'シロップ・水薬',
    typeDrops: '点眼・点耳薬',
    typeTopical: '塗り薬（軟膏・クリーム・ゲル）',
    typeInjection: '注射薬',
    typeOther: 'その他',

    usageModeLabel: '使用モード',
    usageModeContinuous: '継続使用（終了日を計算）',
    usageModeAsNeeded: '頓服・治るまで使用（終了日を計算しない）',
    asNeededBadge: '症状に応じて / 治るまで使用',
    asNeededQuantityOptionalHint: '塗り薬や頓服薬は総数の入力不要です',

    slotMorning: '朝',
    slotNoon: '昼',
    slotEvening: '夕',
    slotBedtime: '就寝前',

    mealBefore: '食前',
    mealAfter: '食後',
    mealWith: '食直後',
    mealAnytime: '随時',
    mealBedtime: '就寝前',

    formTitleCreate: 'お薬を追加 / ラベルをスキャン',
    formTitleEdit: 'お薬を編集',
    scanCardTitle: 'AI 薬ラベル・処方箋スキャン',
    scanCardDesc: '薬袋や処方箋の写真から薬名・用法・総数・使用期限を自動入力します。',
    takePhotoBtn: '写真を撮る',
    chooseGalleryBtn: '写真を選択',
    manualEntryBtn: '手動で入力',
    scanningTitle: 'AIが薬ラベルを読み取り中...',
    scanningDesc: '薬名・1回量・総数・使用期限を解析しています',
    scanAgainBtn: '再スキャン',
    multiDetectedTitle: '複数のお薬が検出されました',
    multiDetectedHint: '1つずつ選択して確認・保存してください',
    nameLabel: '薬品名',
    namePlaceholder: '例: アムロジピン 5mg',
    typeLabel: '剤形',
    doseAmountLabel: '1回量',
    doseUnitLabel: '単位',
    doseUnitPlaceholder: '錠, mL, 滴, 回',
    timesOfDayLabel: '服用・使用タイミング',
    mealTimingLabel: '食事・使用タイミング',
    frequencyDaysLabel: '間隔（何日ごと）',
    freqDaily: '毎日',
    freqEveryNDays: '{n}日ごと',
    totalQuantityLabel: '処方総数（1回量と同じ単位）',
    totalQuantityHint: '例: 30錠、または 1本 = 60 mL',
    startDateLabel: '開始日',
    expiryDateLabel: '使用期限（任意）',
    expiryOptionalHint: '任意',
    instructionsLabel: 'ラベルの注意事項',
    instructionsPlaceholder: '例: 患部に薄く塗る、よく振ってから使用',
    activeToggleLabel: '現在使用中',
    saveMedBtn: '保存する',
    savingMedBtn: '保存中...',

    summaryCardTitle: 'AI お薬かんたん解説',
    generateSummaryBtn: 'AIでお薬を要約',
    regenerateSummaryBtn: 'この言語で再生成',
    summarizingBtn: 'お薬情報を検索・要約中...',
    summaryWhatTitle: '1. どんな薬か',
    summaryPurposeTitle: '2. 何のために飲むか',
    summaryEffectsTitle: '3. 期待される効果・主な副作用',
    summaryPrecautionsTitle: '4. 注意点',
    summaryEmptyHint: '薬品名を入力してボタンを押すと、4項目で分かりやすく要約します。',
    summaryErrorText: '現在お薬情報を要約できません。後ほどお試しください。',
    summarySourcesLabel: '参考リンク',
    googleSearchBtn: 'Googleで詳しく検索',
    medicalDisclaimer: '注意：この情報は参考用です。必ず医師・薬剤師の指示に従ってください。',
    showSummaryBtn: 'AI解説を見る',
    hideSummaryBtn: '解説を閉じる',

    runsOutOnLabel: 'なくなる予定日',
    daysLeftLabel: '残り {n} 日',
    ranOutBadge: '残量なし',
    noQuantityBadge: '総数未入力',
    expiresOnLabel: '使用期限',
    expiredWarning: '期限切れ',
    expiresBeforeRunOutWarning: '飲み切る前に期限切れ',
    shortBeforeApptTemplate: '次回診察の {days} 日前に不足します',
    enoughUntilApptTemplate: '診察日まで十分（診察後 {days} 日分余裕）',
    exactUntilApptText: '診察日までちょうど足ります',
    nextApptLabel: '次回診察',
    perDayRateLabel: '1日使用量',
    totalSupplyDaysLabel: '総日数',
    dayUnit: '日',

    scheduleSectionTitle: '服薬スケジュール',
    viewDay: '日別 (1日)',
    viewWeek: '週間 (7日)',
    viewMonth: '月間 (1ヶ月)',
    viewYear: '年間 (12ヶ月)',
    dailyProgressLabel: '服用・使用チェック',
    dosesTakenUnit: '回',
    markTaken: '完了にする',
    takenDone: '完了',
    noMedsOnDate: 'この日の予定はありません',
    runOutPinPrefix: '切れる日',
    apptPinLabel: '診察',
    weekRangeLabel: '7日間の予定',
    prevWeek: '前の週',
    nextWeek: '次の週',
    activeMonthsTitle: '年間の使用期間と使用期限',
    expiryShortLabel: '期限',
    runOutShortLabel: '終了',
    clickMonthHint: '月をクリックして月間カレンダーへ',

    inventoryTitle: '登録中のお薬',
    showInactiveToggle: '中止した薬を表示',
    pausedBadge: '中止',
    stopMedicationBtn: '完治 / 使用を終了',
    resumeMedicationBtn: '使用を再開',
    confirmStopMedPrompt: 'このお薬の使用を終了して履歴に移動しますか？',
    confirmStopMedCalWarn: 'Google カレンダーの通知予定（{count}件）も自動で削除されます。',
    confirmStopMedBtn: '使用を終了する',
    medStoppedToast: 'お薬を終了履歴へ移動しました',
    medResumedToast: 'お薬の使用を再開しました',
    confirmDeleteMedPrompt: 'このお薬を削除しますか？',
    medSavedToast: 'お薬を登録しました',
    medUpdatedToast: 'お薬を更新しました',
    medDeletedToast: 'お薬を削除しました',
  },
  ko: {
    navTabLabel: '복약 관리',
    addOrScanBtn: '+ 약 추가 / 약봉투 스캔',
    titleList: '복약 목록 및 일정',
    subtitleList: '매일 복용 체크, 다음 진료일 대비 약 소진일 계산 및 AI 약품 요약',
    emptyTitle: '등록된 약이 없습니다',
    emptyDesc: '약봉투, 처방전 또는 약국 영수증을 촬영하면 AI가 복용법과 소진일을 자동으로 계산합니다.',

    typeTablet: '알약 / 캡슐',
    typeLiquid: '물약 / 시럽',
    typeDrops: '점안/점이액',
    typeTopical: '연고 / 바르는 약 (크림 · 겔)',
    typeInjection: '주사제',
    typeOther: '기타',

    usageModeLabel: '사용 방식',
    usageModeContinuous: '지속 사용 (소진일 계산)',
    usageModeAsNeeded: '증상 시 / 나을 때까지 사용 (소진일 미계산)',
    asNeededBadge: '증상 시 / 나을 때까지 사용',
    asNeededQuantityOptionalHint: '연고나 필요시 약은 총 수량 입력이 선택사항입니다',

    slotMorning: '아침',
    slotNoon: '점심',
    slotEvening: '저녁',
    slotBedtime: '취침 전',

    mealBefore: '식전',
    mealAfter: '식후',
    mealWith: '식사와 함께',
    mealAnytime: '수시',
    mealBedtime: '취침 전',

    formTitleCreate: '약 추가 / 약봉투 스캔',
    formTitleEdit: '약 정보 수정',
    scanCardTitle: 'AI 약봉투 · 처방전 스캔',
    scanCardDesc: '사진을 찍거나 업로드하면 약 이름, 용량, 총량, 유효기간과 요약을 자동으로 채워줍니다.',
    takePhotoBtn: '사진 촬영',
    chooseGalleryBtn: '갤러리에서 선택',
    manualEntryBtn: '직접 입력',
    scanningTitle: 'AI가 약 라벨을 읽는 중...',
    scanningDesc: '약 이름, 복용량, 총 수량 및 유효기간을 분석하고 있습니다',
    scanAgainBtn: '다시 스캔',
    multiDetectedTitle: '여러 개의 약이 감지되었습니다',
    multiDetectedHint: '하나씩 선택해 확인하고 저장하세요',
    nameLabel: '약 이름',
    namePlaceholder: '예: 암로디핀 5mg',
    typeLabel: '제형',
    doseAmountLabel: '1회 복용량',
    doseUnitLabel: '단위',
    doseUnitPlaceholder: '정, mL, 방울, 회',
    timesOfDayLabel: '복용/사용 시간대',
    mealTimingLabel: '식사 / 사용 기준',
    frequencyDaysLabel: '사용 간격(며칠마다)',
    freqDaily: '매일',
    freqEveryNDays: '{n}일마다',
    totalQuantityLabel: '총 수량 (1회 용량과 같은 단위)',
    totalQuantityHint: '예: 30정 또는 1병 = 60 mL',
    startDateLabel: '시작일',
    expiryDateLabel: '유효기간 (선택)',
    expiryOptionalHint: '선택',
    instructionsLabel: '사용 안내',
    instructionsPlaceholder: '예: 환부에 얇게 바르세요, 사용 전 잘 흔드세요',
    activeToggleLabel: '현재 사용 중',
    saveMedBtn: '저장하기',
    savingMedBtn: '저장 중...',

    summaryCardTitle: 'AI 약품 요약 정보',
    generateSummaryBtn: 'AI 약품 요약 생성',
    regenerateSummaryBtn: '현재 언어로 다시 요약',
    summarizingBtn: '약 정보를 검색 및 요약 중...',
    summaryWhatTitle: '1. 어떤 약인가요?',
    summaryPurposeTitle: '2. 어디에 쓰이나요?',
    summaryEffectsTitle: '3. 기대 효과 및 부작용',
    summaryPrecautionsTitle: '4. 주의사항',
    summaryEmptyHint: '약 이름을 입력한 뒤 버튼을 누르면 4가지 핵심 정보를 요약해 드립니다.',
    summaryErrorText: '지금은 약 정보를 요약할 수 없습니다. 다시 시도해 주세요.',
    summarySourcesLabel: '참고 출처',
    googleSearchBtn: 'Google에서 더 검색하기',
    medicalDisclaimer: '참고: 이 정보는 기본 이해를 돕기 위한 것이며 의사·약사의 지시를 우선 따르세요.',
    showSummaryBtn: 'AI 약품 요약 보기',
    hideSummaryBtn: '요약 숨기기',

    runsOutOnLabel: '소진 예정일',
    daysLeftLabel: '{n}일 남음',
    ranOutBadge: '소진됨',
    noQuantityBadge: '총량 미입력',
    expiresOnLabel: '유효기간',
    expiredWarning: '유효기간 만료',
    expiresBeforeRunOutWarning: '다 먹기 전에 만료됨',
    shortBeforeApptTemplate: '진료일보다 {days}일 먼저 떨어집니다',
    enoughUntilApptTemplate: '진료일까지 충분 (진료 후 {days}일 여유)',
    exactUntilApptText: '진료일까지 딱 맞습니다',
    nextApptLabel: '다음 진료',
    perDayRateLabel: '하루 사용량',
    totalSupplyDaysLabel: '총 일수',
    dayUnit: '일',

    scheduleSectionTitle: '복약 시간표',
    viewDay: '일간 (1일)',
    viewWeek: '주간 (7일)',
    viewMonth: '월간 (1개월)',
    viewYear: '연간 (12개월)',
    dailyProgressLabel: '복용/사용 완료',
    dosesTakenUnit: '회',
    markTaken: '완료 체크',
    takenDone: '완료',
    noMedsOnDate: '이날 예정된 약이 없습니다',
    runOutPinPrefix: '소진',
    apptPinLabel: '진료',
    weekRangeLabel: '7일 사용 요약',
    prevWeek: '이전 주',
    nextWeek: '다음 주',
    activeMonthsTitle: '연간 사용 기간 및 유효기간',
    expiryShortLabel: '만료',
    runOutShortLabel: '소진',
    clickMonthHint: '월을 눌러 월간 달력 보기',

    inventoryTitle: '환자 약품 목록',
    showInactiveToggle: '중단된 약 표시',
    pausedBadge: '중단됨',
    stopMedicationBtn: '완치 / 사용 중단',
    resumeMedicationBtn: '다시 사용',
    confirmStopMedPrompt: '이 약의 사용을 중단하고 기록으로 이동할까요?',
    confirmStopMedCalWarn: '내 Google 캘린더에 동기화된 알림({count}건)도 자동으로 삭제됩니다.',
    confirmStopMedBtn: '사용 중단 확인',
    medStoppedToast: '약이 중단 기록으로 이동되었습니다',
    medResumedToast: '약 사용이 다시 시작되었습니다',
    confirmDeleteMedPrompt: '이 약을 삭제할까요?',
    medSavedToast: '약이 추가되었습니다',
    medUpdatedToast: '약 정보가 수정되었습니다',
    medDeletedToast: '약이 삭제되었습니다',
  },
  ru: {
    navTabLabel: 'Лекарства',
    addOrScanBtn: '+ Добавить / Скан',
    titleList: 'Лекарства и график приёма',
    subtitleList: 'Отмечайте приём, рассчитывайте запас до визита к врачу и читайте сводки ИИ',
    emptyTitle: 'Лекарства ещё не добавлены',
    emptyDesc: 'Сфотографируйте этикетку, рецепт или чек — ИИ распознает дозировку и рассчитает запас.',

    typeTablet: 'Таблетки / Капсулы',
    typeLiquid: 'Жидкость / Сироп',
    typeDrops: 'Капли',
    typeTopical: 'Наружное (крем / мазь / гель)',
    typeInjection: 'Инъекции',
    typeOther: 'Другое',

    usageModeLabel: 'Режим применения',
    usageModeContinuous: 'Постоянно (расчёт даты окончания)',
    usageModeAsNeeded: 'По симптомам / до выздоровления (без расчёта запаса)',
    asNeededBadge: 'По симптомам / до выздоровления',
    asNeededQuantityOptionalHint: 'Необязательно для мазей и препаратов по симптомам',

    slotMorning: 'Утро',
    slotNoon: 'День',
    slotEvening: 'Вечер',
    slotBedtime: 'Перед сном',

    mealBefore: 'До еды',
    mealAfter: 'После еды',
    mealWith: 'Во время еды',
    mealAnytime: 'В любое время',
    mealBedtime: 'Перед сном',

    formTitleCreate: 'Добавить / Сканировать лекарство',
    formTitleEdit: 'Редактировать лекарство',
    scanCardTitle: 'ИИ-сканер этикеток и рецептов',
    scanCardDesc: 'Сфотографируйте упаковку или рецепт для автозаполнения схемы и сводки препарата.',
    takePhotoBtn: 'Сделать фото',
    chooseGalleryBtn: 'Из галереи',
    manualEntryBtn: 'Ввести вручную',
    scanningTitle: 'ИИ считывает этикетку...',
    scanningDesc: 'Распознаём название, дозировку, количество и срок годности',
    scanAgainBtn: 'Сканировать снова',
    multiDetectedTitle: 'Найдено несколько препаратов',
    multiDetectedHint: 'Выберите каждый для проверки и сохранения',
    nameLabel: 'Название препарата',
    namePlaceholder: 'Например: Амлодипин 5 мг',
    typeLabel: 'Форма выпуска',
    doseAmountLabel: 'Разовая доза',
    doseUnitLabel: 'Единица',
    doseUnitPlaceholder: 'таб., мл, кап., раз',
    timesOfDayLabel: 'Время приёма / применения',
    mealTimingLabel: 'Связь с едой / способ',
    frequencyDaysLabel: 'Периодичность (раз в N дн.)',
    freqDaily: 'Ежедневно',
    freqEveryNDays: 'Раз в {n} дн.',
    totalQuantityLabel: 'Общее количество (в тех же единицах)',
    totalQuantityHint: 'Напр.: 30 таб. или 1 флакон = 60 мл',
    startDateLabel: 'Дата начала',
    expiryDateLabel: 'Срок годности (необяз.)',
    expiryOptionalHint: 'Необязательно',
    instructionsLabel: 'Указания с этикетки',
    instructionsPlaceholder: 'Напр.: Наносить тонким слоем, взболтать перед применением',
    activeToggleLabel: 'Используется сейчас',
    saveMedBtn: 'Сохранить',
    savingMedBtn: 'Сохранение...',

    summaryCardTitle: 'Краткая сводка ИИ',
    generateSummaryBtn: 'Сводка ИИ о препарате',
    regenerateSummaryBtn: 'Обновить на этом языке',
    summarizingBtn: 'Поиск и составление сводки...',
    summaryWhatTitle: '1. Что это за препарат',
    summaryPurposeTitle: '2. Для чего назначают',
    summaryEffectsTitle: '3. Ожидаемый эффект и побочные действия',
    summaryPrecautionsTitle: '4. Меры предосторожности',
    summaryEmptyHint: 'Введите название и нажмите кнопку выше для краткой сводки по 4 пунктам.',
    summaryErrorText: 'Не удалось получить сводку. Попробуйте позже.',
    summarySourcesLabel: 'Источники',
    googleSearchBtn: 'Искать подробнее в Google',
    medicalDisclaimer: 'Примечание: информация носит справочный характер. Следуйте назначениям врача и фармацевта.',
    showSummaryBtn: 'Показать сводку ИИ',
    hideSummaryBtn: 'Скрыть сводку',

    runsOutOnLabel: 'Закончится',
    daysLeftLabel: 'Осталось {n} дн.',
    ranOutBadge: 'Закончилось',
    noQuantityBadge: 'Количество не указано',
    expiresOnLabel: 'Годен до',
    expiredWarning: 'Срок истёк',
    expiresBeforeRunOutWarning: 'Истечёт до окончания курса',
    shortBeforeApptTemplate: 'Закончится за {days} дн. до приёма',
    enoughUntilApptTemplate: 'Хватит до приёма (+{days} дн. запас)',
    exactUntilApptText: 'Хватит ровно до дня приёма',
    nextApptLabel: 'След. приём',
    perDayRateLabel: 'Расход/день',
    totalSupplyDaysLabel: 'Всего на',
    dayUnit: 'дн.',

    scheduleSectionTitle: 'График приёма',
    viewDay: 'День (1 дн.)',
    viewWeek: 'Неделя (7 дн.)',
    viewMonth: 'Месяц (1 мес.)',
    viewYear: 'Год (12 мес.)',
    dailyProgressLabel: 'Выполнено за день',
    dosesTakenUnit: 'раз',
    markTaken: 'Отметить',
    takenDone: 'Выполнено',
    noMedsOnDate: 'На этот день приём не запланирован',
    runOutPinPrefix: 'Конец',
    apptPinLabel: 'Визит',
    weekRangeLabel: 'Обзор на 7 дней',
    prevWeek: 'Пред. неделя',
    nextWeek: 'След. неделя',
    activeMonthsTitle: 'Годовой график и сроки годности',
    expiryShortLabel: 'Годен',
    runOutShortLabel: 'Конец',
    clickMonthHint: 'Нажмите на месяц для календаря',

    inventoryTitle: 'Препараты пациента',
    showInactiveToggle: 'Показать завершённые',
    pausedBadge: 'Приостановлено',
    stopMedicationBtn: 'Выздоровел / Прекратить',
    resumeMedicationBtn: 'Возобновить',
    confirmStopMedPrompt: 'Завершить применение и перенести препарат в историю?',
    confirmStopMedCalWarn: 'Синхронизированные напоминания в Google Календаре ({count}) будут автоматически удалены.',
    confirmStopMedBtn: 'Завершить приём',
    medStoppedToast: 'Препарат перенесён в историю',
    medResumedToast: 'Применение возобновлено',
    confirmDeleteMedPrompt: 'Удалить этот препарат?',
    medSavedToast: 'Препарат добавлен',
    medUpdatedToast: 'Препарат обновлён',
    medDeletedToast: 'Препарат удалён',
  },
};

export function getMedT(lang: AppLanguage): MedicationTranslations {
  return MEDICATION_TRANSLATIONS[lang] ?? MEDICATION_TRANSLATIONS.th;
}

export function getMedTypeLabel(type: MedicationType, lang: AppLanguage): string {
  const mt = getMedT(lang);
  switch (type) {
    case 'tablet':
      return mt.typeTablet;
    case 'liquid':
      return mt.typeLiquid;
    case 'drops':
      return mt.typeDrops;
    case 'topical':
      return mt.typeTopical;
    case 'injection':
      return mt.typeInjection;
    default:
      return mt.typeOther;
  }
}

export function getTimeSlotLabel(slot: MedicationTimeSlot, lang: AppLanguage): string {
  const mt = getMedT(lang);
  switch (slot) {
    case 'morning':
      return mt.slotMorning;
    case 'noon':
      return mt.slotNoon;
    case 'evening':
      return mt.slotEvening;
    case 'bedtime':
      return mt.slotBedtime;
  }
}

export function getMealTimingLabel(meal: MealTiming, lang: AppLanguage): string {
  const mt = getMedT(lang);
  switch (meal) {
    case 'before_meal':
      return mt.mealBefore;
    case 'after_meal':
      return mt.mealAfter;
    case 'with_meal':
      return mt.mealWith;
    case 'bedtime':
      return mt.mealBedtime;
    default:
      return mt.mealAnytime;
  }
}
