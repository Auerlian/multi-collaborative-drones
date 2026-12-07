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
  const fleets = [
    ['1-drone', 'Open 1 Drone'],
    ['3-drones', 'Open 3 Drones'],
    ['5-drones', 'Open 5 Drones']
  ];
  const actions = fleets.map(([alias, label]) => {
    const icon = h('span', {class: 'tri', 'aria-hidden': 'true'});
    return byKey.has(alias)
      ? h('a', {class: 'launch', href: `#/replay/${alias}`}, icon, label)
      : h('button', {class: 'launch', type: 'button', disabled: true}, icon, label);
  });
  return h('div', {class: 'home replay-landing'},
    window.MCLive.heading(h('h1', {}, 'Multi-Agent UAV'), 'Collaborative Searching', {home: true}),
    h('section', {class: 'hero'},
      h('div', {class: 'hero-art'},
        h('img', {src: 'dashboard_assets/hero.webp', alt: '', width: 673, height: 389})),
      h('div', {class: 'hero-copy'},
        h('h2', {}, 'Meccha Chameleon Hide & Seek'),
        h('p', {}, 'Replay the same indoor map with 1, 3 or 5 drones. Follow the search and inspect each drone’s camera, tasks and local map.'),
        h('nav', {class: 'landing-actions', 'aria-label': 'Choose a fleet size'}, actions),
        byKey.get('1-drone')?.partial ? h('p', {class: 'hero-note'}, 'The 1-drone replay currently shows a partial recording.') : null)));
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
