// رسم المنتجات ثلاثية الأبعاد.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_products(mmRuntime) {
  mmRuntime.drawProduct = drawProduct;

function drawProduct(i, x, y, z, k, region) {
  const it = mmRuntime.ITEMS[i], col = it.color;
  k = k || 1;
  if (it.id === 'bread') {
    mmRuntime.ball(x, y + 0.07 * k, z, 0.13 * k, 0.075 * k, 0.09 * k, col, { seg: 7, rings: 3, region });
    mmRuntime.boxR(x - 0.05 * k, y + 0.105 * k, z, 0.05 * k, 0.018 * k, 0.10 * k, 0, 0, 0.5, '#a9743d', { region });
    mmRuntime.boxR(x + 0.05 * k, y + 0.105 * k, z, 0.05 * k, 0.018 * k, 0.10 * k, 0, 0, 0.5, '#a9743d', { region });
  } else if (it.id === 'milk') {
    mmRuntime.boxR(x, y + 0.08 * k, z, 0.115 * k, 0.16 * k, 0.115 * k, 0, 0, 0, '#f7fafc', { region });
    mmRuntime.boxR(x, y + 0.18 * k, z, 0.055 * k, 0.05 * k, 0.055 * k, 0, 0, 0, '#e8f1f6', { region });
    mmRuntime.boxR(x, y + 0.215 * k, z, 0.07 * k, 0.022 * k, 0.07 * k, 0, 0, 0, '#2b6cb0', { region });
    mmRuntime.boxR(x, y + 0.075 * k, z + 0.062 * k, 0.08 * k, 0.06 * k, 0.008 * k, 0, 0, 0, '#8ecae6', { region });
  } else if (it.id === 'apple') {
    mmRuntime.ball(x, y + 0.065 * k, z, 0.07 * k, 0.065 * k, 0.07 * k, col, { seg: 7, rings: 3, region });
    mmRuntime.boxR(x, y + 0.135 * k, z, 0.014 * k, 0.035 * k, 0.014 * k, 0, 0, 0, '#5b3b1e', { region });
    mmRuntime.boxR(x + 0.03 * k, y + 0.145 * k, z, 0.05 * k, 0.012 * k, 0.03 * k, 0, 0, 0.3, '#4c8c3f', { region });
  } else if (it.id === 'cheese') {
    mmRuntime.boxR(x, y + 0.055 * k, z, 0.17 * k, 0.11 * k, 0.13 * k, 0, 0, 0, col, { region, grad: true });
    mmRuntime.boxR(x, y + 0.055 * k, z + 0.068 * k, 0.10 * k, 0.05 * k, 0.008 * k, 0, 0, 0, '#e0a800', { region });
  } else if (it.id === 'eggs') {
    mmRuntime.boxR(x, y + 0.045 * k, z, 0.19 * k, 0.085 * k, 0.14 * k, 0, 0, 0, '#f0e2c4', { region });
    mmRuntime.boxR(x, y + 0.09 * k, z, 0.16 * k, 0.012 * k, 0.11 * k, 0, 0, 0, '#d9c9a8', { region });
    for (let e = -1; e <= 1; e++) mmRuntime.ball(x + e * 0.05 * k, y + 0.095 * k, z, 0.026 * k, 0.024 * k, 0.026 * k, '#fbf6ea', { seg: 5, rings: 2, region });
  } else if (it.cat === 'drink') {
    mmRuntime.cylY(x, y, z, 0.036 * k, 0.036 * k, 0.12 * k, col, { region, grad: true });
    mmRuntime.cylY(x, y + 0.12 * k, z, 0.036 * k, 0.017 * k, 0.05 * k, col, { region, seg: 14 });
    mmRuntime.cylY(x, y + 0.17 * k, z, 0.019 * k, 0.019 * k, 0.03 * k, '#f2f2f2', { region, seg: 10 });
    mmRuntime.cylY(x, y + 0.03 * k, z, 0.0375 * k, 0.0375 * k, 0.07 * k, '#ffffff', { region, notop: true, bias: -0.002 });
    mmRuntime.cylY(x, y + 0.055 * k, z, 0.0385 * k, 0.0385 * k, 0.02 * k, col, { region, notop: true, bias: -0.003 });
  } else if (mmRuntime.CANS.has(it.id)) {
    mmRuntime.cylY(x, y, z, 0.05 * k, 0.05 * k, 0.1 * k, '#cfd5db', { region, grad: true, seg: 18, topCol: '#e9edf0' });
    mmRuntime.cylY(x, y + 0.012 * k, z, 0.0508 * k, 0.0508 * k, 0.076 * k, col, { region, notop: true, seg: 18, bias: -0.003 });
    mmRuntime.cylY(x, y + 0.04 * k, z, 0.0513 * k, 0.0513 * k, 0.022 * k, '#fff4d6', { region, notop: true, seg: 18, bias: -0.004 });
  } else if (it.cat === 'meat') {
    mmRuntime.boxR(x, y + 0.025 * k, z, 0.17 * k, 0.045 * k, 0.13 * k, 0, 0, 0, '#f3f3f3', { region });
    mmRuntime.boxR(x, y + 0.06 * k, z, 0.145 * k, 0.04 * k, 0.105 * k, 0, 0, 0, col, { region, grad: true });
  } else {
    mmRuntime.frustum(x, y + 0.075 * k, z, 0.14 * k, 0.056 * k, 0.136 * k, 0.05 * k, 0.15 * k, 0, col, { region, grad: true });
    mmRuntime.frustum(x, y + 0.168 * k, z, 0.136 * k, 0.05 * k, 0.118 * k, 0.03 * k, 0.036 * k, 0, col, { region });
    mmRuntime.boxR(x, y + 0.19 * k, z, 0.12 * k, 0.012 * k, 0.026 * k, 0, 0, 0, '#ffffff', { region });
    mmRuntime.boxR(x, y + 0.08 * k, z + 0.0285 * k, 0.108 * k, 0.07 * k, 0.006 * k, 0, 0, 0, '#fff4d6', { region });
    mmRuntime.boxR(x, y + 0.08 * k, z + 0.0325 * k, 0.07 * k, 0.026 * k, 0.004 * k, 0, 0, 0, '#d9a441', { region });
    mmRuntime.boxR(x, y + 0.115 * k, z + 0.0325 * k, 0.098 * k, 0.012 * k, 0.004 * k, 0, 0, 0, '#c0392b', { region });
  }
}

  return {
    init() {
// ---------- المنتجات على الرفوف ----------
mmRuntime.CANS = new Set(['tomato_paste', 'tuna', 'sardines', 'chickpeas', 'beans', 'jam', 'honey', 'halva']);
    },
  };
}
