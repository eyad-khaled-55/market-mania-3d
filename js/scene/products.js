// رسم المنتجات ثلاثية الأبعاد.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_products(mmRuntime) {
  mmRuntime.drawProduct = drawProduct;

function drawProduct(i, x, y, z, k, region) {
    const { ball, boxR, cylY, frustum } = mmRuntime;
  const it = mmRuntime.ITEMS[i], col = it.color;
  k = k || 1;
  // LOD بعيد: بعد 15م المنتج ~8px، صندوق واحد بنفس الأبعاد واللون بدل
  // أسطوانات/كرات متعددة. القريب زي ما هو حرفيًا.
  {
    const wp = mmRuntime.TF ? mmRuntime.tfp(x, z) : [x, z];
    const cam = mmRuntime.cam;
    const dep = (wp[0] - cam.p[0]) * cam.f[0] + (y - cam.p[1]) * cam.f[1] + (wp[1] - cam.p[2]) * cam.f[2];
    // مرحلة 6: عند تدهور الجودة (q>=2) صندوق LOD من 10م بدل 15م؛
    // الجودة العادية كما هي حرفيًا.
    if (dep > ((mmRuntime.qLevel || 0) >= 2 ? 10 : 15) * k) {
      const dims = it.id === 'bread' ? [0.26, 0.15, 0.18, col] : it.id === 'milk' ? [0.115, 0.23, 0.115, '#f7fafc'] :
        it.id === 'apple' ? [0.14, 0.14, 0.14, col] : it.id === 'cheese' ? [0.17, 0.11, 0.13, col] :
        it.id === 'eggs' ? [0.19, 0.12, 0.14, '#f0e2c4'] : it.cat === 'drink' ? [0.075, 0.20, 0.075, col] :
        mmRuntime.CANS.has(it.id) ? [0.10, 0.10, 0.10, col] : it.cat === 'meat' ? [0.17, 0.08, 0.13, col] :
        [0.14, 0.19, 0.056, col];
      boxR(x, y + dims[1] * k / 2, z, dims[0] * k, dims[1] * k, dims[2] * k, 0, 0, 0, dims[3], { region, grad: true });
      return;
    }
  }
  // v2-24: شكل موديل مميز لكل فئة خلف flag (البعيد صندوق LOD فوق كما هو)
  if (mmRuntime.modelProduct && mmRuntime.modelProduct(i, x, y, z, k, region)) return;
  if (it.id === 'bread') {
    ball(x, y + 0.07 * k, z, 0.13 * k, 0.075 * k, 0.09 * k, col, { seg: 7, rings: 3, region });
    boxR(x - 0.05 * k, y + 0.105 * k, z, 0.05 * k, 0.018 * k, 0.10 * k, 0, 0, 0.5, '#a9743d', { region });
    boxR(x + 0.05 * k, y + 0.105 * k, z, 0.05 * k, 0.018 * k, 0.10 * k, 0, 0, 0.5, '#a9743d', { region });
  } else if (it.id === 'milk') {
    boxR(x, y + 0.08 * k, z, 0.115 * k, 0.16 * k, 0.115 * k, 0, 0, 0, '#f7fafc', { region });
    boxR(x, y + 0.18 * k, z, 0.055 * k, 0.05 * k, 0.055 * k, 0, 0, 0, '#e8f1f6', { region });
    boxR(x, y + 0.215 * k, z, 0.07 * k, 0.022 * k, 0.07 * k, 0, 0, 0, '#2b6cb0', { region });
    boxR(x, y + 0.075 * k, z + 0.062 * k, 0.08 * k, 0.06 * k, 0.008 * k, 0, 0, 0, '#8ecae6', { region });
  } else if (it.id === 'apple') {
    ball(x, y + 0.065 * k, z, 0.07 * k, 0.065 * k, 0.07 * k, col, { seg: 7, rings: 3, region });
    boxR(x, y + 0.135 * k, z, 0.014 * k, 0.035 * k, 0.014 * k, 0, 0, 0, '#5b3b1e', { region });
    boxR(x + 0.03 * k, y + 0.145 * k, z, 0.05 * k, 0.012 * k, 0.03 * k, 0, 0, 0.3, '#4c8c3f', { region });
  } else if (it.id === 'cheese') {
    boxR(x, y + 0.055 * k, z, 0.17 * k, 0.11 * k, 0.13 * k, 0, 0, 0, col, { region, grad: true });
    boxR(x, y + 0.055 * k, z + 0.068 * k, 0.10 * k, 0.05 * k, 0.008 * k, 0, 0, 0, '#e0a800', { region });
  } else if (it.id === 'eggs') {
    boxR(x, y + 0.045 * k, z, 0.19 * k, 0.085 * k, 0.14 * k, 0, 0, 0, '#f0e2c4', { region });
    boxR(x, y + 0.09 * k, z, 0.16 * k, 0.012 * k, 0.11 * k, 0, 0, 0, '#d9c9a8', { region });
    for (let e = -1; e <= 1; e++) ball(x + e * 0.05 * k, y + 0.095 * k, z, 0.026 * k, 0.024 * k, 0.026 * k, '#fbf6ea', { seg: 5, rings: 2, region });
  } else if (it.cat === 'drink') {
    cylY(x, y, z, 0.036 * k, 0.036 * k, 0.12 * k, col, { region, grad: true });
    cylY(x, y + 0.12 * k, z, 0.036 * k, 0.017 * k, 0.05 * k, col, { region, seg: 14 });
    cylY(x, y + 0.17 * k, z, 0.019 * k, 0.019 * k, 0.03 * k, '#f2f2f2', { region, seg: 10 });
    cylY(x, y + 0.03 * k, z, 0.0375 * k, 0.0375 * k, 0.07 * k, '#ffffff', { region, notop: true, bias: -0.002 });
    cylY(x, y + 0.055 * k, z, 0.0385 * k, 0.0385 * k, 0.02 * k, col, { region, notop: true, bias: -0.003 });
  } else if (mmRuntime.CANS.has(it.id)) {
    cylY(x, y, z, 0.05 * k, 0.05 * k, 0.1 * k, '#cfd5db', { region, grad: true, seg: 18, topCol: '#e9edf0' });
    cylY(x, y + 0.012 * k, z, 0.0508 * k, 0.0508 * k, 0.076 * k, col, { region, notop: true, seg: 18, bias: -0.003 });
    cylY(x, y + 0.04 * k, z, 0.0513 * k, 0.0513 * k, 0.022 * k, '#fff4d6', { region, notop: true, seg: 18, bias: -0.004 });
  } else if (it.cat === 'meat') {
    boxR(x, y + 0.025 * k, z, 0.17 * k, 0.045 * k, 0.13 * k, 0, 0, 0, '#f3f3f3', { region });
    boxR(x, y + 0.06 * k, z, 0.145 * k, 0.04 * k, 0.105 * k, 0, 0, 0, col, { region, grad: true });
  } else {
    frustum(x, y + 0.075 * k, z, 0.14 * k, 0.056 * k, 0.136 * k, 0.05 * k, 0.15 * k, 0, col, { region, grad: true });
    frustum(x, y + 0.168 * k, z, 0.136 * k, 0.05 * k, 0.118 * k, 0.03 * k, 0.036 * k, 0, col, { region });
    boxR(x, y + 0.19 * k, z, 0.12 * k, 0.012 * k, 0.026 * k, 0, 0, 0, '#ffffff', { region });
    boxR(x, y + 0.08 * k, z + 0.0285 * k, 0.108 * k, 0.07 * k, 0.006 * k, 0, 0, 0, '#fff4d6', { region });
    boxR(x, y + 0.08 * k, z + 0.0325 * k, 0.07 * k, 0.026 * k, 0.004 * k, 0, 0, 0, '#d9a441', { region });
    boxR(x, y + 0.115 * k, z + 0.0325 * k, 0.098 * k, 0.012 * k, 0.004 * k, 0, 0, 0, '#c0392b', { region });
  }
}

  return {
    init() {
// ---------- المنتجات على الرفوف ----------
mmRuntime.CANS = new Set(['tomato_paste', 'tuna', 'sardines', 'chickpeas', 'beans', 'jam', 'honey', 'halva']);
    },
  };
}
