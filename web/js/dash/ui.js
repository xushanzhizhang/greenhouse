/**
 * 通用面板层：按场景配置渲染指标、设备、告警、主对象卡片、资源与图表
 * 1 Hz 刷新数值，5 s 刷新图表
 */
const $ = (s, r = document) => r.querySelector(s);
const fmt = (v, d = 0) => v.toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });

const ICON = {
  fan: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M12 9c0-3 1-5 4-5M12 15c0 3-1 5-4 5M9 12c-3 0-5-1-5-4M15 12c3 0 5 1 5 4" stroke="currentColor" stroke-width="1.5"/></svg>`,
  pump: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 4c3.5 4 6 6.6 6 9.5a6 6 0 1 1-12 0C6 10.6 8.5 8 12 4Z" stroke="currentColor" stroke-width="1.5"/><path d="M9 14a3 3 0 0 0 3 3" stroke="currentColor" stroke-width="1.4"/></svg>`,
  lamp: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="10" r="4.5" stroke="currentColor" stroke-width="1.5"/><path d="M9.5 15.5h5M10 18h4M12 2v1.5M4 10H2.5M21.5 10H20M5.5 4l1 1M18.5 4l-1 1" stroke="currentColor" stroke-width="1.4"/></svg>`,
  shade: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="12" stroke="currentColor" stroke-width="1.4"/><path d="M3 9h18M3 13h18M9 5v12M15 5v12" stroke="currentColor" stroke-width="1.1" opacity=".7"/></svg>`,
  drop: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3c3 4 6 6.8 6 9.8a6 6 0 0 1-12 0C6 9.8 9 7 12 3Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 12v5M9.5 14.5 12 17l2.5-2.5" stroke="currentColor" stroke-width="1.3"/></svg>`,
  heat: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 21c4 0 6-2.6 6-6 0-4-4-6-6-12-2 6-6 8-6 12 0 3.4 2 6 6 6Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 21c-1.6 0-2.6-1.2-2.6-2.6 0-1.8 2-2.8 2.6-6 .6 3.2 2.6 4.2 2.6 6 0 1.4-1 2.6-2.6 2.6Z" stroke="currentColor" stroke-width="1.2" opacity=".8"/></svg>`,
  sensor: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="2.2" stroke="currentColor" stroke-width="1.5"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="1.1" opacity=".6"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="7" width="13" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M16 11l5-3v8l-5-3z" stroke="currentColor" stroke-width="1.4"/></svg>`,
  drone: `<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="1.5"/><path d="M9 9 5 5M15 9 19 5M9 15 5 19M15 15 19 19" stroke="currentColor" stroke-width="1.3"/><circle cx="4.4" cy="4.4" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="19.6" cy="4.4" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="4.4" cy="19.6" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="19.6" cy="19.6" r="1.8" stroke="currentColor" stroke-width="1.2"/></svg>`,
  ac: `<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5" width="19" height="8" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M6 9h12M7 16c1.4 0 1.4 2 2.8 2M12 16v3M17 16c-1.4 0-1.4 2-2.8 2" stroke="currentColor" stroke-width="1.2"/></svg>`,
  curtain: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 5h18" stroke="currentColor" stroke-width="1.6"/><path d="M6 5v13c2 0 2-2 3-2s1 2 3 2V5M12 5v13c2 0 2-2 3-2s1 2 3 2V5" stroke="currentColor" stroke-width="1.2"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="15" r="1.6" stroke="currentColor" stroke-width="1.2"/></svg>`,
  robot: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2.4" stroke="currentColor" stroke-width="1.2"/><path d="M12 3v2M5 12H3M21 12h-2M7.5 16.5 6 18M16.5 16.5 18 18" stroke="currentColor" stroke-width="1.2"/></svg>`,
  valve: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 12h4M16 12h4" stroke="currentColor" stroke-width="1.5"/><path d="M8 8v8l4-4zM16 8v8l-4-4z" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="2.4" stroke="currentColor" stroke-width="1.3"/></svg>`,
  field: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 19h18M5 19V9l7-4 7 4v10" stroke="currentColor" stroke-width="1.4"/><path d="M9 19v-5h6v5M9 10h6" stroke="currentColor" stroke-width="1.2"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 11 12 4l8 7" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 10v9h11v-9" stroke="currentColor" stroke-width="1.4"/><path d="M10 19v-5h4v5" stroke="currentColor" stroke-width="1.2"/></svg>`,
  lab: `<svg viewBox="0 0 24 24" fill="none"><path d="M9 3h6M11 3v6L6 19a2 2 0 0 0 1.8 2.8h8.4A2 2 0 0 0 18 19l-5-10V3" stroke="currentColor" stroke-width="1.5"/><path d="M7.4 15h9.2" stroke="currentColor" stroke-width="1.2" opacity=".7"/></svg>`,
};

const LV = { critical: '严重', warning: '预警', info: '提示' };

export class SceneDashboard {
  constructor(cfg, model, scene) {
    this.cfg = cfg;
    this.model = model;
    this.scene = scene;
    this.lastChartAt = 0;
    this.lastAlertKey = '';
    this.dom = {
      stage: $('#stage'),
      metricGrid: $('#metric-grid'),
      deviceList: $('#device-list'),
      alertList: $('#alert-list'),
      zoneTabs: $('#zone-tabs'),
      sysDelay: $('#sys-delay'),
      sysUptime: $('#sys-uptime'),
    };
    document.title = `${cfg.name}数字孪生 · 徐州生物工程职业技术学院`;
    this._fillStatic();
    this._buildMetrics();
    this._buildDevices();
    this._buildZoneTabs();
    this._buildResource();
    this._bindControls();
    this._initCharts();
    this._fitStage();
    window.addEventListener('resize', () => { this._fitStage(); this._resizeCharts(); });
    setInterval(() => this._tickClock(), 1000);
    this._tickClock();
  }

  /* ------------------------------ 静态结构 ------------------------------ */
  _fillStatic() {
    const cfg = this.cfg;
    $('#brand-title').textContent = `${cfg.name}数字孪生`;
    $('#brand-sub').textContent = `${cfg.en} DIGITAL TWIN · ${cfg.tag}`;
    $('#ld-title').textContent = `${cfg.name}数字孪生`;
    $('#ld-file').textContent = cfg.model.split('/').pop();
    $('#env-tail').textContent = cfg.zones[0].name;
    $('#tr-title').textContent = cfg.trend.title;
    $('#rd-title').textContent = cfg.radar.title;
    $('#focus-en').textContent = cfg.focus.en;
    $('#focus-title').textContent = cfg.focus.title;
    $('#back-home').href = './index.html';

    // 顶部 KPI
    $('#top-kpi').innerHTML = cfg.kpis.map((k, i) => `
      <div class="tk">
        <span class="tk-label">${k.label}</span>
        <span class="tk-value"><b data-kpi="${i}">--</b><i>${k.unit}</i></span>
      </div>`).join('');

    // 图例
    const m = cfg.metrics.find((x) => x.key === cfg.hotspots.primary);
    const q = [0, 1, 2, 3].map((i) => m.min + ((m.max - m.min) * i) / 3);
    $('#legend-title').textContent = m.label;
    $('#legend-scale').innerHTML = q.map((v) => `<span>${Math.round(v)}${m.unit}</span>`).join('');
    $('#st-tris').textContent = '--';
  }

  _buildMetrics() {
    this.metricEls = {};
    this.dom.metricGrid.innerHTML = this.cfg.metrics.map((m) => `
      <div class="metric" data-k="${m.key}">
        <div class="m-label">${m.label}</div>
        <div class="m-row"><span class="m-value">--</span><span class="m-unit">${m.unit}</span></div>
        <div class="m-bar"><i></i></div>
      </div>`).join('');
    this.cfg.metrics.forEach((m) => {
      const el = this.dom.metricGrid.querySelector(`.metric[data-k="${m.key}"]`);
      this.metricEls[m.key] = { el, val: el.querySelector('.m-value'), bar: el.querySelector('.m-bar i'), meta: m };
    });
  }

  _buildDevices() {
    this.deviceEls = {};
    this.dom.deviceList.innerHTML = this.model.devices.map((d) => `
      <div class="device" data-id="${d.id}">
        <div class="d-icon">${ICON[d.type] || ICON.fan}</div>
        <div class="d-name">${d.name}</div>
        <div class="d-meta">${d.on ? '运行中' : '已停止'}</div>
        <div class="d-switch"></div>
      </div>`).join('');
    this.model.devices.forEach((d) => {
      const el = this.dom.deviceList.querySelector(`.device[data-id="${d.id}"]`);
      el.addEventListener('click', () => {
        this.model.toggleDevice(d.id);
        this._syncDevices();
      });
      this.deviceEls[d.id] = el;
    });
    this._syncDevices();
  }

  _buildZoneTabs() {
    this.dom.zoneTabs.innerHTML = this.cfg.zones.map(
      (z) => `<button class="zone-tab" data-zone="${z.id}" style="--zc:${z.color}"><i></i>${z.name}</button>`
    ).join('');
    this.dom.zoneTabs.querySelectorAll('.zone-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.zone;
        this.model.selectZone(id);
        this.scene.selectZone(id);
        this._syncZoneTabs(id);
      });
    });
    this.scene.onSelectZone = (id) => {
      this.model.selectZone(id);
      this._syncZoneTabs(id);
    };
    this._syncZoneTabs(this.model.selectedZone);
  }

  _syncZoneTabs(id) {
    this.dom.zoneTabs.querySelectorAll('.zone-tab').forEach((b) => b.classList.toggle('active', b.dataset.zone === id));
  }

  _buildResource() {
    const rows = this.cfg.resources;
    $('#res-body').innerHTML = rows.map((r, i) => `
      <div class="res-row" data-k="${r.key}" data-i="${i}">
        <div class="res-top"><span>${r.label}</span><b><i data-res="${r.key}">0</i> ${r.unit}</b></div>
        <div class="res-bar"><i data-bar="${r.key}"></i></div>
        <div class="res-foot"><span>目标 ${r.target} ${r.unit}</span><span data-pct="${r.key}">--</span></div>
      </div>`).join('');
  }

  _bindControls() {
    document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.scene.setCamera(btn.dataset.cam);
        document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => b.classList.toggle('active', b === btn));
        $('#st-cam').textContent = btn.textContent;
      });
    });
    const rot = $('#btn-rotate');
    rot.classList.add('on');
    rot.addEventListener('click', () => {
      const on = !rot.classList.contains('on');
      rot.classList.toggle('on', on);
      this.scene.setAutoRotate(on);
    });
    $('#btn-full').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    });
  }

  _fitStage() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    this.dom.stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }

  /* ------------------------------ 图表 ------------------------------ */
  _initCharts() {
    const echarts = window.echarts;
    this.trendChart = echarts.init($('#chart-trend'), 'dark', { renderer: 'canvas' });
    this.radarChart = echarts.init($('#chart-radar'), 'dark', { renderer: 'canvas' });
    this.trendChart.setOption(this._trendOption(this.model.history));
    this.radarChart.setOption(this._radarOption(this.model.zones));
  }

  _trendOption(history) {
    const [s1, s2] = this.cfg.trend.series;
    const times = this._times(history);
    return {
      backgroundColor: 'transparent',
      animation: true,
      animationDuration: 800,
      grid: { left: 46, right: 48, top: 22, bottom: 20 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(6,20,34,.94)',
        borderColor: 'rgba(62,231,255,.3)',
        textStyle: { color: '#cfe6f7', fontSize: 11 },
        axisPointer: { lineStyle: { color: 'rgba(62,231,255,.35)' } },
      },
      legend: {
        top: 0, right: 6, itemWidth: 10, itemHeight: 6, itemGap: 12,
        textStyle: { color: '#7d9cb8', fontSize: 10 },
        data: [s1.name, s2.name],
      },
      xAxis: {
        type: 'category', boundaryGap: false, data: times,
        axisLine: { lineStyle: { color: 'rgba(62,231,255,.14)' } },
        axisTick: { show: false },
        axisLabel: { color: '#5f83a2', fontSize: 9.5, interval: 23, fontFamily: 'Bahnschrift' },
      },
      yAxis: [
        {
          type: 'value', name: s1.unit, min: s1.min, max: s1.max,
          nameTextStyle: { color: '#5f83a2', fontSize: 10 },
          axisLine: { show: false }, axisTick: { show: false },
          splitLine: { lineStyle: { color: 'rgba(62,231,255,.07)' } },
          axisLabel: { color: '#5f83a2', fontSize: 9.5 },
        },
        {
          type: 'value', name: s2.unit, min: s2.min, max: s2.max,
          nameTextStyle: { color: '#5f83a2', fontSize: 10 },
          axisLine: { show: false }, axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { color: '#4f7c6e', fontSize: 9.5 },
        },
      ],
      series: [
        {
          name: s1.name, type: 'line', yAxisIndex: 0, smooth: 0.35, showSymbol: false,
          data: history.map((h) => h.a),
          lineStyle: { width: 1.6, color: s1.color, shadowColor: s1.color, shadowBlur: 8 },
          areaStyle: {
            opacity: 1,
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: hexA(s1.color, 0.22) },
                { offset: 1, color: hexA(s1.color, 0.02) },
              ],
            },
          },
        },
        {
          name: s2.name, type: 'line', yAxisIndex: 1, smooth: 0.35, showSymbol: false,
          data: history.map((h) => h.b),
          lineStyle: { width: 1.3, color: s2.color, type: 'dashed', opacity: 0.9 },
        },
      ],
    };
  }

  _radarOption(zones) {
    const dims = this.cfg.radar.dims;
    return {
      backgroundColor: 'transparent',
      legend: {
        bottom: 2, itemWidth: 9, itemHeight: 6, itemGap: 14,
        textStyle: { color: '#8fb2cc', fontSize: 10 },
        data: zones.map((z) => z.id),
      },
      radar: {
        center: ['50%', '48%'], radius: '76%', shape: 'polygon', splitNumber: 4,
        indicator: dims.map((d) => ({ name: d.name, max: 100 })),
        axisName: { color: '#7fa0bb', fontSize: 10 },
        axisLine: { lineStyle: { color: 'rgba(62,231,255,.14)' } },
        splitLine: { lineStyle: { color: 'rgba(62,231,255,.09)' } },
        splitArea: { show: false },
      },
      series: [{
        type: 'radar', symbol: 'circle', symbolSize: 3,
        lineStyle: { width: 1.2 }, areaStyle: { opacity: 0.1 },
        data: zones.map((z) => ({
          name: z.id,
          value: dims.map((d) => clampScore(d.score(z))),
          itemStyle: { color: z.color },
          lineStyle: { color: z.color },
          areaStyle: { color: z.color },
        })),
      }],
    };
  }

  _resizeCharts() {
    this.trendChart?.resize();
    this.radarChart?.resize();
  }

  /* ------------------------------ 更新 ------------------------------ */
  update(snap, fps) {
    this._updateKpi(snap);
    this._updateMetrics(snap.selected);
    this._updateFocus(snap);
    this._updateResource(snap.resource);
    this._updateSystem(snap.system);
    this._updateAlerts(snap.alerts);
    this._syncDevices();
    if (fps) $('#st-fps').textContent = `${fps} FPS`;

    const now = Date.now();
    if (now - this.lastChartAt > 5000) {
      this.lastChartAt = now;
      this.trendChart.setOption({
        xAxis: { data: this._times(snap.history) },
        series: [{ data: snap.history.map((h) => h.a) }, { data: snap.history.map((h) => h.b) }],
      });
      this.radarChart.setOption(this._radarOption(snap.zones));
    }
  }

  _times(history) {
    return history.map((h) => {
      const d = new Date(h.t);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    });
  }

  _updateKpi(snap) {
    this.cfg.kpis.forEach((k, i) => {
      const el = document.querySelector(`[data-kpi="${i}"]`);
      if (el) el.textContent = k.get(snap);
    });
  }

  _updateMetrics(zone) {
    $('#env-tail').textContent = zone.name;
    this.cfg.metrics.forEach((m) => {
      const { el, val, bar } = this.metricEls[m.key];
      const v = zone.state[m.key];
      val.textContent = fmt(v, m.digits);
      const pct = Math.max(2, Math.min(100, ((v - m.min) / (m.max - m.min)) * 100));
      bar.style.width = `${pct}%`;
      const span = m.max - m.min;
      const isCrit = v > m.warn[1] + span * 0.1 || v < m.warn[0] - span * 0.1;
      const isWarn = v > m.warn[1] || v < m.warn[0];
      el.classList.toggle('state-crit', isCrit);
      el.classList.toggle('state-warn', !isCrit && isWarn);
    });
  }

  _updateFocus(snap) {
    const z = snap.selected;
    const f = this.cfg.focus;
    const pct = f.progress(z);
    $('#focus-name').textContent = z.name;
    $('#focus-stage').textContent = f.stage(z);
    $('#focus-bar').style.width = `${pct}%`;
    $('#focus-pct').textContent = `${pct}%`;
    $('#focus-day').textContent = f.dayText(z);
    $('#focus-sub-label').textContent = f.subLabel;
    $('#focus-grid').innerHTML = f.rows.map((r, i) => `
      <div><span>${r.label}</span><b data-focus="${i}">--</b><i>${r.unit || ''}</i></div>`).join('');
    f.rows.forEach((r, i) => {
      const el = document.querySelector(`[data-focus="${i}"]`);
      if (el) el.textContent = r.get(z, snap);
    });
  }

  _updateResource(res) {
    this.cfg.resources.forEach((r) => {
      const v = res[r.key];
      const el = document.querySelector(`[data-res="${r.key}"]`);
      const bar = document.querySelector(`[data-bar="${r.key}"]`);
      const pctEl = document.querySelector(`[data-pct="${r.key}"]`);
      if (el) el.textContent = fmt(v, r.digits);
      const pct = Math.min(100, (v / r.target) * 100);
      if (bar) bar.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
    });
  }

  _updateSystem(sys) {
    this.dom.sysDelay.textContent = `${sys.gatewayDelay} ms`;
    const ms = Date.now() - sys.bootAt;
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    this.dom.sysUptime.textContent = `${d}d ${h}h`;
    $('#sys-sample').textContent = `${sys.sampleHz} Hz`;
    $('#sys-integrity').textContent = `${sys.integrity} %`;
  }

  _syncDevices() {
    let on = 0;
    this.model.devices.forEach((d) => {
      const el = this.deviceEls[d.id];
      if (!el) return;
      if (d.on) on++;
      el.classList.toggle('on', d.on);
      const meta = el.querySelector('.d-meta');
      if (meta) meta.textContent = `${d.power.toFixed(2)} kW`;
    });
    $('#dev-on').textContent = on;
    $('#dev-total').textContent = this.model.devices.length;
  }

  _updateAlerts(alerts) {
    const key = alerts.length ? `${alerts[0].id}-${alerts.length}` : 'none';
    $('#alert-count').textContent = alerts.filter((a) => !a.ack).length;
    if (key === this.lastAlertKey) return;
    this.lastAlertKey = key;
    this.dom.alertList.innerHTML = alerts.slice(0, 6).map((a) => {
      const t = new Date(a.time);
      return `<li class="alert ${a.level}">
        <i class="bar"></i>
        <div class="alert-main">
          <div class="alert-top">
            <span class="alert-zone">${a.zone}</span>
            <span class="alert-time">${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}</span>
            <span class="alert-lv">${LV[a.level] || ''}</span>
          </div>
          <div class="alert-text">${a.text}</div>
        </div>
      </li>`;
    }).join('') || `<li class="alert info"><i class="bar"></i><div class="alert-main"><div class="alert-text">当前无告警，系统运行平稳</div></div></li>`;
  }

  _tickClock() {
    const d = new Date();
    $('#clock-time').textContent = d.toTimeString().slice(0, 8);
    $('#clock-date').textContent = `${d.getFullYear()}年${String(d.getMonth() + 1).padStart(2, '0')}月${String(d.getDate()).padStart(2, '0')}日 星期${'日一二三四五六'[d.getDay()]}`;
  }
}

function clampScore(v) {
  return Math.max(8, Math.min(100, v));
}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
