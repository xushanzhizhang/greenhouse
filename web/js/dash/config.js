/**
 * 场景注册表：首页与场景页都从这里取数据
 * 新增一个场景 = 在这里加一个条目 + 放一个优化后的 GLB，其它代码不用改。
 *
 * 字段说明：
 *  - zones      : 分区。u/v 为模型包围盒上的归一化位置（0~1），用于放置热区光柱
 *  - metrics    : 左侧环境指标，base 描述日变化基准（low/high/peak 或 daylight）
 *  - devices    : 设备清单，effects 写该设备对指标稳态值的影响
 *  - resources  : 底部资源累计，rate 为每小时增量
 *  - focus      : 右中「主对象」卡片（作物 / 房间 / 实验）
 *  - trend      : 底部趋势曲线的两条序列
 *  - radar      : 分区适宜度雷达的五个维度
 */

export const SCENES = {
  /* ============================ 数字农场 ============================ */
  farm: {
    id: 'farm',
    order: 2,
    name: '数字农场',
    en: 'SMART FARM',
    tag: '大田监测 · 墒情 · 精准灌溉',
    desc: '四块示范田的全域感知：墒情、气象、虫情与灌溉闭环',
    model: '../model/model2/farm_optimized.glb',
    accent: '#7ee081',
    stage: '农场',
    icon: 'field',
    shots: {
      overview: { az: 0.62, polar: 0.86, factor: 1.08 },
      close: { az: 0.9, polar: 1.02, factor: 0.85 },
      inside: { az: 0.5, polar: 1.16, factor: 0.5 },
      top: { az: 0, polar: 0.14, factor: 1.2 },
    },
    zones: [
      { id: 'A', name: 'A 号田', crop: '水稻', color: '#7ee081', u: 0.26, v: 0.30 },
      { id: 'B', name: 'B 号田', crop: '小麦', color: '#ffc85c', u: 0.70, v: 0.28 },
      { id: 'C', name: 'C 号田', crop: '玉米', color: '#5cd6ff', u: 0.28, v: 0.72 },
      { id: 'D', name: 'D 号田', crop: '大豆', color: '#b28bff', u: 0.74, v: 0.74 },
    ],
    kpis: [
      { label: '田间均温', unit: '℃', get: (s) => s.avg.airTemp.toFixed(1) },
      { label: '平均湿度', unit: '%', get: (s) => Math.round(s.avg.airHum) },
      { label: '平均风速', unit: 'm/s', get: (s) => s.avg.wind.toFixed(1) },
      { label: '在线节点', unit: '', get: (s) => `${s.system.sensorOnline}/${s.system.sensorTotal}` },
    ],
    metrics: [
      { key: 'airTemp', label: '空气温度', unit: '℃', min: 8, max: 36, warn: [12, 32], digits: 1, base: { low: 12, high: 29, peak: 14 } },
      { key: 'airHum', label: '空气湿度', unit: '%', min: 25, max: 98, warn: [40, 90], digits: 0, base: { low: 38, high: 90, peak: 3 } },
      { key: 'wind', label: '风速', unit: 'm/s', min: 0, max: 9, warn: [0.2, 6.0], digits: 1, base: { low: 0.6, high: 4.6, peak: 15, k: 0.03 } },
      { key: 'light', label: '光照强度', unit: 'klux', min: 0, max: 100, warn: [0, 999], digits: 0, base: { daylight: true, high: 92 } },
      { key: 'soilTemp', label: '土壤温度', unit: '℃', min: 8, max: 32, warn: [12, 28], digits: 1, base: { low: 15, high: 24, peak: 17, k: 0.02 } },
      { key: 'soilHum', label: '土壤含水率', unit: '%', min: 8, max: 55, warn: [18, 45], digits: 0, base: { low: 26, high: 34, peak: 5, k: 0.01 } },
      { key: 'soilEc', label: '土壤 EC', unit: 'mS/cm', min: 0.4, max: 3.2, warn: [0.8, 2.6], digits: 2, base: { low: 1.25, high: 1.95, peak: 13, k: 0.01 } },
      { key: 'rain', label: '降雨强度', unit: 'mm/h', min: 0, max: 3, warn: [0, 1.8], digits: 1, base: { low: 0, high: 1.6, peak: 14, k: 0.02, sparse: true } },
    ],
    devices: [
      { id: 'irrig', name: '大田灌溉泵', type: 'pump', power: 1.50, on: true },
      { id: 'fert', name: '水肥一体机', type: 'drop', power: 0.80, on: true },
      { id: 'weather', name: '田间气象站', type: 'sensor', power: 0.15, on: true },
      { id: 'trap', name: '虫情测报灯', type: 'lamp', power: 0.20, on: true },
      { id: 'drone', name: '无人机机巢', type: 'drone', power: 2.20, on: false },
      { id: 'drain', name: '排涝泵', type: 'pump', power: 1.10, on: false },
      { id: 'shade', name: '遮阳网', type: 'shade', power: 0.40, on: false },
      { id: 'probe', name: '墒情探针组', type: 'sensor', power: 0.10, on: true },
      { id: 'camera', name: '高清球机', type: 'camera', power: 0.25, on: true },
    ],
    effects: {
      irrig: { soilHum: 1.35, soilTemp: -0.35, soilEc: -0.06 },
      fert: { soilEc: 0.12 },
      shade: { light: -32, airTemp: -1.1 },
      drain: { soilHum: -1.9 },
      trap: {},
      drone: { light: 0 },
    },
    integrate: (zone, devices, dt, hour) => {
      const on = (id) => devices.find((d) => d.id === id)?.on;
      const et = 0.02 * Math.max(0.15, Math.sin(((hour - 6) / 12) * Math.PI)) * dt;
      return { soilHum: -et + (on('irrig') ? 0.09 * dt : 0) - (on('drain') ? 0.12 * dt : 0) };
    },
    resources: [
      { key: 'water', label: '灌溉用水', unit: 'm³', target: 42, digits: 2, rate: (on) => (on.irrig ? 6.5 : 0) + (on.fert ? 1.2 : 0) },
      { key: 'energy', label: '用电量', unit: 'kWh', target: 96, digits: 1, rate: (on) => (on.irrig ? 1.5 : 0) + (on.drone ? 2.2 : 0) + (on.drain ? 1.1 : 0) },
      { key: 'fertKg', label: '施肥量', unit: 'kg', target: 18, digits: 1, rate: (on) => (on.fert ? 0.42 : 0) },
    ],
    alerts: [
      { key: 'hot', level: 'critical', metric: 'airTemp', test: (v) => v > 33, text: '田间温度超过 33℃，已触发遮阳与喷灌建议' },
      { key: 'cold', level: 'warning', metric: 'airTemp', test: (v) => v < 10, text: '夜间温度偏低，注意苗期冻害风险' },
      { key: 'dry', level: 'critical', metric: 'soilHum', test: (v) => v < 18, text: '土壤含水率低于 18%，灌溉泵自动启动' },
      { key: 'wet', level: 'warning', metric: 'soilHum', test: (v) => v > 45, text: '田间积水风险，建议开启排涝泵' },
      { key: 'wind', level: 'warning', metric: 'wind', test: (v) => v > 6.0, text: '阵风超过 6 m/s，无人机作业已暂停' },
      { key: 'ecHigh', level: 'warning', metric: 'soilEc', test: (v) => v > 2.6, text: '土壤盐分偏高，建议加大淋洗水量' },
      { key: 'rain', level: 'info', metric: 'rain', test: (v) => v > 1.4, text: '降雨强度增大，已推迟施肥作业' },
    ],
    focus: {
      title: '农情长势',
      en: 'CROP',
      subLabel: '生育阶段',
      progress: (z) => ({ A: 52, B: 71, C: 63, D: 39 }[z.id] || 50),
      stage: (z) => ({ A: '分蘖盛期', B: '拔节期', C: '抽雄前期', D: '开花结荚' }[z.id]),
      dayText: (z) => `播种第 ${{ A: 46, B: 88, C: 61, D: 74 }[z.id]} 天`,
      rows: [
        { label: '有效积温', get: (z) => ({ A: 1120, B: 1685, C: 1340, D: 1520 }[z.id]), unit: '℃·d' },
        { label: '叶面积指数', get: (z) => ({ A: 3.6, B: 4.2, C: 4.8, D: 3.1 }[z.id]), unit: '' },
        { label: '预估产量', get: (z) => ({ A: 6.2, B: 5.1, C: 7.4, D: 2.8 }[z.id]), unit: 't/ha' },
        { label: '长势评分', get: (z) => ({ A: 88, B: 94, C: 79, D: 85 }[z.id]), unit: '分' },
      ],
    },
    trend: {
      title: '24 小时田间环境趋势',
      series: [
        { name: '空气温度', key: 'airTemp', color: '#5cd6ff', axis: 0, min: 8, max: 36, unit: '℃', area: true },
        { name: '土壤含水率', key: 'soilHum', color: '#7ee081', axis: 1, min: 10, max: 55, unit: '%', dashed: true },
      ],
    },
    radar: {
      title: '田块适宜度',
      dims: [
        { name: '温度适宜', score: (z) => 100 - Math.abs(z.state.airTemp - 24) * 6 },
        { name: '湿度适宜', score: (z) => 100 - Math.abs(z.state.airHum - 65) * 1.8 },
        { name: '光照满足', score: (z) => 40 + z.state.light / 92 * 60 },
        { name: '墒情良好', score: (z) => 100 - Math.abs(z.state.soilHum - 32) * 3.6 },
        { name: '养分均衡', score: (z) => 100 - Math.abs(z.state.soilEc - 1.6) * 55 },
      ],
    },
    hotspots: { primary: 'airTemp', secondary: ['airHum', 'soilHum'] },
    sysLabel: '边缘网关',
  },

  /* ============================ 智慧家庭 ============================ */
  home: {
    id: 'home',
    order: 3,
    name: '智慧家庭',
    en: 'SMART HOME',
    tag: '全屋感知 · 场景联动 · 能耗管理',
    desc: '一套住宅的四区联动：温湿、空气、照明与用电一体化',
    model: '../model/model3/apartment_optimized.glb',
    accent: '#ffb45c',
    stage: '室内',
    icon: 'home',
    shots: {
      overview: { az: 0.7, polar: 0.82, factor: 1.6 },
      close: { az: 1.0, polar: 1.0, factor: 0.9 },
      inside: { az: 0.35, polar: 1.14, factor: 0.4 },
      top: { az: 0, polar: 0.14, factor: 1.45 },
    },
    zones: [
      { id: 'L', name: '客厅', crop: '客厅', color: '#ffb45c', u: 0.42, v: 0.78 },
      { id: 'M', name: '主卧', crop: '主卧', color: '#5cd6ff', u: 0.05, v: 0.53 },
      { id: 'K', name: '厨房', crop: '厨房', color: '#ff7a6b', u: 0.85, v: 0.63 },
      { id: 'S', name: '次卧', crop: '次卧', color: '#b28bff', u: 0.25, v: 0.18 },
    ],
    kpis: [
      { label: '室内均温', unit: '℃', get: (s) => s.avg.temp.toFixed(1) },
      { label: '平均湿度', unit: '%', get: (s) => Math.round(s.avg.hum) },
      { label: 'PM2.5', unit: 'μg', get: (s) => Math.round(s.avg.pm25) },
      { label: '在线设备', unit: '', get: (s) => `${s.system.sensorOnline}/${s.system.sensorTotal}` },
    ],
    metrics: [
      { key: 'temp', label: '室内温度', unit: '℃', min: 14, max: 34, warn: [18, 28], digits: 1, base: { low: 19, high: 27, peak: 15 } },
      { key: 'hum', label: '相对湿度', unit: '%', min: 20, max: 90, warn: [35, 70], digits: 0, base: { low: 38, high: 62, peak: 4 } },
      { key: 'pm25', label: 'PM2.5', unit: 'μg/m³', min: 0, max: 160, warn: [0, 75], digits: 0, base: { low: 8, high: 42, peak: 8 } },
      { key: 'co2', label: 'CO₂ 浓度', unit: 'ppm', min: 350, max: 1800, warn: [400, 1000], digits: 0, base: { low: 520, high: 1150, peak: 4 } },
      { key: 'lux', label: '室内照度', unit: 'lux', min: 0, max: 800, warn: [0, 999], digits: 0, base: { low: 40, high: 460, peak: 20 } },
      { key: 'noise', label: '环境噪声', unit: 'dB', min: 25, max: 75, warn: [25, 55], digits: 0, base: { low: 29, high: 52, peak: 19, k: 0.02 } },
      { key: 'power', label: '实时功率', unit: 'kW', min: 0, max: 8, warn: [0, 6], digits: 2, base: { low: 0.6, high: 2.4, peak: 20 } },
      { key: 'tvoc', label: 'TVOC', unit: 'mg/m³', min: 0, max: 1.2, warn: [0, 0.6], digits: 2, base: { low: 0.06, high: 0.34, peak: 9 } },
    ],
    devices: [
      { id: 'ac', name: '中央空调', type: 'ac', power: 3.20, on: true },
      { id: 'fresh', name: '新风系统', type: 'fan', power: 0.90, on: true },
      { id: 'floorHeat', name: '地暖回路', type: 'heat', power: 4.50, on: false },
      { id: 'curtain', name: '电动窗帘', type: 'curtain', power: 0.15, on: true },
      { id: 'light', name: '智能照明', type: 'lamp', power: 0.60, on: true },
      { id: 'boiler', name: '热水器', type: 'heat', power: 2.00, on: true },
      { id: 'purifier', name: '净水器', type: 'drop', power: 0.30, on: false },
      { id: 'lock', name: '智能门锁', type: 'lock', power: 0.05, on: true },
      { id: 'robot', name: '扫地机器人', type: 'robot', power: 0.40, on: false },
    ],
    effects: {
      ac: { temp: -1.8, hum: -3.5, power: 3.2 },
      fresh: { pm25: -8, co2: -120, tvoc: -0.1, power: 0.9 },
      floorHeat: { temp: 1.6, power: 4.5 },
      curtain: { lux: -140 },
      light: { lux: 180, power: 0.6 },
      boiler: { hum: 2.5, power: 2.0 },
      purifier: { tvoc: -0.1, power: 0.3 },
      robot: { noise: 8, power: 0.4 },
    },
    integrate: (zone, devices, dt, hour) => {
      const on = (id) => devices.find((d) => d.id === id)?.on;
      return {
        hum: on('boiler') ? 0.02 * dt : -0.01 * dt,
      };
    },
    resources: [
      { key: 'energy', label: '今日用电', unit: 'kWh', target: 12.5, digits: 2, rate: (on) => (on.ac ? 3.2 : 0) + (on.floorHeat ? 4.5 : 0) + (on.boiler ? 2.0 : 0) + (on.fresh ? 0.9 : 0) },
      { key: 'water', label: '今日用水', unit: 'L', target: 320, digits: 0, rate: (on) => (on.boiler ? 6 : 0) + (on.purifier ? 4 : 0) },
      { key: 'gas', label: '今日燃气', unit: 'm³', target: 1.8, digits: 2, rate: (on) => (on.boiler ? 0.16 : 0) },
    ],
    alerts: [
      { key: 'hot', level: 'warning', metric: 'temp', test: (v) => v > 29, text: '室温偏高，空调已联动降温' },
      { key: 'cold', level: 'warning', metric: 'temp', test: (v) => v < 17, text: '室温偏低，地暖回路准备启动' },
      { key: 'dry', level: 'info', metric: 'hum', test: (v) => v < 34, text: '空气干燥，加湿模块已开启' },
      { key: 'pm25', level: 'critical', metric: 'pm25', test: (v) => v > 75, text: 'PM2.5 超标，新风已切至内循环净化' },
      { key: 'co2', level: 'warning', metric: 'co2', test: (v) => v > 1000, text: 'CO₂ 偏高，建议开窗或加大新风量' },
      { key: 'noise', level: 'info', metric: 'noise', test: (v) => v > 55, text: '环境噪声偏高，扫地机器人暂停作业' },
      { key: 'power', level: 'critical', metric: 'power', test: (v) => v > 6.0, text: '实时功率超过 6 kW，已关闭非必要负载' },
      { key: 'tvoc', level: 'warning', metric: 'tvoc', test: (v) => v > 0.6, text: 'TVOC 超标，厨房排风已联动' },
    ],
    focus: {
      title: '居住场景',
      en: 'SCENE',
      subLabel: '当前场景',
      progress: (z) => ({ L: 100, M: 60, K: 45, S: 72 }[z.id] || 60),
      stage: (z) => ({ L: '回家模式', M: '睡眠模式', K: '烹饪模式', S: '休息模式' }[z.id]),
      dayText: (z) => `已连续舒适 ${{ L: 6, M: 5, K: 2, S: 4 }[z.id]} 小时`,
      rows: [
        { label: '舒适指数', get: (z) => Math.round(96 - Math.abs(z.state.temp - 24) * 4 - Math.abs(z.state.hum - 50) * 0.6), unit: '分' },
        { label: '空气评分', get: (z) => Math.round(100 - z.state.pm25 * 0.7 - z.state.tvoc * 40), unit: '分' },
        { label: '今日能耗', get: (z, s) => s.resource.energy.toFixed(2), unit: 'kWh' },
        { label: '联动设备', get: (z, s) => s.devices.filter((d) => d.on).length, unit: '台' },
      ],
    },
    trend: {
      title: '24 小时室内环境趋势',
      series: [
        { name: '室内温度', key: 'temp', color: '#ffb45c', axis: 0, min: 14, max: 34, unit: '℃', area: true },
        { name: '相对湿度', key: 'hum', color: '#5cd6ff', axis: 1, min: 25, max: 90, unit: '%', dashed: true },
      ],
    },
    radar: {
      title: '房间舒适度',
      dims: [
        { name: '温湿舒适', score: (z) => 100 - Math.abs(z.state.temp - 24) * 5 - Math.abs(z.state.hum - 50) * 0.8 },
        { name: '空气洁净', score: (z) => 100 - z.state.pm25 * 0.6 },
        { name: '光照适宜', score: (z) => 100 - Math.abs(z.state.lux - 260) / 5 },
        { name: '噪声安静', score: (z) => 100 - Math.abs(z.state.noise - 32) * 2.2 },
        { name: '能耗合理', score: (z) => 100 - Math.abs(z.state.power - 1.6) * 10 },
      ],
    },
    hotspots: { primary: 'temp', secondary: ['hum', 'pm25'] },
    sysLabel: '家庭网关',
  },

  /* ============================ 实验室 ============================ */
  lab: {
    id: 'lab',
    order: 4,
    name: '实验室',
    en: 'SMART LAB',
    tag: '洁净环境 · 压差监测 · 设备联控',
    desc: '洁净实验室的环境合规与仪器运行状态一屏掌握',
    model: '../model/model4/lab_optimized.glb',
    accent: '#5cd6ff',
    stage: '实验室',
    icon: 'lab',
    shots: {
      overview: { az: 0.66, polar: 0.78, factor: 1.62 },
      close: { az: 0.95, polar: 0.95, factor: 0.88 },
      inside: { az: 0.4, polar: 1.18, factor: 0.45 },
      top: { az: 0, polar: 0.14, factor: 1.6 },
    },
    zones: [
      { id: 'W', name: '实验台区', crop: '实验台区', color: '#5cd6ff', u: 0.501, v: 0.870 },
      { id: 'I', name: '仪器区', crop: '仪器区', color: '#7ee081', u: 0.416, v: 0.130 },
      { id: 'C', name: '洁净区', crop: '洁净区', color: '#ffc85c', u: 0.180, v: 0.535 },
      { id: 'S', name: '样品储藏', crop: '样品储藏', color: '#b28bff', u: 0.835, v: 0.400 },
    ],
    kpis: [
      { label: '室内均温', unit: '℃', get: (s) => s.avg.temp.toFixed(1) },
      { label: '相对湿度', unit: '%', get: (s) => Math.round(s.avg.hum) },
      { label: '0.5μm 粒子', unit: '/L', get: (s) => Math.round(s.avg.particle) },
      { label: '在线仪表', unit: '', get: (s) => `${s.system.sensorOnline}/${s.system.sensorTotal}` },
    ],
    metrics: [
      { key: 'temp', label: '室内温度', unit: '℃', min: 16, max: 30, warn: [20, 25], digits: 1, base: { low: 21.2, high: 24.6, peak: 15, k: 0.04 } },
      { key: 'hum', label: '相对湿度', unit: '%', min: 25, max: 75, warn: [40, 60], digits: 0, base: { low: 44, high: 56, peak: 4, k: 0.04 } },
      { key: 'particle', label: '0.5μm 粒子', unit: '/L', min: 0, max: 6000, warn: [0, 3520], digits: 0, base: { low: 620, high: 2600, peak: 11 } },
      { key: 'voc', label: 'VOC 浓度', unit: 'ppm', min: 0, max: 4, warn: [0, 1.2], digits: 2, base: { low: 0.18, high: 0.85, peak: 12 } },
      { key: 'co2', label: 'CO₂ 浓度', unit: 'ppm', min: 350, max: 1600, warn: [400, 900], digits: 0, base: { low: 430, high: 980, peak: 11 } },
      { key: 'lux', label: '台面照度', unit: 'lux', min: 0, max: 900, warn: [0, 999], digits: 0, base: { low: 120, high: 620, peak: 11 } },
      { key: 'dp', label: '房间压差', unit: 'Pa', min: 0, max: 40, warn: [8, 28], digits: 0, base: { low: 14, high: 22, peak: 13, k: 0.03 } },
      { key: 'power', label: '实时功率', unit: 'kW', min: 0, max: 16, warn: [0, 12], digits: 1, base: { low: 3.2, high: 6.8, peak: 11 } },
    ],
    devices: [
      { id: 'ac', name: '精密空调', type: 'ac', power: 5.50, on: true },
      { id: 'fresh', name: '新风机组', type: 'fan', power: 1.80, on: true },
      { id: 'fume', name: '排风柜', type: 'fan', power: 1.20, on: true },
      { id: 'uv', name: '紫外消毒', type: 'lamp', power: 0.40, on: false },
      { id: 'bath', name: '恒温槽', type: 'heat', power: 1.50, on: true },
      { id: 'centrifuge', name: '高速离心机', type: 'robot', power: 1.10, on: false },
      { id: 'bench', name: '超净工作台', type: 'fan', power: 0.80, on: true },
      { id: 'water', name: '纯水系统', type: 'drop', power: 0.90, on: true },
      { id: 'gas', name: '气体阀门组', type: 'valve', power: 0.10, on: true },
    ],
    effects: {
      ac: { temp: -0.6, hum: -4, particle: -260, power: 5.5 },
      fresh: { particle: -420, co2: -260, voc: -0.2, power: 1.8 },
      fume: { voc: -0.35, particle: -120, dp: -3, power: 1.2 },
      uv: { particle: -180, power: 0.4 },
      bath: { temp: 0.35, power: 1.5 },
      centrifuge: { noise: 6, power: 1.1 },
      bench: { particle: -220, power: 0.8 },
      water: { power: 0.9 },
      gas: { co2: 90, voc: 0.12 },
    },
    integrate: (zone, devices, dt, hour) => {
      const on = (id) => devices.find((d) => d.id === id)?.on;
      return { dp: on('fume') ? 0 : 0.02 * dt };
    },
    resources: [
      { key: 'energy', label: '今日用电', unit: 'kWh', target: 58, digits: 1, rate: (on) => (on.ac ? 5.5 : 0) + (on.fresh ? 1.8 : 0) + (on.bath ? 1.5 : 0) + (on.fume ? 1.2 : 0) },
      { key: 'water', label: '纯水消耗', unit: 'L', target: 240, digits: 0, rate: (on) => (on.water ? 12 : 0) },
      { key: 'gasKg', label: '气体消耗', unit: 'kg', target: 12, digits: 2, rate: (on) => (on.gas ? 0.35 : 0) },
    ],
    alerts: [
      { key: 'hot', level: 'critical', metric: 'temp', test: (v) => v > 25.5, text: '温度超出 20~25℃ 控制带，精密空调加大制冷' },
      { key: 'cold', level: 'warning', metric: 'temp', test: (v) => v < 19.5, text: '温度低于控制下限，检查加热模块' },
      { key: 'hum', level: 'warning', metric: 'hum', test: (v) => v > 60, text: '湿度超过 60%RH，易产生结露与微生物风险' },
      { key: 'particle', level: 'critical', metric: 'particle', test: (v) => v > 3520, text: '0.5μm 粒子数超 ISO 8 限值，洁净度降级' },
      { key: 'voc', level: 'warning', metric: 'voc', test: (v) => v > 1.2, text: 'VOC 浓度超限，排风柜已提升风量' },
      { key: 'dp', level: 'warning', metric: 'dp', test: (v) => v < 8, text: '房间压差异常偏低，存在外部污染渗入风险' },
      { key: 'power', level: 'critical', metric: 'power', test: (v) => v > 12, text: '总功率超过 12 kW，建议错峰启用大功率仪器' },
      { key: 'gasCo2', level: 'info', metric: 'co2', test: (v) => v > 900, text: 'CO₂ 浓度偏高，检查气体阀门与通风' },
    ],
    focus: {
      title: '实验运行',
      en: 'RUN',
      subLabel: '当前任务',
      progress: (z) => ({ W: 64, I: 82, C: 47, S: 100 }[z.id] || 60),
      stage: (z) => ({ W: '样品前处理', I: '光谱分析中', C: '洁净区待机', S: '低温存储' }[z.id]),
      dayText: (z) => `已运行 ${{ W: 3, I: 5, C: 2, S: 26 }[z.id]} 小时`,
      rows: [
        { label: '样本批次', get: (z) => ({ W: 128, I: 64, C: 22, S: 340 }[z.id]), unit: '件' },
        { label: '温控偏差', get: (z) => (z.state.temp - 22.8).toFixed(2), unit: '℃' },
        { label: '环境达标率', get: (z) => ({ W: 97, I: 99, C: 95, S: 100 }[z.id]), unit: '%' },
        { label: '设备在线', get: (z, s) => s.devices.filter((d) => d.on).length, unit: '台' },
      ],
    },
    trend: {
      title: '24 小时洁净环境趋势',
      series: [
        { name: '室内温度', key: 'temp', color: '#5cd6ff', axis: 0, min: 16, max: 30, unit: '℃', area: true },
        { name: '0.5μm 粒子', key: 'particle', color: '#ffc85c', axis: 1, min: 0, max: 6000, unit: '/L', dashed: true },
      ],
    },
    radar: {
      title: '区域合规度',
      dims: [
        { name: '温控精度', score: (z) => 100 - Math.abs(z.state.temp - 22.8) * 18 },
        { name: '洁净达标', score: (z) => 100 - z.state.particle / 40 },
        { name: 'VOC 控制', score: (z) => 100 - z.state.voc * 55 },
        { name: '压差稳定', score: (z) => 100 - Math.abs(z.state.dp - 18) * 5 },
        { name: '供电可靠', score: (z) => 100 - Math.abs(z.state.power - 5) * 6 },
      ],
    },
    hotspots: { primary: 'temp', secondary: ['hum', 'particle'] },
    sysLabel: '实验室网关',
  },
};

/** 首页展示顺序 */
export const SCENE_LIST = Object.values(SCENES).sort((a, b) => a.order - b.order);

export function getScene(id) {
  return SCENES[id] || null;
}
