'use strict';

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) {
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }
  return el;
}

const recordings = window.alphaSeekReplays;
const byKey = new Map(recordings.flatMap(record => [[record.run, record], [record.alias, record]]));
const manifest = Object.fromEntries(recordings.map(record => [record.run, 'data/' + record.alias]));
const staticFetch = window.fetch.bind(window);
const safeDrone = /^drone[1-5]$/;
const safeTime = /^\d+$/;
window.MCView = {h};
window.ReplayData = {
  camera(run, drone, ms) {
    return `${manifest[run]}/cam/${drone}/${ms}.jpg`;
  }
};

// Translate the existing viewer's read requests into URLs served by any static host.
window.fetch = (input, options = {}) => {
  const url = new URL(input, location.href);
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') return Promise.resolve(new Response(null, {status: 405}));
  if (!url.pathname.startsWith('/api/')) return staticFetch(input, options);
  if (url.pathname === '/api/live/runs') return Promise.resolve(Response.json(recordings));
  const base = manifest[url.searchParams.get('run')];
  const key = url.pathname.replace(/^\/api\/live\/?/, '');
  const ms = url.searchParams.get('ms');
  let file;
  if (base && key === '') file = 'state.json';
  if (base && ['world', 'index', 'log'].includes(key)) file = key + '.json';
  if (base && key === 'frames') file = 'frames.jsonl';
  if (base && ['octomap', 'explore'].includes(key) && safeTime.test(ms)) file = `${key}/${ms}.json`;
  if (file) return staticFetch(`${base}/${file}`, {...options, cache: 'default'});
  return Promise.resolve(new Response(null, {status: 404}));
};

function home() {
  document.body.classList.add('home-mode');
  return h('section', {class:'replay-landing'}, h('div', {class:'landing-head'},
    h('div', {},
      h('p', {class:'landing-kicker'}, 'INTELLIGENT ROBOTICS · GROUP 4'),
      h('h1', {}, 'AlphaSeek Mission Control'),
      h('p', {class:'landing-description'}, 'Replay a recorded Gazebo mission. Follow the fleet or open a drone to inspect its camera, tasks and local map.')),
    h('img', {src:'dashboard_assets/uob-logo.svg', alt:'University of Birmingham', class:'landing-logo'})),
    h('div', {class:'landing-recordings'}, ...recordings.map(m =>
      h('article', {class:'landing-card'},
        h('p', {class:'landing-kicker'}, 'SEED 111 · RECORDED MISSION'),
        h('h2', {}, m.name),
        h('p', {}, `${m.targets_matched}/${m.targets_total} targets matched · ${m.mission_t.toFixed(1)} sim s · ${m.crashes} crashes`),
        h('div', {class:'landing-actions'},
          h('a', {class:'mc-btn primary', href:`#/replay/${m.alias}`}, 'Open replay'),
          h('a', {class:'mc-btn', href:`#/replay/${m.alias}/drone/drone1`}, 'Open Drone 1'))))));
}

function render() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const view = document.querySelector('#view');
  const record = ['live', 'replay'].includes(parts[0]) && byKey.get(parts[1]);
  if (!record) {
    window.MCLive.unmount();
    view.replaceChildren(home());
    return;
  }
  const drone = parts[2] === 'drone' && safeDrone.test(parts[3]) &&
    Number(parts[3].slice(5)) <= record.drones ? parts[3] : null;
  const hash = `#/replay/${record.alias}${drone ? '/drone/' + drone : ''}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
  document.body.classList.remove('home-mode');
  const panel = window.MCLive.mount(record.run, drone);
  if (view.firstElementChild !== panel) view.replaceChildren(panel);
}

window.MCApp = {render, go: hash => { location.hash = hash; }};
window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', render);
