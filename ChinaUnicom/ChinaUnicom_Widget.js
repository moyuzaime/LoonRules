/**
 * 中国联通小组件｜流量、话费与语音余量
 *
 * 微信小程序抓取诊断：
 * 1. 在微信打开中国联通小程序并进入流量查询
 * 2. Egern 监听 mxx.client.10010.com 请求并输出脱敏诊断信息
 * 3. 先确认实际请求结构，再适配数据接口；不会把未知接口当作旧 App 接口解析
 *
 * 旧 App 数据接口仍保留：
 * https://m.client.10010.com/mobileserviceimportant/home/queryUserInfoSeven
 */


/* =========================================================
 * 基础配置
 * ========================================================= */

const API_HOST = 'm.client.10010.com';
const MINI_PROGRAM_HOST = 'mxx.client.10010.com';
const KEY = 'unicom';
// 每 25 分钟最多一个采样点，96 个点约覆盖 24 小时，"今日流量使用"才有完整曲线（原来只留 24 个点，不足 10 小时）。
const HISTORY_LIMIT = 96;

const API_URL =
  'https://m.client.10010.com/mobileserviceimportant/home/queryUserInfoSeven';

// 微信小程序「中国联通」首页大球接口。返回结构与 App 的 queryUserInfoSeven 同构，
// 因此响应体可以直接复用 parseUnicomData 解析（协议来源见 README）。
// 流量明细接口（通用/定向分项）。参考 IBL3ND/module 的做法：App 侧 POST + Cookie 即可，不依赖小程序。
const FLOW_DETAIL_URL =
  'https://m.client.10010.com/servicequerybusiness/operationservice/queryOcsPackageFlowLeftContentRevisedInJune';

// 明细里按这些容器取子项（容器名参与「免流流量」判定）
const FLOW_CONTAINERS = {
  resources: '通用流量',
  RzbResources: '日租宝',
  MlResources: '免流流量',
  XsbResources: '限时流量',
};

// 定向（免流）判定：命中任一即为定向，其余计入通用
function isDirectionalFlowItem(item, containerName) {
  const code = String((item && item.addupItemCode) || '');
  const name = String((item && item.addUpItemName) || '');
  const fee = String((item && item.feePolicyName) || '');
  return code === '40008' ||
    name === '套餐内专享免费流量' ||
    containerName === '免流流量' ||
    /（免流）|畅视/.test(fee);
}

// 把明细响应整理成组件用的结构（单位 MB）
function parseDetailFlow(body) {
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  let gR = 0, gT = 0, gU = 0, dR = 0, dT = 0, dU = 0;
  let percent = null;
  let voiceRemain = null;
  let smsRemain = null;

  for (const key of Object.keys(FLOW_CONTAINERS)) {
    const list = body[key];
    if (!Array.isArray(list)) continue;
    for (const res of list) {
      const details = res && res.details;
      if (!Array.isArray(details)) continue;
      for (const item of details) {
        const remain = Math.max(0, num(item && item.remain));
        const total = Math.max(0, num(item && item.total));
        const used = Math.max(0, num(item && item.use));
        if (isDirectionalFlowItem(item, FLOW_CONTAINERS[key])) {
          dR += remain; dT += total; dU += used;
        } else {
          gR += remain; gT += total; gU += used;
        }
        if (percent == null && item && item.usedPercent != null) {
          const p = num(item.usedPercent);
          if (p) percent = Math.min(1, Math.max(0, p / 100));
        }
      }
    }
  }

  for (const res of Array.isArray(body.resources) ? body.resources : []) {
    const type = String((res && res.type) || '').toLowerCase();
    if (type === 'voice' && voiceRemain == null) voiceRemain = num(res.remainResource);
    if (type === 'smslist' && smsRemain == null) smsRemain = num(res.remainResource);
  }

  let otherUsedMB = 0;
  for (const row of body.flowSumList || []) {
    if (String(row && row.flowtype) === '3') otherUsedMB += num(row.xusedvalue);
  }

  const directional = (dR + dT + dU) > 0 ? { usedMB: dU, remainMB: dR, totalMB: dT } : null;
  const percentFromTotals = (gU + dU) > 0 ? Math.min(1, (gU + dU) / Math.max(1, gU + dU + gR + dR)) : null;

  return {
    ts: Date.now(),
    packageName: body.packageName ? String(body.packageName) : '',
    time: body.time ? String(body.time) : '',
    remainMB: gR,
    usedMB: gU,
    totalMB: gT || null,
    percent: percent != null ? percent : percentFromTotals,
    otherUsedMB,
    general: { usedMB: gU, remainMB: gR, totalMB: gT },
    directional,
    voiceRemain,
    smsRemain,
  };
}

// 主动拉一次明细：App 侧 POST，带 Cookie 即可
async function fetchFlowDetail(ctx, cookie) {
  const resp = await ctx.http.post(FLOW_DETAIL_URL, {
    timeout: 5000,
    headers: {
      Cookie: cookie,
      'User-Agent': 'ChinaUnicom.x CFNetwork iOS/16.3',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: '',
    credentials: 'omit',
  });
  if (!resp || resp.status !== 200) throw new Error('HTTP ' + (resp ? resp.status : 'no-response'));
  const body = await resp.json();
  if (!body || String(body.code) !== '0000') throw new Error('code ' + String(body && body.code));
  return parseDetailFlow(body);
}

const MINI_API_PATH = '/wxapplet/weixinNew/';
const MINI_API_BASE = 'https://mina.10010.com' + MINI_API_PATH;
const MINI_SSP_BIGBALL = MINI_API_BASE + 'sspbigball';

// 小程序会话属于 mina / mxx 自己的域，按域隔离无法用于 App 的 m.client.10010.com，
// 因此单独保存一份「可原样重放」的请求凭据（完整 URL + 关键请求头 + 原始请求体）。
const MINI_HOSTS = ['mina.10010.com', MINI_PROGRAM_HOST];
const MINI_REQ_KEY = 'unicom_mini_req_';
// 超过这个时间认为小程序会话已失效：不再重放，改为纯缓存展示。
const MINI_REPLAY_TTL = 12 * 60 * 60 * 1000;
// 可重放的接口：bigball 产出组件数据，detail 产出通用 / 定向明细。
const MINI_REPLAY_KINDS = [
  { kind: 'bigball', re: /mina\.10010\.com\/wxapplet\/weixinNew\/sspbigball/ },
  { kind: 'detail', re: /mxx\.client\.10010\.com\/(?:servicequerybusiness|servicebusiness)\// },
];
// 重放时必须原样带回的请求头（值不落日志）。
const MINI_REPLAY_HEADERS = ['cookie', 'user-agent', 'content-type', 'referer', 'origin'];


/* =========================================================
 * 颜色
 * ========================================================= */


/* =========================================================
 * Cookie / 手机号捕获
 * ========================================================= */

function getRequestHeader(headers, name) {
  if (!headers) return '';

  try {
    if (typeof headers.get === 'function') {
      return headers.get(name) || '';
    }
  } catch (e) {}

  try {
    for (const key of Object.keys(headers)) {
      if (String(key).toLowerCase() === name.toLowerCase()) {
        return headers[key] || '';
      }
    }
  } catch (e) {}

  return '';
}


// App 不同接口用的手机号参数名不一样，这里都试一遍，最后统一按 11 位号码校验，
// 避免把 pageNum / userNum 这类参数误当成手机号。
const PHONE_PARAM_NAMES = ['desmobiel', 'desmobile', 'usermobile', 'mobile', 'phone', 'mobileno', 'userNumber'];

function normalizePhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  // 允许 86 前缀、空格和短横线
  const digits = raw.replace(/[\s-]/g, '').replace(/^\+?86/, '');
  return /^1\d{10}$/.test(digits) ? digits : '';
}

function extractPhone(url) {
  if (!url) return '';

  try {
    const query = String(url).split('#')[0].split('?')[1] || '';
    if (!query) return '';
    for (const pair of query.split('&')) {
      const idx = pair.indexOf('=');
      if (idx <= 0) continue;
      const key = pair.slice(0, idx).toLowerCase();
      if (!PHONE_PARAM_NAMES.some(name => name.toLowerCase() === key)) continue;
      let value = pair.slice(idx + 1);
      try {
        value = decodeURIComponent(value);
      } catch (e) {}
      const phone = normalizePhone(value);
      if (phone) return phone;
    }
  } catch (e) {}

  return '';
}


async function fetchUnicomData(
  ctx,
  cookie,
  phone
) {

  const url =
    `${API_URL}?version=iphone_c@10.0100` +
    `&desmobiel=${encodeURIComponent(phone)}` +
    `&showType=0`;

  const resp = await ctx.http.get(
    url,
    {
      timeout: 10000,

      headers: {
        Host: API_HOST,

        'User-Agent':
          'ChinaUnicom.x CFNetwork iOS/16.3',

        Cookie: cookie,
      },

      credentials: 'omit',
    }
  );


  if (!resp || resp.status !== 200) {
    const status = resp ? resp.status : 0;
    const err = new Error(
      `HTTP ${resp ? resp.status : 'no-response'}`
    );
    // 401/403/302 基本意味着登录态失效，需要用户重新抓一次凭据。
    err.kind = status === 401 || status === 403 || status === 302 ? 'auth' : 'http';
    throw err;
  }


  return await resp.json();
}


/* =========================================================
 * 数据解析
 * ========================================================= */

function parseUnicomData(res) {

  if (
    !res ||
    res.code !== 'Y' ||
    !res.feeResource ||
    !res.voiceResource ||
    !res.flowResource
  ) {
    const err = new Error(
      `API 返回异常：${res?.code || 'unknown'}`
    );
    err.kind = 'auth';
    throw err;
  }


  const feeResource =
    res.feeResource;

  const voiceResource =
    res.voiceResource;

  const flowResource =
    res.flowResource;


  return {
    fee: {
      title:
        feeResource.dynamicFeeTitle ||
        '剩余话费',

      value:
        feeResource.feePersent ??
        0,

      unit:
        feeResource.newUnit ||
        '元',
    },

    voice: {
      title:
        voiceResource.dynamicVoiceTitle ||
        '剩余语音',

      value:
        voiceResource.voicePersent ??
        0,

      unit:
        voiceResource.newUnit ||
        '分钟',
    },

    flow: {
      title:
        flowResource.dynamicFlowTitle ||
        '剩余流量',

      value:
        flowResource.flowPersent ??
        0,

      unit:
        flowResource.newUnit ||
        'MB',
    },

    updateTime:
      new Date().toLocaleTimeString(
        'zh-CN',
        {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Shanghai',
        }
      ),

    timestamp: Date.now(),
  };
}


/* =========================================================
 * 加载数据
 * ========================================================= */


function captureDebug(message) {
  try {
    if (typeof console !== 'undefined' && typeof console.log === 'function') {
      console.log('[ChinaUnicom Capture] ' + message);
    }
  } catch (e) {}
}


/* =========================================================
 * 小程序凭据与重放
 *
 * 微信小程序的会话（Cookie / openid / 密文 body）只属于 mina、mxx 两个域，
 * 无法用于 App 的 m.client.10010.com。所以这里单独保存一份请求凭据：
 * 完整 URL + 关键请求头 + 原始请求体；组件没有 App 凭据时按原样重放，
 * 等价于用户又打开了一次小程序，也不需要自己实现 openid / RSA 签名。
 * ========================================================= */

function isMiniUrl(url) {
  const s = String(url || '');
  return MINI_HOSTS.some(host => s.indexOf(host) >= 0);
}

// 原始请求体：Egern 可能给字符串，也可能只给 Request-like 对象。
async function readRawBody(req) {
  const body = req && req.body;
  if (typeof body === 'string') return body;
  if (body && typeof body === 'object') {
    try { return JSON.stringify(body); } catch (e) { return ''; }
  }
  try {
    if (req && typeof req.text === 'function') {
      const text = await req.text();
      if (typeof text === 'string') return text;
    }
  } catch (e) {}
  try {
    if (req && typeof req.json === 'function') {
      const json = await req.json();
      if (json != null) return JSON.stringify(json);
    }
  } catch (e) {}
  return '';
}

async function saveMiniRequests(ctx, req, safePath) {
  const url = String(req.url || '');
  const matched = MINI_REPLAY_KINDS.filter(entry => entry.re.test(url));
  if (!matched.length) {
    captureDebug('mini skip(not-replayable): path=' + safePath);
    return;
  }

  const headers = {};
  for (const name of MINI_REPLAY_HEADERS) {
    const value = getRequestHeader(req.headers, name);
    if (value) headers[name] = String(value);
  }
  const body = await readRawBody(req);
  const method = String(req.method || 'GET').toUpperCase();

  for (const entry of matched) {
    ctx.storage.setJSON(MINI_REQ_KEY + entry.kind, {
      ts: Date.now(),
      method,
      url,
      headers,
      body,
    });
  }
  ctx.storage.set('unicom_miniTime', String(Date.now()));
  // 只记录元数据：路径、方法、头名、体长度；绝不输出 Cookie 与密文内容。
  captureDebug('mini saved: path=' + safePath +
    '; kinds=' + matched.map(entry => entry.kind).join(',') +
    '; method=' + method +
    '; headerNames=' + Object.keys(headers).join(',') +
    '; bodyLength=' + body.length);
}

function miniReplayReady(ctx) {
  return MINI_REPLAY_KINDS.some(entry => {
    const saved = ctx.storage.getJSON(MINI_REQ_KEY + entry.kind);
    if (!saved || !saved.url) return false;
    const age = Date.now() - Number(saved.ts || 0);
    return Number.isFinite(age) && age >= 0 && age <= MINI_REPLAY_TTL;
  });
}

// 重放一个已保存的小程序请求；解析成功返回 true。
async function replayMiniRequest(ctx, kind) {
  const saved = ctx.storage.getJSON(MINI_REQ_KEY + kind);
  if (!saved || !saved.url) return false;
  const age = Date.now() - Number(saved.ts || 0);
  if (!Number.isFinite(age) || age < 0 || age > MINI_REPLAY_TTL) return false;

  const options = {
    timeout: 8000,
    headers: Object.assign({}, saved.headers || {}),
    credentials: 'omit',
  };
  const resp = saved.method === 'GET'
    ? await ctx.http.get(saved.url, options)
    : await ctx.http.post(saved.url, Object.assign({ body: saved.body || '' }, options));

  if (!resp || resp.status !== 200) {
    throw new Error('HTTP ' + (resp ? resp.status : 'no-response'));
  }
  const body = await resp.json();
  return Boolean(applyMiniBody(ctx, saved.url, body));
}

// 依次重放：先取首页大球（产出 datasource），再补余量明细（字段最全）。
async function replayMini(ctx) {
  let parsedAny = false;
  for (const entry of MINI_REPLAY_KINDS) {
    try {
      if (await replayMiniRequest(ctx, entry.kind)) parsedAny = true;
    } catch (e) {
      captureDebug('mini replay failed(' + entry.kind + '): ' + String((e && e.message) || e));
    }
  }
  if (!parsedAny) return null;
  const ds = ctx.storage.getJSON('unicom_datasource');
  if (!ds) return null;
  ds.stale = false;
  return ds;
}


async function handleCapture(ctx) {
  const req = ctx.request || {};
  const url = String(req.url || '');
  // 日志只记录路径和布尔状态，绝不输出查询参数、手机号、Cookie 或 Token。
  const safePath = url.split('?')[0].split('#')[0];

  // 小程序请求：只保存可原样重放的请求凭据，不参与 App 取数（Cookie 按域隔离）。
  if (isMiniUrl(url)) {
    if (ctx.env && String(ctx.env.cuMiniCapture).toLowerCase() === 'false') {
      captureDebug('skip(disabled): cuMiniCapture=false; path=' + safePath);
      return;
    }
    await saveMiniRequests(ctx, req, safePath);
    return;
  }

  if (ctx.env && String(ctx.env.cuCapture).toLowerCase() === 'false') {
    captureDebug('skip(disabled): cuCapture=false; path=' + safePath);
    return;
  }
  if (!url.includes(API_HOST)) {
    captureDebug('skip(host): host mismatch; path=' + safePath);
    return;
  }

  const cookie = String(getRequestHeader(req.headers, 'cookie') || '').trim();
  const phone = extractPhone(url);

  // App 里大量接口（如 servicequerybusiness/yidingyewu）本来就不带 Cookie 和 desmobiel。
  // 这类请求只留一行日志就退出：既不误弹通知，也不会让日志看起来像报错。
  if (!cookie && !phone) {
    captureDebug('skip(no-creds): path=' + safePath);
    return;
  }

  // 只有套餐查询 / 登录类请求才值得提示「凭据不完整」。
  const planLike = Boolean(phone) ||
    /queryUserInfo|desmobiel|userinfo|login|home\/query/i.test(url);

  captureDebug('triggered: path=' + safePath +
    '; cookiePresent=' + Boolean(cookie) +
    '; phoneParamPresent=' + Boolean(phone) +
    '; planLike=' + planLike);

  let cookieChanged = false;
  let phoneChanged = false;
  if (cookie) {
    const previousCookie = ctx.storage.get('unicom_cookie') || '';
    if (cookie !== previousCookie) {
      ctx.storage.set('unicom_cookie', cookie);
      cookieChanged = true;
    }
  }
  if (phone) {
    const previousPhone = ctx.storage.get('unicom_phone') || '';
    if (phone !== previousPhone) {
      ctx.storage.set('unicom_phone', phone);
      phoneChanged = true;
    }
  }

  if (cookie && phone && (cookieChanged || phoneChanged)) {
    ctx.storage.set('unicom_captureTime', String(Date.now()));
    captureDebug('success: credentials updated; cookieChanged=' + cookieChanged + '; phoneChanged=' + phoneChanged);
    if ((!ctx.env || String(ctx.env.cuCaptureNotice).toLowerCase() !== 'false') && typeof ctx.notify === 'function') {
      const maskedPhone = phone ? '（尾号 ' + phone.slice(-4) + '）' : '';
      ctx.notify({
        title: '中国联通数据捕获成功',
        body: '已捕获登录信息' + maskedPhone + '，正在更新套餐数据',
        sound: false,
      });
    }
    return;
  }

  const captureNoticeEnabled = !ctx.env || String(ctx.env.cuCaptureNotice).toLowerCase() !== 'false';
  const notifyDiagnostic = (status) => {
    if (!captureNoticeEnabled || typeof ctx.notify !== 'function') return;
    // 限频，避免 App 连续请求时反复弹通知；通知内容只包含状态，不包含任何凭据。
    const now = Date.now();
    const last = Number(ctx.storage.get('unicom_captureDiagNotifyAt') || 0);
    if (now - last < 60000) return;
    ctx.storage.set('unicom_captureDiagNotifyAt', String(now));
    ctx.notify({
      title: '中国联通捕获诊断',
      body: '请求脚本已触发；Cookie：' + (cookie ? '已获取' : '缺失') +
        '；手机号参数：' + (phone ? '已获取' : '缺失') +
        '；状态：' + status,
      sound: false,
    });
  };

  if (!cookie || !phone) {
    captureDebug('incomplete: cookiePresent=' + Boolean(cookie) + '; phoneParamPresent=' + Boolean(phone));
    if (planLike) notifyDiagnostic('凭据不完整');
  } else {
    captureDebug('unchanged: credentials already match stored values');
    if (planLike) notifyDiagnostic('凭据未变化');
  }
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '刚刚';
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 1) return '刚刚';
  if (totalMin < 60) return totalMin + '分';
  const hours = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (hours < 24) return hours + '小时' + (remMin > 0 ? remMin + '分' : '');
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return days + '天' + (remHours > 0 ? remHours + '小时' : '');
}

// 数据新旧的自然描述（用于「缓存 X 前」），与凭据保持的紧凑格式分开
function ageText(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '刚刚';
  const min = Math.floor(ms / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return min + '分钟';
  const hours = Math.floor(min / 60);
  const restMin = min % 60;
  if (hours < 24) return hours + '小时' + (restMin > 0 ? restMin + '分' : '');
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return days + '天' + (restHours > 0 ? restHours + '小时' : '');
}

// 凭据保持时间：App 抓取的 captureTime 优先，只抓过小程序时用 miniTime 兜底
function captureTsOf(ctx) {
  return Number(ctx.storage.get('unicom_captureTime') || ctx.storage.get('unicom_miniTime') || 0);
}

function fmtTime(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes());
}

function saveHistory(ctx, flow, fallback) {
  try {
    const stored = ctx.storage.getJSON(KEY + '.history');
    const old = Array.isArray(stored) && stored.length ? stored : (Array.isArray(fallback) ? fallback : []);
    if (flow == null || flow === '') return old;
    const n = Number(flow);
    if (!Number.isFinite(n)) return old;

    const now = Date.now();
    const next = old.filter(x => now - Number(x.ts) < 7 * 86400000);
    const last = next[next.length - 1];
    if (!last || now - Number(last.ts) >= 25 * 60 * 1000 || Number(last.flowKB) !== n) {
      next.push({ ts: now, flowKB: n });
    }
    const trimmed = next.slice(-HISTORY_LIMIT);
    if (JSON.stringify(trimmed) !== JSON.stringify(old)) {
      ctx.storage.setJSON(KEY + '.history', trimmed);
    }
    return trimmed;
  } catch (e) {
    return [];
  }
}


function calcPlanPercent(total, used, remain) {
  const t = Number(total), u = Number(used), r = Number(remain);
  if (Number.isFinite(t) && t > 0 && Number.isFinite(u) && u >= 0) return Math.max(0, Math.min(1, u / t));
  if (Number.isFinite(t) && t > 0 && Number.isFinite(r) && r >= 0) return Math.max(0, Math.min(1, 1 - r / t));
  return null;
}
function formatFlow(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return { number: '--', unit: 'GB' };
  if (n >= 1024 * 1024) return { number: (n / (1024 * 1024)).toFixed(2), unit: 'GB' };
  if (n >= 1024) return { number: (n / 1024).toFixed(2), unit: 'MB' };
  if (n >= 1) return { number: n.toFixed(2), unit: 'KB' };
  return { number: (n * 1024).toFixed(2), unit: 'B' };
}
function formatVoice(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(0) : '--';
}

/* 联通数据加载：保留联通 API，并增加历史趋势与广电组件同款数据结构 */
function numericResourceValue(resource, keys) {
  if (!resource || typeof resource !== 'object') return null;
  for (const key of keys) {
    const v = resource[key];
    if (v !== undefined && v !== null && v !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}
// App 接口与小程序接口返回同样的 feeResource/flowResource/voiceResource，
// 这里统一换算成小组件使用的数据结构。
function buildDataSource(ctx, parsed, raw, captureDuration) {
  const flowResource = raw.flowResource || {};
  const voiceResource = raw.voiceResource || {};
  const flowTotalRaw = numericResourceValue(flowResource, ['flowTotal', 'flowAll', 'totalFlow', 'total', 'totalValue', 'resourceTotal', 'sumValue']);
  const flowUsedRaw = numericResourceValue(flowResource, ['flowUsed', 'flowUserd', 'usedFlow', 'used', 'usedValue', 'consumeValue', 'usedResource']);
  const voiceTotal = numericResourceValue(voiceResource, ['voiceTotal', 'voiceAll', 'totalVoice', 'total', 'totalValue', 'resourceTotal', 'sumValue']);
  const voiceUsed = numericResourceValue(voiceResource, ['voiceUsed', 'usedVoice', 'voiceUserd', 'used', 'usedValue', 'consumeValue', 'usedResource']);

  const unit = String(parsed.flow.unit || 'MB').toUpperCase();
  const flowToKB = n => {
    const v = Number(n);
    if (!Number.isFinite(v)) return null;
    if (unit === 'GB') return v * 1024 * 1024;
    if (unit === 'KB') return v;
    if (unit === 'B') return v / 1024;
    return v * 1024;
  };
  const remainKB = flowToKB(parsed.flow.value);
  const totalKB = flowTotalRaw == null ? null : flowToKB(flowTotalRaw);
  const usedKB = flowUsedRaw == null ? null : flowToKB(flowUsedRaw);
  const history = saveHistory(ctx, remainKB);
  const flowDisplay = formatFlow(remainKB);
  const ds = {
    stale: false,
    fee: { title: '剩余话费', number: Number(parsed.fee.value).toFixed(2), unit: '元' },
    flow: { title: '剩余流量', number: flowDisplay.number, unit: flowDisplay.unit },
    voice: { title: '剩余语音', number: String(parsed.voice.value), unit: parsed.voice.unit || '分钟' },
    updatedAt: Date.now(),
    captureDuration: captureDuration || '',
    history,
    plan: {
      total: totalKB, used: usedKB, remain: remainKB,
      percent: calcPlanPercent(totalKB, usedKB, remainKB),
      totalPath: flowTotalRaw == null ? null : 'flowResource',
      usedPath: flowUsedRaw == null ? null : 'flowResource',
      voiceTotal, voiceUsed, voiceRemain: Number(parsed.voice.value),
      voicePercent: calcPlanPercent(voiceTotal, voiceUsed, Number(parsed.voice.value)),
    },
  };
  return { ds, flowDisplay };
}

async function loadData(ctx) {
  const captureDisabled = !!(ctx.env && String(ctx.env.cuCapture).toLowerCase() === 'false');
  // 诊断日志：模块参数 cuDebug=true 时输出接口结构与关键字段，方便排查字段变化
  const debug = String((ctx.env && ctx.env.cuDebug) || '').toLowerCase() === 'true';
  const debugLog = (...args) => { if (debug) console.log(...args); };
  const readCache = () => {
    const cached = ctx.storage.getJSON('unicom_datasource') || null;
    if (!cached) return null;
    cached.stale = true;
    // 连续两次鉴权失败才提示，避免接口偶发异常时误报。
    cached.authFailed = Number(ctx.storage.get('unicom_authFail') || 0) >= 2;
    const ts = captureTsOf(ctx);
    // 冻结在数据生成时刻：数据过期后「凭据保持」不再随时间增长
    cached.captureDuration = ts > 0 ? formatDuration(Math.max(0, Number(cached.updatedAt || Date.now()) - ts)) : '';
    return cached;
  };

  if (captureDisabled) {
    const cached = readCache();
    return { data: cached, configured: !!cached, error: null, fromCache: true };
  }

  // 手动刷新识别：60 秒内再次渲染（下拉/点按刷新）且上一次渲染没有真正请求时，绕过缓存查询一次
  const lastRenderAt = Number(ctx.storage.get('unicom_lastRenderAt') || 0);
  const lastFetchAt = Number(ctx.storage.get('unicom_lastFetchAt') || 0);
  const lastRenderFetched = ctx.storage.get('unicom_lastRenderFetched') === '1';
  const manualRefresh = lastRenderAt > 0 && Date.now() - lastRenderAt < 60000
    && !lastRenderFetched && Date.now() - lastFetchAt > 5000;
  ctx.storage.set('unicom_lastRenderAt', String(Date.now()));
  ctx.storage.set('unicom_lastRenderFetched', '0');

  // 主屏 / 锁屏 / 画廊可能在同一轮里各自渲染一次，45 秒内复用同一份数据，避免重复打接口被风控。
  const fresh = ctx.storage.getJSON('unicom_datasource') || null;
  if (!manualRefresh && fresh && Number(fresh.updatedAt || 0) > 0 && Date.now() - Number(fresh.updatedAt) < 45000) {
    const ts = captureTsOf(ctx);
    fresh.captureDuration = ts > 0 ? formatDuration(Math.max(0, Number(fresh.updatedAt || Date.now()) - ts)) : '';
    return { data: fresh, configured: true, error: null, fromCache: false };
  }

  const captureTs = captureTsOf(ctx);
  const captureDuration = captureTs > 0 ? formatDuration(Date.now() - captureTs) : '';
  const cookie = ctx.storage.get('unicom_cookie') || '';
  const phone = ctx.storage.get('unicom_phone') || '';
  if (!cookie || !phone) {
    // 只有小程序凭据时：原样重放小程序请求取数（15 分钟一次），失败回落到缓存。
    // 小程序会话与 App 会话互不通用，所以这条路径只在没有 App 凭据时启用。
    const miniEnabled = !(ctx.env && String(ctx.env.cuMiniCapture).toLowerCase() === 'false');
    if (miniEnabled && miniReplayReady(ctx) && Date.now() - lastFetchAt > 15 * 60 * 1000) {
      ctx.storage.set('unicom_lastFetchAt', String(Date.now()));
      ctx.storage.set('unicom_lastRenderFetched', '1');
      const replayed = await replayMini(ctx);
      if (replayed) {
        const ts = captureTsOf(ctx);
        replayed.captureDuration = ts > 0
          ? formatDuration(Math.max(0, Number(replayed.updatedAt || Date.now()) - ts))
          : '';
        return { data: replayed, configured: true, error: null, fromCache: false };
      }
    }
    // 只做过微信小程序抓取（没有 App 凭据）时，直接用已缓存的小程序数据。
    const cached = readCache();
    if (cached) return { data: cached, configured: true, error: null, fromCache: true };
    return { data: null, configured: false, error: null, fromCache: false };
  }

  try {
    ctx.storage.set('unicom_lastFetchAt', String(Date.now()));
    ctx.storage.set('unicom_lastRenderFetched', '1');
    const raw = await fetchUnicomData(ctx, cookie, phone);
    const keysOf = (o) => (o && typeof o === 'object' ? Object.keys(o).slice(0, 20).join(',') : String(o));
    debugLog(
      '[ChinaUnicom] API响应诊断: code=' + String(raw && raw.code) +
      ' | topKeys=' + keysOf(raw) +
      ' | feeKeys=' + keysOf(raw && raw.feeResource) +
      ' | flowKeys=' + keysOf(raw && raw.flowResource) +
      ' | voiceKeys=' + keysOf(raw && raw.voiceResource)
    );
    const parsed = parseUnicomData(raw);
    debugLog(
      '[ChinaUnicom] 套餐字段探测: fee=' + (parsed.fee && parsed.fee.number) + (parsed.fee && parsed.fee.unit) +
      ' | flow=' + (parsed.flow && parsed.flow.number) + (parsed.flow && parsed.flow.unit) +
      ' | voice=' + (parsed.voice && parsed.voice.number) + (parsed.voice && parsed.voice.unit) +
      ' | plan=' + JSON.stringify(parsed.plan || null)
    );
    const { ds, flowDisplay } = buildDataSource(ctx, parsed, raw, captureDuration);
    ctx.storage.setJSON('unicom_datasource', ds);
    ctx.storage.delete('unicom_authFail');
    // 流量明细（通用/定向分项）：15 分钟内不重复拉，失败静默降级
    try {
      const prevDetail = ctx.storage.getJSON('unicom_flowdetail');
      if (!prevDetail || !prevDetail.ts || Date.now() - Number(prevDetail.ts) > 15 * 60 * 1000) {
        ctx.storage.setJSON('unicom_flowdetail', await fetchFlowDetail(ctx, cookie));
      }
    } catch (e) {
      console.log('[ChinaUnicom] 流量明细获取失败: ' + String((e && e.message) || e));
    }
    const captureTime = String(ctx.storage.get('unicom_captureTime') || '');
    const notifiedCaptureTime = String(ctx.storage.get('unicom_notifiedCaptureTime') || '');
    if (captureTime && captureTime !== notifiedCaptureTime) {
      if ((!ctx.env || String(ctx.env.cuPlanNotice).toLowerCase() !== 'false') && typeof ctx.notify === 'function') {
        ctx.notify({
          title: '中国联通套餐查询成功',
          body: [
            '剩余话费：¥' + ds.fee.number,
            '剩余流量：' + flowDisplay.number + ' ' + flowDisplay.unit,
            '剩余语音：' + ds.voice.number + ' 分钟',
          ].join('\n'),
          sound: false,
        });
      }
      ctx.storage.set('unicom_notifiedCaptureTime', captureTime);
    }
    return { data: ds, configured: true, error: null, fromCache: false };
  } catch (e) {
    if (e && e.kind === 'auth') {
      ctx.storage.set('unicom_authFail', String(Number(ctx.storage.get('unicom_authFail') || 0) + 1));
    }
    return { data: readCache(), configured: true, error: e, fromCache: true };
  }
}
function nextRefreshAfter(ds) {
  const delay = ds && ds.stale ? 2 * 60 * 1000 : 15 * 60 * 1000;
  return new Date(Date.now() + delay).toISOString();
}

function todayFlowUsage(history) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const all = (history || [])
    .filter(x => Number.isFinite(Number(x.ts)) && Number.isFinite(Number(x.flowKB)))
    .sort((a, b) => Number(a.ts) - Number(b.ts));
  const before = all.filter(x => Number(x.ts) < startOfDay);
  const today = all.filter(x => Number(x.ts) >= startOfDay);
  // 昨天最后一个采样点作为今天 00:00 的基线：跨天后第一次渲染就能算出今日用量
  const baseline = before.length ? Number(before[before.length - 1].flowKB) : null;

  if (!today.length) {
    return {
      value: null,
      history: baseline != null ? [{ ts: startOfDay, flowKB: 0 }] : [],
      label: '今日数据采集中',
    };
  }

  const first = baseline != null ? baseline : Number(today[0].flowKB);
  const last = Number(today[today.length - 1].flowKB);
  if (!Number.isFinite(first) || !Number.isFinite(last) || (baseline == null && today.length < 2)) {
    return { value: null, history: today, label: '今日数据采集中' };
  }

  const value = Math.max(0, first - last);
  const points = (baseline != null ? [{ ts: startOfDay, flowKB: first }] : []).concat(today).map(x => ({
    ts: x.ts,
    flowKB: Math.max(0, first - Number(x.flowKB)),
  }));
  return {
    value,
    history: points,
    label: value < 1 ? '今日暂无明显消耗' : '按今日已记录余量变化估算',
  };
}

function daysInMonthLeft() {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(1, last - now.getDate() + 1);
}

function ringsSvg(items, size) {
  const cx = size / 2;
  const cy = size / 2;
  let svg = '<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 ' + size + ' ' + size + '\'>';
  // 以最大描边为准留边，避免最外圈被 viewBox 裁掉
  let maxStroke = 8;
  for (const it of items) maxStroke = Math.max(maxStroke, it.stroke || 8);
  let r = size / 2 - maxStroke / 2 - 1;
  for (const it of items) {
    const stroke = it.stroke || 8;
    const c = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(1, Number(it.pct) || 0));
    svg += '<circle cx=\'' + cx + '\' cy=\'' + cy + '\' r=\'' + r.toFixed(1) + '\' fill=\'none\' stroke=\'' + it.color +
      '\' stroke-opacity=\'0.16\' stroke-width=\'' + stroke + '\'/>';
    if (p > 0.001) {
      svg += '<circle cx=\'' + cx + '\' cy=\'' + cy + '\' r=\'' + r.toFixed(1) + '\' fill=\'none\' stroke=\'' + it.color +
        '\' stroke-width=\'' + stroke + '\' stroke-linecap=\'round\' stroke-dasharray=\'' + (c * p).toFixed(1) + ' ' + c.toFixed(1) +
        '\' transform=\'rotate(-90 ' + cx + ' ' + cy + ')\'/>';
    }
    r -= stroke + 3;
  }
  svg += '</svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

const BRAND = { tint: '#ED5754', ink: { light: '#BE343C', dark: '#FF918B' } };

// 两个模块均以单文件安装，以下布局只依赖统一的套餐数据和本模块的主题色。
const C = {
  text: { light: '#192336', dark: '#F5F8FF' },
  sub: { light: '#536074', dark: '#B9C6D9' },
  track: { light: '#53688726', dark: '#D3E3FF29' },
  fee: '#D98B31',
  voice: '#18A383',
  extra: '#8873E6',
  warn: { light: '#AC391E', dark: '#FF997F' },
};

function t(value, size, weight = 'medium', color = C.text, extra = {}) {
  return {
    type: 'text', text: String(value), font: { size, weight }, textColor: color,
    maxLines: 1, minScale: 0.72, ...extra,
  };
}

function row(children, gap = 4, extra = {}) {
  return { type: 'stack', direction: 'row', alignItems: 'center', gap, children, ...extra };
}

function column(children, gap = 4, extra = {}) {
  return { type: 'stack', direction: 'column', alignItems: 'start', gap, children, ...extra };
}

function icon(name, color, size = 12) {
  return { type: 'image', src: 'sf-symbol:' + name, width: size, height: size, color };
}

function spacer() {
  return { type: 'spacer' };
}

function inset(y, x) {
  return [y, x, y, x];
}

function ratio(value) {
  if (value == null || !Number.isFinite(Number(value))) return null;
  return Math.max(0, Math.min(1, Number(value)));
}

function percent(value) {
  if (value > 0 && value < 0.005) return '<1%';
  return Math.round(value * 100) + '%';
}

function flowText(kb) {
  if (kb === 0) return '0 B';
  const f = formatFlow(kb);
  return f.number + ' ' + f.unit;
}

function metric(label, symbol, color, value, unit, fraction = null) {
  const missing = value == null || ['', '--', 'NaN', 'null', 'undefined'].includes(String(value));
  return {
    label, symbol, color, value: missing ? '—' : String(value),
    unit: missing ? '' : unit, fraction: missing ? null : fraction,
  };
}

function displayData(ds) {
  const plan = ds.plan || {};
  const today = todayFlowUsage(ds.history);
  const used = today.value == null ? null : formatFlow(today.value);
  const usedFraction = plan.used == null && plan.total > 0 && plan.remain != null
    ? ratio(1 - plan.remain / plan.total) : ratio(plan.percent);
  const voiceFraction = plan.voiceTotal > 0 && ds.voice.number != null && ds.voice.number !== '--'
    ? ratio(Number(ds.voice.number) / plan.voiceTotal) : null;
  const flowLabel = ['通用流量', '定向流量'].includes(ds.flow.title) ? ds.flow.title : '剩余流量';
  const flow = metric(flowLabel, 'antenna.radiowaves.left.and.right', BRAND.tint,
    ds.flow.number, ds.flow.unit, usedFraction == null ? null : 1 - usedFraction);
  const fee = metric(ds.account && ds.account.balance != null ? '账户余额' : '剩余话费',
    'yensign.circle.fill', C.fee, ds.fee.number, '元');
  const voice = metric('剩余语音', 'phone.fill', C.voice, ds.voice.number, '分', voiceFraction);
  const daily = metric('今日已用', 'chart.bar.fill', C.extra, used ? used.number : '采集中', used ? used.unit : '');
  const dir = ds.directional && ds.directional.remain;
  const directional = dir && flowLabel !== '定向流量'
    ? metric('定向流量', 'arrow.triangle.branch', C.extra, dir.number, dir.unit, ratio(ds.directionalPct)) : null;
  const allowance = plan.remain != null ? flowText(plan.remain / daysInMonthLeft()) : null;
  const details = [];
  if (plan.used != null) details.push('已用 ' + flowText(plan.used));
  if (plan.total != null) details.push('共 ' + flowText(plan.total));
  const name = String(ds.packageName || '');
  const packageName = name.length > 12 ? name.slice(0, 11) + '…' : name;
  return { ds, plan, today, flow, fee, voice, daily, directional, allowance, details, packageName };
}

function header(title, ds, small, large) {
  const time = Number(ds.updatedAt);
  const age = time > 0 ? Math.max(0, Date.now() - time) : null;
  const expired = ds.stale && age != null && age > 86400000;
  let status = age == null ? '暂无时间' : (small ? '' : '更新 ') + fmtTime(time);
  if (ds.stale) {
    status = '缓存';
    if (age != null) {
      const ago = age < 60000 ? '刚刚' : ageText(age) + '前';
      status += ' ' + (small && !expired ? fmtTime(time) : ago);
    }
  }
  if (expired) status = small ? '已过期' : '数据已过期 · ' + status;
  if (ds.authFailed) status = small ? '凭据失效' : '凭据待更新 · ' + status;
  else if (!small && ds.captureDuration && !expired) status += '  ·  凭据保持 ' + ds.captureDuration;
  return row([
    icon('cellularbars', BRAND.tint, large ? 17 : 14),
    t(title, large ? 15 : 12, 'semibold'),
    spacer(),
    t(status, small ? 10 : 11, 'medium', expired || ds.authFailed ? C.warn : C.sub),
  ]);
}

function label(item, size) {
  return row([icon(item.symbol, item.color, size), t(item.label, size, 'medium', C.sub)], 3);
}

function amount(item, size, unitSize) {
  const color = Number(item.value) < 0 ? C.warn : C.text;
  const children = [t(item.value, size, 'bold', color, { minScale: 0.55 })];
  if (item.unit) children.push(t(item.unit, unitSize, 'semibold', C.sub));
  return row(children, 3, { alignItems: 'end' });
}

// 只展示真实余量。未知时不画轨道，确实为零时保留空轨道。
function progress(item, height) {
  const p = item.fraction;
  const parts = [];
  if (p > 0) parts.push(row([], 0, {
    flex: p, height, borderRadius: height, backgroundColor: p <= 0.1 ? C.warn : item.color,
  }));
  if (p < 1) parts.push(row([], 0, { flex: 1 - p, height }));
  return row(parts, 0, { height, borderRadius: height, backgroundColor: C.track });
}

function hero(data, small, large) {
  const { flow, details, directional, ds } = data;
  const p = flow.fraction;
  const line = [t(flow.label, small ? 10 : 12, 'semibold', C.sub)];
  if (large && data.packageName) line.push(t('· ' + data.packageName, 11, 'medium', C.sub));
  line.push(spacer());
  if (p != null) line.push(t(percent(p), small ? 10 : 12, 'semibold', p <= 0.1 ? C.warn : BRAND.ink));
  const children = [row(line), amount(flow, small ? 25 : large ? 34 : directional ? 26 : 30, large ? 16 : 12)];
  if (p != null) children.push(progress(flow, large ? 6 : 5));
  const summary = details.slice();
  if (large && ds.otherUsedMB != null) summary.push('其他已用 ' + flowText(ds.otherUsedMB * 1024));
  if (!small && summary.length) children.push(t(summary.join('  ·  '), large ? 12 : 10, 'medium', C.sub));
  if (!small && directional) {
    let detail = '定向剩余 ' + directional.value + ' ' + directional.unit;
    const used = ds.directional.used;
    if (large && used) detail += '  ·  已用 ' + used.number + ' ' + used.unit;
    children.push(t(detail, large ? 11 : 10, 'medium', C.sub));
  }
  return column(children, large ? 4 : 2, { flex: 1 });
}

function metricLine(item, size, small = false) {
  return row([
    icon(item.symbol, item.color, small ? 10 : 12),
    t(small ? item.label : item.label.slice(-2), small ? 10 : 11, 'medium', C.sub),
    spacer(), amount(item, size, small ? 9 : 10),
  ], 3);
}

function pair(items, large) {
  return row(items.map(item => column([
    label(item, large ? 12 : 10), amount(item, large ? 22 : 15, large ? 12 : 9),
  ], 2, { flex: 1 })), large ? 16 : 7);
}

function classic(data, small, large) {
  const { fee, voice } = data;
  if (small) return [
    row([hero(data, true, false)], 0, { flex: 1 }),
    pair([fee, voice], false),
    row([t('今日已用', 10, 'medium', C.sub), spacer(), todayText(data, 10)]),
  ];
  if (large) return [
    row([hero(data, false, true)], 0, { flex: 1 }),
    pair([fee, voice], true),
  ];
  const info = column([metricLine(fee, 16), metricLine(voice, 16)], 12, { width: 110 });
  return [row([hero(data, false, large), info], 14, { flex: 1 })];
}

function tile(item, small, large) {
  const children = [label(item, small ? 9 : large ? 12 : 10),
    amount(item, small ? 14 : large ? 21 : 16, small ? 9 : 10)];
  if (!small) children.push(item.fraction == null ? row([], 0, { height: 4 }) : progress(item, 4));
  return column(children, small ? 3 : 5, {
    flex: 1, padding: small ? inset(7, 4) : large ? inset(6, 12) : inset(9, 5),
    alignItems: large ? 'start' : 'center',
    borderRadius: small ? 10 : 13, backgroundColor: { light: item.color + '13', dark: item.color + '22' },
  });
}

function dashboard(data, small, large) {
  const { flow, fee, daily, directional, voice } = data;
  const items = [flow, fee, small ? daily : directional || daily, voice];
  const tiles = items.map(item => tile(item, small, large));
  const group = cells => row(cells, small ? 5 : 7, { flex: 1 });
  if (small || large) return [group(tiles.slice(0, 2)), group(tiles.slice(2))];
  return [group(tiles)];
}

function ios(data, small, large) {
  const { flow, fee, voice, directional } = data;
  const items = [flow, small ? null : directional, voice].filter(item => item && item.fraction != null);
  const size = small ? 48 : large ? (data.wide ? 104 : 86) : 70;
  const rings = items.length ? {
    type: 'image', width: size, height: size,
    src: ringsSvg(items.map(item => ({
      pct: item.fraction, color: item.color, stroke: small ? 5 : large ? 8 : 7,
    })), size),
  } : null;
  if (small) {
    const main = column([t(flow.label, 10, 'medium', C.sub), amount(flow, rings ? 19 : 24, 10)], 2, { flex: 1 });
    return [
      row(rings ? [rings, main] : [main], 7, { flex: 1 }),
      metricLine(fee, 13, true), metricLine(voice, 13, true),
      row([t('今日已用', 10, 'medium', C.sub), spacer(), todayText(data, 10)]),
    ];
  }
  const lines = [flow, directional, voice, fee].filter(Boolean).map(item => {
    const content = [label(item, large ? 12 : 11), spacer(), amount(item, large ? 17 : 14, large ? 11 : 10)];
    if (rings) content.push(column(item.fraction == null ? [] : [
      t(percent(item.fraction), large ? 12 : 10, 'semibold', C.sub),
    ], 0, { width: large ? 32 : 29, alignItems: 'end' }));
    return row(content);
  });
  const list = column(lines, large ? 11 : lines.length === 4 ? 3 : 8, { flex: 1 });
  return [row(rings ? [rings, list] : [list], large ? 12 : 10, { flex: 1 })];
}

// 时间轴按实际采样间隔绘制。只有当天的累计用量点才能作为曲线数据。
function trendImage(points, width, height) {
  const start = Number(points[0].ts);
  const span = Math.max(1, Number(points[points.length - 1].ts) - start);
  const max = Math.max(1, ...points.map(point => point.flowKB));
  const bottom = height - 3;
  const coords = points.map(point => [
    (3 + (width - 6) * (point.ts - start) / span).toFixed(1),
    (bottom - point.flowKB / max * (height - 6)).toFixed(1),
  ]);
  const path = 'M' + coords.map(pair => pair.join(' ')).join(' L');
  const end = coords[coords.length - 1];
  const color = BRAND.tint;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'>
    <path d='${path} L${end[0]} ${bottom} H3 Z' fill='${color}' fill-opacity='.11'/>
    <path d='${path}' stroke='${color}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' fill='none'/>
    <circle cx='${end[0]}' cy='${end[1]}' r='2.8' fill='${color}'/>
  </svg>`;
  return { type: 'image', width, height, src: 'data:image/svg+xml,' + encodeURIComponent(svg) };
}

function todayText(data, size) {
  const value = data.today.value;
  return t(value == null ? '采集中' : flowText(value), size, 'semibold', value == null ? C.sub : BRAND.ink);
}

function trend(data, large, wide, hasTodayTile) {
  const { today, allowance, plan } = data;
  const enough = plan.remain != null && today.value > 0 ? Math.floor(plan.remain / today.value) : null;
  const forecast = enough == null ? '' : enough < 1 ? '预计不足 1 天' : '预计可用 ' + enough + ' 天';
  const chart = today.value != null && today.history.length > 1
    ? trendImage(today.history, large ? (wide ? 266 : 248) : 48, large ? (wide ? 80 : 32) : 18) : null;
  const budget = allowance ? '日均可用 ' + allowance : '';
  if (!large) {
    const parts = hasTodayTile ? [] : [t('今日', 10, 'medium', C.sub), todayText(data, 11)];
    if (chart) parts.push(chart);
    else if (hasTodayTile) parts.push(t('等待今日采样', 10, 'medium', C.sub));
    parts.push(spacer());
    if (hasTodayTile && forecast) parts.push(t(forecast, 10, 'medium', C.sub));
    if (budget) parts.push(t(budget, 10, 'medium', C.sub));
    return row(parts, 4);
  }
  const headline = [icon('chart.xyaxis.line', BRAND.tint), t('今日用量趋势', 12, 'semibold'), spacer()];
  if (!hasTodayTile) headline.push(todayText(data, 14));
  const children = [row(headline)];
  if (chart) children.push(row([spacer(), chart, spacer()], 0));
  else children.push(t('等待下一次余量采样', 11, 'medium', C.sub));
  const notes = [t(budget || '根据余量变化估算', 11, 'medium', C.sub), spacer()];
  if (forecast) notes.push(t(forecast, 11, 'medium', enough < 1 ? C.warn : C.sub));
  children.push(row(notes));
  return column(children, wide ? 12 : 5, wide ? { flex: 1 } : {});
}

function detailRows(data, style) {
  const { ds, details, plan } = data;
  const rows = [];
  const packageInfo = [];
  if (style !== 'classic') {
    if (data.packageName) packageInfo.push(data.packageName);
    packageInfo.push(...details);
    if (ds.otherUsedMB != null) packageInfo.push('其他已用 ' + flowText(ds.otherUsedMB * 1024));
  }
  if (packageInfo.length) rows.push(t(packageInfo.join('  ·  '), 11, 'medium', C.sub));
  const account = ds.account || {};
  const info = [];
  if (account.monthCost != null) info.push(t('本月消费 ¥' + Number(account.monthCost).toFixed(2), 11, 'medium', C.sub));
  if (ds.smsRemain != null) info.push(t('短信剩 ' + ds.smsRemain + ' 条', 11, 'medium', C.sub));
  else if (plan.voiceTotal != null) info.push(t('语音共 ' + formatVoice(plan.voiceTotal) + ' 分', 11, 'medium', C.sub));
  if (Number(account.owed) > 0) info.push(t('欠费 ¥' + Number(account.owed).toFixed(2), 11, 'semibold', C.warn));
  if (info.length) rows.push(row(info, 12));
  return rows;
}

function homeWidget(title, ds, family, style) {
  const wide = family === 'systemExtraLarge';
  const large = wide || family === 'systemLarge';
  const small = !large && family !== 'systemMedium';
  const data = { ...displayData(ds), wide };
  const body = style === 'dash' ? dashboard(data, small, large)
    : style === 'ios' ? ios(data, small, large) : classic(data, small, large);
  const children = [header(title, ds, small, large)];
  if (small) children.push(...body);
  else {
    const chart = trend(data, large, wide, style === 'dash' && !data.directional);
    const details = large ? detailRows(data, style) : [];
    if (wide) {
      // 左栏在横向布局中按内容定高，避免子行在没有指定高度时被压缩。
      for (const line of body) delete line.flex;
      children.push(row([column([...body, ...details], 14, { flex: 1 }), chart], 26, { flex: 1 }));
    } else {
      children.push(...body, ...details, chart);
    }
  }
  return {
    type: 'widget', backgroundColor: '#00000000', refreshAfter: nextRefreshAfter(ds),
    padding: small ? inset(9, 11) : large ? inset(14, 16) : inset(9, 13),
    gap: small ? 4 : large ? 8 : 5, children,
  };
}

function buildLock(ds, family) {
  const { flow, fee, voice } = displayData(ds);
  const balance = fee.unit ? '¥' + fee.value : fee.value;
  const traffic = flow.value + flow.unit;
  const minutes = voice.value + voice.unit;
  const widget = { type: 'widget', refreshAfter: new Date(Date.now() + 15 * 60000).toISOString() };
  if (family === 'accessoryInline') {
    widget.children = [t([traffic, balance, minutes].join(' · '), 12)];
  } else if (family === 'accessoryCircular') {
    widget.children = [spacer(), column([
      icon(flow.symbol, BRAND.tint, 11), t(flow.value, 15, 'bold', C.text, { minScale: 0.55 }),
      t(flow.unit, 10, 'semibold', C.sub),
    ], 0, { alignItems: 'center' }), spacer()];
  } else {
    widget.children = [
      spacer(), row([icon(flow.symbol, BRAND.tint), t(traffic, 16, 'bold')]),
      t('话费 ' + balance + '  ·  语音 ' + minutes, 11, 'medium', C.sub), spacer(),
    ];
    widget.gap = 3;
    widget.padding = inset(3, 5);
  }
  return widget;
}

function buildError(title, message) {
  return {
    type: 'widget', backgroundColor: '#00000000', padding: 13, gap: 6,
    refreshAfter: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    children: [
      row([icon('cellularbars', BRAND.tint, 14), t(title, 13, 'semibold')]),
      spacer(), icon('exclamationmark.circle.fill', C.warn, 20),
      t(message, 12, 'medium', C.text, { maxLines: 4 }), spacer(),
    ],
  };
}

/* =========================================================
 * 微信小程序响应解析
 *
 * 小程序首页会把话费/流量/语音一次性拉下来：
 *   POST https://mina.10010.com/wxapplet/weixinNew/sspbigball
 *   -> {"code":"0000","data":{"feeResource":{...},"flowResource":{...},"voiceResource":{...}}}
 * 字段与 App 端同名（*Persent / newUnit / dynamic*Title），所以直接复用解析逻辑。
 * 被动抓包与「原样重放」共用 applyMiniBody；两者都不需要自己实现 RSA 加密和 openid。
 * ========================================================= */
// 把小程序响应写进缓存。被动抓包与重放共用这一个解析器，避免两条路漂移。
// 返回命中的数据类型：account / detail / bigball / phone / overview，未命中返回 ''。
function applyMiniBody(ctx, reqUrl, body) {
  if (!body || String(body.code) !== '0000') return '';

  // 小程序有些接口把字段放在响应根层（没有 data 包装），两种都要兼容。
  const data = body.data && typeof body.data === 'object' ? body.data : body;

  // ① 账户余额接口：curntbalancecust / canusefeecust
  if (body.curntbalancecust != null || body.canusefeecust != null) {
    try {
      const num = (v) => {
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };
      ctx.storage.setJSON('unicom_account', {
        ts: Date.now(),
        balance: num(body.curntbalancecust),
        available: num(body.canusefeecust ?? body.canuseprecust),
        monthCost: num(body.realfeecust ?? body.totalrealfee ?? body.allbillfee),
        carryOver: num(body.carryForwardFromLastMonth ?? body.newCarryForwardFromLastMonth ?? body.carryOverArrears),
        owed: num(body.allbowefeecust),
        queryTime: body.queryTime ? String(body.queryTime) : '',
        path: reqUrl.split('?')[0],
      });
      captureDebug('account captured: balance=' + body.curntbalancecust);
    } catch (e) {
      captureDebug('account parse failed: ' + e);
    }
    return 'account';
  }

  // ② 余量查询接口：packageName + resources（flow/voice/sms）+ flowSumList
  if (body.packageName && Array.isArray(body.resources)) {
    try {
      const num = (v) => {
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };
      const parsed = parseDetailFlow(body);

      ctx.storage.setJSON('unicom_flowdetail', Object.assign(parsed, { path: reqUrl.split('?')[0] }));
      captureDebug('flow detail captured: pkg=' + body.packageName + '; remainMB=' + parsed.remainMB);
    } catch (e) {
      captureDebug('flow detail parse failed: ' + e);
    }
    return 'detail';
  }

  if (!data || typeof data !== 'object') return '';

  if (reqUrl.indexOf(MINI_SSP_BIGBALL) === 0 && data.feeResource && data.flowResource && data.voiceResource) {
    try {
      const parsed = parseUnicomData({
        code: 'Y',
        feeResource: data.feeResource,
        voiceResource: data.voiceResource,
        flowResource: data.flowResource,
      });
      // buildDataSource 用的是原始资源对象里的 total/used 字段，小程序同样有。
      if (String((ctx.env && ctx.env.cuDebug) || '').toLowerCase() === 'true') {
        console.log(
          '[ChinaUnicom] 小程序响应诊断: keys=' + Object.keys(data).slice(0, 20).join(',') +
          ' | fee=' + JSON.stringify(data.feeResource || null) +
          ' | flow=' + JSON.stringify(data.flowResource || null) +
          ' | voice=' + JSON.stringify(data.voiceResource || null)
        );
      }
      const { ds, flowDisplay } = buildDataSource(ctx, parsed, data, '');
      ds.source = 'mini';
      ctx.storage.setJSON('unicom_datasource', ds);
      ctx.storage.set('unicom_miniTime', String(Date.now()));
      ctx.storage.delete('unicom_authFail');
      if ((!ctx.env || String(ctx.env.cuCaptureNotice).toLowerCase() !== 'false') &&
          typeof ctx.notify === 'function') {
        ctx.notify({
          title: '中国联通小程序数据已捕获',
          body: [
            '剩余话费：¥' + ds.fee.number,
            '剩余流量：' + flowDisplay.number + ' ' + flowDisplay.unit,
            '剩余语音：' + ds.voice.number + ' 分钟',
          ].join('\n'),
          sound: false,
        });
      }
    } catch (e) {
      captureDebug('mini parse failed: ' + e);
    }
    return 'bigball';
  }

  // 顺手保存手机号，方便诊断时区分账号（不参与取数）
  if (reqUrl.includes('queryGoodsList')) {
    try {
      const rows = data.res || [];
      const main = rows[0] && rows[0].mainNumber;
      if (main) ctx.storage.set('unicom_phone', String(main));
    } catch (e) {}
    return 'phone';
  }

  // 账户总览：可用话费 / 本月消费 / 欠费 / 结转（暂只存档，供后续展示）
  if (reqUrl.includes('sspbalcbroadcast')) {
    try {
      const rows = data.res || data || [];
      const first = Array.isArray(rows) ? rows[0] : rows;
      if (first && typeof first === 'object') {
        ctx.storage.setJSON('unicom_account', {
          ts: Date.now(),
          available: Number(first.CANUSE_FEE_CUST),
          monthCost: Number(first.REAL_FEE_CUST),
          owed: Number(first.ALLBOWE_FEE),
          carryOver: Number(first.CARRY_INFO_ALL_FEE),
        });
      }
    } catch (e) {}
    return 'overview';
  }
  return '';
}

// 小程序响应钩子：只负责取响应体，解析交给 applyMiniBody（与重放共用）。
async function handleMiniResponse(ctx) {
  if (ctx.env && String(ctx.env.cuMiniCapture).toLowerCase() === 'false') return;

  const reqUrl = String((ctx.request && ctx.request.url) || '');
  if (!isMiniUrl(reqUrl)) return;

  const res = ctx.response || {};
  if (Number(res.status) !== 200) return;

  let body = null;
  try {
    body = await res.json();
  } catch (e) {
    return;
  }
  applyMiniBody(ctx, reqUrl, body);
}

async function handleManualRefresh(ctx) {
  try {
    // 把缓存标记为过期，loadData 才会真正发起请求
    const cached = ctx.storage.getJSON('unicom_datasource');
    if (cached && typeof cached === 'object') {
      cached.updatedAt = 0;
      ctx.storage.setJSON('unicom_datasource', cached);
    }
    ctx.storage.set('unicom_lastRenderFetched', '1');
    const res = await loadData(ctx);
    const data = res && res.data;
    if (typeof ctx.notify === 'function') {
      if (data && data.flow && data.fee) {
        ctx.notify({
          title: '中国联通数据已刷新',
          body: '流量 ' + data.flow.number + ' ' + data.flow.unit + ' · 话费 ¥' + data.fee.number,
          sound: false,
        });
      } else {
        ctx.notify({
          title: '中国联通刷新失败',
          body: '请打开中国联通 App 或小程序查询一次后再试',
          sound: false,
        });
      }
    }
  } catch (e) {
    console.log('[ChinaUnicom] 手动刷新失败: ' + String((e && e.message) || e));
  }
}

async function handleWidget(ctx) {
  const title = '中国联通';
  const result = await loadData(ctx);
  if (!result.configured) return buildError(title, '请打开微信中国联通小程序，进入流量查询页面刷新一次，或打开联通 App 查询');
  if (!result.data) {
    return buildError(
      title,
      result.error && result.error.kind === 'auth'
        ? '登录状态已失效，请重新打开中国联通 App 或微信小程序查询一次，让组件重新抓取凭据'
        : '数据获取失败，请刷新微信联通小程序流量查询或打开联通 App 重试'
    );
  }
  const ds = result.data;
  // 通用/定向显示开关（与参考模块 CU_SHOW_GENERAL_FLOW / CU_SHOW_DIRECTIONAL_FLOW 对应）
  const showGeneral = !(ctx.env && String(ctx.env.cuGeneralFlow).toLowerCase() === 'false');
  const showDirectional = !(ctx.env && String(ctx.env.cuDirectionalFlow).toLowerCase() === 'false');

  // 账户余额 / 余量明细单独缓存（比大球数据更精确），渲染时实时读取。
  ds.account = ctx.storage.getJSON('unicom_account') || null;
  const fd = ctx.storage.getJSON('unicom_flowdetail') || null;
  // 余量明细是快照：超过 6 小时回落到首页大球数据，避免旧数据盖住新数据。
  const fdFresh = Boolean(fd) && Boolean(fd.ts) && Date.now() - Number(fd.ts) < 6 * 60 * 60 * 1000;
  if (fd && fdFresh) {
    const toKB = (mb) => (mb == null ? null : Math.round(Number(mb) * 1024));
    const g = fd.general || null;
    const d = fd.directional || null;
    // 两个开关控制「哪些流量参与统计」：默认通用 + 定向一起算
    const incG = showGeneral ? g : null;
    const incD = showDirectional ? d : null;
    const sumRemainMB = (incG && incG.remainMB != null ? incG.remainMB : 0) + (incD && incD.remainMB != null ? incD.remainMB : 0);
    const sumUsedMB = (incG && incG.usedMB != null ? incG.usedMB : 0) + (incD && incD.usedMB != null ? incD.usedMB : 0);
    const sumTotalMB = (incG && incG.totalMB != null ? incG.totalMB : 0) + (incD && incD.totalMB != null ? incD.totalMB : 0);
    const hasSum = Boolean(incG || incD);

    const remainKB = hasSum ? toKB(sumRemainMB) : toKB(fd.remainMB);
    const display = formatFlow(remainKB);
    const flowLabel = hasSum ? (incG && incD ? '流量' : (incD ? '定向流量' : '通用流量')) : '通用流量';
    ds.flow = { title: flowLabel, number: display.number, unit: display.unit };
    ds.plan = Object.assign({}, ds.plan, {
      remain: remainKB,
      total: hasSum ? (sumTotalMB > 0 ? toKB(sumTotalMB) : null) : toKB(fd.totalMB),
      used: hasSum ? toKB(sumUsedMB) : toKB(fd.usedMB),
      percent: hasSum && sumTotalMB > 0
        ? Math.min(1, sumUsedMB / sumTotalMB)
        : (fd.percent != null ? fd.percent : (ds.plan ? ds.plan.percent : null)),
    });
    if (fd.voiceRemain != null) ds.voice = { title: '剩余语音', number: String(fd.voiceRemain), unit: '分钟' };
    if (fd.smsRemain != null) ds.smsRemain = fd.smsRemain;
    ds.packageName = fd.packageName;
    ds.otherUsedMB = fd.otherUsedMB;
    ds.detailTime = fd.time;
    // 定向流量单独展示（关闭「显示定向流量」时连这一行也不出现）
    if (d && d.totalMB && d.remainMB != null) {
      ds.directionalPct = Math.max(0, Math.min(1, d.remainMB / d.totalMB));
    }
    if (d && showDirectional && (d.usedMB != null || d.remainMB != null || d.totalMB != null)) {
      ds.directional = {
        used: d.usedMB != null ? formatFlow(toKB(d.usedMB)) : null,
        remain: d.remainMB != null ? formatFlow(toKB(d.remainMB)) : null,
        total: d.totalMB ? formatFlow(toKB(d.totalMB)) : null,
      };
    }
  }
  // 有账户余额时，话费数字用「账户当前可用余额」，比大球口径更准。
  if (ds.account && ds.account.balance != null) {
    ds.fee = { title: '账户余额', number: Number(ds.account.balance).toFixed(2), unit: '元' };
  }

  // 渲染时也补一个采样点（saveHistory 内部 25 分钟去重）：命中小程序/本地缓存
  // 或没有 App 凭据时不会走网络请求，若不在这里记录，「今日流量」就永远停在旧值。
  try {
    const remainForHistory = ds.plan && ds.plan.remain != null ? ds.plan.remain : null;
    if (remainForHistory != null) {
      const hist = saveHistory(ctx, remainForHistory, Array.isArray(ds.history) ? ds.history : []);
      if (Array.isArray(hist)) ds.history = hist;
    }
  } catch (e) {
    // 采样失败不影响渲染
  }

  const family = ctx.widgetFamily || 'systemSmall';
  if (family.startsWith('accessory')) return buildLock(ds, family);
  const style = String((ctx.env && ctx.env.cuUiStyle) || 'classic').toLowerCase();
  return homeWidget(title, ds, family, style);
}
export default async function(ctx) {
  if (ctx && ctx.response) { await handleMiniResponse(ctx); return; }
  if (ctx && ctx.request && ctx.request.url) { await handleCapture(ctx); return; }
  // 手动运行（脚本列表里没有 widgetFamily）时执行一次强制刷新，而不是渲染组件
  if (ctx && !ctx.widgetFamily) {
    await handleManualRefresh(ctx);
    return;
  }
  try {
    const widget = await handleWidget(ctx || {});
    if (widget && widget.type === 'widget') return widget;
    return buildError('中国联通', '组件返回内容异常，请刷新模块');
  } catch (e) {
    return buildError('中国联通', '组件渲染异常：' + String(e && e.message ? e.message : e).slice(0, 80));
  }
}
