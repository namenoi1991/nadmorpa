export type AppLanguage = 'th' | 'zh' | 'en' | 'ja' | 'ko' | 'ru';

export interface LanguageOption {
  code: AppLanguage;
  shortCode: string;
  nativeName: string;
  englishName: string;
  locale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'th', shortCode: 'TH', nativeName: 'ไทย', englishName: 'Thai', locale: 'th-TH' },
  { code: 'zh', shortCode: 'ZH', nativeName: '简体中文', englishName: 'Simplified Chinese', locale: 'zh-CN' },
  { code: 'en', shortCode: 'EN', nativeName: 'English', englishName: 'English', locale: 'en-US' },
  { code: 'ja', shortCode: 'JA', nativeName: '日本語', englishName: 'Japanese', locale: 'ja-JP' },
  { code: 'ko', shortCode: 'KO', nativeName: '한국어', englishName: 'Korean', locale: 'ko-KR' },
  { code: 'ru', shortCode: 'RU', nativeName: 'Русский', englishName: 'Russian', locale: 'ru-RU' },
];

export const LANGUAGE_MAP: Record<AppLanguage, LanguageOption> = {
  th: SUPPORTED_LANGUAGES[0],
  zh: SUPPORTED_LANGUAGES[1],
  en: SUPPORTED_LANGUAGES[2],
  ja: SUPPORTED_LANGUAGES[3],
  ko: SUPPORTED_LANGUAGES[4],
  ru: SUPPORTED_LANGUAGES[5],
};

export interface Translations {
  // Brand & App Shell
  appName: string;
  appSubtitle: string;
  loadingApp: string;
  loadingPatients: string;
  signOut: string;
  managePatients: string;
  syncCalendar: string;
  importSlip: string;
  addOrScan: string;
  languageLabel: string;
  selectLanguage: string;

  // Login Screen
  loginTitle: string;
  loginSubtitle: string;
  loginButton: string;
  loginSigningIn: string;
  loginNotice: string;
  loginFeature1Title: string;
  loginFeature1Desc: string;
  loginFeature2Title: string;
  loginFeature2Desc: string;
  loginFeature3Title: string;
  loginFeature3Desc: string;
  loginFeature4Title: string;
  loginFeature4Desc: string;

  // Empty / Onboarding State
  welcomeTitle: string;
  welcomeDesc: string;
  startImportSlip: string;
  joinByCodeBtn: string;
  createProfileManually: string;

  // Patient Bar
  allPatients: string;
  patientCountSuffix: string;
  appointmentsShort: string;
  ownerBadge: string;
  sharedBadge: string;

  // Status Labels
  statusPending: string;
  statusCompleted: string;
  statusPostponed: string;
  statusAll: string;

  // Upcoming Hero
  nextUpcomingLabel: string;
  noUpcomingTitle: string;
  noUpcomingDesc: string;
  timeSuffix: string;
  hnLabel: string;
  clinicLocationLabel: string;
  doctorLabel: string;
  companionLabel: string;
  noCompanionYet: string;
  preparationLabel: string;
  notesLabel: string;
  viewDetails: string;
  copySummary: string;
  copiedSummaryToast: string;
  copyFailedToast: string;

  // Search, Filters & View Switcher
  searchPlaceholder: string;
  clearSearch: string;
  filterCompanionAll: string;
  filterHospitalAll: string;
  viewList: string;
  viewMonth: string;
  viewYear: string;
  totalAppointmentsLabel: string;
  upcomingCountLabel: string;
  completedCountLabel: string;
  filteredEmptyTitle: string;
  filteredEmptyDesc: string;
  resetFilters: string;

  // List View
  upcomingSectionTitle: string;
  pastSectionTitle: string;
  hasSlipBadge: string;
  editBtn: string;
  deleteBtn: string;
  confirmDeleteBtn: string;
  cancelBtn: string;

  // Calendar Views
  todayBtn: string;
  prevMonth: string;
  nextMonth: string;
  prevYear: string;
  nextYear: string;
  appointmentsOnDate: string;
  noAppointmentsOnDate: string;
  addAppointmentOnDate: string;
  yearOverviewSubtitle: string;
  monthAppointmentCount: string;
  noAppointmentsInYear: string;

  // Appointment Detail Modal
  detailTitle: string;
  patientLabel: string;
  dateLabel: string;
  timeLabel: string;
  hospitalLabel: string;
  departmentLabel: string;
  phoneLabel: string;
  statusLabel: string;
  slipPhotoLabel: string;
  loadingSlipPhoto: string;
  noSlipPhoto: string;
  openFullImage: string;
  closeFullImage: string;
  confirmDeleteApptPrompt: string;
  deleteApptBtn: string;
  deleting: string;
  closeBtn: string;

  // Translation Controls
  translateToTargetBtn: string;
  translatingBtn: string;
  showingTranslationBanner: string;
  viewOriginalBtn: string;
  viewTranslationBtn: string;
  translationCachedHint: string;
  translationErrorToast: string;
  phoneticNameHint: string;

  // Appointment Form & AI Scan Modal
  formTitleCreate: string;
  formTitleEdit: string;
  formTitleImport: string;
  scanPromptTitle: string;
  scanPromptDesc: string;
  takePhotoBtn: string;
  chooseGalleryBtn: string;
  manualEntryBtn: string;
  scanAgainBtn: string;
  scanningTitle: string;
  scanningDesc: string;
  scanSuccessBanner: string;
  scanMatchedExistingBanner: string;
  scanMatchedAiBanner: string;
  scanWillAddAliasNotice: string;
  scanAutoCreatePatientBanner: string;
  newPatientFullNameLabel: string;
  newPatientFullNamePlaceholder: string;
  newPatientNicknameLabel: string;
  newPatientNicknamePlaceholder: string;
  selectPatientLabel: string;
  selectPatientPlaceholder: string;
  createNewPatientOption: string;
  hospitalPlaceholder: string;
  hospitalHistoryHint: string;
  hnPlaceholder: string;
  hnAutoFilledHint: string;
  departmentPlaceholder: string;
  clinicLocationPlaceholder: string;
  phonePlaceholder: string;
  doctorPlaceholder: string;
  instructionsPlaceholder: string;
  notesPlaceholder: string;
  companionsSelectLabel: string;
  slipAttachmentLabel: string;
  attachSlipBtn: string;
  replaceSlipBtn: string;
  removeSlipBtn: string;
  saveAppointmentBtn: string;
  savingBtn: string;
  requiredFieldNotice: string;

  // Patient Manager Modal ("ดูแลผู้ป่วย")
  managerTitle: string;
  managerSubtitle: string;
  tabMyPatients: string;
  tabJoinCode: string;
  tabAddManual: string;
  appLanguageSettingTitle: string;
  appLanguageSettingDesc: string;
  yourNicknameLabel: string;
  nicknamePlaceholder: string;
  saveNicknameBtn: string;
  primaryNameLabel: string;
  editProfileBtn: string;
  saveProfileBtn: string;
  altNamesTitle: string;
  altNamesDesc: string;
  altNamesPlaceholder: string;
  addAltNameBtn: string;
  altNamesEmpty: string;
  altNamesLimitReached: string;
  shareCodeLabel: string;
  copyShareCodeBtn: string;
  copiedShareCodeToast: string;
  hospitalsHistoryTitle: string;
  hospitalsHistoryEmpty: string;
  addHospitalBtn: string;
  hospitalNameInputPlaceholder: string;
  hnInputPlaceholder: string;
  membersTitle: string;
  viewMembersBtn: string;
  hideMembersBtn: string;
  removeFromMyScreenBtn: string;
  removeFromMyScreenConfirm: string;
  permanentDeleteBtn: string;
  permanentDeleteWarning: string;
  permanentDeleteConfirmBtn: string;
  joinCodeTitle: string;
  joinCodeDesc: string;
  joinCodeInputLabel: string;
  joinCodeInputPlaceholder: string;
  joinNicknameLabel: string;
  joinSubmitBtn: string;
  joiningBtn: string;
  createManualTitle: string;
  createManualDesc: string;
  createManualSubmitBtn: string;
  creatingBtn: string;
  patientNotesLabel: string;
  patientNotesPlaceholder: string;

  // Calendar Sync Modal
  calSyncTitle: string;
  calSyncSubtitle: string;
  calSyncRemindersTitle: string;
  calSyncReminder1d: string;
  calSyncReminder3h: string;
  calSyncReminder1h: string;
  calSyncCountInfo: string;
  calSyncGoogleBtn: string;
  calSyncingBtn: string;
  calSyncIcsTitle: string;
  calSyncIcsDesc: string;
  calSyncIcsBtn: string;
  calSyncNoUpcoming: string;

  // Hospital Convenience & Travel
  navigateBtn: string;
  checkTravelBtn: string;
  checkingTravelBtn: string;
  travelApproxPrefix: string;
  travelMinUnit: string;
  travelHourUnit: string;
  travelKmUnit: string;
  travelErrorPermission: string;
  travelErrorNotFound: string;
  travelErrorUnavailable: string;
  retryBtn: string;
  callGrabBtn: string;
  callBoltBtn: string;
  callHospitalBtn: string;
  copiedHospitalToast: string;
  travelDirectionsHint: string;

  // Generic Toasts & Errors
  savedToast: string;
  deletedToast: string;
  updatedToast: string;
  statusUpdatedToast: string;
  errorGeneric: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  th: {
    appName: 'สมุดนัดหมอ',
    appSubtitle: 'ผู้ช่วยจัดการใบนัดแพทย์และดูแลผู้ป่วยร่วมกัน',
    loadingApp: 'กำลังเปิดสมุดนัดหมอ...',
    loadingPatients: 'กำลังโหลดข้อมูลผู้ป่วยและนัดหมาย...',
    signOut: 'ออกจากระบบ',
    managePatients: 'ดูแลผู้ป่วย',
    syncCalendar: 'ซิงก์ปฏิทิน',
    importSlip: 'สแกนใบนัด/ใบยา',
    addOrScan: 'เพิ่มนัด/สแกน AI',
    languageLabel: 'ภาษา',
    selectLanguage: 'เลือกภาษาการใช้งาน',

    loginTitle: 'สมุดนัดหมอ',
    loginSubtitle: 'จัดการใบนัดโรงพยาบาล แชร์ตารางดูแลผู้ป่วยในครอบครัว และสแกนใบนัดด้วย AI รองรับหลายภาษา',
    loginButton: 'เข้าสู่ระบบด้วย Google',
    loginSigningIn: 'กำลังเข้าสู่ระบบ...',
    loginNotice: 'ข้อมูลของคุณปลอดภัย แยกสิทธิ์เจ้าของโปรไฟล์และสมาชิกที่เข้าร่วมด้วยรหัสแชร์อย่างชัดเจน',
    loginFeature1Title: 'สแกนใบนัดด้วย AI ทุกภาษา',
    loginFeature1Desc: 'ถ่ายรูปหรือเลือกรูปใบนัดจากมือถือ ระบบอ่านข้อมูลและจับคู่โปรไฟล์ผู้ป่วยอัตโนมัติ',
    loginFeature2Title: 'แชร์ตารางนัดในครอบครัว',
    loginFeature2Desc: 'ส่งรหัสแชร์ให้ญาติช่วยดูและอัปเดตนัดได้ พร้อมตั้งชื่อเรียกส่วนตัวของแต่ละคน',
    loginFeature3Title: 'รองรับหลายโรงพยาบาล & HN',
    loginFeature3Desc: 'บันทึกเลข HN แยกตามโรงพยาบาล พร้อมเช็กเวลาเดินทางและปุ่มเรียก Grab / Bolt',
    loginFeature4Title: 'แปลใบนัดและทับศัพท์ชื่อด้วย AI',
    loginFeature4Desc: 'ใช้งานได้ 6 ภาษา แปลรายละเอียดนัดและทับศัพท์ชื่อแพทย์/ผู้ป่วย พร้อมสลับดูภาษาต้นฉบับได้ทันที',

    welcomeTitle: 'เริ่มต้นใช้งานสมุดนัดหมอ',
    welcomeDesc: 'ถ่ายรูปใบนัดแพทย์เพื่อสร้างโปรไฟล์และเพิ่มนัดอัตโนมัติ หรือกรอกรหัสแชร์จากคนในครอบครัว',
    startImportSlip: 'สแกนใบนัด / ใบยาด้วย AI',
    joinByCodeBtn: 'เข้าร่วมด้วยรหัสแชร์',
    createProfileManually: 'สร้างโปรไฟล์ผู้ป่วยเอง',

    allPatients: 'ผู้ป่วยทั้งหมด',
    patientCountSuffix: 'คน',
    appointmentsShort: 'นัด',
    ownerBadge: 'เจ้าของโปรไฟล์',
    sharedBadge: 'เข้าร่วมด้วยรหัส',

    statusPending: 'รอนัด',
    statusCompleted: 'ไปแล้ว',
    statusPostponed: 'เลื่อนนัด',
    statusAll: 'ทุกสถานะ',

    nextUpcomingLabel: 'นัดหมายถัดไปที่ใกล้ที่สุด',
    noUpcomingTitle: 'ยังไม่มีนัดหมายที่กำลังจะมาถึง',
    noUpcomingDesc: 'กดปุ่ม "สแกนใบนัด/ใบยา" เพื่อถ่ายรูปใบนัดให้ AI บันทึกให้ทันที',
    timeSuffix: 'น.',
    hnLabel: 'HN',
    clinicLocationLabel: 'จุดตรวจ/ตึก',
    doctorLabel: 'แพทย์',
    companionLabel: 'ผู้ดูแล',
    noCompanionYet: 'ยังไม่ระบุผู้ดูแล',
    preparationLabel: 'การเตรียมตัว',
    notesLabel: 'บันทึกเพิ่มเติม',
    viewDetails: 'ดูรายละเอียด',
    copySummary: 'คัดลอกส่ง LINE',
    copiedSummaryToast: 'คัดลอกสรุปนัดหมายแล้ว พร้อมวางส่งใน LINE',
    copyFailedToast: 'ไม่สามารถคัดลอกข้อความได้',

    searchPlaceholder: 'ค้นหาโรงพยาบาล แผนก แพทย์ HN หรือบันทึก...',
    clearSearch: 'ล้างคำค้น',
    filterCompanionAll: 'ผู้ดูแล: ทั้งหมด',
    filterHospitalAll: 'ทุกโรงพยาบาล',
    viewList: 'รายการ',
    viewMonth: 'ปฏิทินเดือน',
    viewYear: 'ภาพรวมปี',
    totalAppointmentsLabel: 'นัดทั้งหมด',
    upcomingCountLabel: 'รอนัด',
    completedCountLabel: 'ไปแล้ว',
    filteredEmptyTitle: 'ไม่พบนัดหมายที่ตรงกับเงื่อนไข',
    filteredEmptyDesc: 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะ/โรงพยาบาล',
    resetFilters: 'ล้างตัวกรองทั้งหมด',

    upcomingSectionTitle: 'นัดหมายที่กำลังจะมาถึง',
    pastSectionTitle: 'ประวัตินัดหมายที่ผ่านมา',
    hasSlipBadge: 'มีรูปใบนัด',
    editBtn: 'แก้ไข',
    deleteBtn: 'ลบ',
    confirmDeleteBtn: 'ยืนยันการลบ',
    cancelBtn: 'ยกเลิก',

    todayBtn: 'วันนี้',
    prevMonth: 'เดือนก่อน',
    nextMonth: 'เดือนถัดไป',
    prevYear: 'ปีก่อน',
    nextYear: 'ปีถัดไป',
    appointmentsOnDate: 'นัดหมายในวันที่เลือก',
    noAppointmentsOnDate: 'ไม่มีนัดหมายในวันนี้',
    addAppointmentOnDate: 'เพิ่มนัดในวันนี้',
    yearOverviewSubtitle: 'ภาพรวมนัดหมายตลอดทั้งปี กดที่เดือนเพื่อดูรายละเอียด',
    monthAppointmentCount: 'นัด',
    noAppointmentsInYear: 'ไม่มีนัดในปีนี้',

    detailTitle: 'รายละเอียดนัดหมาย',
    patientLabel: 'ผู้ป่วย',
    dateLabel: 'วันที่นัด',
    timeLabel: 'เวลานัด',
    hospitalLabel: 'โรงพยาบาล / คลินิก',
    departmentLabel: 'แผนก / คลินิก',
    phoneLabel: 'เบอร์โทรติดต่อ / เลื่อนนัด',
    statusLabel: 'สถานะนัดหมาย',
    slipPhotoLabel: 'รูปถ่ายใบนัดต้นฉบับ',
    loadingSlipPhoto: 'กำลังโหลดรูปใบนัด...',
    noSlipPhoto: 'ยังไม่ได้แนบรูปใบนัด',
    openFullImage: 'ขยายดูรูปใหญ่',
    closeFullImage: 'ปิดรูปขยาย',
    confirmDeleteApptPrompt: 'ต้องการลบนัดหมายนี้ใช่หรือไม่? การลบไม่สามารถกู้คืนได้',
    deleteApptBtn: 'ลบนัดหมายนี้',
    deleting: 'กำลังลบ...',
    closeBtn: 'ปิด',

    translateToTargetBtn: 'แปลเป็นภาษาไทย',
    translatingBtn: 'กำลังแปลด้วย AI...',
    showingTranslationBanner: 'กำลังแสดงคำแปลภาษาไทย (ทับศัพท์ชื่อบุคคล)',
    viewOriginalBtn: 'ดูภาษาต้นฉบับ',
    viewTranslationBtn: 'ดูคำแปลภาษาไทย',
    translationCachedHint: 'แสดงจากคำแปลที่บันทึกไว้',
    translationErrorToast: 'ไม่สามารถแปลรายละเอียดนัดหมายได้ในขณะนี้ กรุณาลองใหม่',
    phoneticNameHint: 'ทับศัพท์',

    formTitleCreate: 'เพิ่มนัดหมายใหม่',
    formTitleEdit: 'แก้ไขนัดหมาย',
    formTitleImport: 'สแกนใบนัด / ใบยาด้วย AI',
    scanPromptTitle: 'ถ่ายรูปหรือเลือกรูปใบนัดแพทย์',
    scanPromptDesc: 'AI รองรับใบนัดทุกภาษา อ่านวันที่ โรงพยาบาล แผนก เลข HN และจับคู่โปรไฟล์ผู้ป่วยเดิมให้อัตโนมัติ',
    takePhotoBtn: 'ถ่ายรูปใบนัด',
    chooseGalleryBtn: 'เลือกรูปจากแกลเลอรี',
    manualEntryBtn: 'กรอกข้อมูลด้วยตัวเอง',
    scanAgainBtn: 'สแกนรูปใบนัดใหม่',
    scanningTitle: 'AI กำลังอ่านข้อมูลจากใบนัด...',
    scanningDesc: 'กำลังตรวจสอบวันที่ โรงพยาบาล เลข HN และจับคู่รายชื่อผู้ป่วยข้ามภาษา',
    scanSuccessBanner: 'อ่านข้อมูลจากใบนัดเรียบร้อย กรุณาตรวจสอบความถูกต้องก่อนบันทึก',
    scanMatchedExistingBanner: 'จับคู่กับโปรไฟล์ผู้ป่วยเดิมอัตโนมัติแล้ว',
    scanMatchedAiBanner: 'AI ตรวจพบว่าเป็นผู้ป่วยคนเดียวกันข้ามภาษา จึงจับคู่ให้โดยไม่สร้างโปรไฟล์ซ้ำ',
    scanWillAddAliasNotice: 'จะเพิ่มชื่อภาษาใหม่นี้เก็บไว้ใน "ชื่อในภาษาอื่นๆ" ของผู้ป่วยให้อัตโนมัติเมื่อบันทึก',
    scanAutoCreatePatientBanner: 'ไม่พบผู้ป่วยนี้ในระบบ จะสร้างโปรไฟล์ผู้ป่วยใหม่อัตโนมัติเมื่อบันทึกนัดหมาย',
    newPatientFullNameLabel: 'ชื่อ-นามสกุลผู้ป่วย (ตามใบนัด)',
    newPatientFullNamePlaceholder: 'เช่น นายสมชาย ใจดี หรือ SOMCHAI JAIDEE',
    newPatientNicknameLabel: 'ชื่อเรียกส่วนตัวของคุณ (ไม่บังคับ)',
    newPatientNicknamePlaceholder: 'เช่น พ่อ, แม่, คุณตา',
    selectPatientLabel: 'ผู้ป่วย',
    selectPatientPlaceholder: '-- เลือกผู้ป่วย --',
    createNewPatientOption: '+ สร้างโปรไฟล์ผู้ป่วยใหม่',
    hospitalPlaceholder: 'เช่น โรงพยาบาลศิริราช, บำรุงราษฎร์, Tokyo Medical Center',
    hospitalHistoryHint: 'เลือกจากโรงพยาบาลที่เคยไป หรือพิมพ์ชื่อโรงพยาบาลใหม่ได้เลย',
    hnPlaceholder: 'เลข HN ของโรงพยาบาลนี้ (ถ้ามี)',
    hnAutoFilledHint: 'ดึงเลข HN เดิมของโรงพยาบาลนี้ให้อัตโนมัติแล้ว',
    departmentPlaceholder: 'เช่น อายุรกรรมหัวใจ, จักษุ, กระดูกและข้อ',
    clinicLocationPlaceholder: 'เช่น อาคารผู้ป่วยนอก ชั้น 3 ห้อง 302',
    phonePlaceholder: 'เช่น 02-419-7000 ต่อ 1234',
    doctorPlaceholder: 'เช่น นพ.สมศักดิ์ รักษาดี',
    instructionsPlaceholder: 'เช่น งดน้ำและอาหารหลังเที่ยงคืน เจาะเลือดก่อนพบแพทย์ 1 ชั่วโมง',
    notesPlaceholder: 'บันทึกช่วยจำเพิ่มเติมสำหรับครอบครัว',
    companionsSelectLabel: 'ผู้ดูแล (เลือกได้หลายคน)',
    slipAttachmentLabel: 'รูปถ่ายใบนัด',
    attachSlipBtn: 'แนบรูปใบนัด',
    replaceSlipBtn: 'เปลี่ยนรูปใบนัด',
    removeSlipBtn: 'ลบรูปออก',
    saveAppointmentBtn: 'บันทึกนัดหมาย',
    savingBtn: 'กำลังบันทึก...',
    requiredFieldNotice: 'กรุณากรอกข้อมูลในช่องที่มีเครื่องหมาย * ให้ครบถ้วน',

    managerTitle: 'ผู้ป่วย & แชร์',
    managerSubtitle: 'จัดการโปรไฟล์ผู้ป่วย ชื่อในภาษาอื่นๆ ประวัติโรงพยาบาล/HN รหัสแชร์ และภาษาแอป',
    tabMyPatients: 'รายชื่อผู้ป่วย',
    tabJoinCode: 'เข้าร่วมด้วยรหัส',
    tabAddManual: 'สร้างโปรไฟล์เอง',
    appLanguageSettingTitle: 'ภาษาการใช้งานในแอป',
    appLanguageSettingDesc: 'เปลี่ยนภาษาของเมนู ปุ่ม และปฏิทิน (จำค่าแยกตามอุปกรณ์ของคุณ)',
    yourNicknameLabel: 'ชื่อเรียกส่วนตัว (เห็นเฉพาะบัญชีคุณ)',
    nicknamePlaceholder: 'เช่น พ่อ, คุณแม่, ป๊า',
    saveNicknameBtn: 'บันทึกชื่อเรียก',
    primaryNameLabel: 'ชื่อ-นามสกุลหลัก',
    editProfileBtn: 'แก้ไขข้อมูลหลัก',
    saveProfileBtn: 'บันทึกการแก้ไข',
    altNamesTitle: 'ชื่อในภาษาอื่นๆ (Alternative Names / Aliases)',
    altNamesDesc: 'เพิ่มชื่อในพาสปอร์ตหรือภาษาต่างประเทศ เพื่อป้องกันการสร้างโปรไฟล์ซ้ำเมื่อสแกนใบนัดคนละภาษา',
    altNamesPlaceholder: 'เช่น SOMCHAI JAIDEE, ソムチャイ, 颂猜',
    addAltNameBtn: 'เพิ่มชื่อ',
    altNamesEmpty: 'ยังไม่มีชื่อในภาษาอื่น',
    altNamesLimitReached: 'เพิ่มได้สูงสุด 10 ชื่อต่อโปรไฟล์',
    shareCodeLabel: 'รหัสแชร์ให้ครอบครัว',
    copyShareCodeBtn: 'คัดลอกรหัส',
    copiedShareCodeToast: 'คัดลอกรหัสแชร์แล้ว',
    hospitalsHistoryTitle: 'ประวัติโรงพยาบาล & เลข HN',
    hospitalsHistoryEmpty: 'ยังไม่มีประวัติโรงพยาบาล (จะเพิ่มให้อัตโนมัติเมื่อบันทึกนัดหมาย)',
    addHospitalBtn: 'เพิ่ม รพ./HN',
    hospitalNameInputPlaceholder: 'ชื่อโรงพยาบาล / คลินิก',
    hnInputPlaceholder: 'เลข HN (ถ้ามี)',
    membersTitle: 'สมาชิกที่ดูแลร่วมกัน',
    viewMembersBtn: 'ดูสมาชิก',
    hideMembersBtn: 'ซ่อนสมาชิก',
    removeFromMyScreenBtn: 'นำออกจากหน้าจอของฉัน',
    removeFromMyScreenConfirm: 'นำโปรไฟล์นี้ออกจากบัญชีของคุณ? (ข้อมูลกลางของเจ้าของจะไม่ถูกลบ)',
    permanentDeleteBtn: 'ลบโปรไฟล์ถาวร',
    permanentDeleteWarning: 'การลบถาวรจะลบนัดหมาย รูปใบนัด และรหัสแชร์ทั้งหมดของผู้ป่วยนี้ และไม่สามารถกู้คืนได้',
    permanentDeleteConfirmBtn: 'ยืนยันลบถาวร',
    joinCodeTitle: 'เข้าร่วมดูแลผู้ป่วยด้วยรหัสแชร์',
    joinCodeDesc: 'กรอกรหัส 6–12 ตัวอักษรที่ได้รับจากเจ้าของโปรไฟล์ เพื่อดูและช่วยจัดการนัดหมายร่วมกัน',
    joinCodeInputLabel: 'รหัสแชร์',
    joinCodeInputPlaceholder: 'เช่น A1B2C3D4',
    joinNicknameLabel: 'ชื่อเรียกส่วนตัวของคุณ (ไม่บังคับ)',
    joinSubmitBtn: 'เข้าร่วมดูแลผู้ป่วย',
    joiningBtn: 'กำลังตรวจสอบรหัส...',
    createManualTitle: 'สร้างโปรไฟล์ผู้ป่วยใหม่',
    createManualDesc: 'สร้างโปรไฟล์ด้วยตัวเองโดยไม่ต้องสแกนใบนัด',
    createManualSubmitBtn: 'สร้างโปรไฟล์ผู้ป่วย',
    creatingBtn: 'กำลังสร้างโปรไฟล์...',
    patientNotesLabel: 'บันทึกประจำตัวผู้ป่วย (ไม่บังคับ)',
    patientNotesPlaceholder: 'เช่น โรคประจำตัว ประวัติแพ้ยา สิทธิการรักษา',

    calSyncTitle: 'ซิงก์นัดหมายลงปฏิทิน',
    calSyncSubtitle: 'ส่งนัดหมายที่กำลังจะมาถึงทั้งหมดลง Google Calendar พร้อมตั้งเวลาแจ้งเตือนอัตโนมัติ',
    calSyncRemindersTitle: 'เลือกเวลาแจ้งเตือนล่วงหน้า',
    calSyncReminder1d: 'ก่อนวันนัด 1 วัน (24 ชั่วโมง)',
    calSyncReminder3h: 'ก่อนเวลานัด 3 ชั่วโมง',
    calSyncReminder1h: 'ก่อนเวลานัด 1 ชั่วโมง',
    calSyncCountInfo: 'นัดหมายที่พร้อมซิงก์',
    calSyncGoogleBtn: 'ซิงก์ลง Google Calendar',
    calSyncingBtn: 'กำลังซิงก์ลง Google Calendar...',
    calSyncIcsTitle: 'ทางเลือกสำรอง: ดาวน์โหลดไฟล์ปฏิทิน (.ics)',
    calSyncIcsDesc: 'ใช้เปิดนำเข้าได้ทั้ง Apple Calendar, Outlook หรือแอปปฏิทินบนมือถือ พร้อมการแจ้งเตือนครบชุด',
    calSyncIcsBtn: 'ดาวน์โหลดไฟล์ .ics',
    calSyncNoUpcoming: 'ยังไม่มีนัดหมายสถานะ "รอนัด" สำหรับซิงก์ลงปฏิทิน',

    navigateBtn: 'นำทาง',
    checkTravelBtn: 'เช็กเวลาเดินทาง',
    checkingTravelBtn: 'กำลังคำนวณ...',
    travelApproxPrefix: 'เดินทางประมาณ',
    travelMinUnit: 'นาที',
    travelHourUnit: 'ชม.',
    travelKmUnit: 'กม.',
    travelErrorPermission: 'ไม่ได้รับอนุญาตเข้าถึงตำแหน่ง กรุณาเปิด GPS/Location',
    travelErrorNotFound: 'ไม่พบพิกัดโรงพยาบาลนี้ ลองกดปุ่มนำทางแทน',
    travelErrorUnavailable: 'ไม่สามารถคำนวณเวลาเดินทางได้ชั่วคราว',
    retryBtn: 'ลองใหม่',
    callGrabBtn: 'เรียก Grab',
    callBoltBtn: 'เรียก Bolt',
    callHospitalBtn: 'โทรติดต่อ/เลื่อนนัด',
    copiedHospitalToast: 'คัดลอกชื่อโรงพยาบาลแล้ว พร้อมวางในแอปเรียกรถ',
    travelDirectionsHint: 'เปิดนำทางด้วย Google Maps',

    savedToast: 'บันทึกข้อมูลเรียบร้อยแล้ว',
    deletedToast: 'ลบข้อมูลเรียบร้อยแล้ว',
    updatedToast: 'อัปเดตข้อมูลเรียบร้อยแล้ว',
    statusUpdatedToast: 'อัปเดตสถานะนัดหมายแล้ว',
    errorGeneric: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
  },

  zh: {
    appName: '就医预约本',
    appSubtitle: '家庭医疗预约与跨国陪诊助手',
    loadingApp: '正在打开就医预约本...',
    loadingPatients: '正在加载患者与预约信息...',
    signOut: '退出登录',
    managePatients: '患者管理',
    syncCalendar: '同步日历',
    importSlip: '导入预约单',
    addOrScan: '添加/AI扫描',
    languageLabel: '语言',
    selectLanguage: '选择界面语言',

    loginTitle: '就医预约本',
    loginSubtitle: '轻松管理医院预约单、家庭共享陪诊日程，并支持多语言 AI 智能扫描与翻译',
    loginButton: '使用 Google 账号登录',
    loginSigningIn: '正在登录...',
    loginNotice: '数据云端安全同步，清晰区分档案创建者与通过共享码加入的家庭成员权限。',
    loginFeature1Title: 'AI 扫描多语言预约单',
    loginFeature1Desc: '拍照或从相册选择预约单，自动识别信息并智能匹配已有患者档案',
    loginFeature2Title: '家庭成员共享日程',
    loginFeature2Desc: '发送共享码即可协同管理预约，每人可设置专属称呼',
    loginFeature3Title: '多医院与病历号 (HN) 管理',
    loginFeature3Desc: '按医院分别记录 HN，支持路程预估及一键叫车 (Grab / Bolt)',
    loginFeature4Title: 'AI 翻译与姓名音译',
    loginFeature4Desc: '支持 6 种语言，自动翻译就医详情并准确音译人名，可随时切回原文给医院查看',

    welcomeTitle: '开始使用就医预约本',
    welcomeDesc: '拍摄预约单由 AI 自动建档并添加预约，或输入家人分享的共享码加入。',
    startImportSlip: 'AI 扫描导入预约单',
    joinByCodeBtn: '使用共享码加入',
    createProfileManually: '手动创建患者档案',

    allPatients: '全部患者',
    patientCountSuffix: '人',
    appointmentsShort: '次预约',
    ownerBadge: '档案所有者',
    sharedBadge: '共享加入',

    statusPending: '待就诊',
    statusCompleted: '已完成',
    statusPostponed: '已改期',
    statusAll: '全部状态',

    nextUpcomingLabel: '最近一次预约',
    noUpcomingTitle: '暂无即将到来的预约',
    noUpcomingDesc: '点击“导入预约单”拍照，让 AI 自动录入预约详情',
    timeSuffix: '',
    hnLabel: '病历号 HN',
    clinicLocationLabel: '楼栋/诊室',
    doctorLabel: '医生',
    companionLabel: '照护人',
    noCompanionYet: '尚未指定照护人',
    preparationLabel: '就诊前准备',
    notesLabel: '备注',
    viewDetails: '查看详情',
    copySummary: '复制发送',
    copiedSummaryToast: '已复制预约摘要，可直接粘贴发送给家人',
    copyFailedToast: '复制失败',

    searchPlaceholder: '搜索医院、科室、医生、HN 或备注...',
    clearSearch: '清除搜索',
    filterCompanionAll: '照护人：全部',
    filterHospitalAll: '全部医院',
    viewList: '列表',
    viewMonth: '月视图',
    viewYear: '年视图',
    totalAppointmentsLabel: '全部预约',
    upcomingCountLabel: '待就诊',
    completedCountLabel: '已完成',
    filteredEmptyTitle: '未找到符合条件的预约',
    filteredEmptyDesc: '请尝试清除搜索词或更改筛选条件',
    resetFilters: '重置筛选',

    upcomingSectionTitle: '即将到来的预约',
    pastSectionTitle: '历史预约记录',
    hasSlipBadge: '含预约单照片',
    editBtn: '编辑',
    deleteBtn: '删除',
    confirmDeleteBtn: '确认删除',
    cancelBtn: '取消',

    todayBtn: '今天',
    prevMonth: '上个月',
    nextMonth: '下个月',
    prevYear: '上一年',
    nextYear: '下一年',
    appointmentsOnDate: '所选日期预约',
    noAppointmentsOnDate: '当天暂无预约',
    addAppointmentOnDate: '在此日期添加预约',
    yearOverviewSubtitle: '全年预约概览，点击月份查看详情',
    monthAppointmentCount: '次',
    noAppointmentsInYear: '该年份暂无预约',

    detailTitle: '预约详情',
    patientLabel: '患者',
    dateLabel: '预约日期',
    timeLabel: '预约时间',
    hospitalLabel: '医院 / 诊所',
    departmentLabel: '科室 / 门诊',
    phoneLabel: '联系 / 改期电话',
    statusLabel: '预约状态',
    slipPhotoLabel: '预约单原图',
    loadingSlipPhoto: '正在加载预约单图片...',
    noSlipPhoto: '未上传预约单照片',
    openFullImage: '查看大图',
    closeFullImage: '关闭大图',
    confirmDeleteApptPrompt: '确定要删除这条预约记录吗？删除后无法恢复。',
    deleteApptBtn: '删除此预约',
    deleting: '正在删除...',
    closeBtn: '关闭',

    translateToTargetBtn: '翻译为简体中文',
    translatingBtn: 'AI 正在翻译...',
    showingTranslationBanner: '当前显示简体中文译文（人名采用音译）',
    viewOriginalBtn: '查看原文',
    viewTranslationBtn: '查看中文译文',
    translationCachedHint: '已使用缓存译文',
    translationErrorToast: '暂时无法翻译预约内容，请稍后重试',
    phoneticNameHint: '音译',

    formTitleCreate: '添加新预约',
    formTitleEdit: '编辑预约',
    formTitleImport: 'AI 导入预约单',
    scanPromptTitle: '拍摄或选择医院预约单',
    scanPromptDesc: 'AI 支持多国语言预约单，自动提取日期、医院、科室、HN 并跨语言匹配已有患者',
    takePhotoBtn: '拍照扫描',
    chooseGalleryBtn: '从相册选择',
    manualEntryBtn: '手动填写',
    scanAgainBtn: '重新扫描预约单',
    scanningTitle: 'AI 正在识别预约单内容...',
    scanningDesc: '正在提取就诊时间、医院、HN 并匹配患者多语言姓名',
    scanSuccessBanner: '预约单识别完成，请核对信息后保存',
    scanMatchedExistingBanner: '已自动匹配到现有患者档案',
    scanMatchedAiBanner: 'AI 识别为同一患者的跨语言姓名，已自动关联避免重复建档',
    scanWillAddAliasNotice: '保存后将自动把此语言姓名添加到患者的“其他语言姓名”中',
    scanAutoCreatePatientBanner: '未找到已有档案，保存预约时将自动创建新患者档案',
    newPatientFullNameLabel: '患者姓名（按预约单）',
    newPatientFullNamePlaceholder: '例如：张三 或 ZHANG SAN',
    newPatientNicknameLabel: '您的个人称呼（选填）',
    newPatientNicknamePlaceholder: '例如：爸爸、妈妈、外公',
    selectPatientLabel: '选择患者',
    selectPatientPlaceholder: '-- 请选择患者 --',
    createNewPatientOption: '+ 新建患者档案',
    hospitalPlaceholder: '例如：曼谷医院、协和医院、东京医疗中心',
    hospitalHistoryHint: '可选择历史就诊医院或直接输入新医院名称',
    hnPlaceholder: '该医院的病历号 HN（选填）',
    hnAutoFilledHint: '已自动填入该医院保存的 HN',
    departmentPlaceholder: '例如：心内科、眼科、骨科',
    clinicLocationPlaceholder: '例如：门诊楼 3 层 302 室',
    phonePlaceholder: '例如：02-419-7000 转 1234',
    doctorPlaceholder: '例如：王医生 / Dr. Somsak',
    instructionsPlaceholder: '例如：午夜后禁食禁水，提前 1 小时抽血',
    notesPlaceholder: '给家人的补充提醒',
    companionsSelectLabel: '照护人（可多选）',
    slipAttachmentLabel: '预约单照片',
    attachSlipBtn: '上传照片',
    replaceSlipBtn: '更换照片',
    removeSlipBtn: '移除照片',
    saveAppointmentBtn: '保存预约',
    savingBtn: '正在保存...',
    requiredFieldNotice: '请完整填写带 * 的必填项',

    managerTitle: '患者管理与设置',
    managerSubtitle: '管理患者档案、多语言别名、医院与 HN 记录、共享码及界面语言',
    tabMyPatients: '患者列表',
    tabJoinCode: '输入共享码',
    tabAddManual: '新建档案',
    appLanguageSettingTitle: '应用界面语言',
    appLanguageSettingDesc: '切换菜单、按钮和日历显示语言（仅保存在当前设备）',
    yourNicknameLabel: '个人称呼（仅自己可见）',
    nicknamePlaceholder: '例如：爸爸、妈妈',
    saveNicknameBtn: '保存称呼',
    primaryNameLabel: '主要姓名',
    editProfileBtn: '编辑基本资料',
    saveProfileBtn: '保存修改',
    altNamesTitle: '其他语言姓名 / 别名 (Alternative Names)',
    altNamesDesc: '添加护照英文名或其他语言姓名，避免扫描不同语言预约单时重复建档',
    altNamesPlaceholder: '例如：SOMCHAI JAIDEE、ソムチャイ',
    addAltNameBtn: '添加别名',
    altNamesEmpty: '暂无其他语言姓名',
    altNamesLimitReached: '每位患者最多可添加 10 个别名',
    shareCodeLabel: '家庭共享码',
    copyShareCodeBtn: '复制共享码',
    copiedShareCodeToast: '已复制共享码',
    hospitalsHistoryTitle: '就诊医院与 HN 记录',
    hospitalsHistoryEmpty: '暂无医院记录（保存预约后将自动记录）',
    addHospitalBtn: '添加医院/HN',
    hospitalNameInputPlaceholder: '医院或诊所名称',
    hnInputPlaceholder: '病历号 HN（选填）',
    membersTitle: '共享成员',
    viewMembersBtn: '查看成员',
    hideMembersBtn: '收起成员',
    removeFromMyScreenBtn: '从我的列表中移除',
    removeFromMyScreenConfirm: '仅从您的账号移除此患者？（不会删除所有者的云端数据）',
    permanentDeleteBtn: '永久删除档案',
    permanentDeleteWarning: '永久删除将清除该患者的所有预约、照片和共享码，且无法恢复。',
    permanentDeleteConfirmBtn: '确认永久删除',
    joinCodeTitle: '通过共享码加入患者护理',
    joinCodeDesc: '输入档案所有者提供的 6–12 位共享码，即可共同查看与管理预约',
    joinCodeInputLabel: '共享码',
    joinCodeInputPlaceholder: '例如：A1B2C3D4',
    joinNicknameLabel: '您的个人称呼（选填）',
    joinSubmitBtn: '立即加入',
    joiningBtn: '正在验证共享码...',
    createManualTitle: '手动创建患者档案',
    createManualDesc: '无需扫描预约单即可先建立患者档案',
    createManualSubmitBtn: '创建患者档案',
    creatingBtn: '正在创建...',
    patientNotesLabel: '患者备注（选填）',
    patientNotesPlaceholder: '例如：既往病史、药物过敏、医保信息',

    calSyncTitle: '同步预约到日历',
    calSyncSubtitle: '将所有待就诊预约同步至 Google Calendar 并自动设置提前提醒',
    calSyncRemindersTitle: '选择提前提醒时间',
    calSyncReminder1d: '就诊前 1 天（24 小时）',
    calSyncReminder3h: '就诊前 3 小时',
    calSyncReminder1h: '就诊前 1 小时',
    calSyncCountInfo: '待同步预约数量',
    calSyncGoogleBtn: '同步到 Google Calendar',
    calSyncingBtn: '正在同步至 Google Calendar...',
    calSyncIcsTitle: '备用方案：下载日历文件 (.ics)',
    calSyncIcsDesc: '支持导入 Apple 日历、Outlook 或手机自带日历，包含全部提醒',
    calSyncIcsBtn: '下载 .ics 文件',
    calSyncNoUpcoming: '暂无“待就诊”预约可供同步',

    navigateBtn: '导航前往',
    checkTravelBtn: '预估车程',
    checkingTravelBtn: '计算中...',
    travelApproxPrefix: '预计车程',
    travelMinUnit: '分钟',
    travelHourUnit: '小时',
    travelKmUnit: '公里',
    travelErrorPermission: '未获得定位权限，请允许浏览器访问位置信息',
    travelErrorNotFound: '未找到该医院坐标，可直接点击“导航前往”',
    travelErrorUnavailable: '暂时无法估算行程时间',
    retryBtn: '重试',
    callGrabBtn: '叫 Grab',
    callBoltBtn: '叫 Bolt',
    callHospitalBtn: '致电医院/改期',
    copiedHospitalToast: '已复制医院名称，可直接粘贴到打车软件',
    travelDirectionsHint: '在 Google Maps 中打开路线导航',

    savedToast: '保存成功',
    deletedToast: '删除成功',
    updatedToast: '更新成功',
    statusUpdatedToast: '预约状态已更新',
    errorGeneric: '发生错误，请重试',
  },

  en: {
    appName: 'MedicalBook',
    appSubtitle: 'Family hospital appointments & international patient care',
    loadingApp: 'Opening MedicalBook...',
    loadingPatients: 'Loading patients and appointments...',
    signOut: 'Sign Out',
    managePatients: 'Care & Patients',
    syncCalendar: 'Sync Calendar',
    importSlip: 'Import Slip',
    addOrScan: 'Add / AI Scan',
    languageLabel: 'Language',
    selectLanguage: 'Select App Language',

    loginTitle: 'MedicalBook',
    loginSubtitle: 'Manage hospital appointment slips, share care schedules with family, and scan or translate slips across 6 languages with AI.',
    loginButton: 'Sign in with Google',
    loginSigningIn: 'Signing in...',
    loginNotice: 'Your records stay secure with strict profile ownership and share-code permissions.',
    loginFeature1Title: 'Multilingual AI Slip Scanner',
    loginFeature1Desc: 'Snap or upload an appointment slip in any language to extract details and match existing patients automatically.',
    loginFeature2Title: 'Family Schedule Sharing',
    loginFeature2Desc: 'Invite relatives with a share code while keeping personal nicknames private to each account.',
    loginFeature3Title: 'Multi-Hospital & HN History',
    loginFeature3Desc: 'Track hospital-specific HN numbers, estimate travel time, and launch Grab or Bolt directly.',
    loginFeature4Title: 'AI Translation & Name Transliteration',
    loginFeature4Desc: 'Translate foreign appointment slips with phonetic person-name transliteration and one-tap original language toggle.',

    welcomeTitle: 'Welcome to MedicalBook',
    welcomeDesc: 'Scan an appointment slip to create a patient profile automatically, or join a family member using a share code.',
    startImportSlip: 'Import Slip with AI',
    joinByCodeBtn: 'Join with Share Code',
    createProfileManually: 'Create Profile Manually',

    allPatients: 'All Patients',
    patientCountSuffix: 'patients',
    appointmentsShort: 'appts',
    ownerBadge: 'Owner',
    sharedBadge: 'Shared',

    statusPending: 'Upcoming',
    statusCompleted: 'Completed',
    statusPostponed: 'Postponed',
    statusAll: 'All Statuses',

    nextUpcomingLabel: 'Next Upcoming Appointment',
    noUpcomingTitle: 'No upcoming appointments',
    noUpcomingDesc: 'Tap "Import Slip" to scan a hospital slip with AI right away.',
    timeSuffix: '',
    hnLabel: 'HN',
    clinicLocationLabel: 'Clinic / Building',
    doctorLabel: 'Doctor',
    companionLabel: 'Caregiver',
    noCompanionYet: 'No caregiver assigned',
    preparationLabel: 'Preparation',
    notesLabel: 'Notes',
    viewDetails: 'View Details',
    copySummary: 'Copy Summary',
    copiedSummaryToast: 'Appointment summary copied to clipboard',
    copyFailedToast: 'Could not copy text',

    searchPlaceholder: 'Search hospital, department, doctor, HN, or notes...',
    clearSearch: 'Clear',
    filterCompanionAll: 'Caregiver: All',
    filterHospitalAll: 'All Hospitals',
    viewList: 'List',
    viewMonth: 'Month',
    viewYear: 'Year',
    totalAppointmentsLabel: 'Total',
    upcomingCountLabel: 'Upcoming',
    completedCountLabel: 'Completed',
    filteredEmptyTitle: 'No matching appointments found',
    filteredEmptyDesc: 'Try clearing your search or adjusting the filters.',
    resetFilters: 'Reset Filters',

    upcomingSectionTitle: 'Upcoming Appointments',
    pastSectionTitle: 'Past Appointments',
    hasSlipBadge: 'Slip Photo',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    confirmDeleteBtn: 'Confirm Delete',
    cancelBtn: 'Cancel',

    todayBtn: 'Today',
    prevMonth: 'Prev Month',
    nextMonth: 'Next Month',
    prevYear: 'Prev Year',
    nextYear: 'Next Year',
    appointmentsOnDate: 'Appointments on Selected Date',
    noAppointmentsOnDate: 'No appointments on this date',
    addAppointmentOnDate: 'Add Appointment Here',
    yearOverviewSubtitle: 'Full-year appointment overview — click a month for details',
    monthAppointmentCount: 'appts',
    noAppointmentsInYear: 'No appointments in this year',

    detailTitle: 'Appointment Details',
    patientLabel: 'Patient',
    dateLabel: 'Date',
    timeLabel: 'Time',
    hospitalLabel: 'Hospital / Clinic',
    departmentLabel: 'Department / Clinic',
    phoneLabel: 'Contact / Reschedule Phone',
    statusLabel: 'Status',
    slipPhotoLabel: 'Original Appointment Slip Photo',
    loadingSlipPhoto: 'Loading slip photo...',
    noSlipPhoto: 'No slip photo attached',
    openFullImage: 'View Full Image',
    closeFullImage: 'Close Zoom',
    confirmDeleteApptPrompt: 'Delete this appointment permanently? This action cannot be undone.',
    deleteApptBtn: 'Delete Appointment',
    deleting: 'Deleting...',
    closeBtn: 'Close',

    translateToTargetBtn: 'Translate to English',
    translatingBtn: 'Translating with AI...',
    showingTranslationBanner: 'Showing English translation (phonetic names)',
    viewOriginalBtn: 'Original Language',
    viewTranslationBtn: 'Show English Translation',
    translationCachedHint: 'Loaded from saved translation',
    translationErrorToast: 'Unable to translate appointment right now. Please try again.',
    phoneticNameHint: 'Phonetic',

    formTitleCreate: 'Add Appointment',
    formTitleEdit: 'Edit Appointment',
    formTitleImport: 'Import Appointment Slip',
    scanPromptTitle: 'Take or Choose an Appointment Slip Photo',
    scanPromptDesc: 'AI reads slips in any language, extracts hospital/date/HN details, and matches existing patients automatically.',
    takePhotoBtn: 'Take Photo',
    chooseGalleryBtn: 'Choose from Gallery',
    manualEntryBtn: 'Enter Manually',
    scanAgainBtn: 'Scan Another Slip',
    scanningTitle: 'AI is reading your appointment slip...',
    scanningDesc: 'Extracting date, hospital, HN, and matching multilingual patient names',
    scanSuccessBanner: 'Slip scanned successfully — please review before saving.',
    scanMatchedExistingBanner: 'Automatically matched to existing patient profile',
    scanMatchedAiBanner: 'AI recognized this patient across languages and linked the existing profile.',
    scanWillAddAliasNotice: 'This new language name will be saved to the patient’s Alternative Names automatically.',
    scanAutoCreatePatientBanner: 'No existing match found — a new patient profile will be created on save.',
    newPatientFullNameLabel: 'Patient Full Name (from slip)',
    newPatientFullNamePlaceholder: 'e.g. SOMCHAI JAIDEE or นายสมชาย ใจดี',
    newPatientNicknameLabel: 'Your Personal Nickname (optional)',
    newPatientNicknamePlaceholder: 'e.g. Dad, Mom, Grandpa',
    selectPatientLabel: 'Patient',
    selectPatientPlaceholder: '-- Select Patient --',
    createNewPatientOption: '+ Create New Patient Profile',
    hospitalPlaceholder: 'e.g. Bumrungrad Hospital, Tokyo Medical Center',
    hospitalHistoryHint: 'Pick a previous hospital or type a new one',
    hnPlaceholder: 'Hospital Number (HN) for this hospital (optional)',
    hnAutoFilledHint: 'Auto-filled saved HN for this hospital',
    departmentPlaceholder: 'e.g. Cardiology, Ophthalmology, Orthopedics',
    clinicLocationPlaceholder: 'e.g. Building A, 3rd Floor, Room 302',
    phonePlaceholder: 'e.g. +66 2 419 7000 ext. 1234',
    doctorPlaceholder: 'e.g. Dr. Somsak Raksadee',
    instructionsPlaceholder: 'e.g. Fast after midnight, blood test 1 hour before appointment',
    notesPlaceholder: 'Additional notes for family members',
    companionsSelectLabel: 'Caregivers (multi-select)',
    slipAttachmentLabel: 'Slip Photo',
    attachSlipBtn: 'Attach Photo',
    replaceSlipBtn: 'Replace Photo',
    removeSlipBtn: 'Remove Photo',
    saveAppointmentBtn: 'Save Appointment',
    savingBtn: 'Saving...',
    requiredFieldNotice: 'Please complete all required (*) fields.',

    managerTitle: 'Patient Care & Settings',
    managerSubtitle: 'Manage patient profiles, multilingual aliases, hospital HN history, share codes, and app language.',
    tabMyPatients: 'Patients',
    tabJoinCode: 'Join by Code',
    tabAddManual: 'New Profile',
    appLanguageSettingTitle: 'App Display Language',
    appLanguageSettingDesc: 'Switch language for menus, buttons, and calendars (saved on this device).',
    yourNicknameLabel: 'Personal Nickname (only visible to you)',
    nicknamePlaceholder: 'e.g. Dad, Mom',
    saveNicknameBtn: 'Save Nickname',
    primaryNameLabel: 'Primary Full Name',
    editProfileBtn: 'Edit Details',
    saveProfileBtn: 'Save Changes',
    altNamesTitle: 'Alternative Names / Aliases (Other Languages)',
    altNamesDesc: 'Add passport or foreign-language names to prevent duplicate profiles when scanning slips in different languages.',
    altNamesPlaceholder: 'e.g. SOMCHAI JAIDEE, ソムチャイ, 颂猜',
    addAltNameBtn: 'Add Alias',
    altNamesEmpty: 'No alternative names yet',
    altNamesLimitReached: 'Maximum 10 aliases per patient',
    shareCodeLabel: 'Family Share Code',
    copyShareCodeBtn: 'Copy Code',
    copiedShareCodeToast: 'Share code copied',
    hospitalsHistoryTitle: 'Hospital & HN History',
    hospitalsHistoryEmpty: 'No hospital records yet (auto-recorded when saving appointments)',
    addHospitalBtn: 'Add Hospital/HN',
    hospitalNameInputPlaceholder: 'Hospital or clinic name',
    hnInputPlaceholder: 'HN number (optional)',
    membersTitle: 'Shared Care Members',
    viewMembersBtn: 'View Members',
    hideMembersBtn: 'Hide Members',
    removeFromMyScreenBtn: 'Remove from My Screen',
    removeFromMyScreenConfirm: 'Remove this patient from your account? (The owner’s central records stay intact.)',
    permanentDeleteBtn: 'Delete Permanently',
    permanentDeleteWarning: 'Permanent deletion removes all appointments, slip photos, and the share code for this patient and cannot be undone.',
    permanentDeleteConfirmBtn: 'Confirm Permanent Delete',
    joinCodeTitle: 'Join Patient Care via Share Code',
    joinCodeDesc: 'Enter the 6–12 character code from the profile owner to view and manage appointments together.',
    joinCodeInputLabel: 'Share Code',
    joinCodeInputPlaceholder: 'e.g. A1B2C3D4',
    joinNicknameLabel: 'Your Personal Nickname (optional)',
    joinSubmitBtn: 'Join Patient Profile',
    joiningBtn: 'Verifying code...',
    createManualTitle: 'Create Patient Profile',
    createManualDesc: 'Create a patient profile manually without scanning a slip.',
    createManualSubmitBtn: 'Create Profile',
    creatingBtn: 'Creating...',
    patientNotesLabel: 'Patient Notes (optional)',
    patientNotesPlaceholder: 'e.g. Conditions, allergies, insurance info',

    calSyncTitle: 'Sync Appointments to Calendar',
    calSyncSubtitle: 'Export all upcoming appointments to Google Calendar with automatic reminders.',
    calSyncRemindersTitle: 'Choose Reminder Alerts',
    calSyncReminder1d: '1 day before (24 hours)',
    calSyncReminder3h: '3 hours before',
    calSyncReminder1h: '1 hour before',
    calSyncCountInfo: 'Appointments ready to sync',
    calSyncGoogleBtn: 'Sync to Google Calendar',
    calSyncingBtn: 'Syncing to Google Calendar...',
    calSyncIcsTitle: 'Backup Option: Download Calendar File (.ics)',
    calSyncIcsDesc: 'Import into Apple Calendar, Outlook, or any calendar app with all reminders embedded.',
    calSyncIcsBtn: 'Download .ics File',
    calSyncNoUpcoming: 'No upcoming appointments available to sync.',

    navigateBtn: 'Directions',
    checkTravelBtn: 'Travel Time',
    checkingTravelBtn: 'Calculating...',
    travelApproxPrefix: 'Approx.',
    travelMinUnit: 'min',
    travelHourUnit: 'hr',
    travelKmUnit: 'km',
    travelErrorPermission: 'Location permission denied. Please enable GPS/Location.',
    travelErrorNotFound: 'Hospital location not found. Use Directions instead.',
    travelErrorUnavailable: 'Travel estimate temporarily unavailable.',
    retryBtn: 'Retry',
    callGrabBtn: 'Grab',
    callBoltBtn: 'Bolt',
    callHospitalBtn: 'Call Hospital',
    copiedHospitalToast: 'Hospital name copied — ready to paste in your ride app',
    travelDirectionsHint: 'Open directions in Google Maps',

    savedToast: 'Saved successfully',
    deletedToast: 'Deleted successfully',
    updatedToast: 'Updated successfully',
    statusUpdatedToast: 'Appointment status updated',
    errorGeneric: 'Something went wrong. Please try again.',
  },

  ja: {
    appName: '通院予約手帳',
    appSubtitle: '家族で共有できる多言語・通院予約管理アプリ',
    loadingApp: '通院予約手帳を開いています...',
    loadingPatients: '患者情報と予約を読み込み中...',
    signOut: 'ログアウト',
    managePatients: '患者管理',
    syncCalendar: 'カレンダー連携',
    importSlip: '予約票を取込',
    addOrScan: '予約追加/AIスキャン',
    languageLabel: '言語',
    selectLanguage: '表示言語を選択',

    loginTitle: '通院予約手帳',
    loginSubtitle: '病院の予約票をAIで自動読み取り、家族と通院スケジュールを共有。海外受診にも便利な6言語対応。',
    loginButton: 'Google でログイン',
    loginSigningIn: 'ログイン中...',
    loginNotice: 'プロフィールの所有者と共有コード参加者の権限を安全に管理します。',
    loginFeature1Title: '多言語AI予約票スキャン',
    loginFeature1Desc: '予約票を撮影・選択するだけで日付や病院名を読み取り、既存患者に自動紐付けします。',
    loginFeature2Title: '家族で通院予定を共有',
    loginFeature2Desc: '共有コードで家族を招待可能。呼び名（ニックネーム）は各自で設定できます。',
    loginFeature3Title: '複数病院と診察券番号(HN)管理',
    loginFeature3Desc: '病院ごとのHNを記録し、所要時間確認やGrab / Bolt配車にも対応します。',
    loginFeature4Title: 'AI翻訳と人名のカタカナ音訳',
    loginFeature4Desc: '予約内容を日本語へ翻訳し、医師・患者名は音訳表示。ワンタップで原文表示に戻せます。',

    welcomeTitle: '通院予約手帳をはじめましょう',
    welcomeDesc: '予約票を撮影して自動で患者登録・予約追加するか、家族の共有コードで参加できます。',
    startImportSlip: 'AIで予約票を取り込む',
    joinByCodeBtn: '共有コードで参加',
    createProfileManually: '手動で患者を作成',

    allPatients: 'すべての患者',
    patientCountSuffix: '名',
    appointmentsShort: '件',
    ownerBadge: '作成者',
    sharedBadge: '共有参加',

    statusPending: '予約中',
    statusCompleted: '受診済',
    statusPostponed: '延期',
    statusAll: 'すべて',

    nextUpcomingLabel: '次回の通院予約',
    noUpcomingTitle: '今後の予約はありません',
    noUpcomingDesc: '「予約票を取込」から写真を撮影するとAIが自動登録します。',
    timeSuffix: '',
    hnLabel: '診察券番号 (HN)',
    clinicLocationLabel: '建物・診察室',
    doctorLabel: '担当医',
    companionLabel: '介護者・付き添い',
    noCompanionYet: '担当者未定',
    preparationLabel: '受診前の準備',
    notesLabel: 'メモ',
    viewDetails: '詳細を見る',
    copySummary: '要約をコピー',
    copiedSummaryToast: '予約の要約をコピーしました',
    copyFailedToast: 'コピーできませんでした',

    searchPlaceholder: '病院名、診療科、医師名、HN、メモで検索...',
    clearSearch: 'クリア',
    filterCompanionAll: '担当者: すべて',
    filterHospitalAll: 'すべての病院',
    viewList: '一覧',
    viewMonth: '月間',
    viewYear: '年間',
    totalAppointmentsLabel: '合計',
    upcomingCountLabel: '予約中',
    completedCountLabel: '受診済',
    filteredEmptyTitle: '条件に一致する予約がありません',
    filteredEmptyDesc: '検索キーワードやフィルター条件を変更してみてください。',
    resetFilters: 'フィルターをリセット',

    upcomingSectionTitle: '今後の予約',
    pastSectionTitle: '過去の受診履歴',
    hasSlipBadge: '予約票写真あり',
    editBtn: '編集',
    deleteBtn: '削除',
    confirmDeleteBtn: '削除を確定',
    cancelBtn: 'キャンセル',

    todayBtn: '今日',
    prevMonth: '前月',
    nextMonth: '翌月',
    prevYear: '前年',
    nextYear: '翌年',
    appointmentsOnDate: '選択日の予約',
    noAppointmentsOnDate: 'この日の予約はありません',
    addAppointmentOnDate: 'この日に予約を追加',
    yearOverviewSubtitle: '年間の予約一覧（月をクリックして詳細を表示）',
    monthAppointmentCount: '件',
    noAppointmentsInYear: 'この年の予約はありません',

    detailTitle: '予約詳細',
    patientLabel: '患者',
    dateLabel: '予約日',
    timeLabel: '予約時刻',
    hospitalLabel: '病院・クリニック',
    departmentLabel: '診療科',
    phoneLabel: '連絡先・予約変更電話',
    statusLabel: 'ステータス',
    slipPhotoLabel: '予約票の原本写真',
    loadingSlipPhoto: '画像を読み込み中...',
    noSlipPhoto: '予約票の写真は添付されていません',
    openFullImage: '拡大表示',
    closeFullImage: '拡大を閉じる',
    confirmDeleteApptPrompt: 'この予約を削除しますか？削除後は元に戻せません。',
    deleteApptBtn: 'この予約を削除',
    deleting: '削除中...',
    closeBtn: '閉じる',

    translateToTargetBtn: '日本語に翻訳',
    translatingBtn: 'AI翻訳中...',
    showingTranslationBanner: '日本語訳を表示中（人名は音訳表記）',
    viewOriginalBtn: '原文を表示',
    viewTranslationBtn: '日本語訳を表示',
    translationCachedHint: '保存済みの翻訳を表示中',
    translationErrorToast: '現在翻訳できません。しばらくしてからもう一度お試しください。',
    phoneticNameHint: '音訳',

    formTitleCreate: '新規予約を追加',
    formTitleEdit: '予約を編集',
    formTitleImport: 'AIで予約票を取り込む',
    scanPromptTitle: '予約票を撮影または選択',
    scanPromptDesc: '多言語の予約票に対応。日時・病院・HNを読み取り、既存患者に自動紐付けします。',
    takePhotoBtn: 'カメラで撮影',
    chooseGalleryBtn: '写真から選択',
    manualEntryBtn: '手動で入力する',
    scanAgainBtn: '別の予約票をスキャン',
    scanningTitle: 'AIが予約票を読み取り中...',
    scanningDesc: '日付・病院・HNを抽出し、他言語の患者名と照合しています',
    scanSuccessBanner: '読み取り完了しました。内容を確認して保存してください。',
    scanMatchedExistingBanner: '既存の患者プロフィールに自動紐付けしました',
    scanMatchedAiBanner: 'AIが他言語表記の同一患者と判定し、重複作成を防ぎました',
    scanWillAddAliasNotice: '保存時にこの表記を「他言語での氏名」へ自動追加します',
    scanAutoCreatePatientBanner: '既存プロフィールが見つからないため、保存時に新規作成します',
    newPatientFullNameLabel: '患者氏名（予約票の表記）',
    newPatientFullNamePlaceholder: '例：山田 太郎 または SOMCHAI JAIDEE',
    newPatientNicknameLabel: 'あなたの呼び名（任意）',
    newPatientNicknamePlaceholder: '例：お父さん、お母さん',
    selectPatientLabel: '患者',
    selectPatientPlaceholder: '-- 患者を選択 --',
    createNewPatientOption: '+ 新しい患者プロフィールを作成',
    hospitalPlaceholder: '例：バムルンラード病院、東京医療センター',
    hospitalHistoryHint: '過去の病院から選択するか、新しい病院名を入力',
    hnPlaceholder: 'この病院の診察券番号 HN（任意）',
    hnAutoFilledHint: '登録済みのHNを自動入力しました',
    departmentPlaceholder: '例：循環器内科、眼科、整形外科',
    clinicLocationPlaceholder: '例：外来棟 3階 302番診察室',
    phonePlaceholder: '例：02-419-7000 内線1234',
    doctorPlaceholder: '例：Dr. Somsak / 佐藤医師',
    instructionsPlaceholder: '例：前夜から絶食、診察1時間前に採血',
    notesPlaceholder: '家族向けの補足メモ',
    companionsSelectLabel: '介護者・付き添い（複数選択可）',
    slipAttachmentLabel: '予約票写真',
    attachSlipBtn: '写真を添付',
    replaceSlipBtn: '写真を変更',
    removeSlipBtn: '写真を削除',
    saveAppointmentBtn: '予約を保存',
    savingBtn: '保存中...',
    requiredFieldNotice: '* の必須項目を入力してください。',

    managerTitle: '患者管理・設定',
    managerSubtitle: '患者プロフィール、他言語氏名、病院・HN履歴、共有コード、表示言語を管理します。',
    tabMyPatients: '患者一覧',
    tabJoinCode: '共有コード参加',
    tabAddManual: '新規作成',
    appLanguageSettingTitle: 'アプリの表示言語',
    appLanguageSettingDesc: 'メニューやカレンダーの表示言語を切り替えます（この端末に保存）',
    yourNicknameLabel: '個人の呼び名（自分のみ表示）',
    nicknamePlaceholder: '例：父、母',
    saveNicknameBtn: '呼び名を保存',
    primaryNameLabel: 'メイン氏名',
    editProfileBtn: '基本情報を編集',
    saveProfileBtn: '変更を保存',
    altNamesTitle: '他言語での氏名 / 別表記 (Alternative Names)',
    altNamesDesc: 'パスポート英語名や他言語の氏名を登録すると、別言語の予約票をスキャンしても重複作成を防げます。',
    altNamesPlaceholder: '例：SOMCHAI JAIDEE, ソムチャイ, 颂猜',
    addAltNameBtn: '追加',
    altNamesEmpty: '他言語の氏名は未登録です',
    altNamesLimitReached: '最大10件まで登録できます',
    shareCodeLabel: '家族共有コード',
    copyShareCodeBtn: 'コードをコピー',
    copiedShareCodeToast: '共有コードをコピーしました',
    hospitalsHistoryTitle: '受診病院・HN履歴',
    hospitalsHistoryEmpty: '履歴はありません（予約保存時に自動追加されます）',
    addHospitalBtn: '病院・HNを追加',
    hospitalNameInputPlaceholder: '病院・クリニック名',
    hnInputPlaceholder: 'HN番号（任意）',
    membersTitle: '共有メンバー',
    viewMembersBtn: 'メンバー表示',
    hideMembersBtn: '閉じる',
    removeFromMyScreenBtn: '自分の画面から削除',
    removeFromMyScreenConfirm: '自分のアカウント表示からのみ削除しますか？（元データは削除されません）',
    permanentDeleteBtn: 'プロフィールを完全削除',
    permanentDeleteWarning: '完全削除すると、この患者の全予約・写真・共有コードが消去され復元できません。',
    permanentDeleteConfirmBtn: '完全削除を実行',
    joinCodeTitle: '共有コードで患者ケアに参加',
    joinCodeDesc: '作成者から受け取った6〜12桁の共有コードを入力してください。',
    joinCodeInputLabel: '共有コード',
    joinCodeInputPlaceholder: '例：A1B2C3D4',
    joinNicknameLabel: 'あなたの呼び名（任意）',
    joinSubmitBtn: '参加する',
    joiningBtn: '確認中...',
    createManualTitle: '患者プロフィールを手動作成',
    createManualDesc: '予約票スキャンなしでプロフィールを作成します。',
    createManualSubmitBtn: 'プロフィールを作成',
    creatingBtn: '作成中...',
    patientNotesLabel: '患者メモ（任意）',
    patientNotesPlaceholder: '例：持病、アレルギー、保険情報など',

    calSyncTitle: 'カレンダーに同期',
    calSyncSubtitle: '今後の全予約をGoogleカレンダーへ登録し、自動リマインダーを設定します。',
    calSyncRemindersTitle: '事前通知タイミングを選択',
    calSyncReminder1d: '予約1日前（24時間前）',
    calSyncReminder3h: '予約3時間前',
    calSyncReminder1h: '予約1時間前',
    calSyncCountInfo: '同期対象の予約数',
    calSyncGoogleBtn: 'Googleカレンダーに同期',
    calSyncingBtn: '同期中...',
    calSyncIcsTitle: '代替方法：カレンダーファイル (.ics) をダウンロード',
    calSyncIcsDesc: 'AppleカレンダーやOutlook等に取り込めます（通知設定込み）。',
    calSyncIcsBtn: '.icsファイルをダウンロード',
    calSyncNoUpcoming: '同期できる「予約中」の予定がありません。',

    navigateBtn: 'ルート案内',
    checkTravelBtn: '所要時間を確認',
    checkingTravelBtn: '計算中...',
    travelApproxPrefix: '所要時間 約',
    travelMinUnit: '分',
    travelHourUnit: '時間',
    travelKmUnit: 'km',
    travelErrorPermission: '位置情報が許可されていません。GPS設定を確認してください。',
    travelErrorNotFound: '病院の位置を特定できませんでした。「ルート案内」をご利用ください。',
    travelErrorUnavailable: '現在所要時間を計算できません。',
    retryBtn: '再試行',
    callGrabBtn: 'Grabを呼ぶ',
    callBoltBtn: 'Boltを呼ぶ',
    callHospitalBtn: '病院へ電話',
    copiedHospitalToast: '病院名をコピーしました（配車アプリに貼り付け可能）',
    travelDirectionsHint: 'Googleマップでルートを開く',

    savedToast: '保存しました',
    deletedToast: '削除しました',
    updatedToast: '更新しました',
    statusUpdatedToast: 'ステータスを更新しました',
    errorGeneric: 'エラーが発生しました。もう一度お試しください。',
  },

  ko: {
    appName: '병원 예약 수첩',
    appSubtitle: '가족과 함께 쓰는 다국어 병원 예약 관리 도우미',
    loadingApp: '병원 예약 수첩을 여는 중...',
    loadingPatients: '환자 및 예약 정보를 불러오는 중...',
    signOut: '로그아웃',
    managePatients: '환자 관리',
    syncCalendar: '캘린더 동기화',
    importSlip: '예약증 가져오기',
    addOrScan: '예약 추가/AI 스캔',
    languageLabel: '언어',
    selectLanguage: '앱 언어 선택',

    loginTitle: '병원 예약 수첩',
    loginSubtitle: '병원 예약증을 AI로 자동 스캔하고 가족과 진료 일정을 공유하세요. 해외 진료를 위한 6개 언어를 지원합니다.',
    loginButton: 'Google 계정으로 로그인',
    loginSigningIn: '로그인 중...',
    loginNotice: '프로필 소유자와 공유 코드 참여자의 권한을 안전하게 분리해 관리합니다.',
    loginFeature1Title: '다국어 AI 예약증 스캔',
    loginFeature1Desc: '예약증 사진을 찍거나 선택하면 날짜·병원·HN을 자동 인식하고 기존 환자와 연결합니다.',
    loginFeature2Title: '가족 간 진료 일정 공유',
    loginFeature2Desc: '공유 코드로 가족을 초대하고 각자 편한 호칭(별명)을 따로 설정할 수 있습니다.',
    loginFeature3Title: '다중 병원 및 등록번호(HN) 관리',
    loginFeature3Desc: '병원별 HN을 자동 기록하며 이동 시간 확인 및 Grab / Bolt 호출을 지원합니다.',
    loginFeature4Title: 'AI 번역 및 인명 음차 표기',
    loginFeature4Desc: '해외 예약 내용을 한국어로 번역하고 의사·환자 이름은 발음대로 표기하며 원문으로 즉시 전환할 수 있습니다.',

    welcomeTitle: '병원 예약 수첩 시작하기',
    welcomeDesc: '예약증을 촬영해 자동으로 환자와 예약을 등록하거나 가족의 공유 코드로 참여하세요.',
    startImportSlip: 'AI로 예약증 가져오기',
    joinByCodeBtn: '공유 코드로 참여',
    createProfileManually: '직접 환자 등록',

    allPatients: '전체 환자',
    patientCountSuffix: '명',
    appointmentsShort: '건',
    ownerBadge: '소유자',
    sharedBadge: '공유 참여',

    statusPending: '예약 예정',
    statusCompleted: '진료 완료',
    statusPostponed: '일정 연기',
    statusAll: '전체 상태',

    nextUpcomingLabel: '가장 가까운 다음 예약',
    noUpcomingTitle: '예정된 진료 예약이 없습니다',
    noUpcomingDesc: '“예약증 가져오기”를 눌러 AI로 예약증을 바로 등록해 보세요.',
    timeSuffix: '',
    hnLabel: '등록번호(HN)',
    clinicLocationLabel: '건물/진료실',
    doctorLabel: '담당의',
    companionLabel: '보호자',
    noCompanionYet: '보호자 미지정',
    preparationLabel: '진료 전 준비사항',
    notesLabel: '메모',
    viewDetails: '상세 보기',
    copySummary: '요약 복사',
    copiedSummaryToast: '예약 요약이 복사되었습니다',
    copyFailedToast: '복사에 실패했습니다',

    searchPlaceholder: '병원, 진료과, 의사, HN 또는 메모 검색...',
    clearSearch: '지우기',
    filterCompanionAll: '보호자: 전체',
    filterHospitalAll: '전체 병원',
    viewList: '목록',
    viewMonth: '월간',
    viewYear: '연간',
    totalAppointmentsLabel: '전체 예약',
    upcomingCountLabel: '예정',
    completedCountLabel: '완료',
    filteredEmptyTitle: '조건에 맞는 예약이 없습니다',
    filteredEmptyDesc: '검색어를 지우거나 필터 조건을 변경해 보세요.',
    resetFilters: '필터 초기화',

    upcomingSectionTitle: '다가오는 예약',
    pastSectionTitle: '지난 진료 기록',
    hasSlipBadge: '예약증 사진',
    editBtn: '수정',
    deleteBtn: '삭제',
    confirmDeleteBtn: '삭제 확인',
    cancelBtn: '취소',

    todayBtn: '오늘',
    prevMonth: '이전 달',
    nextMonth: '다음 달',
    prevYear: '이전 해',
    nextYear: '다음 해',
    appointmentsOnDate: '선택한 날짜의 예약',
    noAppointmentsOnDate: '선택한 날짜에 예약이 없습니다',
    addAppointmentOnDate: '이 날짜에 예약 추가',
    yearOverviewSubtitle: '연간 예약 현황 — 월을 클릭해 자세히 보세요',
    monthAppointmentCount: '건',
    noAppointmentsInYear: '해당 연도에 예약이 없습니다',

    detailTitle: '예약 상세 정보',
    patientLabel: '환자',
    dateLabel: '예약 날짜',
    timeLabel: '예약 시간',
    hospitalLabel: '병원 / 클리닉',
    departmentLabel: '진료과',
    phoneLabel: '병원 연락처 / 예약 변경',
    statusLabel: '예약 상태',
    slipPhotoLabel: '원본 예약증 사진',
    loadingSlipPhoto: '사진을 불러오는 중...',
    noSlipPhoto: '첨부된 예약증 사진이 없습니다',
    openFullImage: '크게 보기',
    closeFullImage: '닫기',
    confirmDeleteApptPrompt: '이 예약을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.',
    deleteApptBtn: '예약 삭제',
    deleting: '삭제 중...',
    closeBtn: '닫기',

    translateToTargetBtn: '한국어로 번역',
    translatingBtn: 'AI 번역 중...',
    showingTranslationBanner: '한국어 번역 표시 중 (인명은 발음 음차 표기)',
    viewOriginalBtn: '원문 보기',
    viewTranslationBtn: '한국어 번역 보기',
    translationCachedHint: '저장된 번역 표시 중',
    translationErrorToast: '지금은 번역할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    phoneticNameHint: '음차',

    formTitleCreate: '새 예약 추가',
    formTitleEdit: '예약 수정',
    formTitleImport: 'AI 예약증 가져오기',
    scanPromptTitle: '병원 예약증 촬영 또는 선택',
    scanPromptDesc: 'AI가 모든 언어의 예약증을 읽고 날짜, 병원, HN을 추출해 기존 환자와 자동 연결합니다.',
    takePhotoBtn: '사진 촬영',
    chooseGalleryBtn: '갤러리에서 선택',
    manualEntryBtn: '직접 입력하기',
    scanAgainBtn: '다른 예약증 스캔',
    scanningTitle: 'AI가 예약증을 분석하는 중...',
    scanningDesc: '날짜, 병원, HN 추출 및 다국어 환자 이름 매칭 중',
    scanSuccessBanner: '예약증 인식이 완료되었습니다. 내용을 확인한 후 저장해 주세요.',
    scanMatchedExistingBanner: '기존 환자 프로필과 자동으로 연결되었습니다',
    scanMatchedAiBanner: 'AI가 다른 언어로 표기된 동일 환자로 인식해 중복 생성을 방지했습니다',
    scanWillAddAliasNotice: '저장 시 이 언어의 이름이 환자의 “다른 언어 이름”에 자동 추가됩니다',
    scanAutoCreatePatientBanner: '일치하는 기존 환자가 없어 저장 시 새 환자 프로필이 자동 생성됩니다',
    newPatientFullNameLabel: '환자 성명 (예약증 기준)',
    newPatientFullNamePlaceholder: '예: 홍길동 또는 SOMCHAI JAIDEE',
    newPatientNicknameLabel: '내 호칭/별명 (선택)',
    newPatientNicknamePlaceholder: '예: 아빠, 엄마, 할아버지',
    selectPatientLabel: '환자 선택',
    selectPatientPlaceholder: '-- 환자를 선택하세요 --',
    createNewPatientOption: '+ 새 환자 프로필 생성',
    hospitalPlaceholder: '예: 범룽랏 병원, 서울대병원',
    hospitalHistoryHint: '이전 방문 병원을 선택하거나 새 병원 이름을 입력하세요',
    hnPlaceholder: '해당 병원 등록번호 HN (선택)',
    hnAutoFilledHint: '저장된 병원 HN이 자동 입력되었습니다',
    departmentPlaceholder: '예: 순환기내과, 안과, 정형외과',
    clinicLocationPlaceholder: '예: 본관 3층 302호 진료실',
    phonePlaceholder: '예: 02-419-7000 내선 1234',
    doctorPlaceholder: '예: 김민수 교수 / Dr. Somsak',
    instructionsPlaceholder: '예: 자정 이후 금식, 진료 1시간 전 채혈',
    notesPlaceholder: '가족을 위한 추가 메모',
    companionsSelectLabel: '보호자 선택 (복수 선택 가능)',
    slipAttachmentLabel: '예약증 사진',
    attachSlipBtn: '사진 첨부',
    replaceSlipBtn: '사진 변경',
    removeSlipBtn: '사진 삭제',
    saveAppointmentBtn: '예약 저장',
    savingBtn: '저장 중...',
    requiredFieldNotice: '* 표시된 필수 항목을 모두 입력해 주세요.',

    managerTitle: '환자 관리 및 설정',
    managerSubtitle: '환자 프로필, 다국어 별칭, 병원/HN 기록, 공유 코드 및 앱 언어를 관리합니다.',
    tabMyPatients: '환자 목록',
    tabJoinCode: '코드로 참여',
    tabAddManual: '직접 생성',
    appLanguageSettingTitle: '앱 표시 언어',
    appLanguageSettingDesc: '메뉴, 버튼, 달력 표시 언어를 변경합니다 (현재 기기에 저장).',
    yourNicknameLabel: '개인 호칭 (내 계정에만 표시)',
    nicknamePlaceholder: '예: 아빠, 엄마',
    saveNicknameBtn: '호칭 저장',
    primaryNameLabel: '기본 성명',
    editProfileBtn: '기본 정보 수정',
    saveProfileBtn: '변경 저장',
    altNamesTitle: '다른 언어 이름 / 별칭 (Alternative Names)',
    altNamesDesc: '여권 영문명이나 외국어 이름을 추가하면 다른 언어의 예약증을 스캔해도 중복 프로필이 생성되지 않습니다.',
    altNamesPlaceholder: '예: SOMCHAI JAIDEE, ソムチャイ, 颂猜',
    addAltNameBtn: '추가',
    altNamesEmpty: '등록된 다른 언어 이름이 없습니다',
    altNamesLimitReached: '환자당 최대 10개까지 등록할 수 있습니다',
    shareCodeLabel: '가족 공유 코드',
    copyShareCodeBtn: '코드 복사',
    copiedShareCodeToast: '공유 코드가 복사되었습니다',
    hospitalsHistoryTitle: '방문 병원 및 HN 기록',
    hospitalsHistoryEmpty: '기록된 병원이 없습니다 (예약 저장 시 자동 기록)',
    addHospitalBtn: '병원/HN 추가',
    hospitalNameInputPlaceholder: '병원 또는 클리닉 이름',
    hnInputPlaceholder: 'HN 번호 (선택)',
    membersTitle: '함께 관리하는 가족',
    viewMembersBtn: '멤버 보기',
    hideMembersBtn: '숨기기',
    removeFromMyScreenBtn: '내 화면에서 제거',
    removeFromMyScreenConfirm: '내 계정 목록에서만 제거할까요? (소유자의 데이터는 삭제되지 않습니다)',
    permanentDeleteBtn: '프로필 영구 삭제',
    permanentDeleteWarning: '영구 삭제 시 해당 환자의 모든 예약, 사진, 공유 코드가 삭제되며 복구할 수 없습니다.',
    permanentDeleteConfirmBtn: '영구 삭제 확인',
    joinCodeTitle: '공유 코드로 환자 관리 참여',
    joinCodeDesc: '프로필 소유자에게 받은 6~12자리 공유 코드를 입력하세요.',
    joinCodeInputLabel: '공유 코드',
    joinCodeInputPlaceholder: '예: A1B2C3D4',
    joinNicknameLabel: '내 호칭/별명 (선택)',
    joinSubmitBtn: '참여하기',
    joiningBtn: '코드 확인 중...',
    createManualTitle: '환자 프로필 직접 생성',
    createManualDesc: '예약증 스캔 없이 환자 프로필을 먼저 만듭니다.',
    createManualSubmitBtn: '프로필 생성',
    creatingBtn: '생성 중...',
    patientNotesLabel: '환자 메모 (선택)',
    patientNotesPlaceholder: '예: 기저질환, 약물 알레르기, 보험 정보',

    calSyncTitle: '캘린더에 예약 동기화',
    calSyncSubtitle: '예정된 모든 예약을 Google 캘린더에 등록하고 자동 알림을 설정합니다.',
    calSyncRemindersTitle: '사전 알림 시간 선택',
    calSyncReminder1d: '진료 1일 전 (24시간 전)',
    calSyncReminder3h: '진료 3시간 전',
    calSyncReminder1h: '진료 1시간 전',
    calSyncCountInfo: '동기화할 예약 수',
    calSyncGoogleBtn: 'Google 캘린더에 동기화',
    calSyncingBtn: '동기화 중...',
    calSyncIcsTitle: '대체 방법: 캘린더 파일(.ics) 다운로드',
    calSyncIcsDesc: 'Apple 캘린더, Outlook 등 모든 캘린더 앱에 알림과 함께 가져올 수 있습니다.',
    calSyncIcsBtn: '.ics 파일 다운로드',
    calSyncNoUpcoming: '동기화할 예정된 예약이 없습니다.',

    navigateBtn: '길찾기',
    checkTravelBtn: '이동 시간 확인',
    checkingTravelBtn: '계산 중...',
    travelApproxPrefix: '예상 소요',
    travelMinUnit: '분',
    travelHourUnit: '시간',
    travelKmUnit: 'km',
    travelErrorPermission: '위치 권한이 거부되었습니다. GPS 설정을 허용해 주세요.',
    travelErrorNotFound: '병원 위치를 찾지 못했습니다. 길찾기 버튼을 이용해 주세요.',
    travelErrorUnavailable: '이동 시간을 일시적으로 계산할 수 없습니다.',
    retryBtn: '다시 시도',
    callGrabBtn: 'Grab 호출',
    callBoltBtn: 'Bolt 호출',
    callHospitalBtn: '병원 전화',
    copiedHospitalToast: '병원 이름이 복사되었습니다 (호출 앱에 붙여넣기 가능)',
    travelDirectionsHint: 'Google 지도에서 길찾기 열기',

    savedToast: '저장되었습니다',
    deletedToast: '삭제되었습니다',
    updatedToast: '업데이트되었습니다',
    statusUpdatedToast: '예약 상태가 변경되었습니다',
    errorGeneric: '오류가 발생했습니다. 다시 시도해 주세요.',
  },

  ru: {
    appName: 'МедКнижка',
    appSubtitle: 'Семейные записи к врачу и уход за пациентами за рубежом',
    loadingApp: 'Открываем МедКнижку...',
    loadingPatients: 'Загрузка профилей и записей...',
    signOut: 'Выйти',
    managePatients: 'Пациенты',
    syncCalendar: 'Календарь',
    importSlip: 'Импорт талона',
    addOrScan: 'Добавить / AI',
    languageLabel: 'Язык',
    selectLanguage: 'Выберите язык интерфейса',

    loginTitle: 'МедКнижка',
    loginSubtitle: 'Сканируйте талоны к врачу на любом языке с помощью ИИ, делитесь расписанием с семьёй и переводите детали приёма.',
    loginButton: 'Войти через Google',
    loginSigningIn: 'Выполняется вход...',
    loginNotice: 'Данные защищены: права владельца профиля и приглашённых членов семьи строго разделены.',
    loginFeature1Title: 'AI-сканер талонов на любом языке',
    loginFeature1Desc: 'Сфотографируйте талон — ИИ распознает дату, клинику, HN и автоматически найдёт профиль пациента.',
    loginFeature2Title: 'Семейный доступ по коду',
    loginFeature2Desc: 'Делитесь доступом с близкими и задавайте личные обращения к пациенту в своём аккаунте.',
    loginFeature3Title: 'Несколько клиник и номера HN',
    loginFeature3Desc: 'Храните HN для каждой больницы, оценивайте время в пути и вызывайте Grab / Bolt.',
    loginFeature4Title: 'AI-перевод и транслитерация имён',
    loginFeature4Desc: 'Перевод на 6 языков с фонетической транслитерацией имён и мгновенным возвратом к оригиналу.',

    welcomeTitle: 'Добро пожаловать в МедКнижку',
    welcomeDesc: 'Отсканируйте талон к врачу для автоматического создания профиля или введите семейный код доступа.',
    startImportSlip: 'Импорт талона через AI',
    joinByCodeBtn: 'Войти по коду доступа',
    createProfileManually: 'Создать профиль вручную',

    allPatients: 'Все пациенты',
    patientCountSuffix: 'пац.',
    appointmentsShort: 'зап.',
    ownerBadge: 'Владелец',
    sharedBadge: 'По коду',

    statusPending: 'Ожидается',
    statusCompleted: 'Завершён',
    statusPostponed: 'Перенесён',
    statusAll: 'Все статусы',

    nextUpcomingLabel: 'Ближайший приём',
    noUpcomingTitle: 'Предстоящих записей нет',
    noUpcomingDesc: 'Нажмите «Импорт талона», чтобы отсканировать направление с помощью ИИ.',
    timeSuffix: '',
    hnLabel: 'HN',
    clinicLocationLabel: 'Корпус / кабинет',
    doctorLabel: 'Врач',
    companionLabel: 'Опекун',
    noCompanionYet: 'Опекун не назначен',
    preparationLabel: 'Подготовка',
    notesLabel: 'Заметки',
    viewDetails: 'Подробнее',
    copySummary: 'Копировать',
    copiedSummaryToast: 'Сводка записи скопирована в буфер обмена',
    copyFailedToast: 'Не удалось скопировать текст',

    searchPlaceholder: 'Поиск клиники, отделения, врача, HN или заметок...',
    clearSearch: 'Очистить',
    filterCompanionAll: 'Опекун: все',
    filterHospitalAll: 'Все клиники',
    viewList: 'Список',
    viewMonth: 'Месяц',
    viewYear: 'Год',
    totalAppointmentsLabel: 'Всего',
    upcomingCountLabel: 'Ожидается',
    completedCountLabel: 'Завершено',
    filteredEmptyTitle: 'Записи не найдены',
    filteredEmptyDesc: 'Попробуйте сбросить поиск или изменить фильтры.',
    resetFilters: 'Сбросить фильтры',

    upcomingSectionTitle: 'Предстоящие приёмы',
    pastSectionTitle: 'Прошедшие приёмы',
    hasSlipBadge: 'Есть фото талона',
    editBtn: 'Изменить',
    deleteBtn: 'Удалить',
    confirmDeleteBtn: 'Подтвердить',
    cancelBtn: 'Отмена',

    todayBtn: 'Сегодня',
    prevMonth: 'Пред. месяц',
    nextMonth: 'След. месяц',
    prevYear: 'Пред. год',
    nextYear: 'След. год',
    appointmentsOnDate: 'Записи на выбранную дату',
    noAppointmentsOnDate: 'На эту дату записей нет',
    addAppointmentOnDate: 'Добавить запись на эту дату',
    yearOverviewSubtitle: 'Обзор записей за год — выберите месяц для подробностей',
    monthAppointmentCount: 'зап.',
    noAppointmentsInYear: 'В этом году записей нет',

    detailTitle: 'Детали приёма',
    patientLabel: 'Пациент',
    dateLabel: 'Дата',
    timeLabel: 'Время',
    hospitalLabel: 'Больница / клиника',
    departmentLabel: 'Отделение',
    phoneLabel: 'Телефон клиники / переноса',
    statusLabel: 'Статус',
    slipPhotoLabel: 'Фото оригинала талона',
    loadingSlipPhoto: 'Загрузка фото...',
    noSlipPhoto: 'Фото талона не прикреплено',
    openFullImage: 'Увеличить',
    closeFullImage: 'Закрыть',
    confirmDeleteApptPrompt: 'Удалить эту запись безвозвратно?',
    deleteApptBtn: 'Удалить запись',
    deleting: 'Удаление...',
    closeBtn: 'Закрыть',

    translateToTargetBtn: 'Перевести на русский',
    translatingBtn: 'ИИ переводит...',
    showingTranslationBanner: 'Показан перевод на русский (имена транслитерированы)',
    viewOriginalBtn: 'Показать оригинал',
    viewTranslationBtn: 'Показать перевод',
    translationCachedHint: 'Загружено из кэша',
    translationErrorToast: 'Не удалось перевести запись. Попробуйте ещё раз.',
    phoneticNameHint: 'Транслит.',

    formTitleCreate: 'Новая запись',
    formTitleEdit: 'Редактировать запись',
    formTitleImport: 'Импорт талона через AI',
    scanPromptTitle: 'Сфотографируйте или выберите талон',
    scanPromptDesc: 'ИИ читает талоны на любых языках, извлекает дату, клинику, HN и сопоставляет профили пациентов.',
    takePhotoBtn: 'Сделать фото',
    chooseGalleryBtn: 'Выбрать из галереи',
    manualEntryBtn: 'Ввести вручную',
    scanAgainBtn: 'Сканировать другой талон',
    scanningTitle: 'ИИ распознаёт талон...',
    scanningDesc: 'Извлечение даты, клиники, HN и сопоставление имени пациента',
    scanSuccessBanner: 'Талон распознан. Проверьте данные перед сохранением.',
    scanMatchedExistingBanner: 'Автоматически привязано к существующему профилю пациента',
    scanMatchedAiBanner: 'ИИ распознал того же пациента на другом языке и избежал дубликата',
    scanWillAddAliasNotice: 'Новое написание имени будет автоматически добавлено в «Имена на других языках»',
    scanAutoCreatePatientBanner: 'Совпадений нет — при сохранении будет создан новый профиль пациента',
    newPatientFullNameLabel: 'ФИО пациента (как в талоне)',
    newPatientFullNamePlaceholder: 'Напр.: IVAN PETROV или SOMCHAI JAIDEE',
    newPatientNicknameLabel: 'Ваше обращение (необязательно)',
    newPatientNicknamePlaceholder: 'Напр.: Папа, Мама, Дедушка',
    selectPatientLabel: 'Пациент',
    selectPatientPlaceholder: '-- Выберите пациента --',
    createNewPatientOption: '+ Создать новый профиль пациента',
    hospitalPlaceholder: 'Напр.: Bumrungrad Hospital, Bangkok Hospital',
    hospitalHistoryHint: 'Выберите клинику из истории или введите новую',
    hnPlaceholder: 'Номер карты HN в этой клинике (необязательно)',
    hnAutoFilledHint: 'Сохранённый HN подставлен автоматически',
    departmentPlaceholder: 'Напр.: Кардиология, Офтальмология',
    clinicLocationPlaceholder: 'Напр.: Корпус A, 3 этаж, каб. 302',
    phonePlaceholder: 'Напр.: +66 2 419 7000 доб. 1234',
    doctorPlaceholder: 'Напр.: Д-р Сомсак / Dr. Somsak',
    instructionsPlaceholder: 'Напр.: Не есть после полуночи, сдать кровь за 1 час',
    notesPlaceholder: 'Дополнительные заметки для семьи',
    companionsSelectLabel: 'Опекуны',
    slipAttachmentLabel: 'Фото талона',
    attachSlipBtn: 'Прикрепить фото',
    replaceSlipBtn: 'Заменить фото',
    removeSlipBtn: 'Удалить фото',
    saveAppointmentBtn: 'Сохранить запись',
    savingBtn: 'Сохранение...',
    requiredFieldNotice: 'Заполните все обязательные поля (*).',

    managerTitle: 'Пациенты и настройки',
    managerSubtitle: 'Профили пациентов, имена на других языках, история клиник и HN, коды доступа и язык.',
    tabMyPatients: 'Пациенты',
    tabJoinCode: 'Вход по коду',
    tabAddManual: 'Новый профиль',
    appLanguageSettingTitle: 'Язык приложения',
    appLanguageSettingDesc: 'Переключение языка меню, кнопок и календаря (сохраняется на устройстве).',
    yourNicknameLabel: 'Личное обращение (видно только вам)',
    nicknamePlaceholder: 'Напр.: Папа, Мама',
    saveNicknameBtn: 'Сохранить',
    primaryNameLabel: 'Основное ФИО',
    editProfileBtn: 'Изменить данные',
    saveProfileBtn: 'Сохранить изменения',
    altNamesTitle: 'Имена на других языках / Псевдонимы',
    altNamesDesc: 'Добавьте написание из загранпаспорта или на других языках, чтобы избежать дубликатов при сканировании.',
    altNamesPlaceholder: 'Напр.: SOMCHAI JAIDEE, ソムチャイ, 颂猜',
    addAltNameBtn: 'Добавить',
    altNamesEmpty: 'Нет имён на других языках',
    altNamesLimitReached: 'Максимум 10 вариантов на пациента',
    shareCodeLabel: 'Код доступа для семьи',
    copyShareCodeBtn: 'Копировать код',
    copiedShareCodeToast: 'Код доступа скопирован',
    hospitalsHistoryTitle: 'История клиник и HN',
    hospitalsHistoryEmpty: 'Пока нет записей (добавляются автоматически при сохранении приёма)',
    addHospitalBtn: 'Добавить клинику/HN',
    hospitalNameInputPlaceholder: 'Название клиники',
    hnInputPlaceholder: 'Номер HN (необязательно)',
    membersTitle: 'Участники ухода',
    viewMembersBtn: 'Показать',
    hideMembersBtn: 'Скрыть',
    removeFromMyScreenBtn: 'Убрать с моего экрана',
    removeFromMyScreenConfirm: 'Убрать этого пациента только из вашего аккаунта? (Данные владельца сохранятся)',
    permanentDeleteBtn: 'Удалить навсегда',
    permanentDeleteWarning: 'Будут безвозвратно удалены все записи, фото талонов и код доступа этого пациента.',
    permanentDeleteConfirmBtn: 'Подтвердить удаление',
    joinCodeTitle: 'Подключиться по коду доступа',
    joinCodeDesc: 'Введите код из 6–12 символов от владельца профиля, чтобы совместно вести записи.',
    joinCodeInputLabel: 'Код доступа',
    joinCodeInputPlaceholder: 'Напр.: A1B2C3D4',
    joinNicknameLabel: 'Ваше обращение (необязательно)',
    joinSubmitBtn: 'Присоединиться',
    joiningBtn: 'Проверка кода...',
    createManualTitle: 'Создать профиль пациента',
    createManualDesc: 'Создание профиля вручную без сканирования талона.',
    createManualSubmitBtn: 'Создать профиль',
    creatingBtn: 'Создание...',
    patientNotesLabel: 'Заметки о пациенте (необязательно)',
    patientNotesPlaceholder: 'Напр.: диагнозы, аллергии, страховка',

    calSyncTitle: 'Синхронизация с календарём',
    calSyncSubtitle: 'Экспорт всех предстоящих приёмов в Google Календарь с автоматическими напоминаниями.',
    calSyncRemindersTitle: 'Настройте напоминания',
    calSyncReminder1d: 'За 1 день (24 часа)',
    calSyncReminder3h: 'За 3 часа',
    calSyncReminder1h: 'За 1 час',
    calSyncCountInfo: 'Записей к синхронизации',
    calSyncGoogleBtn: 'Синхронизировать с Google',
    calSyncingBtn: 'Синхронизация...',
    calSyncIcsTitle: 'Резервный вариант: файл календаря (.ics)',
    calSyncIcsDesc: 'Подходит для Apple Calendar, Outlook и других календарей со всеми напоминаниями.',
    calSyncIcsBtn: 'Скачать файл .ics',
    calSyncNoUpcoming: 'Нет предстоящих записей для синхронизации.',

    navigateBtn: 'Маршрут',
    checkTravelBtn: 'Время в пути',
    checkingTravelBtn: 'Расчёт...',
    travelApproxPrefix: 'В пути ~',
    travelMinUnit: 'мин',
    travelHourUnit: 'ч',
    travelKmUnit: 'км',
    travelErrorPermission: 'Нет доступа к геолокации. Разрешите GPS в браузере.',
    travelErrorNotFound: 'Координаты клиники не найдены. Откройте «Маршрут».',
    travelErrorUnavailable: 'Расчёт времени временно недоступен.',
    retryBtn: 'Повторить',
    callGrabBtn: 'Grab',
    callBoltBtn: 'Bolt',
    callHospitalBtn: 'Позвонить',
    copiedHospitalToast: 'Название клиники скопировано — вставьте в приложение такси',
    travelDirectionsHint: 'Открыть маршрут в Google Картах',

    savedToast: 'Сохранено',
    deletedToast: 'Удалено',
    updatedToast: 'Обновлено',
    statusUpdatedToast: 'Статус приёма обновлён',
    errorGeneric: 'Произошла ошибка. Попробуйте снова.',
  },
};
