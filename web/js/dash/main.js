/**
 * 场景页入口：?scene=farm|home|lab
 */
import { getScene } from './config.js';
import { SceneModel } from './model.js';
import { SceneTwin } from './scene3d.js';
import { SceneDashboard } from './ui.js';

const TICK_MS = 1000;

function pickSceneId() {
  const q = new URLSearchParams(location.search);
  const id = q.get('scene');
  return getScene(id) ? id : 'farm';
}

async function boot() {
  const cfg = getScene(pickSceneId());
  document.documentElement.dataset.scene = cfg.id;

  const model = new SceneModel(cfg);
  const viewport = document.querySelector('#viewport');
  const twin = new SceneTwin(viewport, cfg);
  const ui = new SceneDashboard(cfg, model, twin);
  window.__twin = twin;

  const loading = document.querySelector('#loading');
  const fill = document.querySelector('#ld-fill');
  const pct = document.querySelector('#ld-pct');

  try {
    const root = await twin.loadModel(cfg.model, (p) => {
      const v = Math.min(99, Math.round(p * 100));
      fill.style.width = `${v}%`;
      pct.textContent = `${v}%`;
    });
    let tris = 0;
    root.traverse((o) => {
      if (o.isMesh && o.geometry) {
        const g = o.geometry;
        tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      }
    });
    document.querySelector('#st-tris').textContent = tris > 1000 ? `${(tris / 1000).toFixed(1)}k` : `${Math.round(tris)}`;
  } catch (err) {
    console.error('模型加载失败', err);
    document.querySelector('#ld-file').textContent = `模型加载失败：${cfg.model}`;
    pct.textContent = 'ERROR';
    fill.style.width = '100%';
    fill.style.background = 'linear-gradient(90deg,#ff5f6d,#ffbe4d)';
    return;
  }

  fill.style.width = '100%';
  pct.textContent = '100%';
  setTimeout(() => loading.classList.add('hide'), 300);

  twin.updateData(model.snapshot());
  ui.update(model.snapshot(), 0);

  // ?cam=overview|close|inside|top 可直接进入指定视角（截图与讲解时用）
  const cam = new URLSearchParams(location.search).get('cam');
  if (cam) {
    twin.setCamera(cam);
    document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === cam));
  }

  let fps = 0;
  let frames = 0;
  let lastFpsAt = performance.now();

  model.onChange((snap) => {
    twin.updateData(snap);
    ui.update(snap, fps);
  });
  model.tick(1);
  setInterval(() => model.tick(TICK_MS / 1000), TICK_MS);

  const loop = () => {
    frames++;
    const now = performance.now();
    if (now - lastFpsAt >= 1000) {
      fps = Math.round((frames * 1000) / (now - lastFpsAt));
      frames = 0;
      lastFpsAt = now;
      const el = document.querySelector('#st-fps');
      if (el) el.textContent = `${fps} FPS`;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
