/* ==========================================================================
   RSFINANCE — main.js
   Vanilla JS, no external runtime dependencies.
   Sections: charts · hero carousel · ticker · products · platforms ·
             FAQ · chat · modals & forms · navigation · reveal
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad2 = (n) => String(n).padStart(2, '0');

  const scrollBehavior = () => (reducedMotion ? 'auto' : 'smooth');

  /* ------------------------------------------------------------------------
     Chart builders (inline SVG)
     ------------------------------------------------------------------------ */
  const CHART_CLOSES = {
    hero: [2651.2, 2655.1, 2658.3, 2656.4, 2662.1, 2667.0, 2664.2, 2668.1, 2673.3, 2671.8, 2669.2, 2672.4, 2677.9, 2676.8, 2675.0, 2680.2, 2683.1, 2682.2, 2685.2, 2687.0, 2685.0, 2687.9, 2684.32],
    gold: [2638, 2646, 2642, 2653, 2660, 2656, 2663, 2658, 2668, 2674, 2671, 2677, 2673, 2680, 2686, 2682, 2688, 2685, 2690, 2684, 2687, 2684.32],
    mt5: [2651.2, 2655.1, 2658.3, 2656.4, 2662.1, 2667.0, 2664.2, 2668.1, 2673.3, 2671.8, 2669.2, 2672.4, 2677.9, 2676.8, 2675.0, 2680.2, 2683.1, 2682.2, 2685.2, 2687.0, 2685.0, 2687.9, 2684.32],
    mt4: [1.08190, 1.08240, 1.08180, 1.08290, 1.08340, 1.08270, 1.08320, 1.08380, 1.08450, 1.08390, 1.08410, 1.08470, 1.08420, 1.08380, 1.08400, 1.08450, 1.08510, 1.08440, 1.08400, 1.08420, 1.08370, 1.08400, 1.08426],
    web: [21530.0, 21542.5, 21536.2, 21555.8, 21548.1, 21560.4, 21544.7, 21536.4, 21541.2, 21522.8, 21530.6, 21518.4, 21525.1, 21512.7, 21518.9, 21504.3, 21510.8, 21501.6, 21492.4, 21500.2, 21488.6, 21436.0, 21470.5, 21452.2, 21482.6]
  };

  function closesToCandles(closes, wickFactor = 0.42) {
    const n = closes.length;
    return closes.map((close, i) => {
      const prev = i > 0 ? closes[i - 1] : close - (closes[1] - closes[0]) * 0.55;
      const open = prev;
      const diff = Math.abs(close - open);
      const floor = Math.abs(close) * 0.00045;
      const wick = Math.max(floor, diff * wickFactor);
      const high = Math.max(open, close) + wick * (0.65 + ((i * 37) % 10) / 18);
      const low = Math.min(open, close) - wick * (0.7 + ((i * 53) % 10) / 20);
      return [open, high, low, close];
    }).slice(0, n);
  }

  function buildCandleChart(el, closes) {
    if (!el) return;
    const candles = closesToCandles(closes);
    const W = 520, H = 232, padX = 8, padTop = 14, padBot = 14;
    const hi0 = Math.max(...candles.map((c) => c[1]));
    const lo0 = Math.min(...candles.map((c) => c[2]));
    const span = (hi0 - lo0) || 1;
    const hi = hi0 + span * 0.055;
    const lo = lo0 - span * 0.055;
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBot;
    const y = (v) => padTop + ((hi - v) / (hi - lo)) * innerH;
    const step = innerW / candles.length;
    const cw = Math.max(4, Math.min(10, step * 0.56));
    const isGold = el.dataset.chart === 'gold';
    const lastColor = isGold ? '#ffd47a' : '#62f3e6';

    let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">`;

    // horizontal grid
    for (let i = 0; i <= 4; i++) {
      const gy = (padTop + (innerH * i) / 4).toFixed(1);
      s += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="rgba(255,255,255,.06)" stroke-width="1" ${i > 0 && i < 4 ? 'stroke-dasharray="3 6"' : ''}/>`;
    }
    // vertical grid
    for (let i = 1; i < 6; i++) {
      const gx = (padX + (innerW * i) / 6).toFixed(1);
      s += `<line x1="${gx}" y1="${padTop}" x2="${gx}" y2="${H - padBot}" stroke="rgba(255,255,255,.035)" stroke-width="1"/>`;
    }

    // candles (red = up, green = down to match Chinese market convention)
    candles.forEach((c, i) => {
      const [o, h, l, cl] = c;
      const up = cl >= o;
      const col = up ? '#ff5d6c' : '#2bd9ae';
      const cx = padX + step * (i + 0.5);
      const top = y(Math.max(o, cl));
      const bottom = y(Math.min(o, cl));
      const bh = Math.max(2, bottom - top);
      s += `<g opacity="${up ? 0.96 : 0.88}">`;
      s += `<line x1="${cx.toFixed(1)}" y1="${y(h).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${y(l).toFixed(1)}" stroke="${col}" stroke-width="1.25" stroke-linecap="round"/>`;
      s += `<rect x="${(cx - cw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${cw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.2" fill="${col}"/>`;
      s += '</g>';
    });

    // MA5 line
    const ma = [];
    for (let i = 4; i < candles.length; i++) {
      const slice = candles.slice(i - 4, i + 1);
      const avg = slice.reduce((sum, c) => sum + c[3], 0) / slice.length;
      ma.push([padX + step * (i + 0.5), y(avg)]);
    }
    if (ma.length > 1) {
      s += `<polyline points="${ma.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="none" stroke="#ffd47a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" opacity="${isGold ? 0.55 : 0.82}"/>`;
    }

    // last price line + marker
    const last = candles[candles.length - 1];
    const lastX = padX + step * (candles.length - 0.5);
    const lastY = y(last[3]);
    s += `<line x1="0" y1="${lastY.toFixed(1)}" x2="${W}" y2="${lastY.toFixed(1)}" stroke="${lastColor}" stroke-width="1" stroke-dasharray="4 5" opacity=".5"/>`;
    s += `<circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="7.5" fill="${lastColor}" opacity=".16"/>`;
    s += `<circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.2" fill="${lastColor}"/>`;
    s += '</svg>';
    el.innerHTML = s;
  }

  function smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function buildSparkSvg(values, conf) {
    const w = conf.w, h = conf.h, pad = conf.pad != null ? conf.pad : 4;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = (max - min) || 1;
    const pts = values.map((v, i) => [
      pad + (i * (w - pad * 2)) / (values.length - 1),
      h - pad - ((v - min) / range) * (h - pad * 2)
    ]);
    const line = smoothPath(pts);
    const last = pts[pts.length - 1];
    const area = `${line} L${last[0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z`;
    let s = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">`;
    if (conf.area) s += `<path d="${area}" fill="currentColor" opacity=".12"/>`;
    s += `<path d="${line}" fill="none" stroke="currentColor" stroke-width="${conf.sw || 2.2}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    if (conf.dot !== false) {
      s += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="${(conf.sw || 2.2) * 1.5}" fill="currentColor" opacity=".2"/>`;
      s += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="${(conf.sw || 2.2) * 0.72}" fill="currentColor"/>`;
    }
    s += '</svg>';
    return s;
  }

  const SPARK_DATA = {
    master: [42, 45, 43, 48, 46, 55, 52, 60, 58, 66, 71, 68, 78, 74, 84, 92, 88, 97, 94, 104, 112, 121],
    copier1: [18, 21, 20, 24, 22, 27, 25, 30],
    copier2: [24, 26, 23, 28, 27, 31, 29, 34, 33, 38],
    copier3: [20, 22, 21, 25, 24, 27, 26, 29, 31, 34],
    appbg: [30, 34, 31, 38, 36, 42, 40, 47, 45, 52, 50, 58, 55, 64, 62, 70],
    phone: [42, 45, 43, 48, 46, 52, 49, 58, 55, 62, 60, 68, 66, 74, 72],
    miniPhone: [30, 34, 32, 38, 36, 42, 40, 48, 46, 52, 50, 58, 56, 64, 62, 70],
    copyMaster: [40, 44, 42, 48, 46, 52, 50, 57, 54, 62, 60, 66, 64, 72, 76, 82]
  };
  const SPARK_CONF = {
    master: { w: 360, h: 112, sw: 2.4, area: true },
    copier1: { w: 52, h: 24, sw: 1.8, area: false },
    copier2: { w: 52, h: 24, sw: 1.8, area: false },
    copier3: { w: 52, h: 24, sw: 1.8, area: false },
    appbg: { w: 274, h: 150, sw: 2.4, area: true },
    phone: { w: 202, h: 58, sw: 2.2, area: true },
    miniPhone: { w: 170, h: 100, sw: 2.2, area: true },
    copyMaster: { w: 300, h: 68, sw: 2.2, area: true }
  };

  function initCharts() {
    $$('[data-chart]').forEach((el) => {
      const data = CHART_CLOSES[el.dataset.chart];
      if (data) buildCandleChart(el, data);
    });
    $$('[data-spark]').forEach((el) => {
      const key = el.dataset.spark;
      if (SPARK_DATA[key] && SPARK_CONF[key]) el.innerHTML = buildSparkSvg(SPARK_DATA[key], SPARK_CONF[key]);
    });
  }

  /* ------------------------------------------------------------------------
     Market data (illustrative only — disclaimers are visible on the page)
     ------------------------------------------------------------------------ */
  const CATEGORY_META = {
    fx: { label: '外汇', icon: 'i-forex', color: '#55cbff', rgb: '85, 203, 255', time: '24×5' },
    metals: { label: '贵金属', icon: 'i-coin', color: '#f4c55d', rgb: '244, 197, 93', time: '7×24*' },
    commodities: { label: '大宗商品', icon: 'i-oil', color: '#ff9a62', rgb: '255, 154, 98', time: '近 24×5' },
    indices: { label: '指数', icon: 'i-index', color: '#9a9cff', rgb: '154, 156, 255', time: '近 24×5' },
    shares: { label: '股票', icon: 'i-stocks', color: '#5ce6b5', rgb: '92, 230, 181', time: '交易所时段' },
    etf: { label: 'ETF', icon: 'i-layers', color: '#ff8fbd', rgb: '255, 143, 189', time: '交易所时段' }
  };

  const MARKET_DATA = {
    fx: {
      spot: {
        sym: 'EUR/USD', sub: '欧元 / 美元', price: '1.08426', chg: 0.18,
        desc: '欧元/美元是全球交易最活跃的货币对之一，点差紧凑、流动性充足，适合关注欧美经济数据、央行政策差异与美元周期的交易者。',
        spark: [1.0812, 1.0824, 1.0818, 1.0831, 1.0827, 1.0839, 1.0834, 1.08426],
        specs: [['点差', '0.6 点起*'], ['杠杆', '灵活配置*'], ['交易时间', '24×5']]
      },
      rows: [
        { sym: 'EUR/USD', name: '欧元 / 美元', sell: '1.08421', buy: '1.08427', chg: 0.18 },
        { sym: 'GBP/USD', name: '英镑 / 美元', sell: '1.27184', buy: '1.27192', chg: -0.12 },
        { sym: 'USD/JPY', name: '美元 / 日元', sell: '157.172', buy: '157.182', chg: 0.31 },
        { sym: 'AUD/USD', name: '澳元 / 美元', sell: '0.63842', buy: '0.63849', chg: -0.07 },
        { sym: 'USD/CHF', name: '美元 / 瑞郎', sell: '0.89712', buy: '0.89719', chg: 0.09 }
      ]
    },
    metals: {
      spot: {
        sym: 'XAU/USD', sub: '黄金 / 美元', price: '2,684.32', chg: 0.86,
        desc: '黄金现货是全球交易最活跃的贵金属品种之一，兼具避险属性与趋势机会，适合关注宏观周期、实际利率与地缘风险的交易者。',
        spark: [2652, 2658, 2655, 2666, 2663, 2674, 2671, 2680, 2676, 2684.32],
        specs: [['点差', '1.8 点起*'], ['杠杆', '灵活配置*'], ['交易时间', '7×24*']]
      },
      rows: [
        { sym: 'XAU/USD', name: '黄金 / 美元', sell: '2684.12', buy: '2684.32', chg: 0.86 },
        { sym: 'XAG/USD', name: '白银 / 美元', sell: '30.142', buy: '30.182', chg: 0.41 },
        { sym: 'XPT/USD', name: '铂金 / 美元', sell: '942.5', buy: '945.5', chg: -0.25 },
        { sym: 'XPD/USD', name: '钯金 / 美元', sell: '1012.4', buy: '1018.4', chg: 0.12 },
        { sym: 'ALU', name: '铝', sell: '2482.0', buy: '2486.0', chg: -0.18 }
      ]
    },
    commodities: {
      spot: {
        sym: 'UKOIL', sub: '布伦特原油', price: '73.42', chg: -0.54,
        desc: '布伦特原油是全球原油定价的重要基准，价格受供需格局、库存数据与地缘事件影响，波动活跃，适合趋势与事件驱动策略。',
        spark: [74.8, 74.4, 74.9, 74.1, 73.8, 74.0, 73.6, 73.42],
        specs: [['点差', '0.04 起*'], ['杠杆', '灵活配置*'], ['交易时间', '近 24×5']]
      },
      rows: [
        { sym: 'UKOIL', name: '布伦特原油', sell: '73.40', buy: '73.44', chg: -0.54 },
        { sym: 'USOIL', name: 'WTI 原油', sell: '69.82', buy: '69.86', chg: -0.62 },
        { sym: 'NGAS', name: '天然气', sell: '3.246', buy: '3.258', chg: 0.74 },
        { sym: 'COPPER', name: '铜', sell: '4.2840', buy: '4.2880', chg: 0.16 },
        { sym: 'COFFEE', name: '咖啡', sell: '318.4', buy: '320.2', chg: 1.08 }
      ]
    },
    indices: {
      spot: {
        sym: 'NAS100', sub: '纳斯达克 100 指数', price: '21,482.6', chg: -0.22,
        desc: '纳斯达克 100 指数汇聚全球科技与成长型企业，对利率预期与科技板块情绪敏感，适合把握大盘趋势与波段机会。',
        spark: [21620, 21560, 21590, 21510, 21540, 21470, 21520, 21482.6],
        specs: [['点差', '1.2 点起*'], ['杠杆', '灵活配置*'], ['交易时间', '近 24×5']]
      },
      rows: [
        { sym: 'US30', name: '道琼斯 30 指数', sell: '43210.4', buy: '43213.6', chg: 0.12 },
        { sym: 'NAS100', name: '纳斯达克 100 指数', sell: '21480.4', buy: '21484.8', chg: -0.22 },
        { sym: 'SPX500', name: '标普 500 指数', sell: '6040.2', buy: '6040.8', chg: 0.14 },
        { sym: 'GER40', name: '德国 DAX 40 指数', sell: '20128.6', buy: '20134.6', chg: 0.28 },
        { sym: 'JP225', name: '日经 225 指数', sell: '39480', buy: '39495', chg: -0.16 }
      ]
    },
    shares: {
      spot: {
        sym: 'NVDA', sub: '英伟达 · 股票差价合约', price: '138.42', chg: 1.84,
        desc: '英伟达是全球加速计算与人工智能芯片领域的代表性企业。通过股票差价合约，可双向参与其股价波动，无需持有实物股票。',
        spark: [134.6, 135.4, 135.1, 136.2, 136.8, 137.1, 137.6, 138.42],
        specs: [['点差', '0.05 起*'], ['杠杆', '灵活配置*'], ['交易时间', '美股时段']]
      },
      rows: [
        { sym: 'TSLA', name: '特斯拉', sell: '342.86', buy: '343.12', chg: 0.62 },
        { sym: 'NVDA', name: '英伟达', sell: '138.40', buy: '138.44', chg: 1.84 },
        { sym: 'AAPL', name: '苹果', sell: '228.40', buy: '228.48', chg: -0.31 },
        { sym: 'MSFT', name: '微软', sell: '432.16', buy: '432.30', chg: 0.24 },
        { sym: 'MBLY', name: 'Mobileye', sell: '16.42', buy: '16.48', chg: -0.48 }
      ]
    },
    etf: {
      spot: {
        sym: 'IBIT', sub: 'iShares 比特币 ETF', price: '56.84', chg: 1.12,
        desc: '通过 ETF 差价合约，用一个标的参与一篮子资产或主题板块的表现。无需持有基金份额，即可双向交易并灵活管理仓位。',
        spark: [55.6, 55.9, 55.7, 56.1, 56.0, 56.4, 56.3, 56.84],
        specs: [['点差', '0.06 起*'], ['杠杆', '灵活配置*'], ['交易时间', '交易所时段']]
      },
      rows: [
        { sym: 'IBIT', name: 'iShares 比特币 ETF', sell: '56.82', buy: '56.86', chg: 1.12 },
        { sym: 'BTCO', name: 'Invesco 比特币 ETF', sell: '58.20', buy: '58.30', chg: 1.05 },
        { sym: 'GBTC', name: '灰度比特币信托', sell: '68.42', buy: '68.52', chg: 0.94 },
        { sym: 'ARKB', name: 'ARK 21Shares 比特币 ETF', sell: '92.10', buy: '92.24', chg: 1.01 },
        { sym: 'BITB', name: 'Bitwise 比特币 ETF', sell: '52.46', buy: '52.56', chg: 0.98 }
      ]
    }
  };

  const pct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
  const arrow = (v) => (v >= 0 ? '▲' : '▼');

  function initProducts() {
    const tabs = $$('#productTabs .ptab');
    const body = $('#quoteBody');
    const prodCatLabel = $('#prodCatLabel');
    const prodTime = $('#prodTime');
    const spotCard = $('#spotCard');
    const spotIcon = $('#spotIcon');
    const spotTitle = $('#spotTitle');
    const spotSub = $('#spotSub');
    const spotChg = $('#spotChg');
    const spotPrice = $('#spotPrice');
    const spotChart = $('#spotChart');
    const spotDesc = $('#spotDesc');
    const spotSpecs = $('#spotSpecs');
    const spotBtn = $('#spotBtn');
    const spotBtnSym = $('#spotBtnSym');
    if (!body || !tabs.length) return;

    function selectCategory(key, focusTab = false) {
      const cat = MARKET_DATA[key];
      const meta = CATEGORY_META[key];
      if (!cat || !meta) return;

      tabs.forEach((tab) => {
        const active = tab.dataset.category === key;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        if (active && focusTab) tab.focus();
      });

      // table
      prodCatLabel.textContent = meta.label;
      prodTime.textContent = meta.time;
      body.style.setProperty('--cat-rgb', meta.rgb);
      body.style.setProperty('--cat-color', meta.color);
      body.innerHTML = cat.rows.map((r) => {
        const dir = r.chg >= 0 ? 'up' : 'down';
        return `<tr>
          <td>
            <div class="prod-id">
              <span class="prod-logo"><svg class="ico" aria-hidden="true"><use href="#${meta.icon}"></use></svg></span>
              <div><b>${r.sym}</b><span>${r.name}</span></div>
            </div>
          </td>
          <td class="num"><span class="price-num">${r.sell}</span></td>
          <td class="num"><span class="price-num buy">${r.buy}</span></td>
          <td class="num"><span class="chg-pill ${dir}">${arrow(r.chg)} ${pct(r.chg)}</span></td>
          <td class="num"><button type="button" class="row-btn" data-open="account" data-type="real" data-symbol="${r.sym}" aria-label="交易 ${r.sym}">交易<svg class="ico" aria-hidden="true"><use href="#i-arrow"></use></svg></button></td>
        </tr>`;
      }).join('');

      // re-trigger table swap animation
      body.classList.remove('swap-in');
      void body.offsetWidth;
      body.classList.add('swap-in');

      // spotlight
      const spot = cat.spot;
      const dir = spot.chg >= 0 ? 'up' : 'down';
      spotCard.style.setProperty('--spot-rgb', meta.rgb);
      spotCard.style.setProperty('--spot-color', meta.color);
      spotIcon.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#${meta.icon}"></use></svg>`;
      spotTitle.textContent = spot.sym;
      spotSub.textContent = spot.sub;
      spotChg.textContent = `${arrow(spot.chg)} ${pct(spot.chg)}`;
      spotChg.className = `chg-pill ${dir}`;
      spotPrice.textContent = spot.price;
      spotChart.innerHTML = buildSparkSvg(spot.spark, { w: 380, h: 92, sw: 2.4, area: true });
      spotDesc.textContent = spot.desc;
      spotSpecs.innerHTML = spot.specs.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
      spotBtn.dataset.type = 'real';
      spotBtn.dataset.symbol = spot.sym;
      spotBtnSym.textContent = spot.sym;

      spotCard.classList.remove('swap-in');
      void spotCard.offsetWidth;
      spotCard.classList.add('swap-in');
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectCategory(tab.dataset.category));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        let next = idx;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        selectCategory(tabs[next].dataset.category, true);
      });
    });

    selectCategory('fx');
    window.__selectCategory = selectCategory;
  }

  /* ------------------------------------------------------------------------
     Hero carousel
     ------------------------------------------------------------------------ */
  function initHero() {
    const hero = $('.hero');
    const slides = $$('.hero-slide');
    const dotsWrap = $('#heroDots');
    const currentEl = $('#heroCurrent');
    const prevBtn = $('#heroPrev');
    const nextBtn = $('#heroNext');
    if (!hero || !slides.length || !dotsWrap) return;

    const HERO_DURATION = 6500;
    const labels = ['掌控交易，闪耀未来', '跟随策略，掌控自如', '黄金全天候交易', '前沿科技，尽在指尖'];
    let index = 0;
    let timer = null;
    let paused = false;
    let hovering = false;

    // build dots
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero-dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `第 ${i + 1} 张：${labels[i] || ''}`);
      b.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(b);
    });
    const dots = $$('.hero-dot', dotsWrap);

    function goTo(i, isUser) {
      index = (i + slides.length) % slides.length;
      slides.forEach((slide, k) => {
        const active = k === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });
      dots.forEach((dot, k) => {
        const active = k === index;
        if (active && dot.classList.contains('is-active')) {
          // restart progress fill for the same slide
          dot.classList.remove('is-active');
          void dot.offsetWidth;
        }
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
      const theme = slides[index].dataset.theme || 'cyan';
      dotsWrap.dataset.accent = theme;
      currentEl.textContent = pad2(index + 1);
      if (isUser) restartTimer();
    }

    function restartTimer() {
      if (timer) clearInterval(timer);
      if (reducedMotion) return;
      timer = setInterval(() => {
        if (paused || hovering || document.hidden || document.body.classList.contains('no-scroll') || document.body.classList.contains('nav-open')) return;
        goTo(index + 1, false);
      }, HERO_DURATION);
    }

    function pause(state) {
      paused = state;
      hero.classList.toggle('is-paused', state || hovering);
    }

    prevBtn && prevBtn.addEventListener('click', () => goTo(index - 1, true));
    nextBtn && nextBtn.addEventListener('click', () => goTo(index + 1, true));

    hero.addEventListener('mouseenter', () => { hovering = true; hero.classList.add('is-paused'); });
    hero.addEventListener('mouseleave', () => { hovering = false; hero.classList.toggle('is-paused', paused); });
    hero.addEventListener('focusin', () => pause(true));
    hero.addEventListener('focusout', (e) => {
      if (!hero.contains(e.relatedTarget)) pause(false);
    });
    hero.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1, true); }
    });
    // touch swipe
    let touchX = null;
    hero.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (touchX == null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 55) goTo(index + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    goTo(0, false);
    restartTimer();
    window.__heroGo = goTo;
  }

  /* ------------------------------------------------------------------------
     Market tape
     ------------------------------------------------------------------------ */
  const TAPE_DATA = [
    { sym: 'XAU/USD', name: '现货黄金', price: '2,684.32', chg: 0.86 },
    { sym: 'EUR/USD', name: '欧元/美元', price: '1.08426', chg: 0.18 },
    { sym: 'UKOIL', name: '布伦特原油', price: '73.42', chg: -0.54 },
    { sym: 'USD/JPY', name: '美元/日元', price: '157.182', chg: 0.31 },
    { sym: 'NAS100', name: '纳斯达克 100', price: '21,482.6', chg: -0.22 },
    { sym: 'SPX500', name: '标普 500', price: '6,040.6', chg: 0.14 },
    { sym: 'XAG/USD', name: '现货白银', price: '30.182', chg: 0.41 },
    { sym: 'US30', name: '道琼斯 30', price: '43,213.6', chg: 0.12 },
    { sym: 'GER40', name: '德国 DAX 40', price: '20,134.6', chg: 0.28 },
    { sym: 'NVDA', name: '英伟达', price: '138.44', chg: 1.84 }
  ];

  function initTape() {
    const track = $('#tapeTrack');
    if (!track) return;
    const html = TAPE_DATA.map((d) => {
      const dir = d.chg >= 0 ? 'up' : 'down';
      return `<div class="tape-item"><span class="ti-sym">${d.sym}</span><span class="ti-name">${d.name}</span><span class="ti-price">${d.price}</span><span class="ti-chg ${dir}">${arrow(d.chg)} ${pct(d.chg)}</span></div>`;
    }).join('');
    track.innerHTML = `<div class="tape-group">${html}</div><div class="tape-group" aria-hidden="true">${html}</div>`;
  }

  /* ------------------------------------------------------------------------
     Platforms tabs
     ------------------------------------------------------------------------ */
  function initPlatforms() {
    const tabs = $$('.platform-tab');
    const panels = $$('.platform-panel');
    const stage = $('#platformStage');
    if (!tabs.length || !stage) return;

    function selectPlatform(key, focusTab = false) {
      const tab = tabs.find((t) => t.dataset.platform === key);
      const panel = panels.find((p) => p.dataset.panel === key);
      if (!tab || !panel) return;
      tabs.forEach((t) => {
        const active = t.dataset.platform === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        if (active && focusTab) {
          t.focus();
          if (t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: scrollBehavior() });
        }
      });
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === key));
      stage.dataset.active = key;
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectPlatform(tab.dataset.platform));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        let next = idx;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        selectPlatform(tabs[next].dataset.platform, true);
      });
    });

    window.__selectPlatform = selectPlatform;
  }

  /* ------------------------------------------------------------------------
     FAQ accordion
     ------------------------------------------------------------------------ */
  function initFaq() {
    const items = $$('.faq-item');
    if (!items.length) return;

    const setOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      const q = $('.faq-q', item);
      const a = $('.faq-a', item);
      if (q) q.setAttribute('aria-expanded', String(open));
      if (a) a.setAttribute('aria-hidden', String(!open));
    };

    items.forEach((item) => {
      const q = $('.faq-q', item);
      const a = $('.faq-a', item);
      if (a) a.setAttribute('aria-hidden', String(!item.classList.contains('is-open')));
      if (!q) return;
      q.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => { if (other !== item) setOpen(other, false); });
        setOpen(item, willOpen);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Chat widget (demo auto-replies)
     ------------------------------------------------------------------------ */
  const CHAT_REPLIES = [
    { keys: ['开户', '注册', '怎么开', '如何开'], text: '点击页面中的「开设真实账户」或「开设模拟账户」，填写基本资料并完成风险测评与身份验证即可。真实账户需按适用要求提交身份及地址证明；模拟账户无需入金，开通后即可使用虚拟资金体验平台。' },
    { keys: ['入金', '出金', '出入金', '充值', '提现', '存款'], text: '支持银行转账及多种电子钱包等渠道，具体可用方式与到账时间以客户门户显示为准。为保障资金安全，请使用与账户持有人同名的支付方式，并在客户门户内提交申请。' },
    { keys: ['账户类型', '区别', '标准', 'ECN', 'ecn', '哪种账户'], text: '标准账户点差低至 1.3 点*、交易零佣金（指数除外）*，适合大多数交易者；ECN 账户点差低至 0.0 点* 并按手收取佣金，更适合高频与专业交易者。条件与例外以客户协议为准。' },
    { keys: ['人工', '客服', '电话', '联系'], text: '已为您记录转接请求。当前为演示站点，暂未接入人工客服系统；正式上线后可在此处对接在线客服或工单系统。您也可以先留下问题，我们会尽快回复。' },
    { keys: ['风险', '安全', '保障', '监管'], text: '差价合约是杠杆产品，存在快速亏损的高风险。RSFINANCE 重视客户资金隔离、风险管理与数据保护，相关安排的适用范围以适用法律及客户协议为准。请勿投入无法承受损失的资金。' },
    { keys: ['app', 'App', '下载', '软件', '平台', 'mt5', 'MT5', 'mt4', 'MT4'], text: '支持 MetaTrader 5、MetaTrader 4、Web Trader 与移动端 App。您可以在「交易平台」区域查看各平台特点；App 下载入口将在正式上线后开放，目前可先开设模拟账户体验。' },
    { keys: ['黄金', 'XAU', '交易时间', '7×24', '7x24'], text: '黄金差价合约（XAU/USD）通常提供接近 7×24 的交易时段，但具体交易时间、休市安排与流动性条件以平台公告及产品披露为准，周末及重大事件前后的点差可能扩大。' }
  ];

  function initChat() {
    const widget = $('#chatWidget');
    const fab = $('#chatFab');
    const panel = $('#chatPanel');
    const closeBtn = $('#chatClose');
    const body = $('#chatBody');
    const form = $('#chatForm');
    const input = $('#chatText');
    if (!widget || !fab || !panel) return;
    let chatOpen = false;

    function scrollChat() {
      body.scrollTop = body.scrollHeight;
    }

    function removeChips() {
      const chips = $('.chat-chips', body);
      if (chips) chips.remove();
    }

    function appendMessage(role, text) {
      const div = document.createElement('div');
      div.className = `msg ${role}`;
      div.textContent = text;
      body.appendChild(div);
      scrollChat();
      return div;
    }

    function appendTyping() {
      const div = document.createElement('div');
      div.className = 'msg bot typing';
      div.setAttribute('aria-label', '客服正在输入');
      div.innerHTML = '<i></i><i></i><i></i>';
      body.appendChild(div);
      scrollChat();
      return div;
    }

    function replyFor(question) {
      const q = String(question || '');
      const hit = CHAT_REPLIES.find((r) => r.keys.some((k) => q.includes(k)));
      if (hit) return hit.text;
      return '感谢您的咨询。您可以尝试点击上方快捷问题，或通过页面中的「开设账户」提交咨询。当前为演示客服，暂未连接人工坐席，正式上线后可为您接入完整客服系统。';
    }

    function sendUserMessage(text) {
      const question = (text || '').trim();
      if (!question) return;
      removeChips();
      appendMessage('user', question);
      const typing = appendTyping();
      window.setTimeout(() => {
        typing.remove();
        appendMessage('bot', replyFor(question));
      }, reducedMotion ? 60 : 720);
    }

    function openChat() {
      chatOpen = true;
      panel.hidden = false;
      fab.classList.add('is-open');
      fab.setAttribute('aria-expanded', 'true');
      fab.setAttribute('aria-label', '关闭在线客服');
      scrollChat();
      window.setTimeout(() => { if (window.innerWidth > 700) input.focus({ preventScroll: true }); }, 80);
    }

    function closeChat() {
      chatOpen = false;
      panel.hidden = true;
      fab.classList.remove('is-open');
      fab.setAttribute('aria-expanded', 'false');
      fab.setAttribute('aria-label', '打开在线客服');
    }

    fab.addEventListener('click', () => (chatOpen ? closeChat() : openChat()));
    closeBtn && closeBtn.addEventListener('click', closeChat);
    form && form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value;
      input.value = '';
      sendUserMessage(text);
    });

    body.addEventListener('click', (e) => {
      const chip = e.target.closest('.chat-chips button');
      if (!chip) return;
      sendUserMessage(chip.dataset.say || chip.textContent);
    });

    window.__chat = { open: openChat, close: closeChat, isOpen: () => chatOpen, send: sendUserMessage };
  }

  /* ------------------------------------------------------------------------
     Documents & articles (modal content)
     ------------------------------------------------------------------------ */
  const DOCS = {
    risk: {
      tag: '法律文件 · 风险披露',
      title: '风险披露声明',
      meta: '最后更新：2026 年 12 月 26 日',
      html: `
        <div class="doc-callout">差价合约（CFD）及保证金交易具有高风险，可能导致您损失全部本金，未必适合所有投资者。在决定交易之前，请务必阅读并理解本声明及适用的客户协议。</div>
        <h3>一、杠杆与快速亏损风险</h3>
        <p>差价合约以保证金方式交易，杠杆会同时放大收益与亏损。市场微小变动即可能导致账户净值大幅波动，在极端行情下，损失可能超过您的初始入金。您应当根据自身财务状况、投资经验与风险承受能力审慎决定是否交易，切勿投入无法承受损失的资金。</p>
        <h3>二、市场风险</h3>
        <p>外汇、贵金属、大宗商品、指数、股票及 ETF 等标的价格受宏观经济、政治事件、利率决议、公司行为及市场情绪等多重因素影响，可能出现剧烈波动、跳空或流动性骤减。开盘前、重大数据公布前后及休市期间，点差可能显著扩大，订单可能无法在预期价位成交。</p>
        <h3>三、交易执行相关风险</h3>
        <p>在市场剧烈波动、网络延迟、系统维护或流动性不足等情形下，可能出现滑点、订单部分成交、订单被拒绝或强制平仓等情况。止损指令不保证在设定的价格执行。隔夜利息、融资成本、货币兑换及佣金等费用均会影响交易结果，请查阅费用说明。</p>
        <h3>四、模拟账户与过往表现</h3>
        <p>模拟账户使用虚拟资金，其交易结果不代表真实账户的未来表现，亦不能完全反映真实市场中的流动性、滑点与心理因素。任何过往表现、回测结果、示例收益或界面展示数据均不代表未来收益，亦不构成任何形式的收益承诺。</p>
        <h3>五、适当性与独立意见</h3>
        <p>本网站内容仅为一般信息，未考虑您的特定投资目标、财务状况或需求，不构成投资建议、要约、招揽或推荐。如您对本声明或相关产品存在疑问，请寻求独立的财务、法律或税务专业意见。</p>
        <div class="doc-end">请结合您所在司法管辖区的适用法律及客户协议阅读本声明；如相关内容存在冲突，以适用的客户协议及监管要求为准。</div>`
    },
    privacy: {
      tag: '法律文件 · 隐私保护',
      title: '隐私政策',
      meta: '最后更新：2026 年 12 月 26 日',
      html: `
        <div class="doc-callout">我们重视您的个人信息与隐私安全。本政策说明我们在您访问网站、开设账户及使用服务过程中，如何收集、使用、存储与保护您的信息。</div>
        <h3>一、我们收集的信息</h3>
        <ul>
          <li><strong>您主动提供的信息：</strong>姓名、联系方式、电子邮箱、居住国家或地区，以及在开户过程中提交的身份验证与风险评估资料。</li>
          <li><strong>自动收集的信息：</strong>设备类型、浏览器信息、IP 地址、访问时间、页面浏览记录及 Cookie 等。</li>
          <li><strong>服务过程中产生的信息：</strong>账户设置、交易记录、出入金记录及与客户支持团队的沟通内容。</li>
        </ul>
        <h3>二、信息使用目的</h3>
        <p>我们仅在合法、正当、必要的范围内使用您的信息，包括：核验身份与履行合规义务、开立与维护账户、提供交易与客户支持、保障网站与账户安全、改进产品与服务体验，以及在取得同意的前提下向您发送与服务相关的通知。</p>
        <h3>三、共享与披露</h3>
        <p>除为提供服务所必需（如支付机构、身份验证服务商、云托管服务商）、履行法律或监管义务、或经您明确同意外，我们不会向无关第三方出售或出租您的个人信息。涉及跨境传输时，我们将按适用法律采取相应保护措施。</p>
        <h3>四、数据安全与保留</h3>
        <p>我们采用加密传输、访问控制、双重身份验证等措施保护您的信息，并仅在实现处理目的及法律要求的期限内保留。尽管我们持续改进安全措施，但任何互联网传输与存储均无法保证绝对安全。</p>
        <h3>五、您的权利</h3>
        <p>在适用法律允许的范围内，您有权访问、更正、删除您的个人信息，撤回同意或限制处理，并可要求获取相关信息副本。请通过客户门户或联系客户支持行使上述权利，我们将在合理期限内予以回应。</p>
        <h3>六、Cookie 与政策更新</h3>
        <p>我们使用 Cookie 及类似技术改善网站体验，详情请参见《Cookie 政策》。本政策可能不时更新，更新后的版本将在本页面发布并标明生效日期。</p>
        <div class="doc-end">本页面为通用隐私政策示例，正式上线前应由专业人士结合您的实际业务模式、数据处理活动及目标市场法律进行审阅与调整。</div>`
    },
    agreement: {
      tag: '法律文件 · 客户协议',
      title: '客户协议（要点示例）',
      meta: '最后更新：2026 年 12 月 26 日',
      html: `
        <div class="doc-callout">本页面展示客户协议的核心结构与常见条款要点，供网站演示使用。正式开户时，您需阅读并同意适用于您账户的完整客户协议及相关附件。</div>
        <h3>一、协议构成与接受</h3>
        <p>客户协议通常由协议正文、风险披露声明、费用说明、隐私政策及交易规则等共同构成。当您提交开户申请、访问或使用相关服务时，即视为您已阅读、理解并同意受上述文件约束。</p>
        <h3>二、账户开立与身份验证</h3>
        <p>您承诺提供的资料真实、准确、完整，并按要求完成身份验证与风险测评。账户仅限本人使用，不得出借、转让或允许第三方代为操作。您应妥善保管账户凭证并及时通知任何未经授权的使用。</p>
        <h3>三、交易与资金</h3>
        <p>您应确保账户具备足额保证金，并理解订单类型、执行方式、杠杆、隔夜利息与强制平仓规则。出入金应使用本人同名的支付方式，具体到账时间、限额及可用渠道以客户门户与相关规则为准。</p>
        <h3>四、风险与责任</h3>
        <p>市场存在不确定性，我们不保证任何交易结果或收益。在适用法律允许的范围内，您应自行承担交易决策及执行结果带来的风险；因不可抗力、第三方系统故障或通信中断导致的服务中断，我们将按协议约定处理。</p>
        <h3>五、协议变更、终止与争议</h3>
        <p>我们可能根据法律、监管或业务需要修订协议，并通过网站或客户门户通知。您有权在约定条件下申请销户；存在违规、欺诈或法律要求等情形时，我们可暂停或终止服务。适用法律与争议解决方式以您实际签署的协议为准。</p>
        <div class="doc-end">本页不构成完整客户协议，亦不构成法律意见。开户前请完整阅读适用于您的协议文本。</div>`
    },
    cookies: {
      tag: '法律文件 · Cookie',
      title: 'Cookie 政策',
      meta: '最后更新：2026 年 12 月 26 日',
      html: `
        <div class="doc-callout">Cookie 是网站存储在您设备上的小型文本文件，用于记住您的偏好、分析网站使用情况并提升访问体验。</div>
        <h3>一、我们使用的 Cookie 类型</h3>
        <ul>
          <li><strong>必要 Cookie：</strong>保障网站基本功能、安全与页面导航正常运行。</li>
          <li><strong>偏好 Cookie：</strong>记住语言、地区及显示设置，提升访问连续性。</li>
          <li><strong>统计 Cookie：</strong>帮助我们了解页面访问与使用趋势，以改进内容与体验。</li>
          <li><strong>营销 Cookie：</strong>在取得同意的前提下，用于衡量推广效果与提供更相关的内容。</li>
        </ul>
        <h3>二、第三方与类似技术</h3>
        <p>部分分析或推广服务可能通过第三方 Cookie 及像素标签收集汇总信息。未经您同意，我们不会将非必要 Cookie 用于与上述目的无关的场景。</p>
        <h3>三、如何管理 Cookie</h3>
        <p>您可以通过浏览器设置查看、阻止或删除 Cookie。阻止部分 Cookie 可能导致语言偏好无法保存或部分页面功能受到影响。若适用法律要求，我们将在首次访问时征求您的同意，并提供随时管理偏好的方式。</p>
        <h3>四、政策更新</h3>
        <p>我们可能因技术或法律变化更新本政策，更新后将在本页面公布。请定期查阅以了解最新内容。</p>
        <div class="doc-end">演示站点默认不加载第三方统计或营销脚本。</div>`
    },
    basics: {
      tag: '交易学院 · 入门指南',
      title: '新手如何看懂差价合约报价与点差',
      meta: '6 分钟阅读 · 2026 年 12 月 26 日',
      html: `
        <p>刚接触差价合约（CFD）时，报价界面往往会同时出现两个价格：买入价（Ask）与卖出价（Bid）。理解它们之间的关系，是计算交易成本、制定进出场计划的第一课。</p>
        <h3>买入价、卖出价与点差</h3>
        <p>以 EUR/USD 为例，若报价为 <strong>卖出价 1.08421 / 买入价 1.08427</strong>，两者之间的差额 0.00006 即为点差（Spread）。当您开多（买入）时，订单按较高的买入价成交；当您开空（卖出）时，订单按较低的卖出价成交。点差是平台提供报价与流动性的主要成本来源之一。</p>
        <h3>点差成本如何计算</h3>
        <p>点差成本通常等于「点差 × 每手合约规模 × 交易手数」。以主要货币对为例，1 标准手合约规模为 100,000 基础货币，0.00006 的点差约为 6 美元。黄金、指数与股票差价合约的合约规模与报价单位各不相同，计算前应先确认产品规格。</p>
        <div class="doc-callout">举例仅用于说明计算方式，不代表实际报价或交易成本。实际点差会随市场流动性、波动率、交易时段与账户类型变化。</div>
        <h3>影响点差的常见因素</h3>
        <ul>
          <li><strong>市场流动性：</strong>主要交易时段，主要货币对与黄金通常流动性更充足，点差相对更窄。</li>
          <li><strong>波动与事件：</strong>央行决议、非农就业数据及突发事件前后，点差可能显著扩大。</li>
          <li><strong>账户类型：</strong>标准账户通常将成本包含在点差中；ECN 账户可能提供更窄点差并单独收取佣金。</li>
          <li><strong>隔夜与休市：</strong>换日、周末前后及节假日期间，流动性下降，点差扩大且可能出现跳空。</li>
        </ul>
        <h3>给新手的三个要点</h3>
        <p>第一，先看「买入价」与「卖出价」，不要只看中间价；第二，把点差、佣金与隔夜利息合并考虑，才是完整的交易成本；第三，用模拟账户在不同时段观察点差变化，再决定适合自己的产品与账户类型。</p>
        <div class="doc-end">本文仅为一般性知识介绍，不构成投资建议。差价合约交易具有高风险，请谨慎决策。</div>`
    },
    gold: {
      tag: '交易学院 · 市场解析',
      title: '黄金 7×24 交易：如何应对隔夜与周末行情',
      meta: '8 分钟阅读 · 2026 年 12 月 26 日',
      html: `
        <p>相比许多只在固定交易时段开放的市场，黄金差价合约通常可以提供接近全天候的交易窗口。这既意味着更多机会，也意味着行情可能在您休息时发生剧烈变化。</p>
        <h3>为什么黄金适合关注全天候交易</h3>
        <p>黄金以美元计价，对美联储政策、实际利率、通胀预期与地缘风险高度敏感。亚洲、欧洲与美洲时段依次接力，使黄金在不同时段都可能出现新的驱动因素。对于无法在单一交易时段盯盘的投资者，更长的交易窗口提供了时间上的灵活性。</p>
        <h3>7×24 交易意味着什么</h3>
        <p>接近 7×24 的交易时段，并不等于任何时刻都具备相同的流动性。周末、节假日与每日换日前后，做市深度通常较薄，点差可能扩大；重大数据公布时，价格可能在极短时间内快速跳动。此外，具体交易时间、休市安排与保证金要求仍以平台公告与产品披露为准。</p>
        <div class="doc-callout">「7×24」为对黄金差价合约交易时段的概括描述，部分时段可能因系统维护、流动性安排或适用规则而暂停或调整。</div>
        <h3>隔夜与周末行情的三个特点</h3>
        <ul>
          <li><strong>跳空风险：</strong>周末或长假后重新开盘时，价格可能直接跳至新的水平，止损单未必按预设价格成交。</li>
          <li><strong>点差扩大：</strong>流动性较薄的时段，买卖价差可能明显高于常规时段，短线策略需将成本纳入考量。</li>
          <li><strong>事件驱动：</strong>央行决议、非农就业与通胀数据等常引发快速波动，持仓过夜需提前评估风险。</li>
        </ul>
        <h3>三条实用原则</h3>
        <p>其一，避免在重要数据公布前后持有超出自身承受能力的仓位；其二，使用合理的仓位规模与止损计划，不依赖单一价格成交；其三，在模拟账户中观察不同时段的点差与波动特征，再逐步形成适合自己的交易节奏。</p>
        <div class="doc-end">本文仅为一般性知识介绍，不构成投资建议。行情数据以实际平台显示为准。</div>`
    },
    discipline: {
      tag: '交易学院 · 交易纪律',
      title: '从模拟到真实账户：建立第一套交易纪律',
      meta: '5 分钟阅读 · 2026 年 12 月 26 日',
      html: `
        <p>很多交易者在模拟账户中表现不错，切换到真实账户后却很快陷入连续亏损。区别往往不在技术分析，而在资金性质带来的心理压力，以及是否拥有一套可执行的交易纪律。</p>
        <h3>模拟盘与真实盘的心理差异</h3>
        <p>模拟账户使用的是虚拟资金，亏损不会带来真实痛感，因此更容易重仓、扛单或频繁交易。真实账户中，同样的波动会放大犹豫、恐惧与贪婪：该止损时希望反弹，该持有时急于落袋，最终让随机决策取代原有计划。认识到这种差异，是走向成熟的第一步。</p>
        <h3>第一套纪律：写下你的交易计划</h3>
        <ul>
          <li><strong>入场条件：</strong>明确在什么信号、什么时段才允许开仓，不符合条件就保持空仓。</li>
          <li><strong>单笔风险：</strong>为每笔交易设定可承受的最大亏损，常以账户净值的固定百分比衡量，并据此反推仓位。</li>
          <li><strong>止损与目标：</strong>开仓前同时确定止损位置与合理的盈亏比目标，不因盘中情绪随意移动。</li>
          <li><strong>交易频率：</strong>限定每日或每周的最大交易次数，避免亏损后急于翻本。</li>
        </ul>
        <div class="doc-callout">任何仓位管理方法都无法消除亏损风险。杠杆会放大结果，请仅使用可以承受损失的资金参与交易。</div>
        <h3>用小仓位完成过渡</h3>
        <p>从模拟转向真实时，建议先以较小的仓位执行与模拟期相同的策略，把注意力放在「是否按计划执行」，而不是单笔盈亏。连续一段时间保持纪律后，再根据实际表现逐步调整风险水平。</p>
        <h3>复盘比预测更重要</h3>
        <p>为每笔交易记录入场理由、风险比例、执行偏差与情绪状态，并定期回顾。您会发现，真正持续侵蚀账户的往往不是某一次判断失误，而是重复出现的纪律漏洞。把漏洞写进规则，再用下一次交易去验证，这比寻找「更准的预测」更有长期价值。</p>
        <div class="doc-end">本文仅为一般性知识介绍，不构成投资建议。差价合约交易具有高风险。</div>`
    }
  };

  /* ------------------------------------------------------------------------
     Modals (account / login / doc) + focus management
     ------------------------------------------------------------------------ */
  const modalState = { open: [], lastFocus: null };

  function getFocusable(root) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', root)
      .filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
  }

  function openModal(modal) {
    if (!modal || modal.classList.contains('is-open')) return;
    if (!modalState.open.length) modalState.lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modalState.open.push(modal);
    document.body.classList.add('no-scroll');
    const dialog = $('.modal-dialog', modal) || modal;
    window.setTimeout(() => { try { dialog.focus({ preventScroll: true }); } catch (err) { /* noop */ } }, 50);
  }

  function closeModal(modal) {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modalState.open = modalState.open.filter((m) => m !== modal);
    if (!modalState.open.length) {
      document.body.classList.remove('no-scroll');
      const prev = modalState.lastFocus;
      modalState.lastFocus = null;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        try { prev.focus({ preventScroll: true }); } catch (err) { /* noop */ }
      }
    } else {
      const top = modalState.open[modalState.open.length - 1];
      const dialog = $('.modal-dialog', top);
      if (dialog) { try { dialog.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
    }
  }

  function initModals() {
    const docModal = $('#docModal');
    if (docModal) {
      // clicking the dimmed area around the dialog closes (backdrop has data-close-modal already)
      $$('.modal').forEach((modal) => {
        modal.addEventListener('mousedown', (e) => {
          if (e.target === modal) closeModal(modal);
        });
      });
    }
  }

  function openDoc(key) {
    const doc = DOCS[key];
    const modal = $('#docModal');
    if (!doc || !modal) return;
    $('#docTag').textContent = doc.tag;
    $('#docTitle').textContent = doc.title;
    $('#docMeta').textContent = doc.meta;
    $('#docBody').innerHTML = doc.html;
    openModal(modal);
    const dialog = $('.modal-dialog', modal);
    if (dialog) dialog.scrollTop = 0;
  }

  /* ---------- Account modal ---------- */
  const accState = { mode: 'real', realType: 'standard', symbol: '' };
  const LEADS_KEY = 'rsfinance_demo_leads_v1';
  let accountBound = false;

  function updateAccountModeUI() {
    const isDemo = accState.mode === 'demo';
    $$('#accountModal .seg-btn').forEach((b) => {
      const active = b.dataset.accMode === accState.mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    const title = $('#accountModalTitle');
    const lead = $('#accountLead');
    const fieldAccount = $('#accountModal .field-account');
    if (title) title.textContent = isDemo ? '开设模拟账户' : '开设真实账户';
    if (lead) {
      const prefix = accState.symbol ? `您正在咨询 ${accState.symbol} 交易。` : '';
      lead.textContent = isDemo
        ? `${prefix}免费开通 100,000 美元虚拟资金模拟账户，零风险熟悉平台与交易流程。`
        : `${prefix}请填写以下信息，我们的团队将尽快与您联系。`;
    }
    if (fieldAccount) fieldAccount.classList.toggle('is-hidden', isDemo);
  }

  function resetAccountForm() {
    const form = $('#accountForm');
    if (!form) return;
    form.reset();
    form.hidden = false;
    const success = $('#accountSuccess');
    if (success) success.hidden = true;
    $$('.invalid', form).forEach((el) => el.classList.remove('invalid'));
    const err = $('#accountError');
    if (err) { err.textContent = ''; err.classList.remove('is-visible'); }
    const submit = $('#accountSubmit');
    if (submit) {
      submit.disabled = false;
      submit.innerHTML = '提交申请<svg class="ico" aria-hidden="true"><use href="#i-arrow"></use></svg>';
    }
    const accSelect = form.elements.account;
    if (accSelect) accSelect.value = accState.realType || 'standard';
  }

  function openAccount(opts = {}) {
    const modal = $('#accountModal');
    if (!modal) return;
    if (window.__closeNav) window.__closeNav();
    const loginModal = $('#loginModal');
    if (loginModal && loginModal.classList.contains('is-open')) closeModal(loginModal);

    let mode = opts.type === 'demo' || opts.account === 'demo' ? 'demo' : 'real';
    if (opts.account === 'standard' || opts.account === 'ecn') accState.realType = opts.account;
    accState.mode = mode;
    accState.symbol = opts.symbol || '';

    resetAccountForm();
    if (!accountBound) bindAccountForm();
    updateAccountModeUI();
    openModal(modal);
    const dialog = $('.modal-dialog', modal);
    if (dialog) dialog.scrollTop = 0;
  }

  function bindAccountForm() {
    accountBound = true;
    const form = $('#accountForm');
    if (!form) return;
    const errEl = $('#accountError');
    const submitBtn = $('#accountSubmit');
    const success = $('#accountSuccess');
    const nameInput = form.elements.name;
    const phoneInput = form.elements.phone;
    const emailInput = form.elements.email;
    const passInput = form.elements.password;
    const agreeInput = form.elements.agree;
    const accSelect = form.elements.account;

    $$('#accountModal .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const newMode = btn.dataset.accMode === 'demo' ? 'demo' : 'real';
        if (newMode === 'real' && accSelect) accSelect.value = accState.realType || 'standard';
        accState.mode = newMode;
        updateAccountModeUI();
        if (errEl) errEl.classList.remove('is-visible');
      });
    });

    if (accSelect) {
      accSelect.addEventListener('change', () => {
        if (accSelect.value === 'standard' || accSelect.value === 'ecn') accState.realType = accSelect.value;
      });
    }

    [nameInput, phoneInput, emailInput, passInput, agreeInput].forEach((el) => {
      if (!el) return;
      const evt = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        el.classList.remove('invalid');
        if (errEl) errEl.classList.remove('is-visible');
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (nameInput.value || '').trim();
      const phone = (phoneInput.value || '').trim();
      const email = (emailInput.value || '').trim();
      const password = passInput.value || '';
      const agree = !!agreeInput.checked;
      const digits = phone.replace(/\D/g, '');
      const errors = [];
      let firstBad = null;

      const check = (ok, el, msg) => {
        if (el) el.classList.toggle('invalid', !ok);
        if (!ok) {
          errors.push(msg);
          if (el && !firstBad) firstBad = el;
        }
      };

      check(name.length >= 2, nameInput, '请填写您的姓名（至少 2 个字符）。');
      check(digits.length >= 6 && digits.length <= 15, phoneInput, '请填写有效的手机号码（6–15 位数字）。');
      check(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), emailInput, '请填写有效的电子邮箱地址。');
      check(password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password), passInput, '登录密码需至少 8 位，且同时包含字母与数字。');
      check(agree, null, '请先阅读并同意《风险披露声明》与《隐私政策》。');

      if (errors.length) {
        if (errEl) {
          errEl.innerHTML = errors.map((t) => `<span>· ${t}</span>`).join('<br>');
          errEl.classList.add('is-visible');
        }
        if (firstBad) firstBad.focus({ preventScroll: false });
        return;
      }

      if (errEl) errEl.classList.remove('is-visible');
      const mode = accState.mode;
      const accountType = mode === 'demo' ? 'demo' : ((accSelect && accSelect.value) || accState.realType || 'standard');
      const now = new Date();
      const ymd = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
      const ref = `RS-${ymd}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const lead = {
        ref,
        createdAt: now.toISOString(),
        mode,
        accountType,
        symbol: accState.symbol || '',
        name,
        phone,
        email,
        region: form.elements.region ? form.elements.region.value : ''
      };
      // Demo environment: keep leads locally only. Never store the password.
      let stored = false;
      try {
        const prev = JSON.parse(window.localStorage.getItem(LEADS_KEY) || '[]');
        const list = Array.isArray(prev) ? prev : [];
        list.unshift(lead);
        window.localStorage.setItem(LEADS_KEY, JSON.stringify(list.slice(0, 30)));
        stored = true;
      } catch (err) { stored = false; }

      submitBtn.disabled = true;
      submitBtn.textContent = '提交中…';

      window.setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '提交申请<svg class="ico" aria-hidden="true"><use href="#i-arrow"></use></svg>';
        form.hidden = true;
        if (success) success.hidden = false;
        const st = $('#successTitle');
        const stx = $('#successText');
        const sred = $('#successRef');
        if (st) st.textContent = mode === 'demo' ? '模拟账户申请已暂存' : '开户申请已暂存';
        if (stx) {
          stx.textContent = stored
            ? '当前为前端演示环境，尚未连接后端服务，您的资料仅保存在本机浏览器（localStorage）中，未发送至任何服务器。接入正式开户 API 后，即可在此接收并处理真实申请。为保护安全，登录密码不会被保存。'
            : '当前为前端演示环境，尚未连接后端服务，且本机浏览器未允许本地存储，您的资料未被保存或发送。接入正式开户 API 后，即可在此接收并处理真实申请。';
        }
        if (sred) sred.textContent = ref;
        const dialog = $('#accountModal .modal-dialog');
        if (dialog) dialog.scrollTop = 0;
      }, reducedMotion ? 60 : 620);
    });

    const again = $('#successAgain');
    if (again) {
      again.addEventListener('click', () => {
        if (success) success.hidden = true;
        form.hidden = false;
        const dialog = $('#accountModal .modal-dialog');
        if (dialog) dialog.scrollTop = 0;
        if (nameInput) nameInput.focus({ preventScroll: true });
      });
    }
  }

  /* ---------- Login modal ---------- */
  function openLogin() {
    const modal = $('#loginModal');
    const form = $('#loginForm');
    const err = $('#loginError');
    if (!modal) return;
    if (window.__closeNav) window.__closeNav();
    if (form) form.reset();
    if (err) { err.textContent = ''; err.classList.remove('is-visible'); }
    $$('.invalid', form || modal).forEach((el) => el.classList.remove('invalid'));
    openModal(modal);
  }

  function bindLoginForm() {
    const form = $('#loginForm');
    const err = $('#loginError');
    if (!form) return;
    const emailInput = form.elements.email;
    const passInput = form.elements.password;
    [emailInput, passInput].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        el.classList.remove('invalid');
        if (err) err.classList.remove('is-visible');
      });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (emailInput.value || '').trim();
      const pass = passInput.value || '';
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      const passOk = pass.length >= 6;
      emailInput.classList.toggle('invalid', !emailOk);
      passInput.classList.toggle('invalid', !passOk);
      if (!emailOk || !passOk) {
        if (err) {
          err.textContent = !emailOk ? '请输入有效的电子邮箱地址。' : '请输入至少 6 位的登录密码。';
          err.classList.add('is-visible');
        }
        (!emailOk ? emailInput : passInput).focus();
        return;
      }
      if (err) {
        err.textContent = '演示站点尚未接入账户认证系统，无法完成真实登录。您可以先开设模拟账户体验平台功能。';
        err.classList.add('is-visible');
        err.style.display = 'block';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3200);
  }

  /* ------------------------------------------------------------------------
     Navigation (mobile drawer, sticky state, active link, back-to-top)
     ------------------------------------------------------------------------ */
  function initNav() {
    const nav = $('#navbar');
    const toggle = $('#navToggle');
    const menu = $('#primaryMenu');
    const overlay = $('#navOverlay');
    const backTop = $('#backTop');
    if (!nav || !toggle || !menu) return;

    function closeNav() {
      if (!document.body.classList.contains('nav-open')) return;
      document.body.classList.remove('nav-open');
      menu.classList.remove('is-open');
      overlay && (overlay.hidden = true);
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '打开菜单');
    }

    function openNav() {
      document.body.classList.add('nav-open');
      menu.classList.add('is-open');
      overlay && (overlay.hidden = false);
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', '关闭菜单');
    }

    toggle.addEventListener('click', () => {
      if (document.body.classList.contains('nav-open')) closeNav(); else openNav();
    });
    overlay && overlay.addEventListener('click', closeNav);
    $$('a[href^="#"]', menu).forEach((a) => a.addEventListener('click', closeNav));
    window.__closeNav = closeNav;

    // close drawer if resized to desktop
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100) closeNav();
    });

    // scrolled state + back to top
    const onScroll = () => {
      const y = window.pageYOffset || document.documentElement.scrollTop || 0;
      nav.classList.toggle('scrolled', y > 28);
      if (backTop) backTop.classList.toggle('is-visible', y > 620);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    backTop && backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });

    // active section spy
    const links = $$('.nav-link', menu);
    const map = new Map();
    links.forEach((a) => {
      const id = (a.getAttribute('href') || '').replace('#', '');
      if (id) map.set(id, a);
    });
    if ('IntersectionObserver' in window) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) => l.classList.remove('is-active'));
          const link = map.get(entry.target.id);
          if (link) link.classList.add('is-active');
        });
      }, { rootMargin: '-38% 0px -55% 0px', threshold: 0 });
      Object.keys({ products: 1, platforms: 1, accounts: 1, security: 1, academy: 1, faq: 1 }).forEach((id) => {
        const sec = document.getElementById(id);
        if (sec) spy.observe(sec);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  function initReveal() {
    const els = $$('.reveal');
    if (!els.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     Global click delegation + keyboard
     ------------------------------------------------------------------------ */
  function initGlobalEvents() {
    document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      // account modal triggers
      const accBtn = target.closest('[data-open="account"]');
      if (accBtn) {
        e.preventDefault();
        openAccount({
          type: accBtn.getAttribute('data-type') || accBtn.dataset.type,
          account: accBtn.getAttribute('data-account') || accBtn.dataset.account,
          symbol: accBtn.getAttribute('data-symbol') || accBtn.dataset.symbol
        });
        return;
      }

      // login trigger
      const loginBtn = target.closest('[data-open="login"]');
      if (loginBtn) {
        e.preventDefault();
        openLogin();
        return;
      }

      // chat trigger
      const chatBtn = target.closest('[data-chat-open]');
      if (chatBtn) {
        e.preventDefault();
        if (window.__chat) window.__chat.open();
        return;
      }

      // legal / article doc triggers
      const legalBtn = target.closest('[data-legal]');
      if (legalBtn) {
        e.preventDefault();
        openDoc(legalBtn.getAttribute('data-legal'));
        return;
      }
      const articleBtn = target.closest('[data-article]');
      if (articleBtn) {
        e.preventDefault();
        openDoc(articleBtn.getAttribute('data-article'));
        return;
      }

      // toast triggers
      const toastBtn = target.closest('[data-toast]');
      if (toastBtn) {
        showToast(toastBtn.getAttribute('data-toast') || '');
        return;
      }

      // modal close triggers
      const closeBtn = target.closest('[data-close-modal]');
      if (closeBtn) {
        const modal = closeBtn.closest('.modal');
        if (modal) closeModal(modal);
        return;
      }

      // hero -> platform jump
      const pJump = target.closest('[data-platform-jump]');
      if (pJump) {
        e.preventDefault();
        const key = pJump.getAttribute('data-platform-jump');
        if (window.__selectPlatform) window.__selectPlatform(key);
        const sec = document.getElementById('platforms');
        if (sec) sec.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        return;
      }

      // footer category / platform shortcuts
      const catLink = target.closest('[data-cat-link]');
      if (catLink) {
        if (window.__selectCategory) window.__selectCategory(catLink.getAttribute('data-cat-link'));
        return; // allow anchor navigation
      }
      const platLink = target.closest('[data-platform-link]');
      if (platLink) {
        if (window.__selectPlatform) window.__selectPlatform(platLink.getAttribute('data-platform-link'));
        return;
      }
    });

    document.addEventListener('keydown', (e) => {
      // modals first
      if (e.key === 'Escape') {
        if (modalState.open.length) {
          e.preventDefault();
          closeModal(modalState.open[modalState.open.length - 1]);
          return;
        }
        if (window.__chat && window.__chat.isOpen()) {
          e.preventDefault();
          window.__chat.close();
          const fab = $('#chatFab');
          if (fab) fab.focus({ preventScroll: true });
          return;
        }
        if (window.__closeNav) window.__closeNav();
        return;
      }
      if (e.key === 'Tab' && modalState.open.length) {
        const modal = modalState.open[modalState.open.length - 1];
        const focusables = getFocusable(modal);
        if (!focusables.length) { e.preventDefault(); return; }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !modal.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !modal.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    initCharts();
    initHero();
    initTape();
    initProducts();
    initPlatforms();
    initFaq();
    initChat();
    initModals();
    bindAccountForm();
    bindLoginForm();
    initNav();
    initReveal();
    initGlobalEvents();

    // Optional deep links: ?slide=2, ?category=metals, ?platform=copy
    try {
      const params = new URLSearchParams(window.location.search);
      const slide = parseInt(params.get('slide'), 10);
      if (slide >= 1 && slide <= 4 && window.__heroGo) window.__heroGo(slide - 1, false);
      const category = params.get('category');
      if (category && MARKET_DATA[category] && window.__selectCategory) window.__selectCategory(category);
      const platform = params.get('platform');
      if (platform && window.__selectPlatform) window.__selectPlatform(platform);
    } catch (err) { /* URLSearchParams is widely supported; ignore if unavailable */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
