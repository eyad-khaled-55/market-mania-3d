// حالة واجهة الإدارة والأيقونات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_uiState(mmRuntime) {
  mmRuntime.icoImg = icoImg;

function icoImg(id) {
    const { drawIcon } = mmRuntime;
    if (!mmRuntime.icoCache[id]) { const c = document.createElement('canvas'); c.width = c.height = 64; drawIcon(c.getContext('2d'), id, 32, 32, 22); mmRuntime.icoCache[id] = c.toDataURL(); }
    return '<img class="mm-ico" src="' + mmRuntime.icoCache[id] + '" alt="">';
  }

  return {
    init() {
// ---------- المورد / الأسعار / الحساب ----------
mmRuntime.ui = { open: false, mode: 'day', tab: 'order', flash: null, sub: 'order', pick: -1, station: 'mgmt', orderQ: '', orderFilter: 'all', shelfQty: { shelf: 1, juice: 1, meat: 1 }, contractQty: {}, negReq: {}, payAmt: {} };
mmRuntime.sp = mmRuntime.box.querySelector('#mm-sp');
mmRuntime.pbtn = mmRuntime.box.querySelector('#mm-pb');
mmRuntime.abtn = mmRuntime.box.querySelector('#mm-act');
mmRuntime.PHONE_SVG_OLD = '<svg width="11" height="17" viewBox="0 0 12 18"><rect x="1" y="1" width="10" height="16" rx="2.2" fill="none" stroke="#ffd166" stroke-width="1.7"/><circle cx="6" cy="14" r="1.1" fill="#ffd166"/></svg>';
mmRuntime.carton = mmRuntime.E.cartonSize;
mmRuntime.icoCache = {};
    },
  };
}
