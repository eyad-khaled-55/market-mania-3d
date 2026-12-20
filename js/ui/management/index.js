// ربط لوحات الإدارة فقط، بنفس ترتيب تسجيل management-panels.js الأصلي.
import { accountsPanel } from './accounts.js';
import { workersPanel } from './workers.js';
import { orderingPanel } from './ordering.js';
import { suppliersPanel } from './suppliers.js';
import { catalogPanel } from './catalog.js';
import { shelvesPanel } from './shelves.js';

export function install_management(mmRuntime) {
  // عرض مبسط مشترك للقوائم الداخلية: عنوان وسطر فايدة وملخص، وتفاصيل مطوية.
  mmRuntime.sumGrid = (cards) => '<div class="mm-sumgrid">' + cards.map((c) => '<div class="mm-sumcard ' + (c[2] || '') + '"><small>' + c[0] + '</small><b>' + c[1] + '</b></div>').join('') + '</div>';
  mmRuntime.simpleHead = (title, line, cards) => '<section class="mm-simple-head"><h2>' + title + '</h2><p>' + line + '</p>' +
    (cards && cards.length ? mmRuntime.sumGrid(cards) : '') + '</section>';
  mmRuntime.simpleFold = (title, body, cls) => '<details class="mm-fold ' + (cls || '') + '"><summary>' + title + '</summary><div class="mm-fold-b">' + body + '</div></details>';
  const accounts = accountsPanel(mmRuntime);
  const workers = workersPanel(mmRuntime);
  const ordering = orderingPanel(mmRuntime);
  const suppliers = suppliersPanel(mmRuntime);
  const catalog = catalogPanel(mmRuntime);
  const shelves = shelvesPanel(mmRuntime);
  mmRuntime.rateOf = accounts.rateOf;
  mmRuntime.accHTML = accounts.accHTML;
  mmRuntime.accSummary = accounts.accSummary;
  mmRuntime.staffHTML = workers.staffHTML;
  mmRuntime.shortagePlan = ordering.shortagePlan;
  mmRuntime.cartBarHTML = ordering.cartBarHTML;
  mmRuntime.supplierSelectorHTML = suppliers.supplierSelectorHTML;
  mmRuntime.contractSummaryHTML = suppliers.contractSummaryHTML;
  mmRuntime.refreshContractSummary = suppliers.refreshContractSummary;
  mmRuntime.suppliersHTML = suppliers.suppliersHTML;
  mmRuntime.refreshCartBar = ordering.refreshCartBar;
  mmRuntime.applyOrderFilter = ordering.applyOrderFilter;
  mmRuntime.orderHTML = ordering.orderHTML;
  mmRuntime.whereIs = catalog.whereIs;
  mmRuntime.catalogHTML = catalog.catalogHTML;
  mmRuntime.shelfQueueHTML = shelves.shelfQueueHTML;
  mmRuntime.fitHTML = shelves.fitHTML;

  return {
    init() {

    },
  };
}
