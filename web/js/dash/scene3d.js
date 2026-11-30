/**
 * 通用三维孪生场景
 * 由场景配置驱动：任意 GLB 载入后自动居中贴地，热区按归一化 uv 落到模型包围盒上
 * 保持与大棚场景一致的科技质感：程序化环境光、网格基座、光柱、漂浮粒子、DOM 投影标签
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class SceneTwin {
  constructor(container, cfg, { onSelectZone } = {}) {
    this.container = container;
    this.cfg = cfg;
    this.onSelectZone = onSelectZone;
    this.accents = {};
    cfg.zones.forEach((z) => { this.accents[z.id] = new THREE.Color(z.color); });

    this.clock = new THREE.Clock();
    this.selectedZone = cfg.zones[0].id;
    this.hour = new Date().getHours() + new Date().getMinutes() / 60;
    this.camTween = null;
    this._presets = {};
    this._init();
  }

  _init() {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 560;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);
    this._quality = { level: 1, frames: 0, elapsed: 0 };

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050c18');
    this.scene.fog = new THREE.FogExp2('#050c18', 0.004);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 2000);
    this.camera.position.set(20, 16, 26);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 220;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.42;

    this._env();
    this._lights();
    this._particles();
    this._labelLayer();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.renderer.domElement.addEventListener('pointerdown', (e) => this._pick(e));

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.container);

    this._animate = this._animate.bind(this);
    this.renderer.setAnimationLoop(this._animate);
  }

  _env() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#173049');
    g.addColorStop(0.45, '#0a1d31');
    g.addColorStop(1, '#04090f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
    const sun = ctx.createRadialGradient(680, 130, 10, 680, 130, 280);
    sun.addColorStop(0, 'rgba(255,236,198,0.9)');
    sun.addColorStop(0.4, 'rgba(120,180,220,0.18)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 1024, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.scene.environment = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    pmrem.dispose();
  }

  _lights() {
    this.hemi = new THREE.HemisphereLight(0xcfeaff, 0x0a1622, 0.9);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffeccc, 2.4);
    this.sun.position.set(38, 44, 24);
    this.scene.add(this.sun);

    const rim = new THREE.DirectionalLight(0x3ee7ff, 1.0);
    rim.position.set(-30, 18, -34);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0x8fd2ff, 0.35);
    fill.position.set(0, 8, 42);
    this.scene.add(fill);

    // 场景主色补光
    this.accentLight = new THREE.PointLight(new THREE.Color(this.cfg.accent), 0, 0, 2);
    this.accentLight.position.set(0, 6, 0);
    this.scene.add(this.accentLight);

    // 室内场景需要一点来自地面的反射补光
    const bounce = new THREE.DirectionalLight(0x6fa8c8, 0.25);
    bounce.position.set(0, -12, 0);
    this.scene.add(bounce);
  }

  _particles() {
    const count = 180;
    const pos = new Float32Array(count * 3);
    this.pVel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 6 + Math.random() * 26;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 14 - 1;
      pos[i * 3 + 2] = Math.sin(a) * r;
      this.pVel[i] = 0.04 + Math.random() * 0.16;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: new THREE.Color(this.cfg.accent), size: 0.16, transparent: true, opacity: 0.3,
        depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
      })
    );
    this.scene.add(this.points);
  }

  _labelLayer() {
    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'hotspot-layer';
    this.container.appendChild(this.labelLayer);
    this.labels = [];
  }

  /* ------------------------------ 模型 ------------------------------ */
  async loadModel(url, onProgress) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url, (e) => {
      if (onProgress && e.total) onProgress(clamp(e.loaded / e.total, 0, 0.99));
    });

    const root = gltf.scene;
    this.model = root;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    root.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m, i) => {
        if (!m) return;
        const name = (m.name || '').toLowerCase();
        if (name.includes('glass') || (m.transmission && m.transmission > 0)) {
          const gm = new THREE.MeshPhysicalMaterial({
            color: 0xcdeeff, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.28,
            side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.1,
            clearcoat: 1, clearcoatRoughness: 0.1,
          });
          if (Array.isArray(o.material)) o.material[i] = gm; else o.material = gm;
          o.renderOrder = 3;
        } else {
          if (m.map) m.map.anisotropy = maxAniso;
          if (m.normalMap) m.normalMap.anisotropy = maxAniso;
          m.envMapIntensity = 0.7;
          if (m.transparent && m.alphaTest === 0) m.alphaTest = 0.35;
          // 扫描模型常见：金属度过高导致发黑
          if (m.metalness !== undefined && m.metalness > 0.9 && !m.metalnessMap) m.metalness = 0.35;
        }
      });
    });

    // 尺寸归一：扫描模型常在厘米/米混用（农场达 1456 单位），统一缩放到约 26 单位
    const raw = new THREE.Box3().setFromObject(root);
    const rawSize = raw.getSize(new THREE.Vector3());
    const rawLen = Math.max(rawSize.x, rawSize.z);
    const target = this.cfg.scaleTo || 26;
    if (rawLen > 0) root.scale.setScalar(target / rawLen);

    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;

    this.modelBox = new THREE.Box3().setFromObject(root);
    this.modelSize = this.modelBox.getSize(new THREE.Vector3());
    this.baseY = this.modelBox.min.y;
    this.scene.add(root);
    console.log(`[twin] size ${JSON.stringify(this.modelSize.toArray().map((v) => +v.toFixed(2)))} min ${JSON.stringify(this.modelBox.min.toArray().map((v) => +v.toFixed(2)))} max ${JSON.stringify(this.modelBox.max.toArray().map((v) => +v.toFixed(2)))}`);

    this._buildStage();
    this._buildHotspots();
    this._buildDevices();
    this._fitPresets();

    return root;
  }

  _buildStage() {
    const size = this.modelSize;
    const len = Math.max(size.x, size.z);
    const radius = len * 0.56;

    const platform = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.08, 72),
      new THREE.MeshStandardMaterial({
        color: 0x07182b, roughness: 0.92, metalness: 0.15, transparent: true, opacity: 0.95,
      })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.y = this.baseY - 0.06;
    this.scene.add(platform);
    this.platform = platform;

    const ringPts = [];
    const step = Math.max(2, Math.round(radius / 6));
    for (let r = step; r <= radius * 1.1; r += step) {
      const seg = 96;
      for (let i = 0; i < seg; i++) {
        const a1 = (i / seg) * Math.PI * 2;
        const a2 = ((i + 1) / seg) * Math.PI * 2;
        ringPts.push(Math.cos(a1) * r, 0, Math.sin(a1) * r, Math.cos(a2) * r, 0, Math.sin(a2) * r);
      }
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));
    this.grid = new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ color: 0x1b7fa0, transparent: true, opacity: 0.2 })
    );
    this.grid.position.y = this.baseY - 0.04;
    this.scene.add(this.grid);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.94, radius * 1.0, 96),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.cfg.accent), transparent: true, opacity: 0.09,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = this.baseY - 0.03;
    this.scene.add(halo);
    this.halo = halo;

    this.accentLight.position.set(0, this.modelSize.y + 3, 0);
    this.accentLight.distance = radius * 2.2;
    this.accentLight.intensity = 0.35;
  }

  /** 分区锚点：包围盒归一化 uv → 世界坐标 */
  zoneAnchor(z) {
    const size = this.modelSize;
    const min = this.modelBox.min;
    return new THREE.Vector3(
      min.x + z.u * size.x,
      this.baseY,
      min.z + z.v * size.z
    );
  }

  _buildHotspots() {
    const size = this.modelSize;
    const len = Math.max(size.x, size.z);
    const discR = len * 0.072;
    const beamH = Math.max(1.6, size.y * 0.55, len * 0.09);
    this.labelY = this.baseY + beamH + Math.max(0.8, len * 0.03);

    this.nodes = this.cfg.zones.map((z, idx) => {
      const anchor = this.zoneAnchor(z);
      const g = new THREE.Group();
      g.position.copy(anchor);

      const color = new THREE.Color(z.color);

      const disc = new THREE.Mesh(
        new THREE.RingGeometry(discR * 0.84, discR, 64),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.02;
      g.add(disc);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(discR * 0.17, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
      );
      core.rotation.x = -Math.PI / 2;
      core.position.y = 0.03;
      g.add(core);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(discR * 0.035, discR * 0.09, beamH, 12, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      beam.position.y = beamH / 2;
      g.add(beam);

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(discR * 0.9, discR * 0.99, 48),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
      );
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.y = 0.04;
      g.add(pulse);

      this.scene.add(g);
      return { zone: z, group: g, disc, core, beam, pulse, t: Math.random() * 6, anchor };
    });

    // DOM 标签
    this.labels = this.cfg.zones.map((z) => {
      const el = document.createElement('div');
      el.className = 'hotspot';
      el.style.setProperty('--z', z.color);
      el.innerHTML = `
        <div class="hs-row">
          <span class="hs-id" style="--c:${z.color}">${z.name}</span>
          <span class="hs-val" data-f="a">--</span>
        </div>
        <div class="hs-sub"><span data-f="b">--</span> · <span data-f="c">--</span></div>
        <div class="hs-line"></div>`;
      el.addEventListener('click', () => this.selectZone(z.id, true));
      this.labelLayer.appendChild(el);
      return { el, zone: z, pos: new THREE.Vector3(this.zoneAnchor(z).x, this.labelY, this.zoneAnchor(z).z) };
    });
  }

  _buildDevices() {
    this.deviceMarkers = [];
    const n = this.cfg.devices.length;
    const zones = this.cfg.zones;
    const len = Math.max(this.modelSize.x, this.modelSize.z);
    this.cfg.devices.forEach((d, i) => {
      const zone = zones[i % zones.length];
      const anchor = this.zoneAnchor(zone);
      const ang = (i * 1.9) % (Math.PI * 2);
      const rad = len * 0.045 * (1 + (i % 3) * 0.35);
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(0.1, len * 0.005), 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x49f0a6, transparent: true, opacity: 0.8 })
      );
      m.position.set(anchor.x + Math.cos(ang) * rad, this.baseY + this.modelSize.y * 0.25 + rad * 0.3, anchor.z + Math.sin(ang) * rad);
      this.scene.add(m);
      this.deviceMarkers.push({ device: d, mesh: m, base: m.position.clone(), phase: Math.random() * 6 });
    });
  }

  _fitPresets() {
    const size = this.modelSize;
    const center = this.modelBox.getCenter(new THREE.Vector3());
    const len = Math.max(size.x, size.z);
    const h = size.y;

    const defs = this.cfg.shots || {
      overview: { az: 0.66, polar: 0.85, factor: 1.4 },
      close: { az: 0.95, polar: 1.0, factor: 0.9 },
      inside: { az: 0.4, polar: 1.15, factor: 0.5 },
      top: { az: 0, polar: 0.02, factor: 1.3 },
    };
    Object.entries(defs).forEach(([key, s]) => {
      const dist = len * s.factor;
      const y = Math.cos(s.polar) * dist;
      const horiz = Math.sin(s.polar) * dist;
      const pos = [
        center.x + Math.cos(s.az) * horiz,
        center.y + y + h * 0.25,
        center.z + Math.sin(s.az) * horiz,
      ];
      const look = [center.x, center.y + h * (key === 'inside' ? 0.35 : 0.25), center.z];
      this._presets[key] = { pos, look };
    });

    const p = this._presets.overview;
    this.camera.position.set(...p.pos);
    this.controls.target.set(...p.look);
    this.controls.minDistance = len * 0.18;
    this.controls.maxDistance = len * 4.5;
    this.controls.update();
  }

  setCamera(name) {
    const p = this._presets[name];
    if (!p) return;
    this.camTween = {
      from: { pos: this.camera.position.clone(), look: this.controls.target.clone() },
      to: { pos: new THREE.Vector3(...p.pos), look: new THREE.Vector3(...p.look) },
      t: 0,
    };
  }

  setAutoRotate(on) {
    this.controls.autoRotate = on;
  }

  selectZone(id, fromScene = false) {
    this.selectedZone = id;
    this.nodes?.forEach((n) => {
      const on = n.zone.id === id;
      n.disc.material.opacity = on ? 0.46 : 0.18;
      n.core.material.opacity = on ? 0.12 : 0.05;
      n.pulse.material.opacity = on ? 0.5 : 0.22;
    });
    this.labels?.forEach((l) => l.el.classList.toggle('active', l.zone.id === id));
    if (fromScene && this.onSelectZone) this.onSelectZone(id);
  }

  setHour(hour) { this.hour = hour; }

  _pick(e) {
    if (!this.model) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 先判是否点中热区光柱，再按落点最近的分区锚点
    const hitNode = this.raycaster.intersectObjects(this.nodes.map((n) => n.group), true)[0];
    let best = null;
    let bestD = Infinity;
    if (hitNode) {
      this.nodes.forEach((n) => {
        const d = n.group.position.distanceTo(hitNode.point);
        if (d < bestD) { bestD = d; best = n.zone; }
      });
    } else {
      const hit = this.raycaster.intersectObject(this.model, true)[0];
      if (!hit) return;
      this.nodes.forEach((n) => {
        const d = Math.hypot(hit.point.x - n.group.position.x, hit.point.z - n.group.position.z);
        if (d < bestD) { bestD = d; best = n.zone; }
      });
    }
    if (best) this.selectZone(best.id, true);
  }

  // 调试用：把视口归一化坐标 (0~1) 打到模型上，返回该点的包围盒 uv
  raycastUV(fx, fy) {
    if (!this.model) return null;
    this.pointer.set(fx * 2 - 1, -(fy * 2 - 1));
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.model, true)[0];
    if (!hit) return null;
    const p = hit.point;
    return {
      u: +((p.x - this.modelBox.min.x) / this.modelSize.x).toFixed(3),
      v: +((p.z - this.modelBox.min.z) / this.modelSize.z).toFixed(3),
      y: +p.y.toFixed(2),
    };
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /* ------------------------------ 帧循环 ------------------------------ */
  _animate() {
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const t = this.clock.elapsedTime;

    if (this.camTween) {
      this.camTween.t = Math.min(1, this.camTween.t + dt * 0.9);
      const k = 1 - Math.pow(1 - this.camTween.t, 3);
      this.camera.position.lerpVectors(this.camTween.from.pos, this.camTween.to.pos, k);
      this.controls.target.lerpVectors(this.camTween.from.look, this.camTween.to.look, k);
      if (this.camTween.t >= 1) this.camTween = null;
    }

    this.nodes?.forEach((n, i) => {
      n.t += dt;
      const s = 1 + (n.t % 2) * 0.34;
      n.pulse.scale.set(s, s, s);
      n.pulse.material.opacity = Math.max(0, 0.26 - (n.t % 2) * 0.13);
      n.disc.rotation.z += dt * 0.14 * (i % 2 ? 1 : -1);
    });

    this.deviceMarkers?.forEach((dm) => {
      dm.phase += dt;
      dm.mesh.position.y = dm.base.y + Math.sin(dm.phase * 1.2) * 0.06;
    });

    if (this.points) {
      const arr = this.points.geometry.attributes.position.array;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3 + 1] += this.pVel[i] * dt * 3;
        if (arr[i * 3 + 1] > 16) arr[i * 3 + 1] = -1;
      }
      this.points.geometry.attributes.position.needsUpdate = true;
    }

    // 昼夜光照
    const sunEl = Math.sin(((this.hour - 6) / 12) * Math.PI);
    const day = sunEl > 0;
    const angle = ((this.hour - 6) / 12) * Math.PI;
    this.sun.position.set(Math.cos(angle) * 70, Math.max(5, sunEl * 62), 30);
    this.sun.intensity = day ? 1.5 + sunEl * 1.6 : 0.3;
    this.hemi.intensity = day ? 0.78 : 0.34;
    this.scene.background.set(day ? '#0a1826' : '#04070f');
    this.scene.fog.color.set(day ? '#0a1826' : '#04070f');
    this.accentLight.intensity = day ? 0.25 : 0.85;

    // 帧率自适应
    const q = this._quality;
    q.frames++;
    q.elapsed += dt;
    if (q.elapsed >= 3) {
      const fps = q.frames / q.elapsed;
      if (fps < 24 && q.level > 0) {
        q.level = 0;
        this.renderer.setPixelRatio(1.0);
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
      } else if (fps > 52 && q.level === 0) {
        q.level = 1;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
      }
      q.frames = 0;
      q.elapsed = 0;
    }

    // 标签投影 + 避让
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const placed = [];
    const projected = (this.labels || []).map((l) => {
      const p = l.pos.clone().project(this.camera);
      return {
        l,
        sx: (p.x * 0.5 + 0.5) * w,
        sy: (-p.y * 0.5 + 0.5) * h,
        visible: p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2,
      };
    }).sort((a, b) => a.sy - b.sy);

    projected.forEach((it) => {
      let y = it.sy;
      for (const q of placed) {
        if (Math.abs(it.sx - q.x) < 116 && Math.abs(y - q.y) < 48) y = q.y - 48;
      }
      y = Math.max(52, Math.min(h - 18, y));
      placed.push({ x: it.sx, y });
      it.l.el.style.opacity = it.visible ? '1' : '0';
      it.l.el.style.transform = `translate(-50%,-100%) translate(${it.sx.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  /* ------------------------------ 数据驱动 ------------------------------ */
  updateData(snap) {
    const cfg = this.cfg;
    const metricOf = (key) => cfg.metrics.find((m) => m.key === key);
    const fmt = (m, v) => {
      if (!m) return '--';
      const d = m.digits === undefined ? 0 : m.digits;
      return `${v.toFixed(d)}${m.unit}`;
    };

    const [pKey, s1, s2] = [cfg.hotspots.primary, cfg.hotspots.secondary[0], cfg.hotspots.secondary[1]];

    (this.labels || []).forEach((l) => {
      const zone = snap.zones.find((x) => x.id === l.zone.id);
      if (!zone) return;
      const st = zone.state;
      l.el.querySelector('[data-f="a"]').textContent = fmt(metricOf(pKey), st[pKey]);
      l.el.querySelector('[data-f="b"]').textContent = fmt(metricOf(s1), st[s1]);
      l.el.querySelector('[data-f="c"]').textContent = fmt(metricOf(s2), st[s2]);
      l.el.classList.toggle('active', zone.id === snap.selectedZone);
    });

    // 光柱按主指标做热力着色（相对该指标量程）
    const m = metricOf(pKey);
    snap.zones.forEach((zone) => {
      const node = this.nodes?.find((n) => n.zone.id === zone.id);
      if (!node || !m) return;
      const c = scaleColor((zone.state[pKey] - m.min) / (m.max - m.min), this.cfg.accent);
      // 环与光柱保留分区色（便于区分区域），中心点用热力色表示数值高低
      node.core.material.color.copy(c);
      node.core.scale.setScalar(1.1);
    });

    this.deviceMarkers.forEach((dm) => {
      const d = snap.devices.find((x) => x.id === dm.device.id);
      if (!d) return;
      dm.mesh.material.color.set(d.on ? '#49f0a6' : '#35506a');
      dm.mesh.material.opacity = d.on ? 0.95 : 0.35;
    });

    const now = new Date(snap.now || Date.now());
    this.setHour(now.getHours() + now.getMinutes() / 60);
    this.selectedZone = snap.selectedZone;
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this._ro?.disconnect();
    this.renderer.dispose();
  }
}

const STOPS = [
  [0.0, new THREE.Color('#2f7bff')],
  [0.35, new THREE.Color('#3ee7ff')],
  [0.55, new THREE.Color('#49f0a6')],
  [0.78, new THREE.Color('#ffbe4d')],
  [1.0, new THREE.Color('#ff5f6d')],
];

function scaleColor(t, accent) {
  const v = Math.max(0, Math.min(1, t));
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [t0, c0] = STOPS[i];
    const [t1, c1] = STOPS[i + 1];
    if (v >= t0 && v <= t1) return c0.clone().lerp(c1, (v - t0) / (t1 - t0));
  }
  return new THREE.Color(accent);
}
