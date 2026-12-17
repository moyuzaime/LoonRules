import assert from 'node:assert/strict';
import unicom from '../ChinaUnicom/ChinaUnicom_Widget.js';
import broadnet from '../ChinaBroadnet/ChinaBroadnet_Widget.js';

const GB = 1024 * 1024;
const now = Date.now();
const midnight = new Date().setHours(0, 0, 0, 0);
const home = ['systemSmall', 'systemMedium', 'systemLarge', 'systemExtraLarge'];
const lock = ['accessoryCircular', 'accessoryInline', 'accessoryRectangular'];
const styles = ['classic', 'dash', 'ios'];

async function render(widget, family, style, scenario) {
  const cu = widget === unicom;
  const old = scenario === 'expired';
  const sparse = scenario === 'sparse';
  const low = scenario === 'low';
  const remain = old ? 0 : low ? 0.125 * GB : 18.75 * GB;
  const ds = {
    packageName: low ? '测试超长套餐名称不应挤压主数字和单位' : '',
    updatedAt: now - (old ? 90000000 : 0),
    flow: { number: old ? '0.00' : low ? '128.00' : '18.75', unit: low ? 'MB' : 'GB' },
    fee: { number: old ? '-1234.50' : '86.42', unit: '元' },
    voice: { number: sparse ? '--' : '168', unit: '分钟' },
    plan: sparse ? {} : {
      remain, used: 30 * GB - remain, total: 30 * GB, percent: 1 - remain / (30 * GB),
      voiceTotal: 300, voiceRemain: 168, voiceUsed: 132,
    },
    history: sparse ? [] : [0, 45, 53, 110, 115, 217, 220, 223, 267, 296, 302, 392, 430].map((v, i) => ({
      ts: midnight + (now - midnight) * i / 12, flowKB: remain + (430 - v) * 1024,
    })),
  };
  const store = new Map([
    [cu ? 'unicom_datasource' : 'ChinaBroadnet.datasource', ds],
    [cu ? 'unicom_captureTime' : 'ChinaBroadnet.captureTime', now - 7200000],
    ['ChinaBroadnet.queriedCaptureTime', now - 7200000],
  ]);
  if (cu && scenario === 'full') {
    store.set('unicom_account', { balance: 86.42, monthCost: 42.1, owed: 0 });
    store.set('unicom_flowdetail', {
      ts: now, packageName: '畅享 5G 套餐', smsRemain: 50,
      general: { remainMB: 14 * 1024, totalMB: 20 * 1024, usedMB: 6 * 1024 },
      directional: { remainMB: 4.75 * 1024, totalMB: 10 * 1024, usedMB: 5.25 * 1024 },
    });
  }
  return widget({
    widgetFamily: family,
    env: { cuUiStyle: style, cbUiStyle: style, cuCapture: !old, cbCapture: !old },
    storage: {
      get: k => store.get(k), getJSON: k => store.get(k),
      set: (k, v) => store.set(k, v), setJSON: (k, v) => store.set(k, v),
    },
  });
}

function flatten(node) {
  return [node, ...(node.children || []).flatMap(flatten)];
}

let count = 0;
for (const widget of [unicom, broadnet]) {
  for (const scenario of ['full', 'sparse', 'expired', 'low']) {
    for (const family of [...home, ...lock]) {
      for (const style of home.includes(family) ? styles : ['classic']) {
        const out = await render(widget, family, style, scenario);
        const nodes = flatten(out);
        const text = nodes.map(n => n.text).filter(Boolean).join(' ');
        const name = [widget === unicom ? '联通' : '广电', scenario, family, style].join('/');
        assert.equal(out.type, 'widget', name);
        assert.ok(Number.isFinite(Date.parse(out.refreshAfter)), name);
        assert.doesNotMatch(text, /NaN|undefined|null|异常|失败|Invalid|--/, name);
        assert.ok(text.includes(scenario === 'expired' ? '0.00' : scenario === 'low' ? '128.00' : '18.75'), name);
        for (const n of nodes) {
          if (Array.isArray(n.padding)) assert.equal(n.padding.length, 4, name);
          if (n.src?.startsWith('data:')) assert.doesNotMatch(decodeURIComponent(n.src), /NaN|Infinity|undefined/, name);
        }
        if (family !== 'accessoryCircular') {
          assert.ok(text.includes(scenario === 'expired' ? '-1234.50' : '86.42'), name);
          if (scenario !== 'sparse') assert.ok(text.includes('168'), name);
        }
        if (home.includes(family)) {
          assert.equal(out.backgroundColor, '#00000000', name);
          if (scenario === 'expired') assert.match(text, /已过期/, name);
          if (scenario === 'low') {
            if (style === 'classic' || (style === 'ios' && family !== 'systemSmall')) {
              assert.ok(text.includes('<1%'), name);
            }
            if (family === 'systemLarge' || family === 'systemExtraLarge') {
              assert.ok(text.includes('测试超长') && !text.includes('不应挤压主数字和单位'), name);
            }
          }
          if (family === 'systemExtraLarge') {
            const [left] = out.children[1].children;
            assert.ok(left.children.every(n => !n.flex), name);
          }
          if (scenario === 'sparse') {
            assert.match(text, /采集|采样/, name);
            assert.doesNotMatch(text, /%|— 分/, name);
            assert.ok(!nodes.some(n => n.src?.startsWith('data:')), name);
          }
          if (scenario === 'full' && widget === unicom && family !== 'systemSmall') {
            assert.match(text, /4\.75/, name);
          }
        }
        count++;
      }
    }
  }
}
console.log('PASS  联通与广电组件渲染检查，共 ' + count + ' 组');
