// عقد الحالة المشتركة فقط: لا منطق لعبة هنا.
// كل وحدة تسجّل دوالها أولًا (كما كان رفع function declarations في الملف الأصلي)،
// ثم main.js يشغّل init() بنفس ترتيب عبارات v2-8. glRuntime منفصل لحالة WebGL الخاصة.
export function createRuntime() { return {}; }
export function createGlRuntime() { return {}; }
