/**
 * 首页：场景卡片由配置生成，新增场景只需在 dash/config.js 里追加一条
 */
import { SCENE_LIST } from './dash/config.js';

const ICON = {
  greenhouse: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 20h18M4.5 20V11L12 6l7.5 5v9" stroke="currentColor" stroke-width="1.5"/><path d="M9 20v-5h6v5M9.5 11.5h5" stroke="currentColor" stroke-width="1.2"/></svg>`,
  field: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 19h18M5 19V9l7-4 7 4v10" stroke="currentColor" stroke-width="1.4"/><path d="M9 19v-5h6v5M9 10h6" stroke="currentColor" stroke-width="1.2"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 11 12 4l8 7" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 10v9h11v-9" stroke="currentColor" stroke-width="1.4"/><path d="M10 19v-5h4v5" stroke="currentColor" stroke-width="1.2"/></svg>`,
  lab: `<svg viewBox="0 0 24 24" fill="none"><path d="M9 3h6M11 3v6L6 19a2 2 0 0 0 1.8 2.8h8.4A2 2 0 0 0 18 19l-5-10V3" stroke="currentColor" stroke-width="1.5"/><path d="M7.4 15h9.2" stroke="currentColor" stroke-width="1.2" opacity=".7"/></svg>`,
};

const GREENHOUSE = {
  id: 'greenhouse',
  name: '智慧大棚',
  en: 'SMART GREENHOUSE',
  tag: '环境调控 · 水肥一体 · 作物生长',
  url: './greenhouse.html',
  accent: '#3ee7ff',
  icon: 'greenhouse',
};

function cardOf(scene) {
  return {
    id: scene.id,
    name: scene.name,
    en: scene.en,
    tag: scene.tag,
    url: `./scene.html?scene=${scene.id}`,
    accent: scene.accent,
    icon: scene.icon,
  };
}

function render(cards) {
  const grid = document.querySelector('#scene-grid');
  grid.innerHTML = cards.map((c, i) => `
    <a class="scene-card" style="--ac:${c.accent}" href="${c.url}">
      <div class="sc-visual">
        <div class="sc-fallback">${ICON[c.icon] || ICON.field}</div>
        <img src="./assets/thumb-${c.id}.jpg" alt="${c.name}场景预览" data-thumb="${c.id}">
        <span class="sc-index">${String(i + 1).padStart(2, '0')}</span>
        <span class="sc-badge">数字孪生</span>
      </div>
      <div class="sc-meta">
        <div class="sc-text">
          <div class="sc-name">${c.name}<span class="sc-en">${c.en}</span></div>
          <div class="sc-tag">${c.tag}</div>
        </div>
        <div class="sc-arrow">
          <svg viewBox="0 0 24 24" fill="none"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.7"/></svg>
        </div>
      </div>
    </a>`).join('');

  grid.querySelectorAll('img').forEach((img) => {
    const done = () => img.classList.add('loaded');
    if (img.complete && img.naturalWidth > 0) done();
    img.addEventListener('load', done);
    img.addEventListener('error', () => { img.remove(); });
  });
}

function fitStage() {
  const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  document.querySelector('#stage').style.transform = `translate(-50%, -50%) scale(${s})`;
}

function clock() {
  const d = new Date();
  const wd = '日一二三四五六'[d.getDay()];
  document.querySelector('#hd-date').textContent =
    `${d.getFullYear()} 年 ${String(d.getMonth() + 1).padStart(2, '0')} 月 ${String(d.getDate()).padStart(2, '0')} 日  星期${wd}`;
}

render([GREENHOUSE, ...SCENE_LIST.map(cardOf)]);
fitStage();
clock();
setInterval(clock, 60000);
window.addEventListener('resize', fitStage);
