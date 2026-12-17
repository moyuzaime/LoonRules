'use strict';

const API_URL = 'https://app.10099.com.cn/contact-web/api/busi/qryUserInfo';
const MINI_API_URL = 'https://wx.10099.com.cn/contact-web/api/busi/qryUserInfo';
const ALIPAY_API_URL = 'https://zfb.10099.com.cn/contact-web/api/busi/qryUserInfo';
const SUPPORTED_API_URLS = [API_URL, MINI_API_URL, ALIPAY_API_URL];
const BLOCKED_API_URL = 'https://wx.10099.com.cn/contact-web/api/busi/qryNeedPaperLess';
const KEY = 'ChinaBroadnet';
// 每 25 分钟最多一个采样点，96 个点约覆盖 24 小时，"今日流量"才有完整曲线（原来只留 24 个点）。
const HISTORY_LIMIT = 96;


function readRequestBody(ctx) {
  const req = ctx.request || {};

  function parseBody(raw) {
    if (raw == null || raw === '') return null;

    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    // Some runtimes expose the body as a byte buffer instead of a string.
    if (typeof raw === 'object') {
      try {
        if (raw.data != null) return raw;
        if (typeof raw.text === 'function') return null;
        if (typeof raw.length === 'number' &&
            (raw instanceof Uint8Array || Object.prototype.toString.call(raw) === '[object Uint8Array]')) {
          let text = '';
          for (let i = 0; i < raw.length; i++) text += String.fromCharCode(raw[i]);
          try {
            return JSON.parse(decodeURIComponent(escape(text)));
          } catch (e) {
            try { return JSON.parse(text); } catch (e2) { return null; }
          }
        }
      } catch (e) {}
      // An empty Request-like object is not the parsed payload. Let json()/text()
      // read the actual body instead of returning {} and masking it.
      try {
        if (Object.keys(raw).length > 0) return raw;
      } catch (e) {}
      return null;
    }

    return null;
  }

  return (async () => {
    // Some Egern runtimes expose req.body as an empty Request-like object while
    // the actual payload is available through req.json() or req.text().
    try {
      const body = parseBody(req.body);
      if (body != null && (typeof body !== 'object' || Object.keys(body).length > 0)) return body;
    } catch (e) {}

    try {
      if (typeof req.json === 'function') {
        const body = await req.json();
        if (body != null) {
          const parsed = parseBody(body);
          if (parsed != null) return parsed;
        }
      }
    } catch (e) {}

    try {
      if (typeof req.text === 'function') {
        const raw = await req.text();
        const body = parseBody(raw);
        if (body != null) return body;
      }
    } catch (e) {}

    try {
      if (typeof $request !== 'undefined' && $request && $request.body != null) {
        const body = parseBody($request.body);
        if (body != null) return body;
      }
    } catch (e) {}

    return null;
  })();
}

function getHeader(headers, name) {
  if (!headers) return '';
  try {
    if (typeof headers.get === 'function') return headers.get(name) || '';
  } catch (e) {}
  try {
    for (const k of Object.keys(headers)) {
      if (String(k).toLowerCase() === name.toLowerCase()) return headers[k] || '';
    }
  } catch (e) {}
  return '';
}

function findValue(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return null;
}

function scanPlanFields(root) {
  const out = [];
  const seen = new Set();
  const words = /(flow|traffic|data|voice|call|quota|total|used|remain|balance|resource|package|plan|usage|limit|free|gprs|fee)/i;

  function walk(v, path, depth) {
    if (depth > 8 || v == null) return;

    if (typeof v === 'object') {
      if (seen.has(v)) return;
      seen.add(v);

      for (const k of Object.keys(v)) {
        const value = v[k];
        const nextPath = path ? path + '.' + k : k;
        const keyHit = words.test(k);

        if (keyHit && (typeof value === 'number' || (typeof value === 'string' && /^-?\\d+(?:\\.\\d+)?$/.test(value.trim())))) {
          out.push({
            path: nextPath,
            key: k,
            value: Number(value),
          });
        }

        if (typeof value === 'object' && value !== null) {
          walk(value, nextPath, depth + 1);
        }
      }
    }
  }

  walk(root, '', 0);
  return out.slice(0, 80);
}

function pickPlanMetric(candidates, kind) {
  const list = candidates || [];
  const re = kind === 'total'
    ? /(total|quota|limit|package|plan|free)/i
    : kind === 'used'
      ? /(used|usage|consume|consumed)/i
      : /(remain|left|balance|available)/i;

  return list.find(x => re.test(x.key) || re.test(x.path)) || null;
}

function calcPlanPercent(total, used, remain) {
  const t = Number(total);
  const u = Number(used);
  const r = Number(remain);

  if (Number.isFinite(t) && t > 0 && Number.isFinite(u) && u >= 0) {
    return Math.max(0, Math.min(1, u / t));
  }
  if (Number.isFinite(t) && t > 0 && Number.isFinite(r) && r >= 0) {
    return Math.max(0, Math.min(1, 1 - r / t));
  }
  return null;
}

function formatFee(v) {
  const n = Number(v);
  return Number.isFinite(n) ? (n / 100).toFixed(2) : '--';
}

function formatFlow(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return { number: '--', unit: 'GB' };

  // 广电 qryUserInfo 的 flowAll / flowUserd / flow 字段单位为 KB。
  // 采用 1024 进制换算，保证总量、已用、剩余及历史记录显示一致。
  const gb = 1024 * 1024;
  const mb = 1024;
  if (n >= gb) return { number: (n / gb).toFixed(2), unit: 'GB' };
  if (n >= mb) return { number: (n / mb).toFixed(2), unit: 'MB' };
  if (n >= 1) return { number: n.toFixed(2), unit: 'KB' };
  return { number: (n * 1024).toFixed(2), unit: 'B' };
}

function formatVoice(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(0) : '--';
}

function detectCaptureSource(req) {
  const headers = req && req.headers;
  const hints = [
    getHeader(headers, 'referer'),
    getHeader(headers, 'origin'),
    getHeader(headers, 'user-agent'),
    getHeader(headers, 'x-requested-with'),
  ].join(' ').toLowerCase();

  if (/alipay|alipayclient|alipay\.com|mini\.alipay|my\.alipay/.test(hints)) return '支付宝小程序';
  if (/weixin|micromessenger|wx\.qq\.com|servicewechat/.test(hints)) return '微信小程序';
  return '中国广电 App 或未识别来源';
}

async function capture(ctx) {
  // cbCapture is injected by the module argument into ctx.env. Default to enabled for older installs.
  if (ctx.env && String(ctx.env.cbCapture).toLowerCase() === 'false') {
    console.log('[ChinaBroadnet] 数据抓取已关闭，跳过 HTTP 捕获');
    return;
  }
  const req = ctx.request || {};
  const url = String(req.url || '');
  const method = String(req.method || '').toUpperCase();
  // Ignore this endpoint entirely; the widget must never query it.
  if (url.startsWith(BLOCKED_API_URL)) return;
  // Parse the request body once and reuse it for both probing and capture.
  let parsedBody = null;
  let bodyRead = false;
  const getParsedBody = async () => {
    if (!bodyRead) {
      parsedBody = await readRequestBody(ctx);
      bodyRead = true;
    }
    return parsedBody;
  };

  if (/^https:\/\/(?:app|wx|zfb)\.10099\.com\.cn\//i.test(url)) {
    try {
      const body = await getParsedBody();
      const keys = [];

      function collectKeys(v, depth) {
        if (depth > 5 || v == null || typeof v !== 'object') return;
        for (const k of Object.keys(v)) {
          if (!keys.includes(k)) keys.push(k);
          if (v[k] && typeof v[k] === 'object') collectKeys(v[k], depth + 1);
        }
      }

      collectKeys(body, 0);

      const old = ctx.storage.getJSON(KEY + '.apiProbe') || [];
      const item = {
        ts: Date.now(),
        method,
        url,
        keys: keys.slice(0, 80),
      };

      const next = old.filter(x => !(x.url === url && x.method === method));
      next.push(item);
      ctx.storage.setJSON(KEY + '.apiProbe', next.slice(-60));

      // Log only the shape of the request context; never log header values or body contents.
      let bodyType = body == null ? 'null' : (Array.isArray(body) ? 'array' : typeof body);
      let bodyKeys = [];
      try {
        if (body && typeof body === 'object') bodyKeys = Object.keys(body).slice(0, 30);
      } catch (e) {}
      let requestKeys = [];
      try { requestKeys = Object.keys(req).slice(0, 40); } catch (e) {}
      let headerKeys = [];
      try {
        const hs = req.headers;
        if (hs && typeof hs === 'object') headerKeys = Object.keys(hs).slice(0, 40);
      } catch (e) {}
      let rawBodyType = 'missing';
      try {
        const rawBody = req.body;
        rawBodyType = rawBody == null ? 'null' : (Array.isArray(rawBody) ? 'array' : typeof rawBody);
      } catch (e) {}

      // 只记录是否存在关键字段及 data 的结构，不输出 access 或业务数据本身。
      let hasAccess = false;
      try { hasAccess = !!String(getHeader(req.headers, 'access') || '').trim(); } catch (e) {}
      let dataType = body && body.data == null ? 'missing' : (body && Array.isArray(body.data) ? 'array' : typeof (body && body.data));
      let dataKeys = [];
      let dataLength = 0;
      let dataLooksBase64 = false;
      let dataParsesAsJson = false;
      try {
        if (body && body.data && typeof body.data === 'object') dataKeys = Object.keys(body.data).slice(0, 30);
        if (typeof (body && body.data) === 'string') {
          const dataText = body.data.trim();
          dataLength = dataText.length;
          dataLooksBase64 = dataText.length > 0 &&
            dataText.length % 4 === 0 &&
            /^[A-Za-z0-9+/]+={0,2}$/.test(dataText);
          try { JSON.parse(dataText); dataParsesAsJson = true; } catch (e) {}
        }
      } catch (e) {}

      console.log(
        '[ChinaBroadnet] API侦察[v20261024-1149]: ' +
        method + ' ' + url +
        (keys.length ? ' | keys=' + keys.join(',') : '') +
        ' | bodyType=' + bodyType +
        ' | bodyKeys=' + bodyKeys.join(',') +
        ' | dataType=' + dataType +
        ' | dataKeys=' + dataKeys.join(',') +
        ' | dataLength=' + dataLength +
        ' | dataLooksBase64=' + dataLooksBase64 +
        ' | dataParsesAsJson=' + dataParsesAsJson +
        ' | accessPresent=' + hasAccess +
        ' | rawBodyType=' + rawBodyType +
        ' | requestKeys=' + requestKeys.join(',') +
        ' | headerKeys=' + headerKeys.join(',')
      );
    } catch (e) {
      console.log('[ChinaBroadnet] probe error: ' + e);
    }
  }

  const matchedApi = SUPPORTED_API_URLS.find(api => url.startsWith(api));
  if (!matchedApi) return;
  if (method !== 'POST') return;

  try {
    const access = String(getHeader(req.headers, 'access') || '').trim();
    const body = await getParsedBody();
    if (!access || !body || body.data == null) {
      console.log('[ChinaBroadnet-Hark] 捕获未完成: ' + (!access ? '缺少 access 请求头' : '请求体中缺少 data'));
      return;
    }

    ctx.storage.set(KEY + '.url', url);
    ctx.storage.set(KEY + '.access', access);
    ctx.storage.setJSON(KEY + '.data', body.data);
    ctx.storage.set(KEY + '.captureTime', String(Date.now()));

    // 捕获成功通知独立开关；只提示已捕获并开始查询，不提前声称套餐查询成功。
    if ((!ctx.env || String(ctx.env.cbCaptureNotice).toLowerCase() !== 'false') &&
        typeof ctx.notify === 'function') {
      const source = detectCaptureSource(req);
      ctx.notify({
        title: '中国广电数据捕获成功',
        body: source + '数据捕获成功，正在查询套餐接口',
        sound: false,
      });
    }
  } catch (e) {
    console.log('[ChinaBroadnet-Hark] capture error: ' + e);
  }
}

async function fetchData(ctx, access, data, preferredUrl) {
  // 优先使用捕获到的域名；失败或业务状态异常时自动回退到其他支持的端点。
  const candidates = [preferredUrl, ...SUPPORTED_API_URLS.filter(u => u !== preferredUrl)].filter(Boolean);
  let lastErr = null;

  for (const targetUrl of candidates) {
    if (targetUrl.startsWith(BLOCKED_API_URL)) continue;
    try {
      const resp = await ctx.http.post(targetUrl, {
        timeout: 4500,
        headers: {
          access,
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
        },
        body: { data },
      });

      if (resp && resp.status >= 200 && resp.status < 300) {
        const json = await resp.json();
        if (json && json.status === '000000') return json;
        lastErr = new Error('API业务状态异常：' + String(json && json.status || 'empty-response'));
      } else {
        lastErr = new Error('HTTP ' + (resp ? resp.status : 'no-response'));
      }
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr || new Error('所有可用接口更新均失败');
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

// 数据新旧的自然描述（与联通一致）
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

function fmtTime(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes());
}

function saveHistory(ctx, flow, fallback) {
  try {
    const stored = ctx.storage.getJSON(KEY + '.history');
    const old = Array.isArray(stored) && stored.length ? stored : (Array.isArray(fallback) ? fallback : []);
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

async function loadData(ctx, options) {
  // 兼容旧调用：布尔值表示是否强制刷新；对象形式可附带 reason / bypassThrottle。
  const opts = typeof options === 'boolean' ? { forceRefresh: options } : (options || {});
  // 手动刷新识别：60 秒内再次渲染（下拉/点按刷新）且上一次渲染没有真正请求时，绕过缓存查询一次
  const lastRenderAt = Number(ctx.storage.get(KEY + '.lastRenderAt') || 0);
  const lastFetchAt = Number(ctx.storage.get(KEY + '.lastFetchAt') || 0);
  const lastRenderFetched = ctx.storage.get(KEY + '.lastRenderFetched') === '1';
  const manualRefresh = lastRenderAt > 0 && Date.now() - lastRenderAt < 60000
    && !lastRenderFetched && Date.now() - lastFetchAt > 5000;
  ctx.storage.set(KEY + '.lastRenderAt', String(Date.now()));
  ctx.storage.set(KEY + '.lastRenderFetched', '0');
  const forceRefresh = !!opts.forceRefresh || manualRefresh;
  const reason = opts.reason || 'render';
  const bypassThrottle = !!opts.bypassThrottle;
  // 成功路径的响应结构/业务数值只在模块参数 cbDebug=true 时打印，默认不刷日志。
  const debug = String((ctx.env && ctx.env.cbDebug) || '').toLowerCase() === 'true';
  const debugLog = (...args) => { if (debug) console.log(...args); };
  // 关闭抓取时不再主动请求 qryUserInfo，仅展示最后一次成功缓存。
  if (ctx.env && String(ctx.env.cbCapture).toLowerCase() === 'false') {
    const cached = ctx.storage.getJSON(KEY + '.datasource') || null;
    if (cached) { cached.stale = true; const ts = Number(ctx.storage.get(KEY + '.captureTime') || 0); cached.captureDuration = ts > 0 ? formatDuration(Math.max(0, Number(cached.updatedAt || Date.now()) - ts)) : ''; }
    return { configured: !!cached, data: cached, fromCache: true, captureDisabled: true };
  }
  // 套餐缓存有效期调整为 15 分钟，提升数据实时性。
  const CACHE_TTL = 15 * 60 * 1000;
  const cachedData = ctx.storage.getJSON(KEY + '.datasource') || null;
  const currentCaptureTime = String(ctx.storage.get(KEY + '.captureTime') || '');
  const queriedCaptureTime = String(ctx.storage.get(KEY + '.queriedCaptureTime') || '');
  const cachedAt = Number(cachedData && cachedData.updatedAt || 0);
  const cacheAge = cachedAt > 0 ? Date.now() - cachedAt : Number.POSITIVE_INFINITY;
  const hasNewCapture = currentCaptureTime && currentCaptureTime !== queriedCaptureTime;
  const captureTs = Number(currentCaptureTime || 0);
  const captureDuration = captureTs > 0 ? formatDuration(Date.now() - captureTs) : '';
  // 缓存数据冻结在数据生成时刻，避免数据过期后「凭据保持」还在增长
  const cachedCaptureDuration = captureTs > 0
    ? formatDuration(Math.max(0, (cachedAt > 0 ? cachedAt : Date.now()) - captureTs))
    : '';

  // 15 分钟内且没有新捕获凭据时直接命中新鲜缓存；强制刷新时跳过缓存判断。
  if (!forceRefresh && cachedData && !hasNewCapture && cacheAge >= 0 && cacheAge < CACHE_TTL) {
    cachedData.stale = false;
    cachedData.captureDuration = cachedCaptureDuration;
    return { configured: true, data: cachedData, fromCache: true, skipped: true };
  }

  // 最近 15 秒内已经尝试过请求时先显示旧缓存，避免组件切屏/保活与渲染同时打接口。
  // 保活（forceRefresh）同样受此保护，只有手动强制刷新入口可以绕过。
  const lastAttemptAt = Number(ctx.storage.get(KEY + '.lastAttemptAt') || 0);
  const attemptAge = Date.now() - lastAttemptAt;
  if (!bypassThrottle && cachedData && !hasNewCapture && lastAttemptAt > 0 &&
      attemptAge >= 0 && attemptAge < 15000) {
    cachedData.stale = true;
    cachedData.captureDuration = cachedCaptureDuration;
    return { configured: true, data: cachedData, fromCache: true, skipped: true };
  }

  // SWR：缓存过期时先返回旧数据渲染，同时启动一次后台刷新；新捕获凭据则仍立即同步查询。
  if (!forceRefresh && cachedData && !hasNewCapture && cacheAge >= CACHE_TTL) {
    const accessForRefresh = ctx.storage.get(KEY + '.access');
    const dataForRefresh = ctx.storage.getJSON(KEY + '.data');
    if (accessForRefresh && dataForRefresh != null) {
      cachedData.stale = true;
      cachedData.captureDuration = cachedCaptureDuration;
      ctx.storage.set(KEY + '.lastAttemptAt', String(Date.now()));
      refreshNow(ctx, 'swr', { force: true, bypassThrottle: true }).catch(e => {
        console.log('[ChinaBroadnet-Hark] 后台静默刷新异常: ' + e);
      });
      return { configured: true, data: cachedData, fromCache: true, skipped: true };
    }
  }

  const access = ctx.storage.get(KEY + '.access');
  const data = ctx.storage.getJSON(KEY + '.data');
  const url = ctx.storage.get(KEY + '.url') || API_URL;

  if (!access || data == null) {
    return { configured: false, data: null };
  }

  try {
    ctx.storage.set(KEY + '.lastAttemptCaptureTime', currentCaptureTime);
    ctx.storage.set(KEY + '.lastAttemptAt', String(Date.now()));
    ctx.storage.set(KEY + '.lastFetchAt', String(Date.now()));
    ctx.storage.set(KEY + '.lastRenderFetched', '1');
    ctx.storage.set(KEY + '.lastRefreshReason', reason);
    const result = await fetchData(ctx, access, data, url);
    // 仅记录响应结构与字段是否存在，不记录手机号、令牌或业务字段原值。
    const responseUser = result && result.data && (result.data.userData || result.data);
    const responseKeys = result && typeof result === 'object' ? Object.keys(result).slice(0, 20) : [];
    const responseDataKeys = result && result.data && typeof result.data === 'object'
      ? Object.keys(result.data).slice(0, 30)
      : [];
    const responseUserKeys = responseUser && typeof responseUser === 'object'
      ? Object.keys(responseUser).filter(k => /^(voice|flow|flowUserd|flowAll|voiceAll|voiceUsed|fee|finBalance|packName)$/.test(k))
      : [];
    debugLog(
      '[ChinaBroadnet-Hark] API响应诊断[v20261024-1149]: ' +
      'status=' + String(result && result.status) +
      ' | ok=' + String(result && result.ok) +
      ' | resultKeys=' + responseKeys.join(',') +
      ' | dataType=' + (result && result.data === null ? 'null' : typeof (result && result.data)) +
      ' | dataKeys=' + responseDataKeys.join(',') +
      ' | userDataPresent=' + Boolean(result && result.data && result.data.userData) +
      ' | userDataKeys=' + responseUserKeys.join(',') +
      ' | flowFieldsComplete=' + Boolean(responseUser &&
        responseUser.flowAll != null && responseUser.flowUserd != null && responseUser.flow != null) +
      ' | flowSumMatches=' + Boolean(responseUser &&
        Number(responseUser.flowUserd) + Number(responseUser.flow) === Number(responseUser.flowAll))
    );
    if (!result || result.status !== '000000' || !result.data) {
      const resultKeys = result && typeof result === 'object'
        ? Object.keys(result).slice(0, 20)
        : [];
      const responseDataKeys = result && result.data && typeof result.data === 'object'
        ? Object.keys(result.data).slice(0, 30)
        : [];
      console.log(
        '[ChinaBroadnet-Hark] API响应诊断[v20261019-2318]: ' +
        'resultType=' + (result === null ? 'null' : typeof result) +
        ' | status=' + String(result && result.status).slice(0, 40) +
        ' | message=' + String(result && result.message || '').replace(/[\\r\\n]+/g, ' ').slice(0, 120) +
        ' | updateMes=' + String(result && result.updateMes || '').replace(/[\\r\\n]+/g, ' ').slice(0, 120) +
        ' | ok=' + String(result && result.ok) +
        ' | resultKeys=' + resultKeys.join(',') +
        ' | dataPresent=' + Boolean(result && result.data) +
        ' | dataType=' + (result && result.data === null ? 'null' : typeof (result && result.data)) +
        ' | dataKeys=' + responseDataKeys.join(',')
      );
      throw new Error('API 返回异常');
    }

    const user = result.data.userData || result.data;

    const planFields = scanPlanFields(result.data);
    const totalField = pickPlanMetric(planFields, 'total');
    const usedField = pickPlanMetric(planFields, 'used');
    const remainField = pickPlanMetric(planFields, 'remain');
    const planPercent = calcPlanPercent(
      totalField && totalField.value,
      usedField && usedField.value,
      remainField && remainField.value
    );

    ctx.storage.setJSON(KEY + '.planDebug', {
      capturedAt: Date.now(),
      fields: planFields,
      total: totalField,
      used: usedField,
      remain: remainField,
      percent: planPercent,
    });

    const feeRaw = findValue(user, ['fee', 'balance', 'money', 'remainFee']);
    const flowTotalRaw = findValue(user, ['flowAll']);
    const flowUsedRaw = findValue(user, ['flowUserd']);
    const flowRaw = findValue(user, ['flow', 'remainFlow', 'flowRemain']);
    const voiceTotalRaw = findValue(user, ['voiceAll']);
    const voiceUsedRaw = findValue(user, ['voiceUsed']);
    const voiceRaw = findValue(user, ['voice', 'remainVoice', 'voiceRemain']);

    const flowTotal = flowTotalRaw != null ? Number(flowTotalRaw) : (totalField && /flow/i.test(totalField.path) ? totalField.value : null);
    const flowUsed = flowUsedRaw != null ? Number(flowUsedRaw) : (usedField && /flow/i.test(usedField.path) ? usedField.value : null);
    const flowRemain = flowRaw != null ? Number(flowRaw) : (remainField && /flow/i.test(remainField.path) ? remainField.value : null);
    const voiceTotal = voiceTotalRaw != null ? Number(voiceTotalRaw) : (totalField && /voice/i.test(totalField.path) ? totalField.value : null);
    const voiceUsed = voiceUsedRaw != null ? Number(voiceUsedRaw) : (usedField && /voice/i.test(usedField.path) ? usedField.value : null);
    const voiceRemain = voiceRaw != null ? Number(voiceRaw) : (remainField && /voice/i.test(remainField.path) ? remainField.value : null);

    const flow = formatFlow(flowRemain);
    const flowPercent = calcPlanPercent(flowTotal, flowUsed, flowRemain);
    const voicePercent = calcPlanPercent(voiceTotal, voiceUsed, voiceRemain);
    const history = saveHistory(ctx, flowRemain);

    const ds = {
      stale: false,
      captureDuration,
      fee: {
        title: '剩余话费',
        number: formatFee(feeRaw),
        unit: '元',
      },
      flow: {
        title: '剩余流量',
        number: flow.number,
        unit: flow.unit,
      },
      voice: {
        title: '剩余语音',
        number: formatVoice(voiceRemain),
        unit: '分钟',
      },
      updatedAt: Date.now(),
      history,
      plan: {
        total: flowTotal,
        used: flowUsed,
        remain: flowRemain,
        percent: flowPercent,
        totalPath: flowTotalRaw != null ? 'userData.flowAll' : (totalField ? totalField.path : null),
        usedPath: flowUsedRaw != null ? 'userData.flowUserd' : (usedField ? usedField.path : null),
        remainPath: flowRaw != null ? 'userData.flow' : (remainField ? remainField.path : null),
        voiceTotal,
        voiceUsed,
        voiceRemain,
        voicePercent,
      },
    };

    ctx.storage.setJSON(KEY + '.datasource', ds);
    if (currentCaptureTime) ctx.storage.set(KEY + '.queriedCaptureTime', currentCaptureTime);

    // 每次新捕获只发送一次完整套餐通知；小组件每分钟刷新不会重复打扰。
    const captureTime = String(ctx.storage.get(KEY + '.captureTime') || '');
    const notifiedCaptureTime = String(ctx.storage.get(KEY + '.notifiedCaptureTime') || '');
    if (captureTime && captureTime !== notifiedCaptureTime) {
      if ((!ctx.env || String(ctx.env.cbPlanNotice).toLowerCase() !== 'false') &&
          typeof ctx.notify === 'function') {
      const totalFlowText = formatFlow(flowTotal);
      const usedFlowText = formatFlow(flowUsed);
      const remainFlowText = formatFlow(flowRemain);
      const body = [
        '剩余话费：¥' + formatFee(feeRaw),
        '流量：已用 ' + usedFlowText.number + ' ' + usedFlowText.unit +
          ' / 总量 ' + totalFlowText.number + ' ' + totalFlowText.unit,
        '剩余流量：' + remainFlowText.number + ' ' + remainFlowText.unit,
        '语音：剩余 ' + formatVoice(voiceRemain) + ' / 总量 ' +
          formatVoice(voiceTotal) + ' 分钟',
      ].join('\n');
      ctx.notify({
        title: '中国广电套餐查询成功',
        body,
        sound: false,
      });
      }
      // 即使关闭通知也标记已处理，避免之后刷新时补发旧捕获的通知。
      ctx.storage.set(KEY + '.notifiedCaptureTime', captureTime);
    }

    // 直接输出接口已确认的套餐字段，避免依赖递归扫描结果而漏掉字段。
    debugLog(
      '[ChinaBroadnet-Hark] 套餐字段探测: ' +
      'userData.voice=' + String(user.voice) +
      ', userData.flowUserd=' + String(user.flowUserd) +
      ', userData.voiceAll=' + String(user.voiceAll) +
      ', userData.fee=' + String(user.fee) +
      ', userData.flowAll=' + String(user.flowAll) +
      ', userData.voiceUsed=' + String(user.voiceUsed) +
      ', userData.flow=' + String(user.flow)
    );


    return { configured: true, data: ds, fromCache: false };
  } catch (e) {
    console.log('[ChinaBroadnet-Hark] query error: ' + e);
    return {
      configured: true,
      data: (() => {
        const cached = ctx.storage.getJSON(KEY + '.datasource') || null;
        if (cached) cached.stale = true;
        return cached;
      })(),
      fromCache: true,
    };
  }
}


/* =========================================================
 * 保活模式（schedule 定时任务调用）
 * 触达服务端的同时强制刷新套餐数据，并复用 loadData 的历史记录与存储逻辑
 * ========================================================= */
function parseKeepAliveInterval(value) {
  // 参数只接受正整数，单位固定为分钟；无效输入回退到默认 15 分钟。
  const raw = String(value == null ? '15' : value).trim();
  if (!/^[0-9]+$/.test(raw)) return 15 * 60 * 1000;
  const minutes = Number(raw);
  if (!Number.isSafeInteger(minutes) || minutes <= 0) return 15 * 60 * 1000;
  return Math.max(15 * 60 * 1000, Math.min(24 * 60 * 60 * 1000, minutes * 60 * 1000));
}

/* =========================================================
 * 保活模式（schedule 每分钟触发，由用户输入的易读间隔控制实际执行频率）
 * ========================================================= */
// 所有主动刷新（渲染 SWR / 定时保活 / 手动刷新）共用同一入口，统一记录来源。
async function refreshNow(ctx, reason, options) {
  const opts = options || {};
  return loadData(ctx, {
    forceRefresh: !!opts.force,
    bypassThrottle: !!opts.bypassThrottle,
    reason,
  });
}

// 保活连续失败：指数退避 + 每连续 3 次以上发一条通知（60 分钟限频）。
function registerKeepAliveFailure(ctx, reason) {
  const fails = Number(ctx.storage.get(KEY + '.keepAliveFailCount') || 0) + 1;
  ctx.storage.set(KEY + '.keepAliveFailCount', String(fails));
  console.log('[ChinaBroadnet] 保活失败（连续 ' + fails + ' 次）：' + reason);
  if (fails < 3) return;
  const lastNotify = Number(ctx.storage.get(KEY + '.keepAliveFailNotifyAt') || 0);
  if (Date.now() - lastNotify < 60 * 60 * 1000) return;
  if (typeof ctx.notify !== 'function') return;
  ctx.storage.set(KEY + '.keepAliveFailNotifyAt', String(Date.now()));
  ctx.notify({
    title: '中国广电保活失败',
    body: '已连续 ' + fails + ' 次未能更新套餐数据，凭据可能失效，请打开中国广电 App 查询一次',
    sound: false,
  });
}

async function handleKeepAlive(ctx) {
  const env = ctx && ctx.env ? ctx.env : {};
  const intervalMs = parseKeepAliveInterval(env.cbKeepaliveInterval == null ? '15' : env.cbKeepaliveInterval);
  const forceManual = String(env.CB_KEEPALIVE_FORCE || '').toLowerCase() === 'true';
  const debug = String(env.cbDebug || '').toLowerCase() === 'true';
  const tag = forceManual ? '手动强制刷新' : '定时保活';
  const now = Date.now();
  const lastRun = Number(ctx.storage.get(KEY + '.keepAliveLastRun') || 0);

  // 1) 按用户设置的间隔节流；手动强制入口不受限。
  if (!forceManual && lastRun && now - lastRun < intervalMs) return;

  // 2) 未捕获凭据：日志每 6 小时最多一条，避免 cron 每分钟刷屏。
  const access = ctx.storage.get(KEY + '.access');
  const data = ctx.storage.getJSON(KEY + '.data');
  if (!access || data == null) {
    const lastSkip = Number(ctx.storage.get(KEY + '.keepAliveSkipLoggedAt') || 0);
    if (!lastSkip || now - lastSkip > 6 * 60 * 60 * 1000) {
      ctx.storage.set(KEY + '.keepAliveSkipLoggedAt', String(now));
      console.log('[ChinaBroadnet] 保活跳过：尚未捕获有效凭据（每 6 小时提示一次）');
    }
    return;
  }

  // 3) 数据 2 分钟内刚更新过（用户正在看组件或刚刷新），本轮不必再打接口。
  const lastUpdated = Number((ctx.storage.getJSON(KEY + '.datasource') || {}).updatedAt || 0);
  if (!forceManual && lastUpdated && now - lastUpdated < 2 * 60 * 1000) {
    if (debug) console.log('[ChinaBroadnet] 保活跳过：数据 2 分钟内刚更新过');
    return;
  }

  // 4) 连续失败按指数退避，最长 60 分钟，避免凭据失效后每轮都打接口。
  const failCount = Number(ctx.storage.get(KEY + '.keepAliveFailCount') || 0);
  if (!forceManual && failCount > 0) {
    const backoff = Math.min(intervalMs * Math.pow(2, failCount), 60 * 60 * 1000);
    if (lastRun && now - lastRun < backoff) {
      if (debug) {
        console.log('[ChinaBroadnet] 保活退避中：连续失败 ' + failCount +
          ' 次，下次至少 ' + Math.round(backoff / 60000) + ' 分钟后');
      }
      return;
    }
  }

  const previousLastRun = ctx.storage.get(KEY + '.keepAliveLastRun');
  ctx.storage.set(KEY + '.keepAliveLastRun', String(now));

  try {
    const res = await refreshNow(ctx, forceManual ? 'manual' : 'keepalive', {
      force: true,
      bypassThrottle: forceManual,
    });
    // 命中断流/缓存（15 秒内刚有刷新）不算失败，也不占用本轮间隔。
    if (res && res.skipped) {
      if (previousLastRun) ctx.storage.set(KEY + '.keepAliveLastRun', String(previousLastRun));
      else ctx.storage.delete(KEY + '.keepAliveLastRun');
      if (debug) console.log('[ChinaBroadnet] ' + tag + '跳过：刚刚已有刷新进行中');
      return;
    }
    const ok = res && res.data && !res.data.stale && !res.fromCache;
    if (ok) {
      if (failCount > 0) ctx.storage.delete(KEY + '.keepAliveFailCount');
      if (debug) console.log('[ChinaBroadnet] ' + tag + '成功：已写入最新套餐数据');
      return;
    }
    registerKeepAliveFailure(ctx, res && res.data ? '数据未完全更新（可开启 cbDebug 查看详情）' : '接口未返回数据');
  } catch (e) {
    registerKeepAliveFailure(ctx, String((e && e.message) || e));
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

const BRAND = { tint: '#3582F4', ink: { light: '#155CC7', dark: '#80B7FF' } };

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

async function handleManualRefresh(ctx) {
  try {
    await refreshNow(ctx, 'manual', { force: true, bypassThrottle: true });
    const ds = ctx.storage.getJSON(KEY + '.datasource') || null;
    if (typeof ctx.notify === 'function') {
      if (ds && ds.flow && ds.fee) {
        ctx.notify({
          title: '中国广电数据已刷新',
          body: '流量 ' + ds.flow.number + ' ' + ds.flow.unit + ' · 话费 ¥' + ds.fee.number,
          sound: false,
        });
      } else {
        ctx.notify({
          title: '中国广电刷新失败',
          body: '请打开中国广电 App 查询一次后再试',
          sound: false,
        });
      }
    }
  } catch (e) {
    console.log('[ChinaBroadnet-Hark] 手动刷新失败: ' + String((e && e.message) || e));
  }
}

async function handleWidget(ctx) {
  const result = await loadData(ctx, { reason: 'render' });

  if (!result.configured) {
    return buildError(
      '中国广电',
      '请打开中国广电 App 查询一次，等待自动捕获数据'
    );
  }

  if (!result.data) {
    return buildError(
      '中国广电',
      '查询失败，请重新打开 App 查询一次'
    );
  }

  // 渲染时也补一个采样点（saveHistory 内部 25 分钟去重）：命中小程序/本地缓存
  // 或没有 App 凭据时不会走网络请求，若不在这里记录，「今日流量」就永远停在旧值。
  try {
    const data = result.data;
    const remainForHistory = data.plan && data.plan.remain != null ? data.plan.remain : null;
    if (remainForHistory != null) {
      const hist = saveHistory(ctx, remainForHistory, Array.isArray(data.history) ? data.history : []);
      if (Array.isArray(hist)) data.history = hist;
    }
  } catch (e) {
    // 采样失败不影响渲染
  }

  const family = ctx.widgetFamily || 'systemSmall';
  if (family.startsWith('accessory')) return buildLock(result.data, family);
  const style = String((ctx.env && ctx.env.cbUiStyle) || 'classic').toLowerCase();
  return homeWidget('中国广电', result.data, family, style);
}

export default async function(ctx) {
  // 1. HTTP 抓包模式：自动捕获 access 与请求 payload
  if (ctx && ctx.request && ctx.request.url) {
    await capture(ctx);
    return;
  }

  // 2. 定时保活模式：支持 schedule (ctx.cron) 或环境变量开启
  if (ctx && (ctx.cron || (ctx.env && ctx.env.CB_KEEPALIVE === 'true'))) {
    return handleKeepAlive(ctx);
  }

  // 3. 手动运行（脚本列表里没有 widgetFamily）：强制查询一次并通知
  if (ctx && !ctx.widgetFamily) {
    await handleManualRefresh(ctx);
    return;
  }

  // 4. Generic Widget 模式：渲染小组件 UI
  try {
    const widget = await handleWidget(ctx || {});
    if (widget && widget.type === 'widget') return widget;
    return buildError('中国广电', '组件返回内容异常，请刷新模块');
  } catch (e) {
    return buildError('中国广电', '组件渲染异常：' + String(e && e.message ? e.message : e).slice(0, 80));
  }
}