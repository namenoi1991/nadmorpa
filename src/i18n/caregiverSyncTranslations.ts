import { AppLanguage } from './translations';

export interface CaregiverSyncTranslations {
  // Medication Google Calendar Sync & .ics
  medCalSyncToggleLabel: string;
  medCalSyncedUntil: string; // "ซิงก์แล้วถึง {date}"
  medCalSyncing: string;
  medCalUnsyncing: string;
  medCalConfirmUnsyncTitle: string;
  medCalConfirmUnsyncDesc: string; // "ระบบจะลบกิจกรรมแจ้งเตือนกินยา {count} รายการออกจาก Google Calendar ของคุณทันที"
  medCalConfirmUnsyncBtn: string;
  medCalConfirmDeleteMedWarn: string; // "และจะลบกิจกรรมแจ้งเตือนกินยา {count} รายการออกจาก Google Calendar ของคุณโดยอัตโนมัติ"
  medCalSyncedToast: string;
  medCalUnsyncedToast: string;
  medCalResyncBtn: string;
  medCalIcsBtn: string;
  medCalIcsAllBtn: string;
  medCalIcsDownloadedToast: string;
  medCalOrphanBannerTitle: string;
  medCalOrphanBannerDesc: string; // "มีรายการยา {count} รายการที่ถูกลบออกไปแล้ว แต่ยังมีแจ้งเตือนค้างใน Google Calendar ของคุณ"
  medCalOrphanCleanBtn: string;
  medCalOrphanCleanedToast: string;
  medCalSlotTimesHint: string;

  // Caregivers ("ผู้ดูแล", max 5)
  caregiversTitle: string;
  caregiversSubtitle: string;
  caregiversEmpty: string;
  caregiversLimitReached: string;
  addCaregiverBtn: string;
  editCaregiverTitle: string;
  newCaregiverTitle: string;
  caregiverNameLabel: string;
  caregiverNamePlaceholder: string;
  caregiverPhoneLabel: string;
  caregiverPhonePlaceholder: string;
  pickFromContactsBtn: string;
  contactPickerUnsupported: string;
  contactPickerNoPhone: string;
  caregiverLineLabel: string;
  caregiverLinePlaceholder: string;
  caregiverLineHelper: string;
  caregiverColorLabel: string;
  caregiverSaveBtn: string;
  caregiverDeleteConfirm: string;
  caregiverSavedToast: string;
  caregiverDeletedToast: string;
  caregiverTapHint: string;

  // Caregiver Contact Popup
  contactPopupTitle: string;
  callCaregiverBtn: string;
  lineCaregiverBtn: string;
  noPhoneSaved: string;
  noLineSaved: string;
  editCaregiverInfoBtn: string;
  lineAutoAddHint: string;
  manageCaregiversInlineBtn: string;
}

export const CAREGIVER_SYNC_TRANSLATIONS: Record<AppLanguage, CaregiverSyncTranslations> = {
  th: {
    medCalSyncToggleLabel: 'ซิงก์แจ้งเตือนกินยาลง Google Calendar ของฉัน',
    medCalSyncedUntil: 'ซิงก์ถึง {date}',
    medCalSyncing: 'กำลังซิงก์ลงปฏิทิน...',
    medCalUnsyncing: 'กำลังลบออกจากปฏิทิน...',
    medCalConfirmUnsyncTitle: 'ปิดการแจ้งเตือนกินยาใน Google Calendar?',
    medCalConfirmUnsyncDesc:
      'ระบบจะลบกิจกรรมแจ้งเตือนกินยา {count} รายการออกจาก Google Calendar ของคุณทันที',
    medCalConfirmUnsyncBtn: 'ยืนยันปิดและลบแจ้งเตือน',
    medCalConfirmDeleteMedWarn:
      'และจะลบกิจกรรมแจ้งเตือนกินยา {count} รายการออกจาก Google Calendar ของคุณโดยอัตโนมัติ',
    medCalSyncedToast: 'ซิงก์แจ้งเตือนกินยาลง Google Calendar เรียบร้อยแล้ว',
    medCalUnsyncedToast: 'ลบแจ้งเตือนกินยาออกจาก Google Calendar เรียบร้อยแล้ว',
    medCalResyncBtn: 'อัปเดตปฏิทิน',
    medCalIcsBtn: 'ไฟล์ .ics',
    medCalIcsAllBtn: 'ดาวน์โหลดตารางยา (.ics)',
    medCalIcsDownloadedToast: 'ดาวน์โหลดไฟล์ปฏิทินแจ้งเตือนกินยา (.ics) แล้ว',
    medCalOrphanBannerTitle: 'พบแจ้งเตือนยาที่ถูกลบแล้วใน Google Calendar ของคุณ',
    medCalOrphanBannerDesc:
      'มียา {count} รายการที่ถูกลบออกจากโปรไฟล์ไปแล้ว กดเพื่อลบกิจกรรมแจ้งเตือนที่ค้างอยู่ออกจาก Google Calendar ของคุณ',
    medCalOrphanCleanBtn: 'ลบแจ้งเตือนที่ค้างออก',
    medCalOrphanCleanedToast: 'ลบแจ้งเตือนยาที่ค้างออกจาก Google Calendar เรียบร้อยแล้ว',
    medCalSlotTimesHint: 'เช้า 08:00 · กลางวัน 12:00 · เย็น 18:00 · ก่อนนอน 21:00',

    caregiversTitle: 'ผู้ดูแล',
    caregiversSubtitle: 'เพิ่มชื่อเล่นผู้ดูแลได้สูงสุด 5 คน พร้อมเบอร์โทรและ LINE สำหรับติดต่อฉุกเฉิน',
    caregiversEmpty: 'ยังไม่มีรายชื่อผู้ดูแล กด "+ เพิ่มผู้ดูแล" เพื่อเพิ่มได้เลย',
    caregiversLimitReached: 'เพิ่มผู้ดูแลครบสูงสุด 5 คนแล้ว',
    addCaregiverBtn: '+ เพิ่มผู้ดูแล',
    editCaregiverTitle: 'แก้ไขข้อมูลผู้ดูแล',
    newCaregiverTitle: 'เพิ่มผู้ดูแลใหม่',
    caregiverNameLabel: 'ชื่อเล่นผู้ดูแล',
    caregiverNamePlaceholder: 'เช่น ก๊อชัย, แม่, พี่สาว, น้องเนม',
    caregiverPhoneLabel: 'เบอร์โทรศัพท์ (ไม่บังคับ)',
    caregiverPhonePlaceholder: 'เช่น 081-234-5678',
    pickFromContactsBtn: 'เลือกจากรายชื่อในมือถือ',
    contactPickerUnsupported:
      'เบราว์เซอร์นี้ไม่รองรับการดึงรายชื่ออัตโนมัติ กรุณาพิมพ์เบอร์โทรศัพท์ด้วยตนเอง',
    contactPickerNoPhone: 'รายชื่อที่เลือกไม่มีหมายเลขโทรศัพท์',
    caregiverLineLabel: 'ช่องติดต่อ LINE (ไม่บังคับ)',
    caregiverLinePlaceholder: 'LINE ID หรือ https://line.me/ti/p/...',
    caregiverLineHelper:
      'กรอก LINE ID หรือคัดลอกลิงก์เพิ่มเพื่อนจากหน้าโปรไฟล์ในแอป LINE มาวางได้เลย',
    caregiverColorLabel: 'สีประจำตัว',
    caregiverSaveBtn: 'บันทึกผู้ดูแล',
    caregiverDeleteConfirm: 'ลบผู้ดูแลคนนี้?',
    caregiverSavedToast: 'บันทึกข้อมูลผู้ดูแลแล้ว',
    caregiverDeletedToast: 'ลบผู้ดูแลแล้ว',
    caregiverTapHint: 'แตะชื่อเพื่อโทร / LINE',

    contactPopupTitle: 'ติดต่อผู้ดูแล',
    callCaregiverBtn: 'โทรออก',
    lineCaregiverBtn: 'ติดต่อทาง LINE',
    noPhoneSaved: 'ยังไม่ได้บันทึกเบอร์โทรศัพท์',
    noLineSaved: 'ยังไม่ได้บันทึก LINE ID / ลิงก์ LINE',
    editCaregiverInfoBtn: 'แก้ไขเบอร์โทร / LINE',
    lineAutoAddHint: 'หากยังไม่ได้เป็นเพื่อนกัน แอป LINE จะเปิดหน้าเพิ่มเพื่อนให้อัตโนมัติ',
    manageCaregiversInlineBtn: 'จัดการรายชื่อผู้ดูแล',
  },
  en: {
    medCalSyncToggleLabel: 'Sync medication reminders to my Google Calendar',
    medCalSyncedUntil: 'Synced until {date}',
    medCalSyncing: 'Syncing to calendar...',
    medCalUnsyncing: 'Removing from calendar...',
    medCalConfirmUnsyncTitle: 'Turn off Google Calendar reminders?',
    medCalConfirmUnsyncDesc:
      'This will immediately delete {count} recurring medication reminder event(s) from your Google Calendar.',
    medCalConfirmUnsyncBtn: 'Confirm & Delete Reminders',
    medCalConfirmDeleteMedWarn:
      'and automatically delete {count} reminder event(s) from your Google Calendar',
    medCalSyncedToast: 'Medication reminders synced to your Google Calendar',
    medCalUnsyncedToast: 'Medication reminders removed from your Google Calendar',
    medCalResyncBtn: 'Update Calendar',
    medCalIcsBtn: '.ics file',
    medCalIcsAllBtn: 'Download Schedule (.ics)',
    medCalIcsDownloadedToast: 'Downloaded medication calendar file (.ics)',
    medCalOrphanBannerTitle: 'Deleted medications still in your Google Calendar',
    medCalOrphanBannerDesc:
      '{count} medication(s) were removed from this profile. Click to remove their leftover reminders from your Google Calendar.',
    medCalOrphanCleanBtn: 'Clean Up Reminders',
    medCalOrphanCleanedToast: 'Removed leftover medication reminders from Google Calendar',
    medCalSlotTimesHint: 'Morning 08:00 · Noon 12:00 · Evening 18:00 · Bedtime 21:00',

    caregiversTitle: 'Caregivers',
    caregiversSubtitle: 'Add up to 5 caregivers with optional phone number and LINE contact',
    caregiversEmpty: 'No caregivers yet. Tap "+ Add Caregiver" to add one.',
    caregiversLimitReached: 'Maximum 5 caregivers reached',
    addCaregiverBtn: '+ Add Caregiver',
    editCaregiverTitle: 'Edit Caregiver',
    newCaregiverTitle: 'Add Caregiver',
    caregiverNameLabel: 'Caregiver Nickname',
    caregiverNamePlaceholder: 'e.g. Mom, David, Aunt Lin',
    caregiverPhoneLabel: 'Phone Number (optional)',
    caregiverPhonePlaceholder: 'e.g. 081-234-5678',
    pickFromContactsBtn: 'Pick from Phone Contacts',
    contactPickerUnsupported:
      'Contact picker is not supported on this browser. Please type the phone number manually.',
    contactPickerNoPhone: 'Selected contact has no phone number',
    caregiverLineLabel: 'LINE Contact (optional)',
    caregiverLinePlaceholder: 'LINE ID or https://line.me/ti/p/...',
    caregiverLineHelper:
      'Enter a LINE ID or copy & paste the Add Friend link from the LINE app profile.',
    caregiverColorLabel: 'Badge Color',
    caregiverSaveBtn: 'Save Caregiver',
    caregiverDeleteConfirm: 'Remove this caregiver?',
    caregiverSavedToast: 'Caregiver saved',
    caregiverDeletedToast: 'Caregiver removed',
    caregiverTapHint: 'Tap name to Call / LINE',

    contactPopupTitle: 'Contact Caregiver',
    callCaregiverBtn: 'Call',
    lineCaregiverBtn: 'Contact via LINE',
    noPhoneSaved: 'No phone number saved',
    noLineSaved: 'No LINE ID / link saved',
    editCaregiverInfoBtn: 'Edit Phone / LINE',
    lineAutoAddHint: 'Opens LINE chat directly, or shows Add Friend automatically if not connected yet.',
    manageCaregiversInlineBtn: 'Manage Caregivers',
  },
  zh: {
    medCalSyncToggleLabel: '同步服药提醒到我的 Google 日历',
    medCalSyncedUntil: '已同步至 {date}',
    medCalSyncing: '正在同步到日历...',
    medCalUnsyncing: '正在从日历删除...',
    medCalConfirmUnsyncTitle: '关闭 Google 日历服药提醒？',
    medCalConfirmUnsyncDesc: '系统将立即从您的 Google 日历中删除 {count} 条重复服药提醒。',
    medCalConfirmUnsyncBtn: '确认关闭并删除',
    medCalConfirmDeleteMedWarn: '并将自动从您的 Google 日历中删除 {count} 条服药提醒',
    medCalSyncedToast: '已将服药提醒同步至 Google 日历',
    medCalUnsyncedToast: '已从 Google 日历删除服药提醒',
    medCalResyncBtn: '更新日历',
    medCalIcsBtn: '.ics 文件',
    medCalIcsAllBtn: '下载服药日历 (.ics)',
    medCalIcsDownloadedToast: '已下载服药提醒日历文件 (.ics)',
    medCalOrphanBannerTitle: 'Google 日历中存在已删除药品的残留提醒',
    medCalOrphanBannerDesc:
      '有 {count} 项药品已从档案中删除，点击即可从您的 Google 日历中清理残留提醒。',
    medCalOrphanCleanBtn: '清理残留提醒',
    medCalOrphanCleanedToast: '已清理 Google 日历中的残留服药提醒',
    medCalSlotTimesHint: '早 08:00 · 中 12:00 · 晚 18:00 · 睡前 21:00',

    caregiversTitle: '照护人',
    caregiversSubtitle: '每位患者最多可添加 5 位照护人，并选填电话和 LINE 联系方式',
    caregiversEmpty: '暂无照护人，请点击“+ 添加照护人”',
    caregiversLimitReached: '已达到最多 5 位照护人上限',
    addCaregiverBtn: '+ 添加照护人',
    editCaregiverTitle: '编辑照护人',
    newCaregiverTitle: '添加照护人',
    caregiverNameLabel: '照护人昵称',
    caregiverNamePlaceholder: '例如：大哥、妈妈、小林',
    caregiverPhoneLabel: '电话号码（选填）',
    caregiverPhonePlaceholder: '例如：081-234-5678',
    pickFromContactsBtn: '从手机通讯录选择',
    contactPickerUnsupported: '当前浏览器不支持读取手机通讯录，请手动输入电话号码',
    contactPickerNoPhone: '所选联系人没有电话号码',
    caregiverLineLabel: 'LINE 联系方式（选填）',
    caregiverLinePlaceholder: 'LINE ID 或 https://line.me/ti/p/...',
    caregiverLineHelper: '可直接输入 LINE ID，或从 LINE 个人主页复制加好友链接粘贴至此',
    caregiverColorLabel: '标签颜色',
    caregiverSaveBtn: '保存照护人',
    caregiverDeleteConfirm: '确认删除该照护人？',
    caregiverSavedToast: '已保存照护人信息',
    caregiverDeletedToast: '已删除照护人',
    caregiverTapHint: '点击姓名即可拨号 / LINE',

    contactPopupTitle: '联系照护人',
    callCaregiverBtn: '拨打电话',
    lineCaregiverBtn: '通过 LINE 联系',
    noPhoneSaved: '尚未填写电话号码',
    noLineSaved: '尚未填写 LINE ID / 链接',
    editCaregiverInfoBtn: '编辑电话 / LINE',
    lineAutoAddHint: '若已是好友将直接打开聊天，否则将自动跳转至 LINE 添加好友页面',
    manageCaregiversInlineBtn: '管理照护人',
  },
  ja: {
    medCalSyncToggleLabel: '自分の Google カレンダーに服薬リマインダーを同期',
    medCalSyncedUntil: '{date} まで同期済み',
    medCalSyncing: 'カレンダーへ同期中...',
    medCalUnsyncing: 'カレンダーから削除中...',
    medCalConfirmUnsyncTitle: 'Google カレンダー通知をオフにしますか？',
    medCalConfirmUnsyncDesc:
      'あなたの Google カレンダーから {count} 件の服薬リマインダーが即座に削除されます。',
    medCalConfirmUnsyncBtn: 'オフにして削除する',
    medCalConfirmDeleteMedWarn:
      'また Google カレンダーから {count} 件の服薬リマインダーも自動削除されます',
    medCalSyncedToast: '服薬リマインダーを Google カレンダーに同期しました',
    medCalUnsyncedToast: 'Google カレンダーから服薬リマインダーを削除しました',
    medCalResyncBtn: 'カレンダー更新',
    medCalIcsBtn: '.ics 出力',
    medCalIcsAllBtn: '服薬予定を保存 (.ics)',
    medCalIcsDownloadedToast: '服薬カレンダーファイル (.ics) を保存しました',
    medCalOrphanBannerTitle: '削除済みのお薬の予定が Google カレンダーに残っています',
    medCalOrphanBannerDesc:
      '{count} 件のお薬が削除されています。ボタンを押して残った予定をカレンダーから削除できます。',
    medCalOrphanCleanBtn: '残った予定を削除',
    medCalOrphanCleanedToast: '残っていた服薬リマインダーを削除しました',
    medCalSlotTimesHint: '朝 08:00 · 昼 12:00 · 夕 18:00 · 就寝前 21:00',

    caregiversTitle: '介護者・付き添い',
    caregiversSubtitle: '最大5名まで登録可能（電話番号・LINE 連絡先は任意）',
    caregiversEmpty: '担当者がまだ登録されていません',
    caregiversLimitReached: '担当者は最大5名まで登録できます',
    addCaregiverBtn: '+ 担当者を追加',
    editCaregiverTitle: '担当者を編集',
    newCaregiverTitle: '新しい担当者',
    caregiverNameLabel: 'ニックネーム',
    caregiverNamePlaceholder: '例：お兄ちゃん、母、たろう',
    caregiverPhoneLabel: '電話番号（任意）',
    caregiverPhonePlaceholder: '例：090-1234-5678',
    pickFromContactsBtn: 'スマホの連絡先から選択',
    contactPickerUnsupported:
      'このブラウザは連絡先ピッカーに未対応です。電話番号を手動で入力してください。',
    contactPickerNoPhone: '選択した連絡先に電話番号がありません',
    caregiverLineLabel: 'LINE 連絡先（任意）',
    caregiverLinePlaceholder: 'LINE ID または https://line.me/ti/p/...',
    caregiverLineHelper:
      'LINE ID を入力するか、LINE アプリのプロフィールから友だち追加リンクを貼り付けてください',
    caregiverColorLabel: 'カラー',
    caregiverSaveBtn: '保存する',
    caregiverDeleteConfirm: 'この担当者を削除しますか？',
    caregiverSavedToast: '担当者情報を保存しました',
    caregiverDeletedToast: '担当者を削除しました',
    caregiverTapHint: 'タップで電話 / LINE',

    contactPopupTitle: '担当者に連絡',
    callCaregiverBtn: '電話をかける',
    lineCaregiverBtn: 'LINE で連絡する',
    noPhoneSaved: '電話番号が未登録です',
    noLineSaved: 'LINE 連絡先が未登録です',
    editCaregiverInfoBtn: '連絡先を編集',
    lineAutoAddHint: '友だち追加済みの場合はトーク画面、未追加の場合は友だち追加画面が開きます',
    manageCaregiversInlineBtn: '担当者を管理',
  },
  ko: {
    medCalSyncToggleLabel: '내 Google 캘린더에 복약 알림 동기화',
    medCalSyncedUntil: '{date}까지 동기화됨',
    medCalSyncing: '캘린더 동기화 중...',
    medCalUnsyncing: '캘린더에서 삭제 중...',
    medCalConfirmUnsyncTitle: 'Google 캘린더 복약 알림을 끌까요?',
    medCalConfirmUnsyncDesc:
      '내 Google 캘린더에서 반복 복약 알림 {count}개가 즉시 삭제됩니다.',
    medCalConfirmUnsyncBtn: '알림 끄기 및 삭제',
    medCalConfirmDeleteMedWarn:
      '또한 내 Google 캘린더의 복약 알림 {count}개도 자동으로 삭제됩니다',
    medCalSyncedToast: '복약 알림이 Google 캘린더에 동기화되었습니다',
    medCalUnsyncedToast: 'Google 캘린더에서 복약 알림을 삭제했습니다',
    medCalResyncBtn: '캘린더 업데이트',
    medCalIcsBtn: '.ics 파일',
    medCalIcsAllBtn: '복약 일정 다운로드 (.ics)',
    medCalIcsDownloadedToast: '복약 일정 파일(.ics)을 다운로드했습니다',
    medCalOrphanBannerTitle: '삭제된 약의 알림이 Google 캘린더에 남아 있습니다',
    medCalOrphanBannerDesc:
      '삭제된 약 {count}건의 알림이 남아 있습니다. 버튼을 눌러 Google 캘린더에서 정리하세요.',
    medCalOrphanCleanBtn: '남은 알림 정리',
    medCalOrphanCleanedToast: '남아 있던 복약 알림을 Google 캘린더에서 삭제했습니다',
    medCalSlotTimesHint: '아침 08:00 · 점심 12:00 · 저녁 18:00 · 취침 전 21:00',

    caregiversTitle: '보호자',
    caregiversSubtitle: '환자당 최대 5명까지 등록 가능 (전화번호 및 LINE 선택 입력)',
    caregiversEmpty: '등록된 보호자가 없습니다',
    caregiversLimitReached: '보호자는 최대 5명까지 추가할 수 있습니다',
    addCaregiverBtn: '+ 보호자 추가',
    editCaregiverTitle: '보호자 수정',
    newCaregiverTitle: '새 보호자 추가',
    caregiverNameLabel: '보호자 별명',
    caregiverNamePlaceholder: '예: 큰형, 엄마, 민수',
    caregiverPhoneLabel: '전화번호 (선택)',
    caregiverPhonePlaceholder: '예: 010-1234-5678',
    pickFromContactsBtn: '휴대폰 연락처에서 선택',
    contactPickerUnsupported:
      '이 브라우저에서는 연락처 선택을 지원하지 않습니다. 전화번호를 직접 입력해 주세요.',
    contactPickerNoPhone: '선택한 연락처에 전화번호가 없습니다',
    caregiverLineLabel: 'LINE 연락처 (선택)',
    caregiverLinePlaceholder: 'LINE ID 또는 https://line.me/ti/p/...',
    caregiverLineHelper:
      'LINE ID를 입력하거나 LINE 앱 프로필의 친구 추가 링크를 복사해 붙여넣으세요',
    caregiverColorLabel: '색상',
    caregiverSaveBtn: '보호자 저장',
    caregiverDeleteConfirm: '이 보호자를 삭제할까요?',
    caregiverSavedToast: '보호자 정보를 저장했습니다',
    caregiverDeletedToast: '보호자를 삭제했습니다',
    caregiverTapHint: '이름을 눌러 전화 / LINE',

    contactPopupTitle: '보호자 연락하기',
    callCaregiverBtn: '전화 걸기',
    lineCaregiverBtn: 'LINE으로 연락',
    noPhoneSaved: '저장된 전화번호가 없습니다',
    noLineSaved: '저장된 LINE 정보가 없습니다',
    editCaregiverInfoBtn: '전화 / LINE 수정',
    lineAutoAddHint: '이미 친구라면 채팅창이 열리고, 아니라면 친구 추가 화면이 자동으로 열립니다',
    manageCaregiversInlineBtn: '보호자 관리',
  },
  ru: {
    medCalSyncToggleLabel: 'Синхронизировать прием с моим Google Календарем',
    medCalSyncedUntil: 'Синхр. до {date}',
    medCalSyncing: 'Синхронизация...',
    medCalUnsyncing: 'Удаление из календаря...',
    medCalConfirmUnsyncTitle: 'Отключить напоминания в Google Календаре?',
    medCalConfirmUnsyncDesc:
      'Из вашего Google Календаря будет немедленно удалено {count} повторяющихся напоминаний.',
    medCalConfirmUnsyncBtn: 'Отключить и удалить',
    medCalConfirmDeleteMedWarn:
      'и автоматически удалит {count} напоминаний из вашего Google Календаря',
    medCalSyncedToast: 'Напоминания о приеме синхронизированы с Google Календарем',
    medCalUnsyncedToast: 'Напоминания удалены из Google Календаря',
    medCalResyncBtn: 'Обновить календарь',
    medCalIcsBtn: 'Файл .ics',
    medCalIcsAllBtn: 'Скачать график (.ics)',
    medCalIcsDownloadedToast: 'Файл графика приема (.ics) скачан',
    medCalOrphanBannerTitle: 'В Google Календаре остались напоминания удаленных лекарств',
    medCalOrphanBannerDesc:
      'Удалено лекарств: {count}. Нажмите, чтобы удалить оставшиеся напоминания из Google Календаря.',
    medCalOrphanCleanBtn: 'Очистить напоминания',
    medCalOrphanCleanedToast: 'Лишние напоминания удалены из Google Календаря',
    medCalSlotTimesHint: 'Утро 08:00 · День 12:00 · Вечер 18:00 · На ночь 21:00',

    caregiversTitle: 'Опекуны',
    caregiversSubtitle: 'До 5 опекунов на пациента (телефон и LINE по желанию)',
    caregiversEmpty: 'Список опекунов пуст',
    caregiversLimitReached: 'Достигнут лимит: максимум 5 опекунов',
    addCaregiverBtn: '+ Добавить опекуна',
    editCaregiverTitle: 'Редактировать опекуна',
    newCaregiverTitle: 'Новый опекун',
    caregiverNameLabel: 'Имя / прозвище опекуна',
    caregiverNamePlaceholder: 'напр. Мама, Алексей, Анна',
    caregiverPhoneLabel: 'Телефон (необязательно)',
    caregiverPhonePlaceholder: 'напр. +66 81-234-5678',
    pickFromContactsBtn: 'Выбрать из контактов',
    contactPickerUnsupported:
      'Этот браузер не поддерживает выбор контактов. Введите номер вручную.',
    contactPickerNoPhone: 'У выбранного контакта нет номера телефона',
    caregiverLineLabel: 'Контакт LINE (необязательно)',
    caregiverLinePlaceholder: 'LINE ID или https://line.me/ti/p/...',
    caregiverLineHelper:
      'Введите LINE ID или вставьте ссылку для добавления в друзья из профиля LINE',
    caregiverColorLabel: 'Цвет метки',
    caregiverSaveBtn: 'Сохранить',
    caregiverDeleteConfirm: 'Удалить этого опекуна?',
    caregiverSavedToast: 'Опекун сохранен',
    caregiverDeletedToast: 'Опекун удален',
    caregiverTapHint: 'Нажмите для звонка / LINE',

    contactPopupTitle: 'Связаться с опекуном',
    callCaregiverBtn: 'Позвонить',
    lineCaregiverBtn: 'Написать в LINE',
    noPhoneSaved: 'Номер телефона не указан',
    noLineSaved: 'Контакт LINE не указан',
    editCaregiverInfoBtn: 'Изменить телефон / LINE',
    lineAutoAddHint: 'Откроет чат LINE или страницу добавления в друзья автоматически',
    manageCaregiversInlineBtn: 'Управление опекунами',
  },
};

export function getCaregiverSyncT(lang: AppLanguage): CaregiverSyncTranslations {
  return CAREGIVER_SYNC_TRANSLATIONS[lang] ?? CAREGIVER_SYNC_TRANSLATIONS.th;
}
