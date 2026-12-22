// حالة WebGL2 الخاصة والبافرز والظلال والانعكاس.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_glState(mmRuntime, glRuntime) {
  



  return {
    init() {
glRuntime.R = { on: false, err: null, dbg: {} };
glRuntime.gl = null;
glRuntime.cv = null;
glRuntime.progMain = null;
glRuntime.progShadow = null;
glRuntime.vao = null;
glRuntime.vbo = null;
glRuntime.ebo = null;
glRuntime.V = new Float32Array(16 * 60000); // v2-25: +aUV vec2
glRuntime.vn = 0;
// vertices (13 floats)
glRuntime.iFlat = new Uint32Array(30000);
glRuntime.nFlat = 0;
glRuntime.iBase = new Uint32Array(30000);
glRuntime.nBase = 0;
glRuntime.iDyn = new Uint32Array(60000);
glRuntime.nDyn = 0;
glRuntime.iAl = new Uint32Array(6000);
glRuntime.nAl = 0;
glRuntime.alFaces = [];
glRuntime.alPool = [];   // كائنات alpha معاد استخدامها
glRuntime.alN = 0;
glRuntime._idxHash = null;   // بصمة فهارس آخر رفع، لتخطي إعادة الرفع المطابقة
glRuntime._idxTotal = -1;
glRuntime.vboCap = 0;
glRuntime.eboCap = 0;
glRuntime.labels = [];
// {tex,x,y,w,h,z,a,base}
glRuntime.texCache = new Map();
glRuntime.screenTex = new Map();
// شاشتا الكمبيوتر: خامة ثابتة لكل شاشة، بتتحدث بس لما محتواها يتغير
glRuntime.shFbo = null;
glRuntime.shTex = null;
glRuntime.rfFbo = null;
glRuntime.rfTex = null;
glRuntime.rfDepth = null;
glRuntime.rfW = 0;
glRuntime.rfH = 0;
glRuntime.SH_W = 2048;
glRuntime.SH_H = 1024;
glRuntime.sprProg = null;
glRuntime.quadBuf = null;
glRuntime.dummyTex = null;
glRuntime.U = {};
glRuntime.LAMPS_GL = [];
glRuntime.contextListeners = false;
glRuntime.FOGC = [150 / 255, 128 / 255, 100 / 255];
glRuntime.lampData = new Float32Array(48);
    },
  };
}
