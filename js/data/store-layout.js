// أبعاد المحل والمخزن والكاشير والإدارة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_layout(mmRuntime) {
  



  return {
    init() {
// المساحة ليها عاملها؛ ما تتحسبش كهربا/زحمة مرتين

// ---------- أبعاد المحل ----------
mmRuntime.X0 = -40 * mmRuntime.SC;
mmRuntime.X1 = 40 * mmRuntime.SC;
mmRuntime.Z0 = -30 * mmRuntime.SC;
mmRuntime.Z1 = 30 * mmRuntime.SC;
mmRuntime.WALL_H = 6;
mmRuntime.LX0 = mmRuntime.X0;
mmRuntime.BAYP = null;
// الحيط الشمال بيتحرك مع التوسيع · أماكن الرفوف
mmRuntime.PART_X = 2.8;
mmRuntime.STAGES = [   // جدول واحد موثوق: بداية ٢٢٫٨×١٥=٣٤٢م²، ٥ جنوبًا ×٣م، ثم ٥ شرقًا ×٣٫٤٤م حتى ١٢٠٠
  { x1: 2.8, z1: 0 }, { x1: 2.8, z1: 3 }, { x1: 2.8, z1: 6 }, { x1: 2.8, z1: 9 }, { x1: 2.8, z1: 12 }, { x1: 2.8, z1: 15 },
  { x1: 6.24, z1: 15 }, { x1: 9.68, z1: 15 }, { x1: 13.12, z1: 15 }, { x1: 16.56, z1: 15 }, { x1: 20, z1: 15 },
];
mmRuntime.STOR_STAGES = [   // ملحق غربي خارج البيع دايمًا؛ الباب الداخلي ثابت z=-7.3..-5.7
  { w: 6.6, z0: -11, z1: -2, need: 0 }, { w: 6.6, z0: -12.5, z1: -0.5, need: 8 }, { w: 9, z0: -12.5, z1: -0.5, need: 14 },
  { w: 9, z0: -14, z1: 1, need: 20 }, { w: 11, z0: -14, z1: 1, need: 27 },
];
mmRuntime.BROOM_SPOT = [-19.25, -5.02];
mmRuntime.DOCK = { x: -18.75, z: -2.6, hw: 1.15, hd: 1.95 };   // قديم: منصة جوه المحل — ما عادتش مكان تسليم (توافق بس)
// منطقة الاستلام بره المحل: ساحة على الرصيف الشمالي غرب البوابة (x -13..-3.4، z -17.65..-15.15)
// بعيد عن البوابة (x ±2.4) وممر المشاة وطوابير الكاشير جوه، وجنوبها ممر مشي على الرصيف قبل الأسفلت.
mmRuntime.RECV = { x: -8.2, z: -16.4, hw: 4.8, hd: 1.25, laneZ: -17.45 };
mmRuntime.CARTS_SPOT = [2.18, -11.7];
mmRuntime.DOOR_Z0 = 2.0;
mmRuntime.DOOR_Z1 = 3.6;
mmRuntime.ENTRY_Z = -6.5;
mmRuntime.shelfX = (i) => -4.9 + i * 1.45;
mmRuntime.pileX = (i) => 4.55 + i * 1.0;
mmRuntime.WAIT_Z = 2.15;
mmRuntime.FRONT_Z = 1.35;
// الكاشير
// ===== الكاشير على الحيطة الشمالية زي خريطة 80×60 =====
mmRuntime.TILL_ROT = Math.PI;
mmRuntime.TILL_X = -11.25 * mmRuntime.SC;
mmRuntime.TILL_Z = -25 * mmRuntime.SC;
mmRuntime.TILL_W = 3.8;
mmRuntime.TILL_D = 1.2;
mmRuntime.TILL_H = 1.0;
mmRuntime.tillW = (lx, lz) => { const c = Math.cos(mmRuntime.TILL_ROT), sn = Math.sin(mmRuntime.TILL_ROT); return [mmRuntime.TILL_X + lx * c + lz * sn, mmRuntime.TILL_Z - lx * sn + lz * c]; };
mmRuntime.TILL_SPOT = mmRuntime.tillW(0.05, 1.0);
mmRuntime.SERVICE_SPOT = mmRuntime.tillW(0.3, -0.87);
mmRuntime.QUEUE_SPOTS = [
  mmRuntime.SERVICE_SPOT,
  [mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1] + 1.05], [mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1] + 2.10],
  [mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1] + 3.15], [mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1] + 4.20],
  [mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1] + 5.25], [mmRuntime.SERVICE_SPOT[0] + 1.00, mmRuntime.SERVICE_SPOT[1] + 5.60],
  [mmRuntime.SERVICE_SPOT[0] + 2.00, mmRuntime.SERVICE_SPOT[1] + 5.60], [mmRuntime.SERVICE_SPOT[0] + 3.00, mmRuntime.SERVICE_SPOT[1] + 5.60],
  [mmRuntime.SERVICE_SPOT[0] + 4.00, mmRuntime.SERVICE_SPOT[1] + 5.60],
];
// طابور مستقيم ورا الكاشير بمسافة متر تقريبًا؛ مفيش مكان أخير مشترك يكدّس الناس فوق بعض
mmRuntime.TILL_R = 0.78;
mmRuntime.TILL_FACE = mmRuntime.TILL_ROT + Math.PI;
mmRuntime.PICK_Z = -2.6;
// الكاشير واقف ورا الكاونتر ووشه للجوّه (المحل)
mmRuntime.TILL2_X = -11.25 * mmRuntime.SC - 4.5;
mmRuntime.TILL2_Z = -25 * mmRuntime.SC;
mmRuntime.till2W = (lx, lz) => { const c = Math.cos(mmRuntime.TILL_ROT), sn = Math.sin(mmRuntime.TILL_ROT); return [mmRuntime.TILL2_X + lx * c + lz * sn, mmRuntime.TILL2_Z - lx * sn + lz * c]; };
mmRuntime.SERVICE2 = mmRuntime.till2W(0, -0.87);
mmRuntime.TILL2_SPOT = mmRuntime.till2W(0, 0.89);
// طابور الكاشير التاني: مراية طابور الرئيسي ورا محطته، وذيله يلف غربًا بعيدًا عن طابور الرئيسي
mmRuntime.QUEUE2_SPOTS = [
  mmRuntime.SERVICE2,
  [mmRuntime.SERVICE2[0], mmRuntime.SERVICE2[1] + 1.05], [mmRuntime.SERVICE2[0], mmRuntime.SERVICE2[1] + 2.10],
  [mmRuntime.SERVICE2[0], mmRuntime.SERVICE2[1] + 3.15], [mmRuntime.SERVICE2[0], mmRuntime.SERVICE2[1] + 4.20],
  [mmRuntime.SERVICE2[0], mmRuntime.SERVICE2[1] + 5.25], [mmRuntime.SERVICE2[0] - 1.00, mmRuntime.SERVICE2[1] + 5.60],
  [mmRuntime.SERVICE2[0] - 2.00, mmRuntime.SERVICE2[1] + 5.60], [mmRuntime.SERVICE2[0] - 3.00, mmRuntime.SERVICE2[1] + 5.60],
  [mmRuntime.SERVICE2[0] - 4.00, mmRuntime.SERVICE2[1] + 5.60],
];
// ذيل إضافي محدود للطوابير الكبيرة (G4): يكمل بعد آخر نقطة ثم يلف راجعًا في
// صف موازٍ شمالي، فلا يخرج من المحل أبدًا مهما كبر الطابور. سعة كل طابور
// ١٠ نقاط أساسية + ٩ إضافية = ١٩، فوق سقف الزبائن الطبيعي (١٧).
mmRuntime.QUEUE_EXTRA = (() => { const l = mmRuntime.QUEUE_SPOTS[mmRuntime.QUEUE_SPOTS.length - 1];
  return [[l[0] + 1, l[1]], [l[0] + 2, l[1]], [l[0] + 3, l[1]], [l[0] + 3, l[1] - 1.13],
    [l[0] + 2, l[1] - 1.13], [l[0] + 1, l[1] - 1.13], [l[0], l[1] - 1.13], [l[0] - 1, l[1] - 1.13], [l[0] - 2, l[1] - 1.13]]; })();
mmRuntime.QUEUE2_EXTRA = (() => { const l = mmRuntime.QUEUE2_SPOTS[mmRuntime.QUEUE2_SPOTS.length - 1];
  return [[l[0] - 1, l[1]], [l[0] - 2, l[1]], [l[0] - 3, l[1]], [l[0] - 3, l[1] - 1.13],
    [l[0] - 2, l[1] - 1.13], [l[0] - 1, l[1] - 1.13], [l[0], l[1] - 1.13], [l[0] + 1, l[1] - 1.13], [l[0] + 2, l[1] - 1.13]]; })();
// محطة مستقلة تمامًا للتطويرات والإدارة شرق البوابة، بعيدًا عن كاونتر الكاشير
mmRuntime.MGMT_X = -16.8;
mmRuntime.MGMT_Z = -13.72;
mmRuntime.MGMT_W = 2.45;
mmRuntime.MGMT_D = 0.82;
mmRuntime.MGMT_SPOT = [mmRuntime.MGMT_X, -12.12];
mmRuntime.HELPER_SPOT = [-2.2, -10.8];
mmRuntime.GUARD_SPOT = [-3.05, -13.75];
mmRuntime.FRIDGE = { x: 8 * mmRuntime.SC, z: -29.1 * mmRuntime.SC, fix: [8 * mmRuntime.SC, -27.9 * mmRuntime.SC] };
mmRuntime.ISLAND = { x: -14 * mmRuntime.SC, z: -9.3 * mmRuntime.SC, hw: 2.5 * mmRuntime.SC, hd: 1.75 * mmRuntime.SC };
mmRuntime.GATE = { x: 0, z: mmRuntime.Z0, half: 2.4, h: 3.1 };
mmRuntime.ENTRY_IN = [0, mmRuntime.Z0 + 2.6];
mmRuntime.ENTRY_OUT = [0, mmRuntime.Z0 - 3.0];
mmRuntime.COLD = ['milk', 'cheese', 'eggs'];
mmRuntime.TSW = 320;
mmRuntime.TSH = 200;
    },
  };
}
