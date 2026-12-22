const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const partial = fs.readFileSync(path.join(root, 'resources/views/partials/rgx-minicargadores-hubspot-lead.blade.php'), 'utf8');
const code = partial.match(/<script>([\s\S]*?)<\/script>/)[1];
const id = 'f8177bc5-6a7b-4364-92a4-1731bef2ecdd';
function setup() {
  const window = {dataLayer: []};
  const context = vm.createContext({window});
  vm.runInContext(code, context);
  return {window, context};
}
function check(name, fn) { fn(); console.log(name + ': PASS'); }
check('Cargar la página o crear el callback no genera un prospecto', () => {
  const {window} = setup(); window.RgxMinicargadoresHubspotLead.createCallback(id);
  assert.equal(window.dataLayer.length, 0);
});
check('Solo la confirmación explícita genera el evento esperado', () => {
  const {window} = setup(); window.RgxMinicargadoresHubspotLead.createCallback(id)();
  assert.equal(window.dataLayer.length, 1);
  assert.equal(window.dataLayer[0].event, 'rgx_minicargadores_lead_success');
});
check('Dos confirmaciones de la misma instancia no duplican el evento', () => {
  const {window} = setup(); const callback = window.RgxMinicargadoresHubspotLead.createCallback(id);
  callback(); callback(); assert.equal(window.dataLayer.length, 1);
});
check('Dos instancias independientes tienen identificadores distintos', () => {
  const {window} = setup(); window.RgxMinicargadoresHubspotLead.createCallback(id)(); window.RgxMinicargadoresHubspotLead.createCallback(id)();
  assert.equal(window.dataLayer.length, 2);
  assert.notEqual(window.dataLayer[0].event_id, window.dataLayer[1].event_id);
});
check('Otros formularios no generan el evento RGX', () => {
  const {window} = setup(); window.RgxMinicargadoresHubspotLead.createCallback('otro')();
  window.RgxMinicargadoresHubspotLead.createCallback(undefined)(); assert.equal(window.dataLayer.length, 0);
});
check('No lee ni transmite los datos personales del callback', () => {
  const {window} = setup(); const data = new Proxy({}, {get() {throw Error('No leer datos');}});
  window.RgxMinicargadoresHubspotLead.createCallback(id)(data, data);
  assert.deepEqual(Object.keys(window.dataLayer[0]).sort(), ['event', 'event_id', 'form_id', 'lead_source', 'portal_id']);
});
check('Cargar dos veces el helper no reinicia la protección', () => {
  const {window, context} = setup(); const callback = window.RgxMinicargadoresHubspotLead.createCallback(id);
  callback(); const helper = window.RgxMinicargadoresHubspotLead;
  vm.runInContext(code, context); callback();
  assert.equal(window.RgxMinicargadoresHubspotLead, helper); assert.equal(window.dataLayer.length, 1);
});
check('Un fallo de medición no interrumpe el formulario y permite reintentar', () => {
  const {window} = setup(); const callback = window.RgxMinicargadoresHubspotLead.createCallback(id);
  window.dataLayer = {push() {throw Error('Mock');}};
  assert.doesNotThrow(callback); window.dataLayer = []; callback(); assert.equal(window.dataLayer.length, 1);
});
function walk(dir) { return fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]); }
check('Las 7 inserciones conectan onFormSubmitted y conservan su formId', () => {
  let count = 0;
  for (const file of walk(path.join(root, 'resources/views')).filter(f => f.endsWith('.blade.php'))) {
    const text = fs.readFileSync(file, 'utf8');
    const embeds = text.split(/(?:window\.)?hbspt\.forms\.create\(\{/).slice(1);
    for (const embed of embeds) {
      const start = embed.split('});')[0];
      assert.match(start, /onFormSubmitted: window\.RgxMinicargadoresHubspotLead\.createCallback\(/);
      assert.doesNotMatch(start, /onFormSubmit:|onBeforeFormSubmit:/);
      count++;
    }
  }
  assert.equal(count, 7);
});
check('Los dos layouts cargan el helper antes de GTM y de los formularios', () => {
  for (const name of ['site', 'public']) {
    const text = fs.readFileSync(path.join(root, 'resources/views/layouts/' + name + '.blade.php'), 'utf8');
    const position = text.indexOf("@include('partials.rgx-minicargadores-hubspot-lead')");
    assert.ok(position >= 0 && position < text.indexOf('var gtmId'));
  }
});
console.log('REAL_SUBMISSIONS=0; EMAILS_SENT=0; ANALYTICS_REQUESTS=0');
