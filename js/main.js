// Market Mania 3D — نقطة التشغيل والربط فقط.
// ترتيب init هو ترتيب عبارات v2-8 الأصلي: بيانات ومشهد، ثم محرك WebGL2، ثم أنظمة اللعبة.
import { createRuntime, createGlRuntime } from './core/runtime.js';
import { install_config } from './data/config.js';
import { install_suppliersData } from './data/suppliers-data.js';
import { install_catalog } from './data/catalog-and-bays.js';
import { install_layout } from './data/store-layout.js';
import { install_math } from './core/math.js';
import { install_townData } from './data/town-data.js';
import { install_lighting } from './engine/lighting.js';
import { install_camera } from './engine/camera.js';
import { install_geometry } from './engine/geometry.js';
import { install_people } from './scene/people.js';
import { install_models } from './scene/models.js';
import { install_audio } from './audio/audio.js';
import { install_products } from './scene/products.js';
import { install_text } from './scene/text-and-icons.js';
import { install_checkoutScene } from './scene/checkout-scene.js';
import { install_street } from './scene/street-and-doors.js';
import { install_environment } from './scene/environment.js';
import { install_glState } from './engine/webgl-state.js';
import { install_shaders } from './engine/shaders.js';
import { install_glInit } from './engine/webgl-init.js';
import { install_glBuffers } from './engine/webgl-buffers.js';
import { install_glTextures } from './engine/webgl-textures.js';
import { install_glCamera } from './engine/webgl-camera.js';
import { install_renderer } from './engine/renderer.js';
import { install_graphics } from './engine/graphics-foundation.js';
import { install_dom } from './core/dom-and-meta.js';
import { install_goals } from './systems/goals-and-tutorial.js';
import { install_state } from './core/game-state.js';
import { install_save } from './core/save.js';
import { install_progression } from './systems/progression.js';
import { install_modes } from './systems/modes.js';
import { install_menus } from './ui/menus.js';
import { install_roster } from './systems/employees-roster.js';
import { install_suppliers } from './systems/suppliers.js';
import { install_upgrades } from './systems/upgrades.js';
import { install_days } from './systems/days.js';
import { install_uiState } from './ui/ui-state.js';
import { install_economy } from './systems/economy.js';
import { install_inventory } from './systems/inventory.js';
import { install_reputation } from './systems/reputation.js';
import { install_weather } from './systems/weather.js';
import { install_maintenance } from './systems/maintenance.js';
import { install_online } from './systems/online-orders.js';
import { install_cleanliness } from './systems/cleanliness.js';
import { install_townTick } from './systems/town-tick.js';
import { install_townUi } from './ui/town-ui.js';
import { install_townScene } from './scene/town-scene.js';
import { install_management } from './ui/management/index.js';
import { install_shopUi } from './ui/shop-ui.js';
import { install_storeActions } from './systems/store-actions.js';
import { install_checkoutInput } from './systems/checkout-input.js';
import { install_display } from './controls/display.js';
import { install_input } from './controls/input.js';
import { install_navigation } from './systems/navigation.js';
import { install_customers } from './systems/customers.js';
import { install_checkout } from './systems/checkout.js';
import { install_employees } from './systems/employees.js';
import { install_events } from './systems/events-and-courier.js';
import { install_simulation } from './systems/simulation.js';
import { install_canvas } from './engine/canvas-fallback.js';
import { install_firstPerson } from './scene/first-person.js';
import { install_shelves } from './systems/shelves-and-aim.js';
import { install_render } from './scene/render-and-hud.js';
import { install_loop } from './core/loop-and-hooks.js';
import { install_threeView } from './three/view.js'; // v2-25 photoreal view layer (read-only)

const mmRuntime = createRuntime();
const glRuntime = createGlRuntime();
const modules = {
  config: install_config(mmRuntime),
  suppliersData: install_suppliersData(mmRuntime),
  catalog: install_catalog(mmRuntime),
  layout: install_layout(mmRuntime),
  math: install_math(mmRuntime),
  townData: install_townData(mmRuntime),
  lighting: install_lighting(mmRuntime),
  camera: install_camera(mmRuntime),
  geometry: install_geometry(mmRuntime),
  people: install_people(mmRuntime),
  models: install_models(mmRuntime),
  audio: install_audio(mmRuntime),
  products: install_products(mmRuntime),
  text: install_text(mmRuntime),
  checkoutScene: install_checkoutScene(mmRuntime),
  street: install_street(mmRuntime),
  environment: install_environment(mmRuntime),
  glState: install_glState(mmRuntime, glRuntime),
  shaders: install_shaders(mmRuntime, glRuntime),
  glInit: install_glInit(mmRuntime, glRuntime),
  glBuffers: install_glBuffers(mmRuntime, glRuntime),
  glTextures: install_glTextures(mmRuntime, glRuntime),
  glCamera: install_glCamera(mmRuntime, glRuntime),
  renderer: install_renderer(mmRuntime, glRuntime),
  graphics: install_graphics(mmRuntime, glRuntime),
  dom: install_dom(mmRuntime),
  goals: install_goals(mmRuntime),
  state: install_state(mmRuntime),
  save: install_save(mmRuntime),
  progression: install_progression(mmRuntime),
  modes: install_modes(mmRuntime),
  menus: install_menus(mmRuntime),
  roster: install_roster(mmRuntime),
  suppliers: install_suppliers(mmRuntime),
  upgrades: install_upgrades(mmRuntime),
  days: install_days(mmRuntime),
  uiState: install_uiState(mmRuntime),
  economy: install_economy(mmRuntime),
  inventory: install_inventory(mmRuntime),
  reputation: install_reputation(mmRuntime),
  weather: install_weather(mmRuntime),
  maintenance: install_maintenance(mmRuntime),
  online: install_online(mmRuntime),
  cleanliness: install_cleanliness(mmRuntime),
  townTick: install_townTick(mmRuntime),
  townUi: install_townUi(mmRuntime),
  townScene: install_townScene(mmRuntime),
  management: install_management(mmRuntime),
  shopUi: install_shopUi(mmRuntime),
  storeActions: install_storeActions(mmRuntime),
  checkoutInput: install_checkoutInput(mmRuntime),
  display: install_display(mmRuntime),
  input: install_input(mmRuntime),
  navigation: install_navigation(mmRuntime),
  customers: install_customers(mmRuntime),
  checkout: install_checkout(mmRuntime),
  employees: install_employees(mmRuntime),
  events: install_events(mmRuntime),
  simulation: install_simulation(mmRuntime),
  canvas: install_canvas(mmRuntime),
  firstPerson: install_firstPerson(mmRuntime),
  shelves: install_shelves(mmRuntime),
  render: install_render(mmRuntime),
  threeView: install_threeView(mmRuntime),
  loop: install_loop(mmRuntime),
};
modules.config.init();
modules.suppliersData.init();
modules.catalog.init();
modules.layout.init();
modules.math.init();
modules.townData.init();
modules.lighting.init();
modules.camera.init();
modules.geometry.init();
modules.people.init();
modules.models.init();
modules.audio.init();
modules.products.init();
modules.text.init();
modules.checkoutScene.init();
modules.street.init();
modules.environment.init();
modules.glState.init();
modules.shaders.init();
modules.glInit.init();
modules.glBuffers.init();
modules.glTextures.init();
modules.glCamera.init();
modules.renderer.init();
modules.graphics.init();
mmRuntime.GLR = glRuntime.R;

function startGame(root, opts) {
  mmRuntime.root = root;
  mmRuntime.opts = opts;
  modules.dom.init();
  modules.goals.init();
  modules.state.init();
  modules.save.init();
  modules.progression.init();
  modules.modes.init();
  modules.menus.init();
  modules.roster.init();
  modules.suppliers.init();
  modules.upgrades.init();
  modules.days.init();
  modules.uiState.init();
  modules.economy.init();
  modules.inventory.init();
  modules.reputation.init();
  modules.weather.init();
  modules.maintenance.init();
  modules.online.init();
  modules.cleanliness.init();
  modules.townTick.init();
  modules.townUi.init();
  modules.townScene.init();
  modules.management.init();
  modules.shopUi.init();
  modules.storeActions.init();
  modules.checkoutInput.init();
  modules.display.init();
  modules.input.init();
  modules.navigation.init();
  modules.customers.init();
  modules.checkout.init();
  modules.employees.init();
  modules.events.init();
  modules.simulation.init();
  modules.canvas.init();
  modules.firstPerson.init();
  modules.shelves.init();
  modules.render.init();
  modules.threeView.init(); // falls back to previous renderer on failure / ?three=0
  return modules.loop.init();
}

const LS='market-mania-3d-best';
const SK='market-mania-3d-save';
startGame(document.getElementById('app'),{save:{load:function(){try{const r=localStorage.getItem(SK);if(!r)return null;try{return JSON.parse(r)}catch(e){return{__corrupt:true}}}catch(e){return null}},save:function(o){try{localStorage.setItem(SK,JSON.stringify(o));return true}catch(e){return false}},clear:function(){try{localStorage.removeItem(SK)}catch(e){}}},storage:{get:function(){try{return +localStorage.getItem(LS)||0}catch(e){return 0}},set:function(v){try{const cur=+localStorage.getItem(LS)||0;localStorage.setItem(LS,String(v>0?Math.max(cur,v):0))}catch(e){}}}});
