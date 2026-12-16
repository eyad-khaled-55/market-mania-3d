// بيانات الموردين الثلاثة.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_suppliersData(mmRuntime) {
  return {
    init() {
// موردون خياليون: نفس الأصناف، لكن تخصص وسعر وسرعة وسداد وخصم كمية مختلفين.
mmRuntime.SUPPLIERS = [
  { id:'nile', ico:'🌊', name:'النيل للجملة', short:'النيل', eta:20, terms:3, maxDisc:8, cat:{dry:0.94,drink:1.04,meat:1.02}, tiers:[[10,3],[25,6],[60,10]], note:'أقوى في الناشف والبقالة' },
  { id:'delta', ico:'⚡', name:'الدلتا إكسبريس', short:'الدلتا', eta:10, terms:2, maxDisc:7, cat:{dry:1.05,drink:0.93,meat:1.06}, tiers:[[8,2],[20,5],[50,8]], note:'أسرع توصيل وأقوى في المشروبات' },
  { id:'saeed', ico:'🧊', name:'الصعيد للتبريد', short:'الصعيد', eta:32, terms:5, maxDisc:10, cat:{dry:1.02,drink:1.01,meat:0.90}, tiers:[[12,4],[30,8],[75,12]], note:'أقوى في اللحوم والجبن وسداد أطول' },
];
    },
  };
}
