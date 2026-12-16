# Market Mania 3D

لعبة إدارة سوبر ماركت بـVanilla JavaScript ES Modules، من غير build step أو مكتبات أو محرك بديل.
المحرك WebGL2 مخصص، ومعه Canvas fallback وWeb Audio وPWA تعمل offline.

## التشغيل
الموديولات تحتاج HTTP: شغّل أي خادم ثابت من جذر المشروع وافتح `index.html`.
كل المسارات نسبية، فتعمل من جذر دومين أو subpath مثل GitHub Pages.

## العقد المعماري
- `js/main.js` للربط والتشغيل فقط.
- كل وحدة تصدّر `install_*` تسجّل دوالها أولًا ثم ترجع `init()`؛ ده يحافظ على رفع الدوال وترتيب تهيئة v2-8.
- Phase 1 قسّمت اللوحات والأنظمة المذكورة وفككت داخل الدوال الدوال المسجلة الثابتة فقط؛ الحالة الحية والقابلة لإعادة التعيين بقيت عبر `mmRuntime` حتى Phase 2.
- `mmRuntime` حالة اللعبة المشتركة الصريحة، و`glRuntime` حالة WebGL الخاصة. ملف runtime لا يحتوي منطق لعبة.
- مفاتيح الحفظ لم تتغير: `market-mania-3d-save` و`market-mania-3d-best`، إضافة لمفتاح الإعدادات داخل CONFIG.
- خطافات الاختبار `window.__mm` و`window.__mmt` محفوظة.

## الأقسام الحرة (v2-11)
- مفيش مكان ثابت لأي صنف: كل وحدة قسمين مستقلين في `g.slots`، ومخزون وصلاحية كل قسم في `g.sec[s] = {stock, fresh}` بنفس الرقم. القيد الوحيد النوع: رف خشب للناشف، تلاجة عصاير للمشروبات (اللبن منها)، تلاجة لحوم وجبن للحوم. نفس الصنف يتكرر في أقسام ورفوف كتير، والسعة لكل قسم.
- الفيزيائي الأول: كرتونة أي صنف واصل أو في المخزن موجودة في خانة رف استلام/مخزن مميزة حتى لو مش معروض، وحطها بإيدك في أي قسم فاضي مناسب فيتعيّن ويترص من غير إدارة. النوع الغلط أو القسم المشغول أو المليان بيترفض بسبب عربي واضح من غير تبديل صامت. الإدارة بديل: أي صنف مناسب في الكتالوج لقسم فاضي، والشيل بيرجّع بضاعة القسم ده بس.
- الزباين والعمال والأونلاين والصلاحية والبوظان بيشتغلوا على قسم معيّن (`a.sec`، حجز مرصّف لكل قسم، `line.sec`)، والطلب على الأصناف الفريدة فالتكرار ما يضاعفوش. الأسعار عامة للصنف.
- الحفظ v6 بيكتب `sec` (وإجمالي `stock` للتوافق). الحفظ القديم: المعروض الصالح لأقسامه لحد السعة والفائض للمخزن، واللي في الكتالوج أو خانة مش صالحة للمخزن كامل، واللي لا في الكتالوج ولا اتعرض عمره كان ٣ قطع وهمية من الإنشاء القديم فما بيتهدّاش. لعبة جديدة: الأقسام الأربعة الابتدائية بس فيها بضاعة بداية.

## الوحدات
| الملف | المسؤولية |
|---|---|
| `css/game.css` | كل CSS |
| `js/core/runtime.js` | عقد الحالة المشتركة فقط |
| `js/data/config.js` | CONFIG والاقتصاد الأساسي |
| `js/data/suppliers-data.js` | بيانات الموردين الثلاثة |
| `js/data/catalog-and-bays.js` | المنتجات والرفوف والخانات والمراحل المساعدة |
| `js/data/store-layout.js` | أبعاد المحل والمخزن والكاشير والإدارة |
| `js/core/math.js` | حسابات ومتجهات وألوان |
| `js/data/town-data.js` | طقس ومواسم ومنافس وسمعة وتخصيص: بيانات وتهيئة |
| `js/engine/lighting.js` | إضاءة المشهد المشتركة |
| `js/engine/camera.js` | الكاميرا ومنظورها |
| `js/engine/geometry.js` | الأوجه والمواد والمصابيح والأشكال الهندسية |
| `js/scene/people.js` | رسم الأشخاص وحركاتهم البصرية |
| `js/audio/audio.js` | Web Audio والمؤثرات والأجواء |
| `js/scene/products.js` | رسم المنتجات ثلاثية الأبعاد |
| `js/scene/text-and-icons.js` | النصوص ثلاثية الأبعاد والأيقونات |
| `js/scene/checkout-scene.js` | الكاشير الفيزيائي والإدارة والشاشات في المشهد |
| `js/scene/street-and-doors.js` | الشارع والأبواب والزجاج والمناطق |
| `js/scene/environment.js` | بيئة المحل والمخزن والرفوف |
| `js/engine/webgl-state.js` | حالة WebGL2 الخاصة والبافرز والظلال والانعكاس |
| `js/engine/shaders.js` | الشيدرز وبناء البرامج واليونيفورمز |
| `js/engine/webgl-init.js` | تهيئة WebGL2 والانعكاس والحجم |
| `js/engine/webgl-buffers.js` | تجميع الرؤوس والفهارس والأوجه |
| `js/engine/webgl-textures.js` | خامات الملصقات والشاشات |
| `js/engine/webgl-camera.js` | ربط كاميرا WebGL ورسم النطاقات |
| `js/engine/renderer.js` | الرندرر والظلال والانعكاس والملصقات |
| `js/core/dom-and-meta.js` | DOM والإعدادات المحفوظة والتنبيهات |
| `js/systems/goals-and-tutorial.js` | هدف اليوم والتعليم |
| `js/core/game-state.js` | حالة اللعبة واللاعب وإنشاء يوم جديد |
| `js/core/save.js` | تحميل وحفظ ومسح حفظ القصة |
| `js/systems/progression.js` | الإنجازات |
| `js/systems/modes.js` | التحدي اليومي ووضع التجربة |
| `js/ui/menus.js` | القوائم والبدء والاستمرار والإعدادات |
| `js/systems/employees-roster.js` | قائمة العمال المتعددين ومحطات الكاشير |
| `js/systems/suppliers.js` | الموردون والتفاوض والعقود والفواتير والديون |
| `js/systems/upgrades.js` | التغييرات المؤجلة والترقيات |
| `js/systems/days.js` | بدء اليوم الجديد |
| `js/ui/ui-state.js` | حالة واجهة الإدارة والأيقونات |
| `js/systems/economy.js` | الأسعار والأجور والتكاليف وتأثير الأمن |
| `js/systems/inventory.js` | المخزون والسلة والطلب الفوري |
| `js/systems/reputation.js` | السمعة والتقييمات |
| `js/systems/weather.js` | الطقس والطلب ومعدل العملاء وسعة العمال |
| `js/systems/maintenance.js` | أعطال المصابيح والسير والثلاجة |
| `js/systems/online-orders.js` | طلبات الأونلاين والتوصيل |
| `js/systems/cleanliness.js` | النظافة والصلاحية الحالية |
| `js/systems/town-tick.js` | حركة الحي والمؤقتات ونهاية اليوم والإعلان |
| `js/ui/town-ui.js` | واجهات الأونلاين والحي والتخصيص |
| `js/scene/town-scene.js` | رسم الحي والمطر والعربات والوسخ |
| `js/ui/management/index.js` | ربط لوحات الإدارة بترتيب التسجيل الأصلي |
| `js/ui/management/accounts.js` | الحسابات |
| `js/ui/management/workers.js` | العمال |
| `js/ui/management/ordering.js` | طلب البضاعة والسلة |
| `js/ui/management/suppliers.js` | الموردون والعقود |
| `js/ui/management/catalog.js` | الكتالوج |
| `js/ui/management/shelves.js` | الرفوف والتجهيز |
| `js/ui/shop-ui.js` | تجهيز الرفوف والإحصاءات والأسعار وربط واجهة الإدارة |
| `js/systems/store-actions.js` | الأبواب واللافتة والأفعال ونهاية اليوم |
| `js/systems/checkout-input.js` | شعاع لمس الكاشير الفيزيائي |
| `js/controls/display.js` | ملء الشاشة والحجم والجودة والاتجاه |
| `js/controls/input.js` | WASD وPointer Lock واللمس والتصوير |
| `js/systems/navigation.js` | التصادم والمشي والملاحة |
| `js/systems/customers.js` | أنواع العملاء وإنشاؤهم وحركتهم |
| `js/systems/checkout.js` | المسح والدفع والباقي والكاشيران |
| `js/systems/employees.js` | حركة المرصفين والمنظمين والحراس |
| `js/systems/events-and-courier.js` | الأحداث العشوائية والكوريير |
| `js/systems/simulation.js` | تحديث المحاكاة الرئيسي |
| `js/engine/canvas-fallback.js` | رسم Canvas fallback والشاشات الفيزيائية |
| `js/scene/first-person.js` | المنظور الأول والإيدين والدليل والساعة |
| `js/systems/shelves-and-aim.js` | وضع الرفوف الحر والتصويب للأفعال |
| `js/scene/render-and-hud.js` | تجميع المشهد وHUD |
| `js/core/loop-and-hooks.js` | حلقة اللعبة وخطافات الاختبار والإيقاف |

## النشر
`sw.js` يخزن HTML وCSS وكل ES modules والمانيفست والأيقونات بمسارات نسبية.
عند أي إصدار جديد ارفع اسم `CACHE` وحدّث `PRECACHE` من ملفات المشروع الفعلية.
