/**
 * 通用数据层：按场景配置驱动环境模拟
 * 日变化基准 + 设备联动偏移 + 一阶惯性 + 微噪声，开屏即回填 24 小时曲线
 */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const noise = (amp) => (Math.random() - 0.5) * 2 * amp;

export const HISTORY_BUCKET_MS = 5 * 60 * 1000;
export const HISTORY_POINTS = 288;

function baseValue(m, hour) {
  const b = m.base;
  if (b.daylight) {
    return Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI)) * b.high;
  }
  const mid = (b.low + b.high) / 2;
  const amp = (b.high - b.low) / 2;
  const peak = b.peak === undefined ? 14 : b.peak;
  const v = mid + amp * Math.cos(((hour - peak) / 24) * TAU);
  // sparse：事件型指标（如降雨），只在白天某个时间窗内出现，其余时段为 0
  if (b.sparse) {
    const env = Math.max(0, Math.sin(((hour - 8) / 9) * Math.PI));
    return Math.max(0, v) * env;
  }
  return v;
}

export class SceneModel {
  constructor(cfg) {
    this.cfg = cfg;
    this.listeners = new Set();
    this.selectedZone = cfg.zones[0].id;
    this.devices = cfg.devices.map((d) => ({ ...d }));

    this.resource = {};
    cfg.resources.forEach((r) => {
      this.resource[r.key] = 0;
      this.resource[`${r.key}Target`] = r.target;
    });

    this.system = {
      bootAt: Date.now() - 4 * 86400000 - 6 * 3600000,
      sampleHz: 1,
      gatewayDelay: 14,
      sensorOnline: 0,
      sensorTotal: 0,
      integrity: 99.7,
    };

    this.zones = cfg.zones.map((z) => {
      const state = {};
      cfg.metrics.forEach((m) => {
        state[m.key] = baseValue(m, new Date().getHours() + new Date().getMinutes() / 60);
      });
      return { ...z, state };
    });

    // 资源按当前时刻给一个合理起始值（当天已运行了一段时间）
    const dayFrac = clamp((new Date().getHours() - 6) / 12, 0.05, 1);
    cfg.resources.forEach((r) => {
      this.resource[r.key] = r.target * dayFrac * 0.72;
    });

    this.history = this._backfill();
    this.alerts = this._seedAlerts();
    this._alertCooldown = new Map();
    this._lastAlertSweep = 0;
    this._recomputeTargets();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const snap = this.snapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  _backfill() {
    const now = Date.now();
    const out = [];
    const [s1, s2] = this.cfg.trend.series;
    for (let i = HISTORY_POINTS - 1; i >= 0; i--) {
      const t = now - i * HISTORY_BUCKET_MS;
      const d = new Date(t);
      const hour = d.getHours() + d.getMinutes() / 60;
      const m1 = this.cfg.metrics.find((m) => m.key === s1.key);
      const m2 = this.cfg.metrics.find((m) => m.key === s2.key);
      const row = {
        t,
        a: +(baseValue(m1, hour) + 0.3 * Math.sin(hour * 1.7) + noise(0.2)).toFixed(2),
        b: +(baseValue(m2, hour) + 0.4 * Math.sin(hour * 2.1) + noise(0.5)).toFixed(2),
      };
      out.push(row);
    }
    return out;
  }

  _seedAlerts() {
    const now = Date.now();
    const zoneName = (i) => this.cfg.zones[i].name;
    const mk = (minsAgo, level, zone, text) => ({ id: `seed-${minsAgo}`, time: now - minsAgo * 60000, level, zone, text, ack: false });
    return [
      mk(2, 'info', '系统', `${this.cfg.stage}数字孪生已接入，${this.cfg.devices.length} 台设备完成建模映射`),
      mk(8, 'warning', zoneName(1), `${zoneName(1)} ${this.cfg.metrics[0].label}轻微偏离设定区间，已联动调节`),
      mk(19, 'info', zoneName(2), `${zoneName(2)} 采集链路心跳正常，采样 1 Hz`),
      mk(41, 'warning', zoneName(0), `${zoneName(0)} 网关时延抖动，已切换备用链路`),
      mk(76, 'info', '系统', `今日 ${this.cfg.resources[0].label}累计已更新`),
    ];
  }

  _recomputeTargets() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const on = (id) => this.devices.find((d) => d.id === id)?.on;
    const eff = {};

    this.cfg.metrics.forEach((m) => { eff[m.key] = 0; });
    Object.entries(this.cfg.effects || {}).forEach(([devId, map]) => {
      if (!on(devId)) return;
      Object.entries(map).forEach(([k, v]) => { if (eff[k] !== undefined) eff[k] += v; });
    });

    for (const zone of this.zones) {
      const target = {};
      this.cfg.metrics.forEach((m) => {
        target[m.key] = baseValue(m, hour) + eff[m.key];
      });
      zone.target = target;
    }
  }

  tick(dt = 1) {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    this._recomputeTargets();

    for (const zone of this.zones) {
      this.cfg.metrics.forEach((m) => {
        const k = (m.base.k || 0.06) * dt;
        const span = (m.max - m.min) * 0.012;
        zone.state[m.key] = clamp(lerp(zone.state[m.key], zone.target[m.key], k) + noise(span), m.min, m.max);
      });

      if (this.cfg.integrate) {
        const deltas = this.cfg.integrate(zone, this.devices, dt, hour);
        Object.entries(deltas).forEach(([k, dv]) => {
          const m = this.cfg.metrics.find((x) => x.key === k);
          if (m) zone.state[k] = clamp(zone.state[k] + dv, m.min, m.max);
        });
      }
    }

    // 资源累计
    const onMap = {};
    this.devices.forEach((d) => { onMap[d.id] = d.on; });
    this.cfg.resources.forEach((r) => {
      this.resource[r.key] += (r.rate(onMap) * dt) / 3600;
    });

    // 历史曲线（按趋势两条序列存）
    const [s1, s2] = this.cfg.trend.series;
    const avg1 = this._avg(s1.key);
    const avg2 = this._avg(s2.key);
    const bucketStart = Math.floor(Date.now() / HISTORY_BUCKET_MS) * HISTORY_BUCKET_MS;
    const last = this.history[this.history.length - 1];
    if (last && bucketStart <= last.t) {
      last.a = +avg1.toFixed(2);
      last.b = +avg2.toFixed(2);
    } else {
      this.history.push({ t: bucketStart, a: +avg1.toFixed(2), b: +avg2.toFixed(2) });
      if (this.history.length > HISTORY_POINTS) this.history.shift();
    }

    if (Date.now() - this._lastAlertSweep > 5000) {
      this._lastAlertSweep = Date.now();
      this._sweepAlerts();
    }

    this.system.gatewayDelay = Math.round(11 + Math.random() * 6);
    this._emit();
  }

  _avg(key) {
    const sum = this.zones.reduce((s, z) => s + (z.state[key] || 0), 0);
    return sum / this.zones.length;
  }

  _sweepAlerts() {
    for (const zone of this.zones) {
      for (const rule of this.cfg.alerts) {
        const v = zone.state[rule.metric];
        if (!rule.test(v)) continue;
        const key = `${rule.key}:${zone.id}`;
        const last = this._alertCooldown.get(key) || 0;
        if (Date.now() - last < 150000) continue;
        this._alertCooldown.set(key, Date.now());
        this.pushAlert(rule.level, zone.id, `${zone.name}：${rule.text}`);
      }
    }
  }

  pushAlert(level, zone, text) {
    this.alerts.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      time: Date.now(), level, zone, text, ack: false,
    });
    if (this.alerts.length > 40) this.alerts.pop();
  }

  toggleDevice(id) {
    const d = this.devices.find((x) => x.id === id);
    if (!d) return;
    d.on = !d.on;
    this.pushAlert('info', '系统', `${d.name}已${d.on ? '启动' : '停止'}`);
    this._recomputeTargets();
    this._emit();
  }

  selectZone(id) {
    this.selectedZone = id;
    this._emit();
  }

  getZone(id) {
    return this.zones.find((z) => z.id === id) || this.zones[0];
  }

  snapshot() {
    const selected = this.getZone(this.selectedZone);
    const avg = {};
    const keys = [...new Set([...this.cfg.metrics.map((m) => m.key), ...this.cfg.kpis.map((k) => (k.avgKey || ''))])].filter(Boolean);
    keys.forEach((k) => { avg[k] = this._avg(k); });

    this.system.sensorTotal = this.cfg.devices.length * 4;
    this.system.sensorOnline = this.system.sensorTotal - Math.round(Math.random() * 0.4);

    return {
      now: Date.now(),
      zones: this.zones,
      selected,
      devices: this.devices,
      alerts: this.alerts.slice(0, 12),
      resource: this.resource,
      system: this.system,
      history: this.history,
      avg,
      cfg: this.cfg,
    };
  }
}
