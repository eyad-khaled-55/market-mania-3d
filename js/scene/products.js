// رسم المنتجات ثلاثية الأبعاد — v2-25 Phase 5 Product Overhaul.
// 20 فئة هندسية، هوية لكل منتج من الـ100: فئة + لون + ملصق أطلس
// (gfxLabelTile) + شريط مميز + تنويع أبعاد بسيط. رسومية فقط: لا أسعار
// ولا مخزون ولا معرفات ولا أماكن. نفس drawProduct للرف والمخزن والسير
// والمحمول فالهوية واحدة في كل مكان. Canvas يرسم نفس الهندسة بلون مسطح
// (الأطلس يُتجاهل هناك)، وLow يطفئ الخامة في الشيدر ويقلل التفاصيل هنا.
export function install_products(mmRuntime) {
  mmRuntime.drawProduct = drawProduct;

  // فئة كل منتج صراحة (100/100) — الشكل يطابق طبيعة المنتج
  const FAM = {
    bread: 'loaf', apple: 'fruit', dates: 'bag',
    milk: 'carton', juice: 'carton', orange_juice: 'carton', mango_juice: 'carton',
    guava_juice: 'carton', peach_juice: 'carton', apple_juice: 'carton',
    cocktail_juice: 'carton', grape_juice: 'carton', carrot_juice: 'carton',
    lime_juice: 'carton', kids_juice: 'carton', strawberry_milk: 'carton',
    chocolate_milk: 'carton', ayran: 'carton', yoghurt_drink: 'carton',
    water: 'pet', sparkling: 'pet', mineral_water: 'pet', coconut_water: 'pet',
    tonic: 'glass', malt: 'glass', cold_coffee: 'glass', iced_tea: 'glass',
    cola: 'sodacan', soda: 'sodacan', energy: 'sodacan', sports_drink: 'sodacan',
    lemon_juice: 'pet',
    tomato_paste: 'can', tuna: 'can', sardines: 'can', chickpeas: 'can',
    beans: 'can', milk_powder: 'can', ghee: 'can', coffee: 'can',
    jam: 'jar', honey: 'jar', tahini: 'jar', olives: 'jar', pickles: 'jar',
    tea: 'box', biscuits: 'box', detergent: 'box', tissue: 'box',
    diapers: 'box', matches: 'box', batteries: 'box', soap: 'box',
    rice: 'sack', sugar: 'sack', flour: 'sack', lentils: 'sack', salt: 'sack',
    nuts: 'bag', popcorn: 'bag', chips: 'pouch', candy: 'pouch', pasta: 'pouch',
    frozen_veg: 'pouch', nuggets: 'pouch', choco: 'pouch', toothpaste: 'tube',
    oil: 'glass', candles: 'jar', foil: 'roll',
    chicken: 'tray', minced: 'tray', beef: 'tray', liver: 'tray', fish: 'tray',
    shrimp: 'tray', turkey: 'tray', burger: 'tray', kofta: 'tray',
    chicken_fillet: 'tray', frozen_chicken: 'tray',
    sausage: 'links', hotdog: 'links', mortadella: 'links',
    sausage_beef: 'links', pastirma: 'links',
    cheese: 'cheese', feta: 'cheese', roumy: 'cheese', mozzarella: 'cheese',
    smoked_cheese: 'cheese', cheese_slices: 'cheese', butter: 'cheese',
    halva: 'cheese',
    eggs: 'eggs', yoghurt: 'tub', labneh: 'tub', cream: 'tub',
    ice_cream: 'tub', tuna_salad: 'tub',
  };
  // أبعاد واقعية نسبيًا [عرض, ارتفاع, عمق] وخامة [rough, metal]
  const DIM = {
    loaf: [0.26, 0.15, 0.18, 0.9, 0], fruit: [0.14, 0.15, 0.14, 0.45, 0],
    fruitbag: [0.16, 0.20, 0.07, 0.6, 0], carton: [0.10, 0.21, 0.10, 0.55, 0],
    pet: [0.075, 0.22, 0.075, 0.18, 0], glass: [0.07, 0.21, 0.07, 0.08, 0.05],
    sodacan: [0.066, 0.15, 0.066, 0.3, 0.8], can: [0.10, 0.11, 0.10, 0.35, 0.8],
    tin: [0.11, 0.14, 0.11, 0.4, 0.7], jar: [0.085, 0.13, 0.085, 0.12, 0.05],
    box: [0.15, 0.20, 0.055, 0.85, 0], smallbox: [0.11, 0.13, 0.045, 0.8, 0],
    sack: [0.15, 0.20, 0.08, 0.9, 0], bag: [0.13, 0.19, 0.06, 0.55, 0],
    pouch: [0.14, 0.19, 0.05, 0.4, 0.15], bar: [0.15, 0.09, 0.03, 0.5, 0.1],
    tube: [0.06, 0.16, 0.045, 0.45, 0], oilbottle: [0.085, 0.23, 0.085, 0.15, 0],
    candle: [0.07, 0.16, 0.07, 0.6, 0], roll: [0.16, 0.06, 0.06, 0.3, 0.6],
    tray: [0.18, 0.085, 0.135, 0.35, 0], links: [0.17, 0.07, 0.12, 0.4, 0],
    cheese: [0.16, 0.11, 0.12, 0.5, 0], eggs: [0.19, 0.12, 0.14, 0.9, 0],
    tub: [0.11, 0.10, 0.11, 0.45, 0],
  };
  mmRuntime.PRODUCT_FAMILIES = FAM;
  mmRuntime.productFamilyOf = (id) => FAM[id] || null;

  function drawProduct(i, x, y, z, k, region) {
    const { ball, boxR, cylY, frustum } = mmRuntime;
    const it = mmRuntime.ITEMS[i], col = it.color;
    if (mmRuntime.MODEL_STATS) mmRuntime.MODEL_STATS.products++;
    k = k || 1;
    const fam = FAM[it.id] || (it.cat === 'drink' ? 'pet' : it.cat === 'meat' ? 'tray' : 'box');
    const d0 = DIM[fam];
    // تنويع هوية بسيط ثابت لكل منتج (لا عشوائية وقت الرسم)
    const v = i % 5, hv = 0.94 + v * 0.03, wv = 1.06 - v * 0.03;
    const W = d0[0] * wv * k, H = d0[1] * hv * k, D = d0[2] * k;
    const tile = mmRuntime.gfxLabelTile ? mmRuntime.gfxLabelTile(it.id) : undefined;
    const mat = { region, rough: d0[3], metal: d0[4] };
    const seg = (mmRuntime.gfx && mmRuntime.gfx.preset === 'low') || (mmRuntime.qLevel || 0) >= 2 ? 10 : 16;

    // مسافة الكاميرا: LOD تدريجي — بعيد صندوق بهوية وملصق، متوسط تفاصيل أقل
    let dep = 0;
    {
      const wp = mmRuntime.TF ? mmRuntime.tfp(x, z) : [x, z];
      const cam = mmRuntime.cam;
      if (cam) dep = (wp[0] - cam.p[0]) * cam.f[0] + (y - cam.p[1]) * cam.f[1] + (wp[1] - cam.p[2]) * cam.f[2];
    }
    const farAt = ((mmRuntime.qLevel || 0) >= 2 ? 10 : 15) * k;
    if (dep > farAt) {
      boxR(x, y + H / 2, z, W, H, D, 0, 0, 0, col, { ...mat, grad: true });
      boxR(x, y + H * 0.52, z + D / 2 + 0.002 * k, W * 0.78, H * 0.5, 0.004 * k, 0, 0, 0,
        '#ffffff', { region, tex: tile, rough: 0.6 });
      return;
    }
    const det = dep > 7 * k || (mmRuntime.gfx && mmRuntime.gfx.preset === 'low') ? 0 : 1;
    // ملصق أمامي: نمط أطلس المنتج + شريط بلونه — الهوية من مسافة اللعب
    const label = (lw, lh, ly, lz) => {
      boxR(x, y + ly, z + lz, lw, lh, 0.005 * k, 0, 0, 0, '#ffffff',
        { region, tex: tile, rough: 0.55 });
      if (det) boxR(x, y + ly - lh * 0.62, z + lz + 0.001 * k, lw, lh * 0.16, 0.005 * k,
        0, 0, 0, col, { region, rough: 0.55 });
    };
    const B = (cx, cy, cz, sx, sy, sz, c, o) =>
      boxR(x + cx * k, y + cy * k, z + cz * k, sx * k, sy * k, sz * k, 0, 0, 0, c, o || mat);
    const C = (cy, r1, r2, h, c, o) =>
      cylY(x, y + cy * k, z, r1 * k, r2 * k, h * k, c, { ...mat, seg, ...(o || {}) });

    switch (fam) {
      case 'loaf':
        ball(x, y + H * 0.46, z, W / 2, H * 0.5, D / 2, col, { seg: 7, rings: 3, ...mat });
        if (det) for (const s of [-0.05, 0, 0.05])
          boxR(x + s * k, y + H * 0.92, z, 0.035 * k, 0.014 * k, D * 0.55, 0, 0, 0.5, '#a9743d', mat);
        break;
      case 'fruit':
        ball(x, y + H * 0.44, z, W / 2, H * 0.46, D / 2, col, { seg: 7, rings: 3, ...mat });
        B(0, H / k * 0.94, 0, 0.014, 0.035, 0.014, '#5b3b1e');
        if (det) boxR(x + 0.03 * k, y + H * 0.98, z, 0.05 * k, 0.012 * k, 0.03 * k, 0, 0, 0.3, '#4c8c3f', mat);
        break;
      case 'bag': case 'pouch':
        frustum(x, y + H * 0.42, z, W, D, W * 0.92, D * 0.8, H * 0.84, 0, col, { ...mat, grad: true });
        B(0, H / k * 0.9, 0, W / k * 0.94, 0.028, D / k * 0.5, '#ffffff');
        label(W * 0.72, H * 0.46, H * 0.44, D * 0.46);
        if (it.id === 'dates' && det) for (const s of [-0.035, 0.035])
          ball(x + s * k, y + H * 0.2, z + D * 0.42, 0.026 * k, 0.032 * k, 0.02 * k, col, { seg: 5, rings: 2, ...mat });
        break;
      case 'carton':
        B(0, H / k * 0.4, 0, W / k, H / k * 0.8, D / k, '#f7fafc');
        frustum(x, y + H * 0.88, z, W, D, W * 0.2, D * 0.2, H * 0.16, 0, col, mat);
        B(0, H / k * 0.99, 0, W / k * 0.55, 0.018, D / k * 0.3, col);
        label(W * 0.8, H * 0.52, H * 0.42, D / 2 + 0.003 * k);
        break;
      case 'pet': case 'glass': {
        const r = W / 2 / k;
        C(0, r, r, H / k * 0.62, col, { grad: true });
        C(H / k * 0.62, r, r * 0.42, H / k * 0.2, col);
        C(H / k * 0.82, r * 0.42, r * 0.42, H / k * 0.1, col);
        C(H / k * 0.92, r * 0.5, r * 0.5, H / k * 0.08, fam === 'glass' ? '#c8a24a' : '#f2f2f2',
          { metal: fam === 'glass' ? 0.7 : 0, rough: 0.35 });
        // ملصق ملفوف بخامة الأطلس
        cylY(x, y + H * 0.16, z, (r + 0.0015) * k, (r + 0.0015) * k, H * 0.36, '#ffffff',
          { region, seg, notop: true, tex: tile, uvRepeat: 2, rough: 0.55, bias: -0.002 });
        if (it.id === 'oil' && det) B(r * 0.95, H / k * 0.68, 0, 0.018, H / k * 0.3, 0.02, col);
        break;
      }
      case 'sodacan': case 'can': {
        const r = W / 2 / k;
        C(0, r, r, H / k, col, { grad: true, topCol: '#e9edf0' });
        cylY(x, y + H * 0.14, z, (r + 0.0012) * k, (r + 0.0012) * k, H * 0.62, '#ffffff',
          { region, seg, notop: true, tex: tile, uvRepeat: 2, rough: 0.4, metal: 0.5, bias: -0.002 });
        if (det) C(H / k * 0.97, r * 0.82, r * 0.82, 0.008, '#cfd5db', { metal: 0.85, rough: 0.25 });
        break;
      }
      case 'jar': {
        const r = W / 2 / k;
        C(0, r, r * 0.94, H / k * 0.82, col, { grad: true });
        C(H / k * 0.82, r * 1.02, r * 1.02, H / k * 0.18, '#8a6d3b', { metal: 0.6, rough: 0.35 });
        label(W * 0.74, H * 0.44, H * 0.42, r * k + 0.003 * k);
        break;
      }
      case 'box':
        B(0, H / k / 2, 0, W / k, H / k, D / k, col, { ...mat, grad: true });
        if (det) B(0, H / k * 0.97, 0, W / k * 0.96, 0.012, D / k * 0.9, '#ffffff');
        label(W * 0.82, H * 0.58, H * 0.5, D / 2 + 0.003 * k);
        break;
      case 'sack':
        frustum(x, y + H * 0.44, z, W, D, W * 0.86, D * 0.82, H * 0.88, 0, col, { ...mat, grad: true });
        B(0, H / k * 0.94, 0, W / k * 0.8, 0.03, D / k * 0.6, '#e8dcc0');
        label(W * 0.74, H * 0.48, H * 0.46, D * 0.48);
        break;
      case 'bar':
        B(0, H / k / 2, 0, W / k, H / k, D / k, col, { ...mat, grad: true });
        if (det) for (let s = -2; s <= 2; s++)
          B(s * W / k * 0.18, H / k * 0.52, D / k * 0.52, W / k * 0.13, H / k * 0.7, 0.006, '#8a5a33');
        label(W * 0.6, H * 0.55, H * 0.5, D / 2 + 0.006 * k);
        break;
      case 'tube':
        frustum(x, y + H * 0.42, z, W, D, W * 0.55, D * 0.55, H * 0.84, 0, '#ffffff', { ...mat, grad: true });
        C(H / k * 0.88, W / k * 0.3, W / k * 0.3, H / k * 0.12, col);
        label(W * 0.78, H * 0.42, H * 0.42, D * 0.46);
        break;
      case 'candle':
        C(0, W / 2 / k, W / 2 / k, H / k * 0.88, col, { grad: true });
        if (det) B(0, H / k * 0.94, 0, 0.008, H / k * 0.12, 0.008, '#333333');
        label(W * 0.8, H * 0.4, H * 0.44, W / 2 + 0.003 * k);
        break;
      case 'roll':
        boxR(x, y + H / 2, z, W, H, D, 0, 0, 0, col, { ...mat, grad: true });
        if (det) boxR(x + W * 0.3, y + H * 0.5, z + D * 0.4, W * 0.4, H * 0.7, 0.004 * k, 0, 0, -0.25, '#e8e8e8', mat);
        label(W * 0.5, H * 0.7, H * 0.5, D / 2 + 0.003 * k);
        break;
      case 'tray': case 'links': {
        B(0, 0.02, 0, W / k, 0.04, D / k, '#f3f3f3');
        if (fam === 'tray') {
          ball(x, y + H * 0.62, z, W * 0.4, H * 0.36, D * 0.4, col, { seg: 7, rings: 3, ...mat });
          if (det) ball(x - W * 0.18, y + H * 0.7, z + D * 0.1, W * 0.2, H * 0.24, D * 0.22, col, { seg: 5, rings: 2, ...mat });
        } else if (det) {
          for (const s of [-0.32, 0, 0.32])
            boxR(x + s * W, y + H * 0.66, z, W * 0.24, H * 0.42, D * 0.78, 0, 0, 0.12, col, mat);
        } else B(0, H / k * 0.66, 0, W / k * 0.88, H / k * 0.42, D / k * 0.8, col);
        // غلاف شفاف بلمعة حسب الجودة (Low: بلا غلاف)
        if (!(mmRuntime.gfx && mmRuntime.gfx.preset === 'low'))
          B(0, H / k * 0.72, 0, W / k * 0.96, H / k * 0.5, D / k * 0.94, '#d6ecf7',
            { region, alpha: 0.16, rough: 0.08, noedge: true });
        label(W * 0.52, H * 0.52, H * 0.5, D / 2 + 0.003 * k);
        break;
      }
      case 'cheese':
        B(0, H / k / 2, 0, W / k, H / k, D / k, col, { ...mat, grad: true });
        if (det) for (const s of [[-0.3, 0.6], [0.15, 0.35], [0.32, 0.68]])
          ball(x + s[0] * W, y + H * s[1], z + D / 2, 0.016 * k, 0.013 * k, 0.006 * k,
            '#e0a800', { seg: 5, rings: 2, ...mat });
        label(W * 0.62, H * 0.52, H * 0.5, D / 2 + 0.005 * k);
        break;
      case 'eggs':
        B(0, H / k * 0.36, 0, W / k, H / k * 0.72, D / k, '#e6d7b8');
        B(0, H / k * 0.78, 0, W / k * 0.94, 0.014, D / k * 0.92, '#d9c9a8');
        if (det) for (let e = -1; e <= 1; e++)
          ball(x + e * W * 0.3, y + H * 0.86, z, 0.026 * k, 0.024 * k, 0.026 * k, '#fbf6ea', { seg: 5, rings: 2, ...mat });
        label(W * 0.56, H * 0.44, H * 0.4, D / 2 + 0.003 * k);
        break;
      case 'tub': {
        const r = W / 2 / k;
        C(0, r * 0.86, r, H / k * 0.86, '#ffffff', { grad: true });
        C(H / k * 0.86, r * 1.04, r * 1.04, H / k * 0.14, col);
        label(W * 0.72, H * 0.44, H * 0.44, r * k * 0.94 + 0.003 * k);
        break;
      }
      default:
        B(0, H / k / 2, 0, W / k, H / k, D / k, col, { ...mat, grad: true });
        label(W * 0.8, H * 0.55, H * 0.5, D / 2 + 0.003 * k);
    }
  }

  return {
    init() {
      mmRuntime.CANS = new Set(['tomato_paste', 'tuna', 'sardines', 'chickpeas', 'beans', 'jam', 'honey', 'halva']);
    },
  };
}
