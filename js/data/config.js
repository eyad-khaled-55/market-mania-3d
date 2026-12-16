// CONFIG والاقتصاد الأساسي وبيانات الموردين.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_config(mmRuntime) {
  



  return {
    init() {
/* ============================================================
   ماركت مانيا 3D  -  Market Mania 3D  (نسخة محسّنة: إضاءة سينمائية + وضع تصوير)
   ملف واحد فيه اللعبة كلها، بدون أي مكتبات.
   عدّل الأرقام اللي تحت في CONFIG الأول، وبعدين الباقي.
   ============================================================ */

// ---------- CONFIG: الإعدادات اللي تقدر تعدّلها ----------
mmRuntime.CONFIG = {
  title: 'ماركت مانيا',
  items: [
    { id: 'bread', emoji: '🍞', name: 'عيش', price: 5, cost: 2, color: '#d9a066', cat: 'dry', list: 0 },
    { id: 'milk', emoji: '🥛', name: 'لبن', price: 6, cost: 3, color: '#8ecae6', cat: 'drink', list: 0 },
    { id: 'apple', emoji: '🍎', name: 'تفاح', price: 4, cost: 2, color: '#d62828', cat: 'dry', list: 0 },
    { id: 'cheese', emoji: '🧀', name: 'جبنة', price: 8, cost: 4, color: '#f4c430', cat: 'meat', list: 0 },
    { id: 'eggs', emoji: '🥚', name: 'بيض', price: 7, cost: 3, color: '#f1e3c3', cat: 'meat', list: 60 },
    { id: 'choco', emoji: '🍫', name: 'شوكولاتة', price: 9, cost: 5, color: '#6b3e26', cat: 'dry', list: 80 },
    { id: 'juice', emoji: '🧃', name: 'عصير', price: 7, cost: 3, color: '#f28c28', cat: 'drink', list: 70 },
    { id: 'water', emoji: '💧', name: 'مية', price: 3, cost: 1, color: '#7fc8f8', cat: 'drink', list: 40 },
    { id: 'cola', emoji: '🥤', name: 'كولا', price: 6, cost: 3, color: '#4a2c2c', cat: 'drink', list: 80 },
    { id: 'chicken', emoji: '🍗', name: 'فراخ', price: 22, cost: 14, color: '#e9a56b', cat: 'meat', list: 160 },
    { id: 'sausage', emoji: '🌭', name: 'سجق', price: 12, cost: 7, color: '#c0563a', cat: 'meat', list: 120 },
    { id: 'rice', emoji: '🍚', name: 'رز', price: 10, cost: 6, color: '#f2ecd8', cat: 'dry', list: 90 },
    { id: 'pasta', emoji: '🍝', name: 'مكرونة', price: 8, cost: 5, color: '#f0d58c', cat: 'dry', list: 60 },
    { id: 'sugar', emoji: '🍬', name: 'سكر', price: 14, cost: 11, color: '#f7f3e8', cat: 'dry', list: 110 },
    { id: 'tea', emoji: '🍵', name: 'شاي', price: 22, cost: 17, color: '#8a5a2b', cat: 'dry', list: 180 },
    { id: 'coffee', emoji: '☕', name: 'قهوة', price: 35, cost: 27, color: '#4b2e1e', cat: 'dry', list: 260 },
    { id: 'oil', emoji: '🛢️', name: 'زيت', price: 45, cost: 38, color: '#e6c34a', cat: 'dry', list: 260 },
    { id: 'ghee', emoji: '🧈', name: 'سمنة', price: 60, cost: 50, color: '#f2d27a', cat: 'dry', list: 260 },
    { id: 'flour', emoji: '🌾', name: 'دقيق', price: 18, cost: 14, color: '#efe3c8', cat: 'dry', list: 140 },
    { id: 'salt', emoji: '🧂', name: 'ملح', price: 4, cost: 2, color: '#f5f5f5', cat: 'dry', list: 40 },
    { id: 'lentils', emoji: '🫘', name: 'عدس', price: 16, cost: 12, color: '#b5651d', cat: 'dry', list: 130 },
    { id: 'beans', emoji: '🫘', name: 'فاصوليا', price: 18, cost: 14, color: '#8b4513', cat: 'dry', list: 140 },
    { id: 'chickpeas', emoji: '🫛', name: 'حمص', price: 20, cost: 16, color: '#d9b382', cat: 'dry', list: 160 },
    { id: 'tomato_paste', emoji: '🥫', name: 'صلصة', price: 12, cost: 9, color: '#b03a2e', cat: 'dry', list: 100 },
    { id: 'tuna', emoji: '🐟', name: 'تونة', price: 28, cost: 22, color: '#6c8ebf', cat: 'dry', list: 220 },
    { id: 'sardines', emoji: '🐠', name: 'سردين', price: 16, cost: 12, color: '#7f9bb3', cat: 'dry', list: 130 },
    { id: 'jam', emoji: '🍯', name: 'مربى', price: 20, cost: 15, color: '#a52a2a', cat: 'dry', list: 160 },
    { id: 'honey', emoji: '🍯', name: 'عسل', price: 55, cost: 45, color: '#d4a017', cat: 'dry', list: 260 },
    { id: 'halva', emoji: '🍮', name: 'حلاوة طحينية', price: 25, cost: 19, color: '#d9b382', cat: 'dry', list: 200 },
    { id: 'biscuits', emoji: '🍪', name: 'بسكوت', price: 9, cost: 6, color: '#c68642', cat: 'dry', list: 70 },
    { id: 'chips', emoji: '🍟', name: 'شيبسي', price: 7, cost: 4, color: '#e8b04b', cat: 'dry', list: 60 },
    { id: 'candy', emoji: '🍬', name: 'بونبون', price: 5, cost: 3, color: '#e75480', cat: 'dry', list: 40 },
    { id: 'nuts', emoji: '🥜', name: 'مكسرات', price: 40, cost: 32, color: '#c19a6b', cat: 'dry', list: 260 },
    { id: 'detergent', emoji: '🧴', name: 'مسحوق غسيل', price: 38, cost: 30, color: '#4f7cac', cat: 'dry', list: 260 },
    { id: 'soap', emoji: '🧼', name: 'صابون', price: 12, cost: 9, color: '#7ec8e3', cat: 'dry', list: 100 },
    { id: 'tissue', emoji: '🧻', name: 'مناديل', price: 15, cost: 11, color: '#f0f0f0', cat: 'dry', list: 120 },
    { id: 'toothpaste', emoji: '🪥', name: 'معجون', price: 22, cost: 17, color: '#ffffff', cat: 'dry', list: 180 },
    { id: 'diapers', emoji: '🧷', name: 'بامبرز', price: 65, cost: 54, color: '#9fd3e8', cat: 'dry', list: 260 },
    { id: 'matches', emoji: '🔥', name: 'كبريت', price: 3, cost: 1, color: '#e4572e', cat: 'dry', list: 40 },
    { id: 'batteries', emoji: '🔋', name: 'بطاريات', price: 18, cost: 13, color: '#333333', cat: 'dry', list: 140 },
    { id: 'candles', emoji: '🕯️', name: 'شمع', price: 10, cost: 7, color: '#f5e6c8', cat: 'dry', list: 80 },
    { id: 'foil', emoji: '🥡', name: 'ورق فويل', price: 14, cost: 10, color: '#c0c0c0', cat: 'dry', list: 110 },
    { id: 'tahini', emoji: '🥣', name: 'طحينة', price: 24, cost: 19, color: '#d9b382', cat: 'dry', list: 190 },
    { id: 'dates', emoji: '🌴', name: 'بلح', price: 30, cost: 24, color: '#8b5a2b', cat: 'dry', list: 240 },
    { id: 'popcorn', emoji: '🍿', name: 'فشار', price: 8, cost: 5, color: '#f2e3b8', cat: 'dry', list: 60 },
    { id: 'soda', emoji: '🥤', name: 'صودا', price: 8, cost: 5, color: '#2a9d8f', cat: 'drink', list: 60 },
    { id: 'orange_juice', emoji: '🍊', name: 'عصير برتقال', price: 9, cost: 6, color: '#f4a261', cat: 'drink', list: 70 },
    { id: 'mango_juice', emoji: '🥭', name: 'عصير مانجو', price: 10, cost: 7, color: '#f4c430', cat: 'drink', list: 80 },
    { id: 'guava_juice', emoji: '🍹', name: 'عصير جوافة', price: 9, cost: 6, color: '#e07a5f', cat: 'drink', list: 70 },
    { id: 'lemon_juice', emoji: '🍋', name: 'عصير ليمون', price: 8, cost: 5, color: '#f2e14c', cat: 'drink', list: 60 },
    { id: 'iced_tea', emoji: '🧊', name: 'شاي مثلج', price: 12, cost: 8, color: '#c98a3a', cat: 'drink', list: 100 },
    { id: 'ayran', emoji: '🥛', name: 'عيران', price: 7, cost: 4, color: '#f5f5f5', cat: 'drink', list: 60 },
    { id: 'yoghurt_drink', emoji: '🥛', name: 'زبادي شرب', price: 8, cost: 5, color: '#fafafa', cat: 'drink', list: 60 },
    { id: 'energy', emoji: '⚡', name: 'مشروب طاقة', price: 25, cost: 19, color: '#222831', cat: 'drink', list: 200 },
    { id: 'sparkling', emoji: '💦', name: 'مية فوارة', price: 6, cost: 3, color: '#bfe6ff', cat: 'drink', list: 50 },
    { id: 'malt', emoji: '🍺', name: 'شعير', price: 11, cost: 7, color: '#6b4423', cat: 'drink', list: 90 },
    { id: 'strawberry_milk', emoji: '🍓', name: 'لبن فراولة', price: 9, cost: 6, color: '#f4a6c0', cat: 'drink', list: 70 },
    { id: 'chocolate_milk', emoji: '🍫', name: 'لبن شوكولاتة', price: 9, cost: 6, color: '#7b4a2d', cat: 'drink', list: 70 },
    { id: 'peach_juice', emoji: '🍑', name: 'عصير خوخ', price: 10, cost: 7, color: '#f7b267', cat: 'drink', list: 80 },
    { id: 'apple_juice', emoji: '🍏', name: 'عصير تفاح', price: 9, cost: 6, color: '#b5d56a', cat: 'drink', list: 70 },
    { id: 'cocktail_juice', emoji: '🍹', name: 'عصير كوكتيل', price: 11, cost: 8, color: '#e76f51', cat: 'drink', list: 90 },
    { id: 'cold_coffee', emoji: '☕', name: 'قهوة باردة', price: 18, cost: 13, color: '#6b4423', cat: 'drink', list: 140 },
    { id: 'mineral_water', emoji: '🚰', name: 'مية معدنية', price: 4, cost: 2, color: '#d7f0ff', cat: 'drink', list: 40 },
    { id: 'sports_drink', emoji: '🥤', name: 'مشروب رياضي', price: 14, cost: 10, color: '#3ba7d6', cat: 'drink', list: 110 },
    { id: 'kids_juice', emoji: '🧃', name: 'عصير أطفال', price: 6, cost: 3, color: '#ffd166', cat: 'drink', list: 50 },
    { id: 'coconut_water', emoji: '🥥', name: 'مية جوز هند', price: 16, cost: 12, color: '#f0f0e0', cat: 'drink', list: 130 },
    { id: 'tonic', emoji: '💧', name: 'تونيك', price: 13, cost: 9, color: '#e0f7ff', cat: 'drink', list: 100 },
    { id: 'grape_juice', emoji: '🍇', name: 'عصير عنب', price: 10, cost: 7, color: '#6a2c70', cat: 'drink', list: 80 },
    { id: 'carrot_juice', emoji: '🥕', name: 'عصير جزر', price: 9, cost: 6, color: '#e07a1f', cat: 'drink', list: 70 },
    { id: 'lime_juice', emoji: '🍈', name: 'ليمون بالنعناع', price: 9, cost: 6, color: '#8fd14f', cat: 'drink', list: 70 },
    { id: 'minced', emoji: '🥩', name: 'لحمة مفرومة', price: 45, cost: 36, color: '#b03a2e', cat: 'meat', list: 260 },
    { id: 'beef', emoji: '🥩', name: 'لحمة بقري', price: 70, cost: 58, color: '#8b2e2e', cat: 'meat', list: 260 },
    { id: 'liver', emoji: '🫀', name: 'كبدة', price: 30, cost: 23, color: '#6b2d2d', cat: 'meat', list: 240 },
    { id: 'fish', emoji: '🐟', name: 'سمك', price: 40, cost: 32, color: '#8fb3c9', cat: 'meat', list: 260 },
    { id: 'shrimp', emoji: '🍤', name: 'جمبري', price: 80, cost: 66, color: '#f4a261', cat: 'meat', list: 260 },
    { id: 'turkey', emoji: '🦃', name: 'رومي', price: 55, cost: 45, color: '#c98a5f', cat: 'meat', list: 260 },
    { id: 'mortadella', emoji: '🥓', name: 'مرتديلا', price: 18, cost: 14, color: '#d98c8c', cat: 'meat', list: 140 },
    { id: 'hotdog', emoji: '🌭', name: 'هوت دوج', price: 16, cost: 12, color: '#b5651d', cat: 'meat', list: 130 },
    { id: 'burger', emoji: '🍔', name: 'برجر', price: 35, cost: 28, color: '#7b4a2d', cat: 'meat', list: 260 },
    { id: 'nuggets', emoji: '🍗', name: 'ناجتس', price: 28, cost: 22, color: '#e9a56b', cat: 'meat', list: 220 },
    { id: 'butter', emoji: '🧈', name: 'زبدة', price: 32, cost: 26, color: '#f5e6a8', cat: 'meat', list: 260 },
    { id: 'cream', emoji: '🍦', name: 'كريمة', price: 24, cost: 19, color: '#fff8e7', cat: 'meat', list: 190 },
    { id: 'labneh', emoji: '🥣', name: 'لبنة', price: 20, cost: 15, color: '#fafafa', cat: 'meat', list: 160 },
    { id: 'olives', emoji: '🫒', name: 'زيتون', price: 18, cost: 14, color: '#556b2f', cat: 'meat', list: 140 },
    { id: 'pickles', emoji: '🥒', name: 'مخلل', price: 12, cost: 9, color: '#7a9e3a', cat: 'meat', list: 100 },
    { id: 'feta', emoji: '🧀', name: 'جبنة فيتا', price: 26, cost: 21, color: '#f7f1d0', cat: 'meat', list: 210 },
    { id: 'roumy', emoji: '🧀', name: 'جبنة رومي', price: 48, cost: 40, color: '#e8c170', cat: 'meat', list: 260 },
    { id: 'mozzarella', emoji: '🧀', name: 'موتزاريلا', price: 38, cost: 31, color: '#fffaf0', cat: 'meat', list: 260 },
    { id: 'frozen_chicken', emoji: '🍗', name: 'فراخ مجمدة', price: 60, cost: 50, color: '#d9c7a8', cat: 'meat', list: 260 },
    { id: 'frozen_veg', emoji: '🥦', name: 'خضار مجمد', price: 22, cost: 17, color: '#4c9143', cat: 'meat', list: 180 },
    { id: 'ice_cream', emoji: '🍨', name: 'آيس كريم', price: 14, cost: 10, color: '#f7c6d9', cat: 'meat', list: 110 },
    { id: 'cheese_slices', emoji: '🧀', name: 'شرائح جبنة', price: 30, cost: 24, color: '#f4c430', cat: 'meat', list: 240 },
    { id: 'tuna_salad', emoji: '🥗', name: 'سلطة تونة', price: 22, cost: 17, color: '#e07a5f', cat: 'meat', list: 180 },
    { id: 'chicken_fillet', emoji: '🍗', name: 'فيليه فراخ', price: 52, cost: 43, color: '#f0c090', cat: 'meat', list: 260 },
    { id: 'kofta', emoji: '🍢', name: 'كفتة', price: 42, cost: 34, color: '#8b3a2e', cat: 'meat', list: 260 },
    { id: 'sausage_beef', emoji: '🌭', name: 'سجق بلدي', price: 26, cost: 21, color: '#a83232', cat: 'meat', list: 210 },
    { id: 'pastirma', emoji: '🥓', name: 'بسطرمة', price: 60, cost: 50, color: '#8b1e1e', cat: 'meat', list: 260 },
    { id: 'smoked_cheese', emoji: '🧀', name: 'جبنة مدخنة', price: 42, cost: 35, color: '#d9b382', cat: 'meat', list: 260 },
    { id: 'yoghurt', emoji: '🥛', name: 'زبادي', price: 6, cost: 4, color: '#fafafa', cat: 'meat', list: 50 },
    { id: 'milk_powder', emoji: '🥛', name: 'لبن بودرة', price: 45, cost: 37, color: '#f5f5f5', cat: 'meat', list: 260 },
  ],
  maxStock: 6,
  startStock: 3,
  daySeconds: 300,                   // اليوم = ٥ دقايق
  openHour: 12, closeHour: 21,       // الساعة من ١٢ الضهر لـ ٩ بالليل
  walkoutGroup: 5, walkoutFine: 100,   // كل مجموعة ٥ زباين زعلانين في اليوم = خصم ١٠٠ ج، من غير قفل أو إعادة
  maxCustomers: 7,
  playerSpeed: 4.6,
  spawnEverySeconds: (day) => Math.max(4.2, 8.2 - (day - 1) * 0.7),
  patienceSeconds: (day) => Math.max(20, 38 - day * 2),
  queuePatienceSeconds: (day) => Math.max(32, 62 - day * 2.9),   // طابور الكاشير بس: حوالي +٣٠٪ عن ٤٥٫٨/أرضية ٢٤
  pay: ['cash', 'card', 'wallet'],
  bestKey: 'market-mania-3d-best',
  // ---------- الترقيات (بين الأيام) ----------
  startItems: 4,                    // عدد المنتجات في أول يوم
  shelfCaps: [6, 9, 12],            // سعة الرف بحسب مستوى "رفوف أكبر"
  speedMul: [1, 1.2, 1.35],         // سرعة جريك بالكراتين
  helperEvery: 8,                   // ثواني بين كل مرة المساعد بيكمل رف (مستوى ٢)
  scanTimes: [0.4, 0.28, 0.18],     // ثواني لكل صنف على السكانر
  payMul: [1, 0.85, 0.7],           // سرعة الدفع (كارت/محفظة/كاش)
  cashier2: { perItem: 0.6, pay: 1.5 },   // الموظف في الكاشير التاني
  crowdPerLevel: 0.035,             // كل ترقية تجيب زباين أكتر
  upgrades: [
    { id: 'shelf',   emoji: '🗄️', name: 'رفوف أكبر',     costs: [120, 300], info: ['كل رف يشيل ٩', 'كل رف يشيل ١٢'] },
    { id: 'restock', emoji: '🛒', name: 'تعبئة أسرع',    costs: [150, 320], info: ['بتجري أسرع بالكراتين', 'جري أسرع كمان'] },
    { id: 'scan',    emoji: '🔦', name: 'سكانر أسرع',    costs: [100, 240], info: ['مسح ودفع أسرع', 'سكانر ذهبي أسرع كمان'] },
    { id: 'till2',   emoji: '🧾', name: 'كاشير تاني',     costs: [400],     info: ['الكاشير التاني · وظّف له كاشير من 👥 التوظيف'] },
        { id: 'store',   emoji: '🏗️', name: 'توسعة المخزن',  costs: [120, 200, 300, 420], info: ['أوضة أكبر ٧٩٫٢ م² · لازم ٨ أصناف في الكتالوج', 'أوضة أوسع غربًا ١٠٨ م² · لازم ١٤ صنفًا', 'عمق أكبر ١٣٥ م² · لازم ٢٠ صنفًا', 'أكبر مخزن ١٦٥ م² · لازم ٢٧ صنفًا'] },
    { id: 'sdoor',   emoji: '🚪', name: 'باب المخزن',       costs: [260],     info: ['باب يقفل المخزن · الحرامي مش بياخد منه'] },
    { id: 'island',  emoji: '🛍️', name: 'قسم العروض',     costs: [320],     info: ['جزيرة عروض في نص المحل · زباين وسلال أكبر'] },
        { id: 'floor',   emoji: '🧱', name: 'توسعة المحل', costs: [70, 80, 90, 100, 110, 130, 140, 160, 180, 200], info: ['مرحلة ١ · ٤١٠٫٤ م²', 'مرحلة ٢ · ٤٧٨٫٨ م²', 'مرحلة ٣ · ٥٤٧٫٢ م²', 'مرحلة ٤ · ٦١٥٫٦ م²', 'مرحلة ٥ · ٦٨٤ م²', 'مرحلة ٦ · ٧٨٧٫٢ م²', 'مرحلة ٧ · ٨٩٠٫٤ م²', 'مرحلة ٨ · ٩٩٣٫٦ م²', 'مرحلة ٩ · ١٠٩٦٫٨ م²', 'مرحلة ١٠ · ١٢٠٠ م² كاملة'] },
    { id: 'carts',   emoji: '🛒', name: 'عربات تسوق', costs: [220], info: ['صف عربات جنب البوابة · بعض الزباين بياخدوا عربة وسلتهم تكبر لحد ٣ قطع'] },
  ],
  saveKey: 'market-mania-3d-save',
  // ---------- الأهداف اليومية: هدف واحد كل يوم بيتبدل ----------
  goals: {
    order: ['sales', 'serve', 'clean', 'profit'],
    sales:  { base: 90, perDay: 25, max: 400, reward: 20, rewardPerDay: 5 },   // مبيعات اليوم
    serve:  { base: 10, perDay: 2,  max: 30,  reward: 20, rewardPerDay: 5 },   // عدد الزباين
    clean:  { minServed: 8,                   reward: 30, rewardPerDay: 5 },   // ولا زبون يمشي زعلان
    profit: { base: 40, perDay: 12, max: 200, reward: 35, rewardPerDay: 5 },   // صافي الربح بعد المصاريف
  },
  metaKey: 'market-mania-3d-meta',
  // ---------- الإنجازات ----------
  achievements: [
    { id: 'coins100', emoji: '💰', name: 'أول ١٠٠ جنيه',     desc: 'بيع بضاعة بـ ١٠٠ جنيه إجمالي' },
    { id: 'clean',    emoji: '😊', name: 'يوم من غير زعل',   desc: 'خلّص يوم ولا زبون مشي زعلان (وخدم ٨ على الأقل)' },
    { id: 'serve50',  emoji: '🏃', name: '٥٠ زبون في يوم',   desc: 'خدم ٥٠ زبون في يوم واحد' },
    { id: 'thief',    emoji: '🦸', name: 'صائد الحرامية',    desc: 'امسك حرامي (بنفسك أو بالأمن)' },
    { id: 'upgrade',  emoji: '🛠️', name: 'أول ترقية',        desc: 'اشتري أول ترقية للمحل' },
    { id: 'hire',     emoji: '👥', name: 'أول موظف',         desc: 'وظّف أول موظف' },
    { id: 'goal',     emoji: '🎯', name: 'هدف اتحقق',        desc: 'حقق الهدف اليومي وخد المكافأة' },
    { id: 'expand',   emoji: '🏗️', name: 'المحل كبر',        desc: 'اشتري مخزن أكبر أو قسم العروض' },
    { id: 'day5',     emoji: '📅', name: 'وصلت اليوم ٥',     desc: 'كمّل محلك لحد اليوم الخامس' },
    { id: 'rich',     emoji: '🏦', name: 'ألف جنيه',         desc: 'اجمع ١٠٠٠ جنيه في الخزنة' },
    { id: 'daily',    emoji: '🏆', name: 'بطل التحدي',       desc: 'حقق هدف التحدي اليومي' },
  ],
  // ---------- التحدي اليومي ----------
  daily: { baseTarget: 50, perDay: 20, spread: 5 },
  // ---------- التوسعة ----------
  islandCrowd: 0.9,                     // قسم العروض بيجيب زباين أكتر (الفاصل × ده)
  islandExtra: 0.3,                     // احتمال إن الزبون يشيل قطعة زيادة من العروض
  // ---------- الموظفين: كل واحد ليه مرتب يومي ----------
  staff: {
    restock: { emoji: '📦', name: 'عامل الرفوف', wage: 20, info: 'بيجيب كراتين من المخزن والباب ويرصها على الرفوف الفاضية' },
    cashier: { emoji: '🧾', name: 'كاشير', wage: 30, info: 'محطة رئيسية لما انت مش عليها، والتاني لو اشتريته · انت ليك الأولوية' },
    door:    { emoji: '💂', name: 'أمن الباب', wage: 15, info: 'بيمسك الحرامية، والزباين بيصبروا أكتر ويدخلوا أسرع' },
    organizer: { emoji: '🧹', name: 'منظّم المخزن', wage: 26, info: 'بينقل الكراتين من الباب ويرصها في المخزن لوحده' },
  },
  guardCalm: 0.82, guardCrowd: 0.93,
  cands: {
    restock: [{ n: 'أحمد', e: '🧑', wage: 20, sk: 1.0, d: 'مبتدئ · شغال تمام' }, { n: 'محمود', e: '👨', wage: 32, sk: 1.3, d: 'سريع · بيرص أسرع' }, { n: 'سلمى', e: '👩', wage: 48, sk: 1.65, d: 'محترفة · أسرع واحدة' }],
    cashier: [{ n: 'منى', e: '👩', wage: 30, sk: 1.0, d: 'مبتدئة · بتحاسب عادي' }, { n: 'كريم', e: '🧑', wage: 44, sk: 1.3, d: 'سريع في الحساب' }, { n: 'هبة', e: '👩', wage: 62, sk: 1.7, d: 'برق · أسرع كاشير' }],
    door: [{ n: 'عم صلاح', e: '👴', wage: 15, sk: 1.0, d: 'أمن عادي' }, { n: 'ياسر', e: '👨', wage: 28, sk: 1.5, d: 'شديد · الزباين أهدى' }, { n: 'كابتن عمر', e: '💂', wage: 42, sk: 2.0, d: 'أمن محترف · أهدى وأسرع دخول' }],
    organizer: [{ n: 'حسن', e: '🧑', wage: 26, sk: 1.0, d: 'منظّم مبتدئ' }, { n: 'عماد', e: '👨', wage: 38, sk: 1.35, d: 'سريع في الترتيب' }, { n: 'صفاء', e: '👩', wage: 54, sk: 1.75, d: 'محترفة · أسرع واحدة' }],
  },
  // ---------- أحداث عشوائية (من اليوم التاني) ----------
  events: {
    startDay: 2, chance: 0.8,
    fridgeSeconds: 45, fridgeFix: 3.0, techCost: 40, techSeconds: 8, spoil: 0.6,
    hikeMul: 1.5,
    promoSeconds: 80, promoMul: 0.55,
  },
  // ---------- أنواع الزباين: يوم الظهور + احتمال ----------
  kinds: {
    impatient: { day: 2, p: 0.14 }, kid: { day: 2, p: 0.12 }, elder: { day: 2, p: 0.12 },
    trolley: { day: 3, p: 0.10 }, thief: { day: 3, p: 0.07 },
  },
  tutorialOrderDelay: 6,               // الطلبية بتوصل أسرع في التعليم
  // ---------- الاقتصاد: المورد والأسعار والمصاريف ----------
  // price = السعر العادي (المرجع) · cost = تكلفة القطعة عليك من المورد
  econ: {
    startCash: 150,            // فلوس أول يوم
    cartonSize: 6,             // القطع في الكرتونة
    startStoreCartons: 1,      // كراتين في المخزن أول يوم لكل صنف
    orderDelay: 20,            // ثواني لحد ما الطلبية توصل (لو طلبت وسط اليوم)
    nightDelay: 5,             // لو طلبت بالليل بتوصل أول اليوم بعد كام ثانية
    rent: 30, power: 10, powerPerLevel: 3,   // مصاريف آخر اليوم
    priceMaxMul: 2,            // أغلى سعر = ضعف العادي
    tolMin: 1.0, tolMax: 1.9,  // كل زبون بيقبل سعر لحد (من العادي) ده بس
    decideSeconds: 0.9,        // الزبون بيبص على السعر قبل ما ياخد
    rescueCash: 60,            // مساعدة لو البضاعة والفلوس خلصوا
  },
};
mmRuntime.E = mmRuntime.CONFIG.econ;
// موردون خياليون: نفس الأصناف، لكن تخصص وسعر وسرعة وسداد وخصم كمية مختلفين.
mmRuntime.SUPPLIERS = [
  { id:'nile', ico:'🌊', name:'النيل للجملة', short:'النيل', eta:20, terms:3, maxDisc:8, cat:{dry:0.94,drink:1.04,meat:1.02}, tiers:[[10,3],[25,6],[60,10]], note:'أقوى في الناشف والبقالة' },
  { id:'delta', ico:'⚡', name:'الدلتا إكسبريس', short:'الدلتا', eta:10, terms:2, maxDisc:7, cat:{dry:1.05,drink:0.93,meat:1.06}, tiers:[[8,2],[20,5],[50,8]], note:'أسرع توصيل وأقوى في المشروبات' },
  { id:'saeed', ico:'🧊', name:'الصعيد للتبريد', short:'الصعيد', eta:32, terms:5, maxDisc:10, cat:{dry:1.02,drink:1.01,meat:0.90}, tiers:[[12,4],[30,8],[75,12]], note:'أقوى في اللحوم والجبن وسداد أطول' },
];
    },
  };
}
