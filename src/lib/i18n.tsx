"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { MissionStatus, WorkType } from "@/lib/types";

export type Lang = "en" | "ar";
const KEY = "lang";
const EVENT = "lang:changed";

/* ---------- dictionary ---------- */
const en = {
  // brand & header
  "brand.short": "Ministry of Electricity & Water",
  "brand.full": "Ministry of Electricity & Water & Renewable Energy",
  "brand.sub": "& Renewable Energy · State of Kuwait",
  "brand.dept": "Contracts and Maintenance · Civil Works",
  "brand.emblem": "State of Kuwait emblem",
  "lang.switch": "العربية",
  "lang.switchLabel": "التبديل إلى العربية",
  "a11y.close": "Close",
  "a11y.toggleSidebar": "Toggle sidebar",
  "a11y.sidebar": "Sidebar",
  "a11y.sidebarDesc": "Displays the mobile sidebar.",
  // hero
  "hero.badge": "Monthly planning",
  "hero.title1": "Official mission",
  "hero.title2": "planner",
  "hero.lead": "Schedule field visits and record the details of each mission. Every entry goes to the admin team for review.",
  "hero.register": "Register a mission",
  "hero.calendar": "View calendar",
  "hero.supervisor": "Direct supervisor",
  "hero.supervisorName": "Eng. Ayman Al-Manea",
  "hero.department": "Department",
  "hero.review": "Review",
  "hero.reviewValue": "Each mission is approved by the admin team",
  "footer.ministry": "Ministry of Electricity & Water & Renewable Energy · State of Kuwait",
  "footer.admin": "Admin sign in →",
  // stats & calendar
  "stat.target": "Monthly target",
  "stat.scheduled": "Scheduled days",
  "stat.remaining": "Remaining days",
  "stat.days": "days",
  "stat.of": "of {n}",
  "cal.title": "Mission calendar",
  "cal.today": "Today",
  "list.done": "{done} / {total} done",
  "cal.ofTarget": "of monthly target",
  "cal.prev": "Previous month",
  "cal.next": "Next month",
  "cal.scheduled": "Scheduled",
  "cal.available": "Available",
  "cal.tapHint": "Tap a free day to plan it",
  "cal.scheduledAria": ", scheduled",
  "list.title": "Monthly missions",
  "list.count1": "1 mission in {month}",
  "list.countN": "{n} missions in {month}",
  "list.loading": "Loading…",
  "list.emptyTitle": "No missions this month",
  "list.emptyText": "Pick a day in the calendar and register your first visit.",
  // form
  "form.title": "Register a mission",
  "form.subtitle": "Fields marked optional can be left empty.",
  "form.optional": "Optional",
  "form.date": "Visit date",
  "form.engineer": "Engineer name",
  "form.engineerPh": "Your full name",
  "form.workType": "Work type",
  "work.Electrical works": "Electrical works",
  "work.Civil works": "Civil works",
  "work.Electrical works.sub": "Substations, cables, panels",
  "work.Civil works.sub": "Structures, roads, sites",
  "form.area": "Area",
  "form.areaPh": "Select or enter an area",
  "form.areaUse": "Use “{name}”",
  "form.location": "Current location",
  "form.locationPh": "Tap Locate or type the place name",
  "form.locate": "Locate",
  "form.mapTitle": "Map of your current location",
  "form.reason": "Reason for visit",
  "form.reasonPh": "Describe the purpose of the visit",
  "form.document": "Official document",
  "form.uploadDoc": "Upload document",
  "form.uploadDocHint": "PDF, Word or image · drag & drop",
  "form.photos": "Mission photos",
  "form.addPhotos": "Add photos",
  "form.addMore": "Add more",
  "form.tooMany": "You can attach up to {n} files per mission.",
  "form.addPhotosHint": "Multiple images · drag & drop",
  "form.remove": "Remove {name}",
  "form.save": "Save mission",
  "form.saving": "Saving…",
  "form.secure": "Sent securely to the admin panel for review. Files are stored privately.",
  "toast.saved": "Mission saved",
  "toast.savedDesc": "{ref} · sent to admin for review",
  "toast.saveFailed": "Could not save",
  "toast.checkConnection": "Check your connection and try again.",
  // locate
  "loc.https": "Location needs a secure (https) connection. Open the site over https, or type the place manually.",
  "loc.unsupported": "This browser can't share location. Type the place manually.",
  "loc.blocked": "Location is blocked for this site. Allow it in your browser's site settings (tap the icon next to the address bar), then tap Locate again.",
  "loc.waiting": "Waiting for location permission…",
  "loc.finding": "Finding the place name…",
  "loc.found": "Location found · GPS saved for the map · accurate to {m} m",
  "loc.noName": "Couldn't find a place name, so the GPS coordinates were added · accurate to {m} m",
  "loc.denied": "Permission denied. Allow location for this site, then tap Locate again.",
  "loc.failed": "Couldn't get your location. Move to an open area or type the place manually.",
  // statuses
  "plan.Approved": "Completed",
  "plan.Rejected": "Incomplete",
  "plan.Pending": "Pending",
  "status.Pending": "Pending",
  "status.Approved": "Approved",
  "status.Rejected": "Rejected",
  // login
  "login.badge": "Admin panel",
  "login.title": "Welcome back",
  "login.subtitle": "Sign in to review field missions.",
  "login.id": "Login ID",
  "login.idPh": "Enter your login ID",
  "login.password": "Password",
  "login.passwordPh": "Enter your password",
  "login.show": "Show password",
  "login.hide": "Hide password",
  "login.submit": "Sign in",
  "login.submitting": "Signing in…",
  "login.back": "Back to mission form",
  // admin sidebar
  "side.planner": "Mission Planner",
  "side.overview": "Overview",
  "side.dashboard": "Dashboard",
  "side.missions": "Missions",
  "side.public": "Public",
  "side.form": "Mission form",
  "side.account": "Account",
  "side.admin": "Administrator",
  "side.adminDept": "Contracts & Maintenance",
  "side.session": "Signed in · 8 h session",
  "side.openForm": "Open mission form",
  "side.secured": "Session secured",
  "side.signOut": "Sign out",
  "tab.all": "All missions",
  "tab.allShort": "All",
  "tab.Pending": "Pending review",
  "tab.Approved": "Approved",
  "tab.Rejected": "Rejected",
  // admin dashboard
  "dash.admin": "Admin",
  "dash.dashboard": "Dashboard",
  "dash.live": "Live",
  "dash.export": "Export CSV",
  "dash.new": "New mission",
  "kpi.all": "Total missions",
  "kpi.allHint": "All submissions",
  "kpi.Pending": "Pending review",
  "kpi.PendingHint": "Waiting for you",
  "kpi.Approved": "Approved",
  "kpi.ApprovedHint": "Cleared missions",
  "kpi.Rejected": "Rejected",
  "kpi.RejectedHint": "Sent back",
  "kpi.showing": "Showing",
  "dash.monthDays": "This month's field days",
  "dash.ofDays": "of {n} days scheduled",
  "dash.missions": "Missions",
  "dash.search": "Search missions…",
  "dash.nothing": "Nothing here",
  "dash.noMissions": "No missions yet",
  "dash.noMatch": "No missions match this filter.",
  "dash.willAppear": "Missions submitted from the form will pop up here instantly.",
  "dash.more": "Show more · {n} left",
  "dash.open": "Open {ref}, {area}",
  "dash.approve": "Approve",
  "dash.reject": "Reject",
  "toast.loadFailed": "Could not load missions",
  "toast.newOne": "New mission received",
  "toast.newMany": "{n} new missions received",
  "toast.view": "View",
  "toast.statusApproved": "Mission approved",
  "toast.statusRejected": "Mission rejected",
  "toast.statusPending": "Mission set to pending",
  "toast.updateFailed": "Could not update the mission",
  "toast.exported": "Export ready",
  "toast.exportedDesc": "{n} missions exported to CSV",
  "toast.deleted": "Mission deleted",
  "toast.deleteFailed": "Could not delete the mission",
  // detail
  "detail.date": "Visit date",
  "detail.engineer": "Engineer",
  "detail.location": "Location",
  "detail.maps": "Open in Maps",
  "detail.submitted": "Submitted",
  "detail.reviewed": "Reviewed",
  "detail.notYet": "Not yet",
  "detail.reason": "Reason for visit",
  "detail.documents": "Documents",
  "detail.noDocs": "No documents attached.",
  "detail.photos": "Photos",
  "detail.noPhotos": "No photos attached.",
  "detail.download": "Download",
  "detail.openFile": "Open {name}",
  "detail.delete": "Delete mission",
  "detail.deleteTitle": "Delete {ref}?",
  "detail.deleteText": "The mission and all its files will be permanently removed. This cannot be undone.",
  "detail.cancel": "Cancel",
  "detail.confirmDelete": "Delete",
  // csv
  "csv.ref": "Reference", "csv.date": "Visit date", "csv.work": "Work type", "csv.area": "Area", "csv.engineer": "Engineer",
  "csv.location": "Location", "csv.gps": "GPS", "csv.reason": "Reason", "csv.status": "Status", "csv.files": "Files", "csv.submitted": "Submitted",
};

export type Key = keyof typeof en;

const ar: Record<Key, string> = {
  "brand.short": "وزارة الكهرباء والماء",
  "brand.full": "وزارة الكهرباء والماء والطاقة المتجددة",
  "brand.sub": "والطاقة المتجددة · دولة الكويت",
  "brand.dept": "إدارة العقود والصيانة · الأعمال المدنية",
  "brand.emblem": "شعار دولة الكويت",
  "lang.switch": "English",
  "lang.switchLabel": "Switch to English",
  "a11y.close": "إغلاق",
  "a11y.toggleSidebar": "إظهار أو إخفاء الشريط الجانبي",
  "a11y.sidebar": "الشريط الجانبي",
  "a11y.sidebarDesc": "يعرض الشريط الجانبي على الهاتف.",
  "hero.badge": "التخطيط الشهري",
  "hero.title1": "مخطط المهام",
  "hero.title2": "الرسمي",
  "hero.lead": "جدولة الزيارات الميدانية وتسجيل تفاصيل كل مهمة. تُرسل كل مهمة إلى فريق الإدارة للمراجعة.",
  "hero.register": "تسجيل مهمة",
  "hero.calendar": "عرض التقويم",
  "hero.supervisor": "المشرف المباشر",
  "hero.supervisorName": "م. أيمن المانع",
  "hero.department": "الإدارة",
  "hero.review": "المراجعة",
  "hero.reviewValue": "يعتمد فريق الإدارة كل مهمة",
  "footer.ministry": "وزارة الكهرباء والماء والطاقة المتجددة · دولة الكويت",
  "footer.admin": "دخول المشرف ←",
  "stat.target": "الهدف الشهري",
  "stat.scheduled": "الأيام المجدولة",
  "stat.remaining": "الأيام المتبقية",
  "stat.days": "يوم",
  "stat.of": "من {n}",
  "cal.title": "تقويم المهام",
  "cal.today": "اليوم",
  "list.done": "{done} / {total} منجزة",
  "cal.ofTarget": "من الهدف الشهري",
  "cal.prev": "الشهر السابق",
  "cal.next": "الشهر التالي",
  "cal.scheduled": "مجدول",
  "cal.available": "متاح",
  "cal.tapHint": "اضغط على يوم متاح للتخطيط",
  "cal.scheduledAria": "، مجدول",
  "list.title": "مهام الشهر",
  "list.count1": "مهمة واحدة في {month}",
  "list.countN": "المهام في {month}: {n}",
  "list.loading": "جارٍ التحميل…",
  "list.emptyTitle": "لا توجد مهام هذا الشهر",
  "list.emptyText": "اختر يومًا من التقويم وسجّل أول زيارة.",
  "form.title": "تسجيل مهمة",
  "form.subtitle": "يمكن ترك الحقول الاختيارية فارغة.",
  "form.optional": "اختياري",
  "form.date": "تاريخ الزيارة",
  "form.engineer": "اسم المهندس",
  "form.engineerPh": "الاسم الكامل",
  "form.workType": "نوع العمل",
  "work.Electrical works": "أعمال كهربائية",
  "work.Civil works": "أعمال مدنية",
  "work.Electrical works.sub": "محطات فرعية، كابلات، لوحات",
  "work.Civil works.sub": "منشآت، طرق، مواقع",
  "form.area": "المنطقة",
  "form.areaPh": "اختر المنطقة أو اكتبها",
  "form.areaUse": "استخدام «{name}»",
  "form.location": "الموقع الحالي",
  "form.locationPh": "اضغط «تحديد الموقع» أو اكتب اسم المكان",
  "form.locate": "تحديد الموقع",
  "form.mapTitle": "خريطة موقعك الحالي",
  "form.reason": "سبب الزيارة",
  "form.reasonPh": "اكتب الغرض من الزيارة",
  "form.document": "المستند الرسمي",
  "form.uploadDoc": "رفع مستند",
  "form.uploadDocHint": "PDF أو Word أو صورة · اسحب وأفلت",
  "form.photos": "صور المهمة",
  "form.addPhotos": "إضافة صور",
  "form.addMore": "إضافة المزيد",
  "form.tooMany": "يمكنك إرفاق {n} ملفات كحد أقصى لكل مهمة.",
  "form.addPhotosHint": "عدة صور · اسحب وأفلت",
  "form.remove": "إزالة {name}",
  "form.save": "حفظ المهمة",
  "form.saving": "جارٍ الحفظ…",
  "form.secure": "تُرسل بأمان إلى لوحة الإدارة للمراجعة، وتُحفظ الملفات بشكل خاص.",
  "toast.saved": "تم حفظ المهمة",
  "toast.savedDesc": "{ref} · أُرسلت إلى الإدارة للمراجعة",
  "toast.saveFailed": "تعذّر الحفظ",
  "toast.checkConnection": "تحقق من الاتصال وحاول مرة أخرى.",
  "loc.https": "يتطلب تحديد الموقع اتصالًا آمنًا (https). افتح الموقع عبر https أو اكتب المكان يدويًا.",
  "loc.unsupported": "هذا المتصفح لا يدعم مشاركة الموقع. اكتب المكان يدويًا.",
  "loc.blocked": "الموقع محظور لهذا الموقع الإلكتروني. اسمح به من إعدادات المتصفح (الأيقونة بجانب شريط العنوان)، ثم اضغط «تحديد الموقع» مرة أخرى.",
  "loc.waiting": "بانتظار إذن الموقع…",
  "loc.finding": "جارٍ البحث عن اسم المكان…",
  "loc.found": "تم تحديد الموقع · حُفظ GPS للخريطة · بدقة {m} م",
  "loc.noName": "لم يُعثر على اسم للمكان، فأُضيفت إحداثيات GPS · بدقة {m} م",
  "loc.denied": "تم رفض الإذن. اسمح بالموقع لهذا الموقع الإلكتروني ثم اضغط «تحديد الموقع» مرة أخرى.",
  "loc.failed": "تعذّر تحديد موقعك. انتقل إلى مكان مفتوح أو اكتب المكان يدويًا.",
  "plan.Approved": "مكتملة",
  "plan.Rejected": "غير مكتملة",
  "plan.Pending": "قيد المراجعة",
  "status.Pending": "قيد المراجعة",
  "status.Approved": "معتمدة",
  "status.Rejected": "مرفوضة",
  "login.badge": "لوحة الإدارة",
  "login.title": "مرحبًا بعودتك",
  "login.subtitle": "سجّل الدخول لمراجعة المهام الميدانية.",
  "login.id": "اسم المستخدم",
  "login.idPh": "أدخل اسم المستخدم",
  "login.password": "كلمة المرور",
  "login.passwordPh": "أدخل كلمة المرور",
  "login.show": "إظهار كلمة المرور",
  "login.hide": "إخفاء كلمة المرور",
  "login.submit": "تسجيل الدخول",
  "login.submitting": "جارٍ تسجيل الدخول…",
  "login.back": "العودة إلى نموذج المهام",
  "side.planner": "مخطط المهام",
  "side.overview": "نظرة عامة",
  "side.dashboard": "لوحة التحكم",
  "side.missions": "المهام",
  "side.public": "عام",
  "side.form": "نموذج المهام",
  "side.account": "الحساب",
  "side.admin": "المشرف",
  "side.adminDept": "العقود والصيانة",
  "side.session": "تم تسجيل الدخول · جلسة 8 ساعات",
  "side.openForm": "فتح نموذج المهام",
  "side.secured": "الجلسة آمنة",
  "side.signOut": "تسجيل الخروج",
  "tab.all": "جميع المهام",
  "tab.allShort": "الكل",
  "tab.Pending": "قيد المراجعة",
  "tab.Approved": "معتمدة",
  "tab.Rejected": "مرفوضة",
  "dash.admin": "الإدارة",
  "dash.dashboard": "لوحة التحكم",
  "dash.live": "مباشر",
  "dash.export": "تصدير CSV",
  "dash.new": "مهمة جديدة",
  "kpi.all": "إجمالي المهام",
  "kpi.allHint": "جميع الطلبات",
  "kpi.Pending": "قيد المراجعة",
  "kpi.PendingHint": "بانتظار قرارك",
  "kpi.Approved": "معتمدة",
  "kpi.ApprovedHint": "مهام تم اعتمادها",
  "kpi.Rejected": "مرفوضة",
  "kpi.RejectedHint": "أُعيدت",
  "kpi.showing": "معروض",
  "dash.monthDays": "أيام العمل الميداني هذا الشهر",
  "dash.ofDays": "من {n} يومًا مجدولًا",
  "dash.missions": "المهام",
  "dash.search": "ابحث في المهام…",
  "dash.nothing": "لا يوجد شيء هنا",
  "dash.noMissions": "لا توجد مهام بعد",
  "dash.noMatch": "لا توجد مهام تطابق هذا التصنيف.",
  "dash.willAppear": "ستظهر هنا فورًا المهام المرسلة من النموذج.",
  "dash.more": "عرض المزيد · المتبقي {n}",
  "dash.open": "فتح {ref}، {area}",
  "dash.approve": "اعتماد",
  "dash.reject": "رفض",
  "toast.loadFailed": "تعذّر تحميل المهام",
  "toast.newOne": "وصلت مهمة جديدة",
  "toast.newMany": "وصلت مهام جديدة: {n}",
  "toast.view": "عرض",
  "toast.statusApproved": "تم اعتماد المهمة",
  "toast.statusRejected": "تم رفض المهمة",
  "toast.statusPending": "أُعيدت المهمة إلى قيد المراجعة",
  "toast.updateFailed": "تعذّر تحديث المهمة",
  "toast.exported": "التصدير جاهز",
  "toast.exportedDesc": "عدد المهام المصدّرة إلى CSV: {n}",
  "toast.deleted": "تم حذف المهمة",
  "toast.deleteFailed": "تعذّر حذف المهمة",
  "detail.date": "تاريخ الزيارة",
  "detail.engineer": "المهندس",
  "detail.location": "الموقع",
  "detail.maps": "فتح في الخرائط",
  "detail.submitted": "تاريخ الإرسال",
  "detail.reviewed": "تاريخ المراجعة",
  "detail.notYet": "لم تتم بعد",
  "detail.reason": "سبب الزيارة",
  "detail.documents": "المستندات",
  "detail.noDocs": "لا توجد مستندات مرفقة.",
  "detail.photos": "الصور",
  "detail.noPhotos": "لا توجد صور مرفقة.",
  "detail.download": "تنزيل",
  "detail.openFile": "فتح {name}",
  "detail.delete": "حذف المهمة",
  "detail.deleteTitle": "حذف {ref}؟",
  "detail.deleteText": "سيتم حذف المهمة وجميع ملفاتها نهائيًا. لا يمكن التراجع عن ذلك.",
  "detail.cancel": "إلغاء",
  "detail.confirmDelete": "حذف",
  "csv.ref": "المرجع", "csv.date": "تاريخ الزيارة", "csv.work": "نوع العمل", "csv.area": "المنطقة", "csv.engineer": "المهندس",
  "csv.location": "الموقع", "csv.gps": "GPS", "csv.reason": "السبب", "csv.status": "الحالة", "csv.files": "الملفات", "csv.submitted": "تاريخ الإرسال",
};

/** Arabic names of the listed areas (stored values stay in English). */
export const AREA_AR: Record<string, string> = {
  "Kuwait City": "مدينة الكويت",
  Hawalli: "حولي",
  Salmiya: "السالمية",
  Farwaniya: "الفروانية",
  Jahra: "الجهراء",
  Ahmadi: "الأحمدي",
  "Mubarak Al-Kabeer": "مبارك الكبير",
};

/** Messages that come back from the server, translated for Arabic. */
const SERVER_AR: Record<string, string> = {
  "Choose a valid visit date.": "اختر تاريخ زيارة صحيحًا.",
  "Choose a work type.": "اختر نوع العمل.",
  "Enter the area.": "أدخل المنطقة.",
  "Enter the reason for the visit.": "أدخل سبب الزيارة.",
  "Invalid GPS coordinates.": "إحداثيات GPS غير صحيحة.",
  "Please sign in again.": "يرجى تسجيل الدخول مرة أخرى.",
  "Mission not found.": "المهمة غير موجودة.",
  "Something went wrong on the server. Please try again.": "حدث خطأ في الخادم. حاول مرة أخرى.",
  "Incorrect login ID or password.": "اسم المستخدم أو كلمة المرور غير صحيحة.",
  "Enter your login ID and password.": "أدخل اسم المستخدم وكلمة المرور.",
  "Invalid request.": "طلب غير صالح.",
  "One of the files is invalid. Please upload it again.": "أحد الملفات غير صالح. يرجى رفعه مرة أخرى.",
  "Could not store the file. Please try again.": "تعذّر حفظ الملف. حاول مرة أخرى.",
  "File storage is not configured. Connect a Vercel Blob store to this project.": "تخزين الملفات غير مهيأ على الخادم.",
  "Storage is not configured. Connect a Vercel Blob store (private) to this project and redeploy.": "التخزين غير مهيأ على الخادم.",
};

function serverAr(msg: string) {
  if (SERVER_AR[msg]) return SERVER_AR[msg];
  let m = msg.match(/^(.+) is larger than 20 MB\.$/);
  if (m) return `الملف ${m[1]} أكبر من 20 ميجابايت.`;
  m = msg.match(/^(.+) is over 4 MB\. /);
  if (m) return `الملف ${m[1]} أكبر من 4 ميجابايت. أرفق ملفًا أصغر أو صورة مضغوطة.`;
  return msg;
}

const dict: Record<Lang, Record<Key, string>> = { en, ar };

/* ---------- language store (localStorage + live updates across components and tabs) ---------- */
function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}
export function applyDocumentLang(lang: Lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}
export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* private mode: still switch for this page */
  }
  applyDocumentLang(lang);
  window.dispatchEvent(new Event(EVENT));
}

/** Runs before paint (in <head>) so Arabic visitors don't see the page flip from left-to-right. */
export const LANG_BOOT_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl"}}catch(e){}`;

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "en");
}

export function useT() {
  const lang = useLang();
  const t = useCallback(
    (key: Key, vars?: Record<string, string | number>) => {
      let s = dict[lang][key] ?? en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );
  const rtl = lang === "ar";
  return {
    t,
    lang,
    rtl,
    /** Locale for dates; Latin digits keep references and dates consistent with the form inputs. */
    locale: rtl ? "ar-KW-u-nu-latn" : "en-GB",
    status: (s: MissionStatus) => t(`status.${s}` as Key),
    work: (w: WorkType | string) => (w in WORK_KEYS ? t(`work.${w}` as Key) : w),
    area: (a: string) => (rtl && AREA_AR[a]) || a,
    server: (msg: string) => (rtl ? serverAr(msg) : msg),
  };
}
const WORK_KEYS = { "Electrical works": 1, "Civil works": 1 };

/** Keeps <html lang dir> in step with the chosen language. */
export function LangSync() {
  const lang = useLang();
  useEffect(() => applyDocumentLang(lang), [lang]);
  return null;
}

/** Translated text for server components. */
export function T({ k, vars }: { k: Key; vars?: Record<string, string | number> }) {
  return <>{useT().t(k, vars)}</>;
}
