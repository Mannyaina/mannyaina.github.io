/* Measure — Manny's planner. Syncs through Supabase (manny-training project). */
(function () {
'use strict';
var SB_URL = 'https://msfwijsuzfwofpvpuwgc.supabase.co';
var SB_KEY = 'sb_publishable_N1tAw0fcjQ2aKHcsGnxuEw_KwPGc6QH';
var sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'measure-auth' } });
var LS = 'measure:';

/* ---------- helpers ---------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parseYmd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function mondayOf(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); var w = (x.getDay() + 6) % 7; return addDays(x, -w); }
var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtTime(t) { if (!t) return ''; var p = t.split(':'), h = +p[0], m = p[1]; var ap = h >= 12 ? 'pm' : 'am'; var hh = h % 12 || 12; return hh + (m !== '00' ? ':' + m : '') + ap; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
var I = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/></svg>',
  run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-3 4 1 2 3 3 1M11 15l-1-4"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22a7 7 0 007-7c0-4-3-6-4-9-1 3-3 4-3 4s-1-2-1-4c-3 2-6 5.5-6 9a7 7 0 007 7z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h3l2-5 4 10 2-5h5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 5v8l-8 5-8-5V8z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z"/></svg>'
};
function ic(n) { return '<span class="ic">' + I[n] + '</span>'; }

/* ---------- themes ---------- */
var THEMES = {
  ember:   { n: 'Ember',    bg: '#121110', card: '#1b1a18', card2: '#22201d', line: '#2e2b27', text: '#f3eee7', mute: '#9a928a', dim: '#5f5952', ac: '#ff7a1a', ac2: '#ffb15c' },
  ocean:   { n: 'Ocean',    bg: '#0c1118', card: '#131a24', card2: '#18212d', line: '#25303f', text: '#eaf1f8', mute: '#8d9bab', dim: '#546273', ac: '#3d8bff', ac2: '#7fb4ff' },
  forest:  { n: 'Forest',   bg: '#0d1310', card: '#141c17', card2: '#19231d', line: '#26332a', text: '#ecf4ee', mute: '#8fa395', dim: '#55665a', ac: '#34c76f', ac2: '#8be3a9' },
  plum:    { n: 'Plum',     bg: '#130f16', card: '#1c1620', card2: '#231b28', line: '#332839', text: '#f4ecf6', mute: '#a395a8', dim: '#67596c', ac: '#d14bff', ac2: '#ff7ad9' },
  mono:    { n: 'Graphite', bg: '#0f0f10', card: '#18181a', card2: '#1f1f22', line: '#2d2d31', text: '#f2f2f3', mute: '#96969c', dim: '#5c5c62', ac: '#e8e8ea', ac2: '#b7b7bd' },
  paper:   { n: 'Paper',    bg: '#f4efe6', card: '#fffaf2', card2: '#fffdf8', line: '#e4dccd', text: '#231f1a', mute: '#776d61', dim: '#aaa092', ac: '#d4561f', ac2: '#e8894d', light: 1 },
  sky:     { n: 'Sky',      bg: '#eef3f8', card: '#ffffff', card2: '#fbfdff', line: '#dbe4ee', text: '#16202b', mute: '#64748a', dim: '#9fadbe', ac: '#2563eb', ac2: '#60a5fa', light: 1 },
  navy:    { n: 'Navy',     bg: '#0e1424', card: '#151d31', card2: '#1a2440', line: '#28345a', text: '#f3efe4', mute: '#97a0ba', dim: '#5c6789', ac: '#e9d9b5', ac2: '#8ea6d8' }
};
function applyTheme(k) {
  var t = THEMES[k] || THEMES.ember, r = document.documentElement.style;
  ['bg', 'card', 'card2', 'line', 'text', 'mute', 'dim'].forEach(function (p) { r.setProperty('--' + p, t[p]); });
  r.setProperty('--ac', t.ac); r.setProperty('--ac2', t.ac2);
  r.setProperty('--acSoft', hexA(t.ac, t.light ? .12 : .15)); r.setProperty('--glow', hexA(t.ac, t.light ? .10 : .18));
  if (t.light) document.documentElement.setAttribute('data-light', ''); else document.documentElement.removeAttribute('data-light');
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg;
}
function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

/* ---------- data store (local first, then cloud) ---------- */
var DOCS = {};   // path -> {data, t, dirty}
var USER = null;
function loadLocal() {
  try { var raw = localStorage.getItem(LS + 'docs'); if (raw) DOCS = JSON.parse(raw) || {}; } catch (e) { DOCS = {}; }
}
function saveLocal() { try { localStorage.setItem(LS + 'docs', JSON.stringify(DOCS)); } catch (e) {} }
function get(path, def) { var d = DOCS[path]; return d ? d.data : def; }
function put(path, data) { DOCS[path] = { data: data, t: Date.now(), dirty: true }; saveLocal(); schedulePush(); }
var pushTimer = null, syncState = 'ok';
function setSync(s) { syncState = s; var el = $('#sync'); if (el) el.className = 'sync' + (s === 'busy' ? ' busy' : s === 'off' ? ' off' : ''); }
function schedulePush() { clearTimeout(pushTimer); setSync('busy'); pushTimer = setTimeout(push, 700); }
function push() {
  if (!USER) return;
  var rows = [], paths = [];
  Object.keys(DOCS).forEach(function (p) { var d = DOCS[p]; if (d.dirty) { rows.push({ user_id: USER.id, path: p, data: d.data, updated_at: new Date(d.t).toISOString() }); paths.push(p); } });
  if (!rows.length) { setSync('ok'); return; }
  sb.from('planner_docs').upsert(rows, { onConflict: 'user_id,path' }).then(function (r) {
    if (r.error) { setSync('off'); console.warn(r.error); return; }
    paths.forEach(function (p) { if (DOCS[p]) DOCS[p].dirty = false; });
    saveLocal(); setSync('ok');
  }, function () { setSync('off'); });
}
function pull() {
  if (!USER) return Promise.resolve();
  var all = [], from = 0;
  function page() {
    return sb.from('planner_docs').select('path,data,updated_at').range(from, from + 999).then(function (r) {
      if (r.error) throw r.error;
      all = all.concat(r.data); if (r.data.length === 1000) { from += 1000; return page(); }
    });
  }
  return page().then(function () {
    var changed = false;
    all.forEach(function (row) {
      var t = Date.parse(row.updated_at), loc = DOCS[row.path];
      if (!loc || (!loc.dirty && t > loc.t) || (loc.dirty && t > loc.t + 1)) { DOCS[row.path] = { data: row.data, t: t, dirty: false }; changed = true; }
    });
    saveLocal(); if (Object.keys(DOCS).some(function (p) { return DOCS[p].dirty; })) push(); else setSync('ok');
    return changed;
  }).catch(function (e) { console.warn(e); setSync('off'); });
}

/* ---------- linked data: training app + 515 ---------- */
var EXT = { sessions: [], goal: null, tset: null, todos: [], bills: [], loaded: false, tErr: false, hErr: false };
function loadExt() {
  if (!USER) return Promise.resolve();
  var a = sb.from('docs').select('path,data').or('path.like.sessions/%,path.like.meta/%').then(function (r) {
    if (r.error) { EXT.tErr = true; return; }
    EXT.sessions = []; r.data.forEach(function (row) {
      if (row.path.indexOf('sessions/') === 0) EXT.sessions.push(row.data);
      else if (row.path === 'meta/goal') EXT.goal = row.data;
      else if (row.path === 'meta/settings') EXT.tset = row.data;
    });
  });
  var b = sb.from('home_docs').select('path,coll,data').in('coll', ['todos', 'bills']).then(function (r) {
    if (r.error) { EXT.hErr = true; return; }
    EXT.todos = []; EXT.bills = [];
    r.data.forEach(function (row) {
      if (row.coll === 'todos') EXT.todos.push({ path: row.path, data: row.data });
      else EXT.bills.push({ path: row.path, data: row.data });
    });
  });
  return Promise.all([a, b]).then(function () { EXT.loaded = true; try { localStorage.setItem(LS + 'ext', JSON.stringify(EXT)); } catch (e) {} });
}
function sessionMinutes(s) {
  if (s.minutes) return +s.minutes;
  if (s.start && s.end) return Math.max(0, Math.round((Date.parse(s.end) - Date.parse(s.start)) / 60000));
  return 0;
}
function trainingOn(dateStr) { return EXT.sessions.filter(function (s) { return s.date === dateStr; }); }
function trainingPlanFor(d) {
  var st = EXT.tset; if (!st) return null;
  var ds = ymd(d), code = null;
  if (st.overrides && st.overrides[ds]) code = st.overrides[ds];
  if (!code && st.blocks) st.blocks.forEach(function (b) { if (b.start <= ds && ds <= b.end && b.schedule && b.schedule[d.getDay()] != null) code = b.schedule[d.getDay()]; });
  if (!code && st.schedule) code = st.schedule[d.getDay()];
  if (!code || code === 'rest') return code === 'rest' ? { label: 'Rest day', rest: true } : null;
  var tpl = st.templates || {};
  var label = code.split('|').map(function (alt) {
    return alt.split('+').map(function (part) {
      if (part.indexOf('run:') === 0) { var k = part.slice(4); return (k.charAt(0).toUpperCase() + k.slice(1)) + ' run'; }
      if (part.indexOf('focus:') === 0) return part.slice(6).split(',').join(' & ');
      return tpl[part] ? tpl[part].name : part;
    }).join(' + ');
  }).join(' or ');
  return { label: label, rest: false };
}
function weekSessions(d) {
  var m = ymd(mondayOf(d)), e = ymd(addDays(mondayOf(d), 6));
  return EXT.sessions.filter(function (s) { return s.date >= m && s.date <= e; }).length;
}
function myTodos515() { return EXT.todos.filter(function (t) { var w = (t.data.who || '').toLowerCase(); return !t.data.done && (w === 'manny' || w === 'both' || !w); }); }
function billsDue(fromD, days) {
  var out = [];
  for (var i = 0; i < days; i++) {
    var d = addDays(fromD, i), mk = d.getFullYear() + '-' + pad(d.getMonth() + 1);
    EXT.bills.forEach(function (b) {
      var x = b.data; if (!x || +x.day !== d.getDate()) return;
      if (x.repeat === 'once' && x.month && x.month !== mk) return;
      if (x.start && x.start > ymd(d)) return;
      if (x.paid && x.paid[mk]) return;
      out.push({ name: x.name, date: ymd(d) });
    });
  }
  return out;
}
function tickTodo515(path) {
  var t = EXT.todos.filter(function (x) { return x.path === path; })[0]; if (!t) return;
  var data = Object.assign({}, t.data, { done: true, doneAt: Date.now(), doneBy: 'Manny', updatedAt: Date.now() });
  t.data = data; render();
  sb.from('home_docs').update({ data: data, updated_at: new Date().toISOString(), updated_by: USER && USER.email }).eq('path', path).then(function (r) { if (r.error) toast('Couldn’t update 515 — try again'); else toast('Ticked off in 515 too'); });
}

/* ---------- state ---------- */
var WHEEL = ['Body', 'Mind', 'Faith', 'Work', 'Money', 'Love', 'Family', 'Fun'];
function seedState() {
  return {
    v: 1, name: 'Manny', theme: 'ember',
    targets: { water: 8, sleep: 8, move: 30, read: 20 },
    word: '', wordWhy: '',
    wheel: { Body: 5, Mind: 5, Faith: 5, Work: 5, Money: 5, Love: 5, Family: 5, Fun: 5 },
    habits: [
      { id: 'h-biz', name: 'Business building · 1 hour', days: [1, 2, 3, 4, 5, 6] },
      { id: 'h-train', name: 'Train', days: [0, 1, 2, 3, 4, 6], auto: 'training' }
    ],
    streaks: [],
    goals: [
      { id: 'g-biz', title: '£3,000/month business profit by Dec 2027', area: 'Money', due: '2027-12-31',
        result: { label: 'Monthly profit', unit: '£', start: 0, target: 3000, log: [] },
        inputs: [{ id: 'i-bizh', name: 'Business building', unit: 'h', target: 6, link: 'habit:h-biz' }, { id: 'i-offers', name: 'Offers or pitches sent', unit: '', target: 3 }], steps: [
        { id: uid(), t: 'Launch the event & conference media offer', done: false },
        { id: uid(), t: 'Sign the first monthly content retainer client', done: false },
        { id: uid(), t: 'Land the first paid event / church web app build', done: false },
        { id: uid(), t: 'Build the Aina Studios tracker (jobs, income, growth)', done: false },
        { id: uid(), t: 'Put business-building slots in the shared calendar with Dee', done: false }] },
      { id: 'g-run', title: 'Running & duathlon races in 2027', area: 'Body', due: '2027-12-31',
        result: { label: 'Races completed', unit: '', start: 0, target: 3, log: [] },
        inputs: [{ id: 'i-train', name: 'Training sessions', unit: '', target: 3, link: 'training' }], steps: [
        { id: uid(), t: 'Pick the 2027 races', done: false },
        { id: uid(), t: 'Book the first race', done: false },
        { id: uid(), t: 'Follow each training block to the end', done: false }] }
    ],
    todos: [], notes: [{ id: uid(), title: 'You can’t grow what you don’t measure', body: '', updated: Date.now() }]
  };
}
function seedEvents() {
  return { list: [
    { id: 'e-nl', title: 'Next Level worship night', time: '19:00', dur: 120, repeat: { nth: 1, dow: 1 } },
    { id: 'e-rwc', title: 'Recharge Winter Conference', date: '2027-02-20' },
    { id: 'e-rsc', title: 'Recharge summer camp', date: '2027-08-18', end: '2027-08-22' }
  ] };
}
function S() { return get('state'); }
function saveS(s) { put('state', s); }
function EV() { return get('events', { list: [] }); }
function saveEV(e) { put('events', e); }
function dayDoc(ds) { return get('day/' + ds, {}); }
function saveDay(ds, d) { put('day/' + ds, d); }
function patchDay(ds, fn) { var d = Object.assign({}, dayDoc(ds)); fn(d); saveDay(ds, d); }

/* events on a date */
function occurs(e, d) {
  var ds = ymd(d);
  if (e.skip && e.skip[ds]) return false;
  if (e.repeat) {
    if (e.from && ds < e.from) return false;
    if (e.repeat.days) return e.repeat.days.indexOf(d.getDay()) >= 0;
    if (e.repeat.nth) { return d.getDay() === e.repeat.dow && Math.ceil(d.getDate() / 7) === e.repeat.nth; }
    if (e.repeat.yearly) { return e.date && e.date.slice(5) === ds.slice(5); }
    return false;
  }
  if (e.end) return e.date <= ds && ds <= e.end;
  return e.date === ds;
}
function itemsFor(d, opts) {
  var ds = ymd(d), dd = dayDoc(ds), out = [];
  EV().list.forEach(function (e) { if (occurs(e, d)) out.push({ kind: 'ev', id: e.id, title: e.title, time: e.time || '', dur: e.dur, done: !!(dd.evDone && dd.evDone[e.id]), rep: !!e.repeat }); });
  var tp = trainingPlanFor(d);
  if (tp && !tp.rest) { var did = trainingOn(ds).length > 0; out.push({ kind: 'tr', id: 'tr', title: 'Training · ' + tp.label, time: '', done: did }); }
  if (!opts || !opts.noBills) billsDue(d, 1).forEach(function (b) { out.push({ kind: 'bill', id: 'b', title: b.name + ' bill due', time: '' }); });
  out.sort(function (a, b) { return (a.time || '99') < (b.time || '99') ? -1 : 1; });
  return out;
}
function isDue(h, d) { if (h.auto === 'training' && EXT.tset) { var tp = trainingPlanFor(d); return !!(tp && !tp.rest); } return h.days.indexOf(d.getDay()) >= 0; }
function habitsDue(d) { return (S().habits || []).filter(function (h) { return isDue(h, d); }); }
function habitDone(h, ds) {
  if (h.auto === 'training' && trainingOn(ds).length) return true;
  var dd = dayDoc(ds); return !!(dd.habits && dd.habits[h.id]);
}
function habitStreak(h) {
  var d = today(), n = 0, ds = ymd(d);
  if (isDue(h, d) && !habitDone(h, ds)) d = addDays(d, -1);
  for (var i = 0; i < 400; i++) {
    if (isDue(h, d)) { if (habitDone(h, ymd(d))) n++; else if (ymd(d) >= '2026-12-01' || n) break; }
    d = addDays(d, -1);
  }
  return n;
}
function moveMins(ds) { var m = +(dayDoc(ds).move || 0); trainingOn(ds).forEach(function (s) { m += sessionMinutes(s); }); return m; }
function dayScore(d) {
  var ds = ymd(d), dd = dayDoc(ds), t = S().targets, parts = [], doneN = 0;
  function add(v) { parts.push(clamp(v, 0, 1)); }
  habitsDue(d).forEach(function (h) { add(habitDone(h, ds) ? 1 : 0); });
  itemsFor(d, { noBills: 1 }).forEach(function (it) { add(it.done ? 1 : 0); });
  add((dd.water || 0) / t.water);
  add(dd.sleep ? 1 : 0);
  add(moveMins(ds) / t.move);
  add((dd.read || 0) / t.read);
  add(dd.mood ? 1 : 0);
  var todosDone = (S().todos || []).filter(function (x) { return x.done && x.doneAt && ymd(new Date(x.doneAt)) === ds; }).length;
  parts.forEach(function (p) { doneN += p; });
  var tot = parts.length + todosDone; doneN += todosDone;
  return tot ? doneN / tot : 0;
}
function hasActivity(ds) { var dd = DOCS['day/' + ds]; return !!dd || trainingOn(ds).length > 0; }

/* ---------- natural language date parser ---------- */
var DAYMAP = { sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, weds: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6 };
var MONMAP = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };
function parseWhen(input, base) {
  base = base || today();
  var s = ' ' + input.trim() + ' ', low = s.toLowerCase(), r = { date: null, time: null, dur: null, repeat: null, end: null }, found = false;
  function cut(re) { var m = low.match(re); if (!m) return null; var i = m.index; low = low.slice(0, i) + ' ' + low.slice(i + m[0].length); s = s.slice(0, i) + ' ' + s.slice(i + m[0].length); return m; }
  var DN = '(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
  var MN = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  var m;
  // duration
  if ((m = cut(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minutes)\b/))) { var v = parseFloat(m[1]); r.dur = /^h/.test(m[2]) ? Math.round(v * 60) : Math.round(v); }
  // first/second ... <day> of every month
  if ((m = cut(new RegExp('\\s(?:every\\s+|each\\s+)?(first|1st|second|2nd|third|3rd|fourth|4th|last)\\s+' + DN + '(?:\\s+of)?(?:\\s+(?:every|each|the))?\\s+month\\b')))) {
    var nth = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, last: 5 }[m[1]];
    r.repeat = { nth: nth, dow: DAYMAP[m[2]] }; found = true;
  }
  // every ...
  if (!r.repeat && (m = cut(/\s(?:every|each)\s+(day|weekday|weekdays|weekend|weekends|(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*(?:\s*(?:,|and|&)?\s*)?)+)\b/))) {
    var w = m[1];
    if (w === 'day') r.repeat = { days: [0, 1, 2, 3, 4, 5, 6] };
    else if (/^weekday/.test(w)) r.repeat = { days: [1, 2, 3, 4, 5] };
    else if (/^weekend/.test(w)) r.repeat = { days: [0, 6] };
    else { var ds2 = []; w.split(/[^a-z]+/).forEach(function (t) { if (DAYMAP[t] != null && ds2.indexOf(DAYMAP[t]) < 0) ds2.push(DAYMAP[t]); }); r.repeat = { days: ds2 }; }
    found = true;
  }
  if (!r.repeat && (m = cut(/\s(daily|every\s*day)\b/))) { r.repeat = { days: [0, 1, 2, 3, 4, 5, 6] }; found = true; }
  // time
  if ((m = cut(/\s(?:at\s+|@\s*)?(\d{1,2})(?::|\.)(\d{2})\s*(am|pm)?\b/))) { var h = +m[1], mi = +m[2]; if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0; if (h < 24 && mi < 60) { r.time = pad(h) + ':' + pad(mi); found = true; } }
  else if ((m = cut(/\s(?:at\s+|@\s*)?(\d{1,2})\s*(am|pm)\b/))) { var h2 = +m[1]; if (m[2] === 'pm' && h2 < 12) h2 += 12; if (m[2] === 'am' && h2 === 12) h2 = 0; r.time = pad(h2) + ':00'; found = true; }
  else if ((m = cut(/\s(noon|midday)\b/))) { r.time = '12:00'; found = true; }
  else if ((m = cut(/\sat\s+(\d{1,2})\b(?![\/\-])/))) { var h3 = +m[1]; if (h3 >= 1 && h3 <= 7) h3 += 12; if (h3 < 24) { r.time = pad(h3) + ':00'; found = true; } }
  if ((m = cut(/\s(tonight)\b/))) { r.date = ymd(base); if (!r.time) r.time = '19:00'; found = true; }
  // dates
  if (!r.date && (m = cut(/\s(today|tdy)\b/))) { r.date = ymd(base); found = true; }
  if (!r.date && (m = cut(/\s(tomorrow|tmrw|tmr|tomoz)\b/))) { r.date = ymd(addDays(base, 1)); found = true; }
  if (!r.date && (m = cut(/\sin\s+(\d+)\s+(day|days|week|weeks)\b/))) { r.date = ymd(addDays(base, +m[1] * (/^w/.test(m[2]) ? 7 : 1))); found = true; }
  if (!r.date && (m = cut(/\snext\s+week\b/))) { r.date = ymd(addDays(mondayOf(base), 7)); found = true; }
  if (!r.date && (m = cut(new RegExp('\\s(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + MN + '(?:\\s+(\\d{4}))?\\b')))) { r.date = mkDate(+m[1], MONMAP[m[2]], m[3], base); found = true; }
  if (!r.date && (m = cut(new RegExp('\\s(?:on\\s+)?' + MN + '\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b')))) { r.date = mkDate(+m[2], MONMAP[m[1]], m[3], base); found = true; }
  if (!r.date && (m = cut(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) { var yy = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : null; r.date = mkDate(+m[1], +m[2] - 1, yy, base); found = true; }
  if (!r.date && !r.repeat && (m = cut(new RegExp('\\s(?:on\\s+)?(next|this)?\\s*' + DN + '\\b')))) {
    var target = DAYMAP[m[2]], diff = (target - base.getDay() + 7) % 7; if (m[1] === 'next' && diff === 0) diff = 7; if (m[1] === 'next' && diff < 7 && false) diff += 7;
    r.date = ymd(addDays(base, diff)); found = true;
  }
  if (/\b(birthday|bday|anniversary)\b/.test(low) && r.date && !r.repeat) r.repeat = { yearly: true };
  if (!found) return null;
  if (!r.date && !r.repeat && r.time) r.date = ymd(base);
  var title = s.replace(/\s+(at|on|by|from|for|@)\s*$/i, ' ').replace(/^\s*(at|on)\s+/i, ' ').replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim().replace(/[,\-–:]+$/, '').trim();
  if (!title) title = 'Event';
  r.title = title.charAt(0).toUpperCase() + title.slice(1);
  return r;
}
function mkDate(day, mon, year, base) {
  var y = year ? +year : base.getFullYear(), d = new Date(y, mon, day);
  if (!year && d < base) d = new Date(y + 1, mon, day);
  return ymd(d);
}
window.__parseWhen = parseWhen;

function addFromText(text) {
  var p = parseWhen(text);
  if (!p) return null;
  var e = { id: uid(), title: p.title };
  if (p.time) e.time = p.time; if (p.dur) e.dur = p.dur;
  if (p.repeat) { e.repeat = p.repeat; if (p.repeat.yearly) e.date = p.date; else e.from = ymd(today()); }
  else e.date = p.date;
  var ev = EV(); ev = { list: ev.list.concat([e]) }; saveEV(ev);
  return e;
}
function describeEv(e) {
  var parts = [];
  if (e.repeat && e.repeat.days) parts.push(e.repeat.days.length === 7 ? 'Every day' : 'Every ' + e.repeat.days.map(function (d) { return DOW[d]; }).join(', '));
  else if (e.repeat && e.repeat.nth) parts.push((['', '1st', '2nd', '3rd', '4th', 'Last'][e.repeat.nth]) + ' ' + DOW[e.repeat.dow] + ' monthly');
  else if (e.repeat && e.repeat.yearly) parts.push('Every year · ' + fmtDate(e.date));
  else if (e.date) parts.push(fmtDate(e.date) + (e.end ? ' – ' + fmtDate(e.end) : ''));
  if (e.time) parts.push(fmtTime(e.time));
  if (e.dur) parts.push(e.dur + ' min');
  return parts.join(' · ');
}
function fmtDate(ds) { var d = parseYmd(ds); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }

/* brain dump */
function sortDump(text) {
  var pieces = text.split(/\n|;|\.\s+|\s+(?:and then|also)\s+/i).map(function (x) { return x.trim().replace(/^[-•*]\s*/, ''); }).filter(Boolean);
  var sched = 0, listed = 0, s = S(), todos = (s.todos || []).slice();
  pieces.forEach(function (p) {
    if (addFromText(p)) sched++;
    else { todos.unshift({ id: uid(), t: p.charAt(0).toUpperCase() + p.slice(1), done: false, created: Date.now() }); listed++; }
  });
  s = Object.assign({}, S(), { todos: todos }); saveS(s);
  return { sched: sched, listed: listed };
}

/* ---------- UI state ---------- */
var UI = { tab: 'today', weekOff: 0, note: null, yearView: null };
try { var savedTab = localStorage.getItem(LS + 'tab'); if (savedTab) UI.tab = savedTab; } catch (e) {}
function toast(msg) { document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }

/* ---------- render ---------- */
var TABS = [['today', 'Today', 'sun'], ['week', 'Week', 'cal'], ['year', '2027', 'target'], ['notes', 'Notes', 'note'], ['me', 'Me', 'me']];
function shell() {
  $('#app').innerHTML =
    '<header><div class="brand"><span class="mark">' + I.spark + '</span><span>Measure</span></div>' +
    '<nav class="tabs">' + TABS.map(function (t) { return '<button data-act="tab" data-v="' + t[0] + '">' + I[t[2]] + t[1] + '</button>'; }).join('') + '</nav>' +
    '<div class="clock" id="clock"></div></header><main id="main"></main>' +
    '<nav class="bottom">' + TABS.map(function (t) { return '<button data-act="tab" data-v="' + t[0] + '">' + I[t[2]] + t[1] + '</button>'; }).join('') + '</nav>';
  tickClock(); setInterval(tickClock, 20000);
}
function tickClock() {
  var el = $('#clock'); if (!el) return; var d = new Date();
  el.innerHTML = '<b><span id="sync" class="sync' + (syncState === 'busy' ? ' busy' : syncState === 'off' ? ' off' : '') + '"></span>' + fmtTime(pad(d.getHours()) + ':' + pad(d.getMinutes())) + '</b>' + DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()];
}
function render() {
  if (!S()) return;
  applyTheme(S().theme);
  document.querySelectorAll('[data-act=tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === UI.tab); });
  var html = ({ today: rToday, week: rWeek, year: rYear, notes: rNotes, me: rMe })[UI.tab]();
  var main = $('#main'), y = window.scrollY; main.innerHTML = html; window.scrollTo(0, y);
}

function ring(pct, size, stroke) {
  size = size || 118; stroke = stroke || 11; var r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return '<svg width="' + size + '" height="' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="' + stroke + '"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ac)" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - clamp(pct, 0, 1))) + '" style="transition:stroke-dashoffset .5s"/></svg>';
}
function greeting() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function weekBars(fn, max, label) {
  var t = today(), out = '<div class="bars">', lab = '<div class="bars-l">';
  for (var i = 6; i >= 0; i--) {
    var d = addDays(t, -i), v = fn(ymd(d)); var h = max ? clamp(v / max, 0, 1) * 100 : 0;
    out += '<div class="' + (v >= max ? 'on' : '') + (i === 0 ? ' today' : '') + '" style="height:' + Math.max(6, h) + '%" title="' + v + '"></div>';
    lab += '<span>' + DOW[d.getDay()].charAt(0) + '</span>';
  }
  return out + '</div>' + lab + '</div>';
}

function rToday() {
  var s = S(), t = today(), ds = ymd(t), dd = dayDoc(ds), tg = s.targets;
  var pct = dayScore(t), items = itemsFor(t), due = habitsDue(t);
  var upcomingBills = billsDue(addDays(t, 1), 3);
  var h = '<div class="grid">';
  // 1 hero
  h += '<section class="card s4 hero"><div class="row" style="align-items:flex-start;justify-content:space-between">' +
    '<div><div class="date">' + MON[t.getMonth()] + ' <span>' + t.getDate() + '</span></div><div class="mute" style="margin-top:8px">' + greeting() + ', ' + esc(s.name) + '.</div>' +
    (s.word ? '<div class="chip ac" style="margin-top:10px">2027 · ' + esc(s.word) + '</div>' : '') + '</div>' +
    '<div class="ringwrap">' + ring(pct) + '<div class="val"><div>' + Math.round(pct * 100) + '<small>TODAY</small></div></div></div></div>' +
    '<div class="quote">You can’t grow what you don’t measure.</div></section>';
  // 2 schedule
  h += '<section class="card s5"><div class="lbl">' + ic('cal') + 'Today’s plan<span class="r">' + items.filter(function (i) { return i.done; }).length + '/' + items.filter(function (i) { return i.kind !== 'bill'; }).length + ' done</span></div>';
  if (!items.length) h += '<div class="empty">Nothing booked. Add something below — “gym 6pm”, “call Dad 7:30pm”.</div>';
  items.forEach(function (it) {
    var cls = it.kind === 'bill' ? '' : (it.done ? 'done' : '');
    h += '<div class="item ' + cls + '">' +
      (it.kind === 'ev' ? '<button class="tick" data-act="evdone" data-id="' + it.id + '">' + I.check + '</button>' :
        it.kind === 'tr' ? '<span class="tick" title="Ticks itself when you log a session in your training app">' + I.check + '</span>' : '<span class="tick" style="border-style:dashed"></span>') +
      '<span class="when">' + (it.time ? fmtTime(it.time) : (it.kind === 'tr' ? 'GYM' : it.kind === 'bill' ? 'BILL' : 'ALL DAY')) + '</span>' +
      '<span class="t">' + esc(it.title) + '</span>' +
      (it.kind === 'tr' ? '<span class="tag g">training</span>' : it.kind === 'bill' ? '<span class="tag m">515</span>' : '') + '</div>';
  });
  if (upcomingBills.length) h += '<div class="small mute" style="margin-top:8px">Coming up: ' + upcomingBills.map(function (b) { return esc(b.name) + ' (' + fmtDate(b.date) + ')'; }).join(', ') + '</div>';
  h += '<form class="addrow" data-form="quickadd"><input name="q" placeholder="Type it like you’d say it: dentist tue 4pm" autocomplete="off"><button class="btn">Add</button></form></section>';
  // 3 brain dump
  var sr = window.SpeechRecognition || window.webkitSpeechRecognition;
  h += '<section class="card s3"><div class="lbl">' + ic('brain') + 'Clear your head</div>' +
    '<textarea id="dump" placeholder="Everything on your mind, one per line…\nemail Alessandro\ncall Mum sunday 6pm\nbook first race"></textarea>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-act="dump">Sort it</button>' +
    (sr ? '<button class="iconbtn" data-act="mic" id="micbtn" title="Speak">' + I.mic + '</button>' : '<span class="small dim">Tip: tap the mic on your keyboard to speak it.</span>') +
    '<span class="small dim" style="margin-left:auto">Times → today’s plan · rest → list</span></div></section>';
  // 4 to-do
  var todos = (s.todos || []).filter(function (x) { return !x.done || (x.doneAt && ymd(new Date(x.doneAt)) === ds); }), t515 = myTodos515();
  h += '<section class="card s4"><div class="lbl">' + ic('list') + 'To-do<span class="r">' + (todos.filter(function (x) { return !x.done; }).length + t515.length) + ' open</span></div>';
  if (!todos.length && !t515.length) h += '<div class="empty">All clear.</div>';
  todos.forEach(function (x) {
    h += '<div class="item ' + (x.done ? 'done' : '') + '"><button class="tick" data-act="todo" data-id="' + x.id + '">' + I.check + '</button><span class="t">' + esc(x.t) + '</span><button class="x" data-act="deltodo" data-id="' + x.id + '">' + I.x + '</button></div>';
  });
  t515.forEach(function (x) {
    h += '<div class="item"><button class="tick" data-act="todo515" data-path="' + esc(x.path) + '">' + I.check + '</button><span class="t">' + esc(x.data.text) + '</span><span class="tag m">515' + (x.data.who === 'Both' ? ' · both' : '') + '</span></div>';
  });
  h += '<form class="addrow" data-form="todo"><input name="q" placeholder="Add to the list" autocomplete="off"><button class="btn sm">' + I.plus + '</button></form></section>';
  // 10 habits
  h += '<section class="card s4"><div class="lbl">' + ic('flame') + 'Habits<span class="r">' + due.filter(function (x) { return habitDone(x, ds); }).length + '/' + due.length + ' today</span></div>';
  if (!s.habits.length) h += '<div class="empty">Add habits in Me.</div>';
  s.habits.forEach(function (hb) {
    var due1 = isDue(hb, t), done = habitDone(hb, ds), st = habitStreak(hb), dots = '';
    var m = mondayOf(t);
    for (var i = 0; i < 7; i++) { var d = addDays(m, i); var on = isDue(hb, d); dots += '<i class="' + (!on ? 'off' : habitDone(hb, ymd(d)) ? 'on' : '') + '"></i>'; }
    h += '<div class="hab ' + (done ? 'done' : '') + '" style="' + (due1 ? '' : 'opacity:.55') + '">' +
      (hb.auto === 'training' ? '<span class="tick" title="Ticks itself from your training app">' + I.check + '</span>' : '<button class="tick" data-act="habit" data-id="' + hb.id + '">' + I.check + '</button>') +
      '<span class="t" style="flex:1">' + esc(hb.name) + (hb.auto ? ' <span class="tag g">auto</span>' : '') + (due1 ? '' : ' <span class="small dim">· rest day</span>') + '</span><span class="dots">' + dots + '</span><span class="streak">' + st + '🔥</span></div>';
  });
  h += '</section>';
  // 9 check-in
  h += '<section class="card s4"><div class="lbl">' + ic('heart') + 'Check-in<span class="r">10 seconds</span></div>' +
    '<div class="small mute" style="margin-bottom:6px">Mood</div><div class="scale">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="' + (dd.mood === n ? 'on' : '') + '" data-act="mood" data-v="' + n + '">' + ['😞', '😕', '😐', '🙂', '😄'][n - 1] + '</button>'; }).join('') + '</div>' +
    '<div class="small mute" style="margin:12px 0 6px">Energy</div><div class="scale">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="' + (dd.energy === n ? 'on' : '') + '" data-act="energy" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    weekBars(function (x) { return dayDoc(x).mood || 0; }, 5) + '</section>';
  // 5 water
  var w = dd.water || 0;
  h += '<section class="card s3"><div class="lbl">' + ic('drop') + 'Water</div><div class="row" style="gap:16px"><div class="glass" data-act="water" data-v="1"><i style="height:' + clamp(w / tg.water, 0, 1) * 100 + '%"></i></div>' +
    '<div><div class="stat">' + w + '<small>/ ' + tg.water + ' glasses</small></div><div class="steps"><button data-act="water" data-v="-1">−</button><button data-act="water" data-v="1">+1 glass</button></div></div></div>' +
    weekBars(function (x) { return dayDoc(x).water || 0; }, tg.water) + '</section>';
  // 6 sleep
  var sl = dd.sleep || 0;
  h += '<section class="card s3"><div class="lbl">' + ic('moon') + 'Sleep<span class="r">last night</span></div><div class="stat">' + (sl || '–') + '<small>' + (sl ? 'hrs' : 'not logged') + '</small></div>' +
    '<div class="steps"><button data-act="sleep" data-v="-0.5">−½</button><button data-act="sleep" data-v="0.5">+½</button>' + [6, 7, 8].map(function (n) { return '<button data-act="sleepset" data-v="' + n + '">' + n + 'h</button>'; }).join('') + '</div>' +
    weekBars(function (x) { return dayDoc(x).sleep || 0; }, tg.sleep) + '</section>';
  // 7 move
  var mv = moveMins(ds), tr = trainingOn(ds), tp = trainingPlanFor(t), wk = weekSessions(t), per = EXT.goal && EXT.goal.perWeek || 3;
  h += '<section class="card s3"><div class="lbl">' + ic('run') + 'Move<span class="r">' + wk + '/' + per + ' sessions this week</span></div><div class="row" style="gap:14px"><div class="ringwrap" style="width:84px;height:84px">' + ring(mv / tg.move, 84, 9) + '<div class="val" style="font-size:20px">' + mv + '<small style="margin:0">MIN</small></div></div>' +
    '<div class="small" style="min-width:0">' + (tr.length ? '<div><span class="tag g">logged</span> ' + esc(tr.map(function (x) { return x.title; }).join(', ')) + '</div>' : '') +
    (tp ? '<div class="mute" style="margin-top:4px">Plan: ' + esc(tp.label) + '</div>' : '') + (!EXT.loaded ? '<div class="dim">Linking training app…</div>' : '') + '</div></div>' +
    '<div class="steps"><button data-act="move" data-v="10">+10 min walk</button><button data-act="move" data-v="30">+30</button><button data-act="move" data-v="-10">−10</button></div></section>';
  // 8 reading
  var rd = dd.read || 0;
  h += '<section class="card s3"><div class="lbl">' + ic('book') + 'Reading</div><div class="stat">' + rd + '<small>/ ' + tg.read + ' pages</small></div>' +
    '<div class="steps"><button data-act="read" data-v="5">+5</button><button data-act="read" data-v="10">+10</button><button data-act="read" data-v="-5">−5</button></div>' +
    weekBars(function (x) { return dayDoc(x).read || 0; }, tg.read) + '</section>';
  return h + '</div>';
}

function rWeek() {
  var base = addDays(mondayOf(today()), UI.weekOff * 7), end = addDays(base, 6), td = ymd(today());
  var title = MON[base.getMonth()] + ' ' + base.getDate() + ' – ' + (end.getMonth() !== base.getMonth() ? MON[end.getMonth()] + ' ' : '') + end.getDate();
  var h = '<div class="grid"><section class="card s12"><div class="weekhead"><div class="big">' + title + '</div>' +
    '<button class="iconbtn" data-act="wk" data-v="-1">' + I.left + '</button><button class="chip ' + (UI.weekOff === 0 ? 'ac' : '') + '" data-act="wk" data-v="0">This week</button><button class="iconbtn" data-act="wk" data-v="1">' + I.right + '</button>' +
    '<form class="addrow" data-form="weekadd" style="flex:1;min-width:260px;margin:0"><input name="q" placeholder="Type it like you’d say it: dentist tue 4pm" autocomplete="off"><button class="btn">Add</button></form></div>' +
    '<div class="ex">' + ['gym every mon wed fri 7am', 'team call thu 11am for 45 min', 'date night sat 7:30pm', 'Dad’s birthday 14 mar'].map(function (x) { return '<button data-act="example" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
    '<div class="wk" style="margin-top:12px">';
  for (var i = 0; i < 7; i++) {
    var d = addDays(base, i), ds = ymd(d), its = itemsFor(d), hd = habitsDue(d), hdone = hd.filter(function (x) { return habitDone(x, ds); }).length;
    h += '<div class="wday ' + (ds === td ? 'today' : '') + '"><h4><span>' + DOW[d.getDay()] + '</span><b>' + d.getDate() + '</b>' + (hd.length ? '<span class="dots">' + hd.map(function (x, j) { return '<i class="' + (j < hdone ? 'on' : '') + '"></i>'; }).join('') + '</span>' : '') + '</h4><div>';
    if (!its.length) h += '<div class="dim small">—</div>';
    its.forEach(function (it) {
      h += '<button class="ev ' + (it.kind === 'tr' ? 'tr' : it.kind === 'bill' ? 'bill' : '') + (it.done ? ' isdone' : '') + '" ' + (it.kind === 'ev' ? 'data-act="editev" data-id="' + it.id + '" data-d="' + ds + '"' : '') + '>' + esc(it.title) +
        '<small>' + (it.time ? fmtTime(it.time) + (it.dur ? ' · ' + it.dur + 'm' : '') : it.kind === 'tr' ? 'training app' : it.kind === 'bill' ? '515' : 'all day') + (it.rep ? ' · ↻' : '') + '</small></button>';
    });
    h += '</div></div>';
  }
  h += '</div></section></div>';
  return h;
}

function radar(vals) {
  var n = WHEEL.length, cx = 150, cy = 150, R = 105, pts = [], grid = '', axes = '', labels = '';
  for (var lv = 2; lv <= 10; lv += 2) { var g = []; for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; g.push((cx + Math.cos(a) * R * lv / 10).toFixed(1) + ',' + (cy + Math.sin(a) * R * lv / 10).toFixed(1)); } grid += '<polygon points="' + g.join(' ') + '" fill="none" stroke="var(--line)"/>'; }
  WHEEL.forEach(function (k, i) {
    var a = -Math.PI / 2 + i * 2 * Math.PI / n, v = vals[k] || 0;
    axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a) * R) + '" y2="' + (cy + Math.sin(a) * R) + '" stroke="var(--line)"/>';
    pts.push([cx + Math.cos(a) * R * v / 10, cy + Math.sin(a) * R * v / 10]);
    labels += '<text x="' + (cx + Math.cos(a) * (R + 22)) + '" y="' + (cy + Math.sin(a) * (R + 22) + 4) + '" text-anchor="middle" font-family="JetBrains Mono" font-size="10" letter-spacing="1.5" fill="var(--mute)">' + k.toUpperCase() + '</text>';
  });
  return '<svg viewBox="0 0 300 300" style="width:100%;max-width:330px;display:block;margin:0 auto">' + grid + axes +
    '<polygon points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="var(--acSoft)" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round"/>' +
    pts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="var(--bg)" stroke="var(--ac)" stroke-width="2"/>'; }).join('') + labels + '</svg>';
}

/* ---------- goal maths ---------- */
var GOAL_START = '2027-01-01';
function fmtVal(v, unit) { v = Math.round(v * 10) / 10; var n = Math.abs(v) >= 1000 ? v.toLocaleString('en-GB') : String(v); return unit === '£' ? '£' + n : unit ? n + unit : n; }
function inputDay(g, inp, ds) {
  var v = +((dayDoc(ds).gi || {})[inp.id] || 0);
  if (inp.link === 'training') v += trainingOn(ds).length;
  else if (inp.link && inp.link.indexOf('habit:') === 0) { var hb = (S().habits || []).filter(function (h) { return h.id === inp.link.slice(6); })[0]; if (hb && habitDone(hb, ds)) v += 1; }
  return v;
}
function inputWeek(g, inp, monday) { var t = 0; for (var i = 0; i < 7; i++) t += inputDay(g, inp, ymd(addDays(monday, i))); return t; }
function resultNow(g) { var r = g.result; if (!r) { return g.steps.filter(function (x) { return x.done; }).length; } var l = (r.log || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }); return l.length ? +l[l.length - 1].v : +(r.start || 0); }
function goalPace(g) {
  var r = g.result || { start: 0, target: g.steps.length || 1 }, st = parseYmd(g.from || GOAL_START), due = parseYmd(g.due || '2027-12-31'), t = today();
  var frac = clamp((t - st) / Math.max(1, due - st), 0, 1), expected = +r.start + (r.target - r.start) * frac, cur = resultNow(g);
  var prog = r.target === r.start ? 0 : clamp((cur - r.start) / (r.target - r.start), 0, 1);
  var status = frac <= 0 ? 'Starts ' + fmtDate(ymd(st)) : cur >= r.target ? 'Done' : (cur - r.start) >= (expected - r.start) * 0.9 ? 'On track' : 'Behind pace';
  var daysLeft = Math.max(0, Math.round((due - t) / 864e5));
  return { frac: frac, expected: expected, cur: cur, prog: prog, status: status, daysLeft: daysLeft, start: st, due: due };
}
function inputsHit(g) { var m = mondayOf(today()), ins = g.inputs || []; return { hit: ins.filter(function (x) { return inputWeek(g, x, m) >= x.target; }).length, total: ins.length }; }
function lineChart(points, opts) {
  // points: [{x:0..1, y:value}], opts: {min,max,pace:[[x,y],[x,y]], target}
  var W = Math.round(clamp((window.innerWidth > 1100 ? 700 : window.innerWidth) - 70, 280, 680)), H = 190, P = 26, mn = opts.min, mx = opts.max || 1;
  function X(x) { return P + x * (W - 2 * P); } function Y(y) { return H - P - (y - mn) / Math.max(1e-9, mx - mn) * (H - 2 * P); }
  var g = '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(opts.target) + '" y2="' + Y(opts.target) + '" stroke="var(--line)" stroke-dasharray="4 4"/>' +
    '<text x="' + (W - P) + '" y="' + (Y(opts.target) - 6) + '" text-anchor="end" font-size="12" fill="var(--mute)">target ' + esc(opts.targetLabel) + '</text>' +
    '<line x1="' + X(0) + '" y1="' + Y(opts.pace[0]) + '" x2="' + X(1) + '" y2="' + Y(opts.pace[1]) + '" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="2 5"/>' +
    '<line x1="' + X(opts.now) + '" x2="' + X(opts.now) + '" y1="' + P + '" y2="' + (H - P) + '" stroke="var(--line)"/>' +
    '<text x="' + X(opts.now) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="var(--mute)">today</text>';
  if (points.length) {
    g += '<polyline fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="' + points.map(function (p) { return X(p.x).toFixed(1) + ',' + Y(p.y).toFixed(1); }).join(' ') + '"/>';
    points.forEach(function (p) { g += '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="4.5" fill="var(--bg)" stroke="var(--ac)" stroke-width="2.5"/>'; });
  }
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Result over time against the pace line">' + g + '</svg>';
}
function weekBarsInput(g, inp) {
  var m = mondayOf(today()), out = '<div class="wkbars">';
  for (var i = 7; i >= 0; i--) {
    var mon = addDays(m, -7 * i), v = inputWeek(g, inp, mon), h = clamp(v / Math.max(inp.target, 1), 0, 1.25) / 1.25 * 100;
    out += '<div title="w/c ' + fmtDate(ymd(mon)) + ': ' + v + '"><i class="' + (v >= inp.target ? 'on' : '') + (i === 0 ? ' now' : '') + '" style="height:' + Math.max(4, h) + '%"></i><span>' + (i === 0 ? 'now' : mon.getDate() + '/' + (mon.getMonth() + 1)) + '</span></div>';
  }
  return out + '</div>';
}
function goalCard(g) {
  var p = goalPace(g), r = g.result, ih = inputsHit(g), done = g.steps.filter(function (x) { return x.done; }).length;
  var cls = p.status === 'Behind pace' ? 'bad' : p.status === 'On track' || p.status === 'Done' ? 'good' : '';
  return '<button class="goal goalbtn" data-act="opengoal" data-id="' + g.id + '"><div class="row"><h3>' + esc(g.title) + '</h3><span class="tag">' + esc(g.area || '') + '</span></div>' +
    (r ? '<div class="row" style="margin-top:8px;align-items:baseline"><span class="gnum">' + esc(fmtVal(p.cur, r.unit)) + '</span><span class="small mute">of ' + esc(fmtVal(r.target, r.unit)) + ' · ' + esc(r.label.toLowerCase()) + '</span><span class="pill ' + cls + '" style="margin-left:auto">' + esc(p.status) + '</span></div>' : '') +
    '<div class="pbar pace"><i style="width:' + p.prog * 100 + '%"></i><em style="left:' + p.frac * 100 + '%"></em></div>' +
    '<div class="small dim">' + (ih.total ? 'This week: ' + ih.hit + ' of ' + ih.total + ' inputs on target · ' : '') + done + '/' + g.steps.length + ' milestones · ' + p.daysLeft + ' days left</div></button>';
}
function rGoal(g) {
  var r = g.result || { label: 'Milestones', unit: '', start: 0, target: g.steps.length || 1, log: [] }, p = goalPace(g), m = mondayOf(today());
  var cls = p.status === 'Behind pace' ? 'bad' : p.status === 'On track' || p.status === 'Done' ? 'good' : '';
  var span = p.due - p.start, pts = (r.log || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (l) { return { x: clamp((parseYmd(l.d) - p.start) / span, 0, 1), y: +l.v }; });
  var mx = Math.max(r.target, r.start, p.cur) * 1.1 || 1;
  var h = '<div class="grid"><section class="card s12 gohead"><div class="row" style="flex-wrap:wrap;gap:12px"><button class="btn ghost sm" data-act="closegoal">' + I.left.replace('<svg', '<svg width="14" height="14"') + ' Goals</button><span class="tag">' + esc(g.area || '') + '</span><span class="small mute">by ' + esc(fmtDate(g.due || '2027-12-31')) + ' · ' + p.daysLeft + ' days left</span><button class="btn ghost sm" data-act="editgoal" data-id="' + g.id + '" style="margin-left:auto">Edit</button></div><h2 class="gtitle">' + esc(g.title) + '</h2></section>';
  // result
  h += '<section class="card s7"><div class="lbl">' + ic('target') + 'Result · ' + esc(r.label) + '<span class="r"><span class="pill ' + cls + '">' + esc(p.status) + '</span></span></div>' +
    '<div class="row" style="align-items:baseline;flex-wrap:wrap"><span class="big">' + esc(fmtVal(p.cur, r.unit)) + '</span><span class="mute">of ' + esc(fmtVal(r.target, r.unit)) + '</span>' + (p.frac > 0 ? '<span class="small dim" style="margin-left:auto">pace says ' + esc(fmtVal(p.expected, r.unit)) + ' by today</span>' : '') + '</div>' +
    '<div class="pbar pace" style="height:10px;margin:12px 0"><i style="width:' + p.prog * 100 + '%"></i><em style="left:' + p.frac * 100 + '%"></em></div>' +
    lineChart(pts, { min: Math.min(0, r.start), max: mx, target: r.target, targetLabel: fmtVal(r.target, r.unit), pace: [r.start, r.target], now: p.frac }) +
    (g.result ? '<form class="addrow" data-form="gresult" data-g="' + g.id + '"><input name="q" type="number" inputmode="decimal" step="any" placeholder="Update ' + esc(r.label.toLowerCase()) + (r.unit === '£' ? ' (£)' : '') + '"><button class="btn">Save</button></form><div class="small dim" style="margin-top:6px">' + (r.unit === '£' ? 'Log each month’s profit once you know it — the line shows your trend.' : 'Log the new total whenever it changes.') + '</div>' : '') + '</section>';
  // inputs
  h += '<section class="card s5"><div class="lbl">' + ic('flame') + 'Weekly inputs<span class="r">what you control</span></div>';
  if (!(g.inputs || []).length) h += '<div class="empty">No inputs yet — add one in Edit: the thing you do every week that moves this goal.</div>';
  (g.inputs || []).forEach(function (inp) {
    var v = inputWeek(g, inp, m), auto = inp.link === 'training' ? 'from your training app' : inp.link && inp.link.indexOf('habit:') === 0 ? 'from your habit ticks' : '';
    h += '<div class="ginput"><div class="row"><b style="flex:1">' + esc(inp.name) + '</b><span class="gnum sm">' + esc(fmtVal(v, inp.unit)) + '</span><span class="small mute">/ ' + esc(fmtVal(inp.target, inp.unit)) + '</span></div>' +
      '<div class="pbar"><i style="width:' + clamp(v / Math.max(inp.target, 1), 0, 1) * 100 + '%"></i></div>' + weekBarsInput(g, inp) +
      '<div class="row" style="margin-top:6px"><span class="small dim" style="flex:1">' + (auto ? 'Counts ' + auto + ' + anything you add' : 'This week, Mon–Sun') + '</span><div class="steps" style="margin:0">' +
      '<button data-act="ginput" data-g="' + g.id + '" data-i="' + inp.id + '" data-v="-1">−1</button><button data-act="ginput" data-g="' + g.id + '" data-i="' + inp.id + '" data-v="1">+1' + esc(inp.unit === 'h' ? 'h' : '') + '</button></div></div></div>';
  });
  h += '</section>';
  // milestones
  var done = g.steps.filter(function (x) { return x.done; }).length;
  h += '<section class="card s12"><div class="lbl">' + ic('check') + 'Milestones<span class="r">' + done + ' of ' + g.steps.length + '</span></div>';
  g.steps.forEach(function (st) { h += '<div class="item ' + (st.done ? 'done' : '') + '"><button class="tick" data-act="step" data-g="' + g.id + '" data-id="' + st.id + '">' + I.check + '</button><span class="t">' + esc(st.t) + '</span></div>'; });
  h += '<form class="addrow" data-form="step" data-g="' + g.id + '"><input name="q" placeholder="Add a milestone, e.g. Q2: first monthly retainer" autocomplete="off"><button class="btn sm">' + I.plus + '</button></form></section>';
  // log history
  var lg = (r.log || []).slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 6);
  if (lg.length) h += '<section class="card s12"><div class="lbl">' + ic('list') + 'Result history</div>' + lg.map(function (l) { return '<div class="item"><span class="when" style="min-width:110px">' + esc(fmtDate(l.d)) + '</span><span class="t">' + esc(fmtVal(+l.v, r.unit)) + '</span><button class="x" data-act="delresult" data-g="' + g.id + '" data-d="' + esc(l.d) + '">' + I.x + '</button></div>'; }).join('') + '</section>';
  return h + '</div>';
}

function rYear() {
  if (UI.goal) { var gg = (S().goals || []).filter(function (x) { return x.id === UI.goal; })[0]; if (gg) return rGoal(gg); UI.goal = null; }
  var s = S(), yr = UI.yearView || Math.max(2027, today().getFullYear());
  var h = '<div class="grid">';
  // word
  h += '<section class="card s7 wordcard"><div class="lbl">' + ic('target') + 'My word for ' + yr + '</div>' +
    '<div class="word" data-act="editword" style="cursor:pointer">' + (s.word ? esc(s.word) : '<span class="dim">Pick a word</span>') + '</div>' +
    '<div class="mute" style="margin-top:12px">' + (s.wordWhy ? esc(s.wordWhy) : 'One word to steer the year. Tap to set it.') + '</div>' +
    '<div class="quote">You can’t grow what you don’t measure.</div>' +
    '<div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn" data-act="copyreview">Copy my year for a coaching chat</button><span class="small dim">Word, wheel, goals and this week’s numbers — paste into a chat to plan.</span></div></section>';
  // goals
  h += '<section class="card s12"><div class="lbl">' + ic('target') + 'Goals for ' + yr + '<span class="r"><button class="chip" data-act="addgoal">' + I.plus.replace('<svg', '<svg width="12" height="12"') + ' Goal</button></span></div>';
  if (!s.goals.length) h += '<div class="empty">No goals yet.</div>';
  h += '<div class="goalgrid">' + s.goals.map(goalCard).join('') + '</div>';
  h += '</section>';
  // wheel
  var low = WHEEL.slice().sort(function (a, b) { return (s.wheel[a] || 0) - (s.wheel[b] || 0); })[0];
  var avg = WHEEL.reduce(function (t, k) { return t + (s.wheel[k] || 0); }, 0) / WHEEL.length;
  h += '<section class="card s5"><div class="lbl">' + ic('wheel') + 'Life wheel<span class="r">avg ' + avg.toFixed(1) + '</span></div>' + radar(s.wheel) +
    '<div class="small mute" style="text-align:center">Lowest right now: <b style="color:var(--ac)">' + low + '</b>. Start there.</div></section>';
  h += '<section class="card s12"><div class="lbl">' + ic('wheel') + 'Rate each area, 1 to 10<span class="r">tap a bar</span></div><div class="wheelrow">' +
    WHEEL.map(function (k) { var v = s.wheel[k] || 0; return '<div class="wr"><div class="top"><span>' + k + '</span><b>' + v + '</b></div><div class="segs">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button class="' + (n <= v ? 'on' : '') + '" data-act="wheel" data-k="' + k + '" data-v="' + n + '" aria-label="' + k + ' ' + n + '"></button>'; }).join('') + '</div></div>'; }).join('') + '</div></section>';
  // streaks
  h += '<section class="card s5"><div class="lbl">' + ic('flame') + 'Streaks<span class="r">days since I quit…</span></div>';
  if (!s.streaks.length) h += '<div class="empty">Quitting something? Sugar, late-night phone, takeaways… Add it and watch the days stack up.</div>';
  s.streaks.forEach(function (x) {
    var n = Math.max(0, Math.round((today() - parseYmd(x.since)) / 864e5));
    h += '<div class="streak-card"><div class="n">' + n + '</div><div style="flex:1"><b>' + esc(x.name) + '</b><div class="small dim">since ' + fmtDate(x.since) + (x.best ? ' · best ' + x.best : '') + '</div></div><button class="btn sm ghost" data-act="resetstreak" data-id="' + x.id + '">Reset</button><button class="x" data-act="delstreak" data-id="' + x.id + '">' + I.x + '</button></div>';
  });
  h += '<form class="addrow" data-form="streak"><input name="q" placeholder="e.g. No fizzy drinks" autocomplete="off"><button class="btn sm">' + I.plus + '</button></form></section>';
  // year in days
  var start = new Date(yr, 0, 1), days = '', td = today(), cnt = 0, full = 0;
  for (var k = 0; k < (start.getDay() + 6) % 7; k++) days += '<i style="visibility:hidden"></i>';
  for (var d = new Date(start); d.getFullYear() === yr; d = addDays(d, 1)) {
    var ds = ymd(d), fut = d > td, sc = (!fut && hasActivity(ds)) ? dayScore(d) : 0;
    if (!fut) { cnt++; if (sc >= .7) full++; }
    days += '<i class="' + (fut ? 'fut' : '') + (ds === ymd(td) ? ' today' : '') + '" title="' + fmtDate(ds) + (fut ? '' : ' · ' + Math.round(sc * 100) + '%') + '" style="' + (sc > 0 ? 'background:var(--ac);opacity:' + (0.18 + sc * 0.82).toFixed(2) : '') + '"></i>';
  }
  h += '<section class="card s12"><div class="lbl">' + ic('grid') + 'Your year in days<span class="r"><button class="chip ' + (yr === today().getFullYear() ? 'ac' : '') + '" data-act="yearview" data-v="' + today().getFullYear() + '">' + today().getFullYear() + '</button> <button class="chip ' + (yr === 2027 ? 'ac' : '') + '" data-act="yearview" data-v="2027">2027</button></span></div>' +
    '<div class="year">' + days + '</div><div class="small dim" style="margin-top:10px">' + (cnt ? full + ' strong days out of ' + cnt + ' so far. Fuller days glow brighter.' : 'Starts on 1 January. Every day you show up lights a square.') + '</div></section>';
  return h + '</div>';
}

function rNotes() {
  var s = S(), notes = (s.notes || []).slice().sort(function (a, b) { return b.updated - a.updated; });
  if (!UI.note || !notes.some(function (n) { return n.id === UI.note; })) UI.note = notes[0] && notes[0].id;
  var cur = notes.filter(function (n) { return n.id === UI.note; })[0];
  var h = '<div class="grid"><section class="card s12"><div class="notes"><div class="nlist"><button class="btn" data-act="newnote" style="margin-bottom:10px;width:auto">' + I.plus.replace('<svg', '<svg width="14" height="14"') + ' New note</button>' +
    notes.map(function (n) { return '<button class="' + (n.id === UI.note ? 'on' : '') + '" data-act="opennote" data-id="' + n.id + '"><b>' + esc(n.title || 'Untitled') + '</b><small>' + new Date(n.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · ' + esc((n.body || '').slice(0, 40)) + '</small></button>'; }).join('') + '</div>';
  h += '<div class="neditor">' + (cur ? '<div class="row"><input id="ntitle" value="' + esc(cur.title) + '" placeholder="Title"><button class="x" data-act="delnote" data-id="' + cur.id + '" title="Delete note">' + I.x + '</button></div><textarea id="nbody" placeholder="Write…">' + esc(cur.body) + '</textarea><div class="small dim">Saves as you type.</div>' : '<div class="empty">No notes.</div>') + '</div></div></section></div>';
  return h;
}

function rMe() {
  var s = S(), tg = s.targets;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  var h = '<div class="grid">';
  if (!standalone) h += '<section class="card s12" style="border-color:var(--ac)"><div class="lbl">' + ic('spark') + 'Put it on your devices</div><div class="small"><b>iPhone & iPad:</b> open this page in Safari → Share → <b>Add to Home Screen</b>. <b>Mac:</b> Safari → File → <b>Add to Dock</b>. Set a password in Account below first, then sign in once on each; everything syncs.</div></section>';
  h += '<section class="card s6"><div class="lbl">' + ic('grid') + 'Any colour you like</div><div class="themes">' +
    Object.keys(THEMES).map(function (k) { var t = THEMES[k]; return '<button class="' + (s.theme === k ? 'on' : '') + '" data-act="theme" data-v="' + k + '" style="background:' + t.card + ';color:' + t.text + '"><div class="sw"><i style="background:' + t.ac + '"></i><i style="background:' + t.ac2 + '"></i><i style="background:' + t.bg + ';border:1px solid ' + t.line + '"></i></div>' + t.n + '</button>'; }).join('') + '</div></section>';
  h += '<section class="card s6"><div class="lbl">' + ic('target') + 'Daily targets</div><form data-form="targets"><div class="two">' +
    '<div class="field"><label>Name</label><input name="name" value="' + esc(s.name) + '"></div>' +
    '<div class="field"><label>Water (glasses)</label><input name="water" type="number" min="1" max="20" value="' + tg.water + '"></div>' +
    '<div class="field"><label>Sleep (hours)</label><input name="sleep" type="number" step="0.5" min="4" max="12" value="' + tg.sleep + '"></div>' +
    '<div class="field"><label>Move (minutes)</label><input name="move" type="number" min="5" max="300" value="' + tg.move + '"></div>' +
    '<div class="field"><label>Reading (pages)</label><input name="read" type="number" min="1" max="200" value="' + tg.read + '"></div>' +
    '</div><button class="btn">Save targets</button></form></section>';
  // habits editor
  h += '<section class="card s6"><div class="lbl">' + ic('flame') + 'Habits<span class="r">pick the days each one counts</span></div>';
  s.habits.forEach(function (hb) {
    h += '<div class="hedit"><div class="row"><b style="flex:1">' + esc(hb.name) + '</b><button class="x" data-act="delhabit" data-id="' + hb.id + '">' + I.x + '</button></div>' +
      (hb.auto === 'training' ? '<div class="small dim">Follows your training app’s plan and ticks itself when you log a session.</div>' :
      '<div class="daypick">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<button class="' + (hb.days.indexOf(d) >= 0 ? 'on' : '') + '" data-act="habday" data-id="' + hb.id + '" data-v="' + d + '">' + DOW[d].charAt(0) + '</button>'; }).join('') + '</div>') + '</div>';
  });
  h += '<form class="addrow" data-form="habit"><input name="q" placeholder="New habit, e.g. Pray 15 min" autocomplete="off"><button class="btn sm">' + I.plus + '</button></form></section>';
  // events list
  var evs = EV().list;
  h += '<section class="card s6"><div class="lbl">' + ic('cal') + 'Repeating & upcoming<span class="r">' + evs.length + ' items</span></div>';
  evs.filter(function (e) { return e.repeat || (e.end || e.date) >= ymd(today()); }).sort(function (a, b) { return (a.repeat ? '0' : (a.date || '')) < (b.repeat ? '0' : (b.date || '')) ? -1 : 1; }).slice(0, 14).forEach(function (e) {
    h += '<div class="item"><span class="t"><b>' + esc(e.title) + '</b><div class="small dim">' + describeEv(e) + '</div></span><button class="x" data-act="editev" data-id="' + e.id + '">✎</button></div>';
  });
  h += '</section>';
  // connections
  var nTr = EXT.sessions.length, n515 = myTodos515().length;
  h += '<section class="card s6"><div class="lbl">' + ic('spark') + 'Linked apps</div>' +
    '<div class="item"><span class="t"><b>Training app</b><div class="small dim">' + (EXT.tErr ? 'Couldn’t reach it' : nTr + ' sessions · today’s plan, Move minutes and the Train habit come from here') + '</div></span><span class="tag ' + (EXT.tErr ? '' : 'g') + '">' + (EXT.tErr ? 'off' : 'on') + '</span></div>' +
    '<div class="item"><span class="t"><b>515</b><div class="small dim">' + (EXT.hErr ? 'Couldn’t reach it' : n515 + ' open to-dos for you · bills show on the day they’re due') + '</div></span><span class="tag ' + (EXT.hErr ? '' : 'g') + '">' + (EXT.hErr ? 'off' : 'on') + '</span></div>' +
    '<div class="small dim" style="margin-top:8px">Your sleep, water, mood and move logs sit in the same account, so the training app can use them too.</div></section>';
  h += '<section class="card s6"><div class="lbl">' + ic('me') + 'Account</div><div class="small mute">Signed in as ' + esc(USER && USER.email) + '</div>' +
    '<form data-form="password" style="margin-top:12px"><input type="email" name="u" value="' + esc(USER && USER.email) + '" autocomplete="username" style="display:none"><div class="field"><label>' + (pwSet() ? 'Change your password' : 'Set a password — so the Home Screen app and other devices can sign in') + '</label><input type="password" name="pw" autocomplete="new-password" minlength="8" placeholder="At least 8 characters"></div><button class="btn sm">Save password</button></form>' +
    '<div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="btn ghost" data-act="copyreview">Copy weekly review</button><button class="btn ghost" data-act="export">Download backup</button><button class="btn ghost" data-act="refresh">Sync now</button><button class="btn ghost" data-act="signout">Sign out</button></div></section>';
  return h + '</div>';
}

/* ---------- sheets ---------- */
function sheet(html, onSubmit) {
  var sc = document.createElement('div'); sc.className = 'scrim';
  sc.innerHTML = '<form class="sheet">' + html + '</form>';
  document.body.appendChild(sc);
  sc.addEventListener('click', function (e) { if (e.target === sc || e.target.closest('[data-close]')) sc.remove(); });
  sc.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var fd = new FormData(e.target), o = {}; fd.forEach(function (v, k) { o[k] = v; }); var sub = e.submitter && e.submitter.value; if (onSubmit(o, sub, sc) !== false) sc.remove(); });
  var f = sc.querySelector('input,textarea'); if (f && window.innerWidth > 760) f.focus();
  return sc;
}
function editEvent(id, onDate) {
  var ev = EV(), e = ev.list.filter(function (x) { return x.id === id; })[0]; if (!e) return;
  var days = e.repeat && e.repeat.days ? e.repeat.days : [];
  sheet('<h2>Edit</h2><div class="field"><label>Title</label><input name="title" value="' + esc(e.title) + '"></div>' +
    '<div class="two"><div class="field"><label>Date</label><input type="date" name="date" value="' + esc(e.date || '') + '"' + (e.repeat && !e.repeat.yearly ? ' disabled' : '') + '></div><div class="field"><label>Time</label><input type="time" name="time" value="' + esc(e.time || '') + '"></div></div>' +
    '<div class="field"><label>Minutes</label><input type="number" name="dur" value="' + esc(e.dur || '') + '"></div>' +
    '<div class="small dim" style="margin-bottom:12px">' + esc(describeEv(e)) + '</div>' +
    '<div class="row" style="flex-wrap:wrap"><button class="btn" value="save">Save</button>' + (e.repeat && onDate ? '<button class="btn ghost" value="skip">Skip just ' + fmtDate(onDate) + '</button>' : '') + '<button class="btn ghost" value="del" style="color:#e66">Delete' + (e.repeat ? ' all' : '') + '</button><button type="button" class="btn ghost" data-close>Cancel</button></div>',
    function (o, sub) {
      var list = EV().list.slice(), i = list.findIndex(function (x) { return x.id === id; }); if (i < 0) return;
      if (sub === 'del') list.splice(i, 1);
      else if (sub === 'skip') { var x = Object.assign({}, list[i]); x.skip = Object.assign({}, x.skip || {}); x.skip[onDate] = 1; list[i] = x; }
      else { var y = Object.assign({}, list[i], { title: o.title || list[i].title, time: o.time || '' }); if (o.date) y.date = o.date; y.dur = o.dur ? +o.dur : null; list[i] = y; }
      saveEV({ list: list }); render();
    });
}
function editGoal(id) {
  var s = S(), g = id ? s.goals.filter(function (x) { return x.id === id; })[0] : { title: '', area: 'Work', due: '2027-12-31', steps: [], result: { label: '', unit: '', start: 0, target: 0, log: [] }, inputs: [] };
  var r = g.result || { label: '', unit: '', start: 0, target: 0 };
  var insTxt = (g.inputs || []).map(function (x) { return x.name + ', ' + x.target + (x.unit ? ', ' + x.unit : ''); }).join('\n');
  sheet('<h2>' + (id ? 'Edit goal' : 'New goal') + '</h2><div class="field"><label>Goal — the result, with a number and a date</label><input name="title" value="' + esc(g.title) + '" required></div>' +
    '<div class="two"><div class="field"><label>Area</label><select name="area">' + WHEEL.map(function (k) { return '<option' + (k === g.area ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div><div class="field"><label>By</label><input type="date" name="due" value="' + esc(g.due || '') + '"></div></div>' +
    '<div class="field"><label>What you measure (result)</label><input name="rlabel" value="' + esc(r.label) + '" placeholder="e.g. Monthly profit"></div>' +
    '<div class="two"><div class="field"><label>Unit</label><select name="runit">' + [['', 'number'], ['£', '£'], ['h', 'hours'], ['%', '%'], ['kg', 'kg'], ['km', 'km']].map(function (u) { return '<option value="' + u[0] + '"' + (u[0] === (r.unit || '') ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></div><div class="field"><label>Target</label><input type="number" step="any" name="rtarget" value="' + esc(r.target || '') + '"></div></div>' +
    '<div class="field"><label>Starting point</label><input type="number" step="any" name="rstart" value="' + esc(r.start || 0) + '"></div>' +
    '<div class="field"><label>Weekly inputs — one per line: name, weekly target, unit (h optional)</label><textarea name="inputs" placeholder="Offers sent, 3\nBusiness building, 6, h">' + esc(insTxt) + '</textarea></div>' +
    '<div class="field"><label>Milestones (one per line)</label><textarea name="steps">' + esc(g.steps.map(function (x) { return x.t; }).join('\n')) + '</textarea></div>' +
    '<div class="row" style="flex-wrap:wrap"><button class="btn" value="save">Save</button>' + (id ? '<button class="btn ghost" value="del" style="color:#e66">Delete goal</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancel</button></div>',
    function (o, sub) {
      var s2 = Object.assign({}, S()), goals = s2.goals.slice();
      if (sub === 'del') { goals = goals.filter(function (x) { return x.id !== id; }); UI.goal = null; }
      else {
        var lines = (o.steps || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        var old = g.steps || [], steps = lines.map(function (t) { var ex = old.filter(function (x) { return x.t === t; })[0]; return ex || { id: uid(), t: t, done: false }; });
        var oldIn = g.inputs || [], inputs = (o.inputs || '').split('\n').map(function (l) { return l.split(',').map(function (x) { return x.trim(); }); }).filter(function (a) { return a[0]; }).map(function (a) {
          var ex = oldIn.filter(function (x) { return x.name.toLowerCase() === a[0].toLowerCase(); })[0];
          return Object.assign({}, ex || { id: uid() }, { name: a[0], target: +a[1] || 1, unit: a[2] === 'h' || a[2] === 'hours' ? 'h' : (a[2] || '') });
        });
        var res = o.rlabel ? Object.assign({}, g.result || { log: [] }, { label: o.rlabel, unit: o.runit || '', target: +o.rtarget || 0, start: +o.rstart || 0 }) : null;
        var ng = Object.assign({}, g, { id: id || uid(), title: o.title, area: o.area, due: o.due, steps: steps, inputs: inputs });
        if (res) ng.result = res; else delete ng.result;
        if (id) goals = goals.map(function (x) { return x.id === id ? ng : x; }); else goals.push(ng);
      }
      s2.goals = goals; saveS(s2); render();
    });
}
function editWord() {
  var s = S();
  sheet('<h2>Word for 2027</h2><div class="field"><label>One word</label><input name="word" value="' + esc(s.word) + '" maxlength="18" placeholder="e.g. BUILD"></div><div class="field"><label>What it means to you</label><input name="why" value="' + esc(s.wordWhy) + '" placeholder="e.g. Small things, done every day."></div><div class="row"><button class="btn">Save</button><button type="button" class="btn ghost" data-close>Cancel</button></div>',
    function (o) { saveS(Object.assign({}, S(), { word: o.word.trim(), wordWhy: o.why.trim() })); render(); });
}

function pwSet() { try { return !!localStorage.getItem(LS + 'pwset'); } catch (e) { return false; } }
function reviewText() {
  var s = S(), t = today(), m = mondayOf(t), L = [];
  L.push('My 2027 planner snapshot (' + fmtDate(ymd(t)) + ')');
  L.push('Word of the year: ' + (s.word || 'not set') + (s.wordWhy ? ' — ' + s.wordWhy : ''));
  L.push('Life wheel: ' + WHEEL.map(function (k) { return k + ' ' + (s.wheel[k] || 0); }).join(', '));
  L.push('Goals:'); s.goals.forEach(function (g) { var d = g.steps.filter(function (x) { return x.done; }).length, pc = goalPace(g); L.push('- ' + g.title + ' (' + d + '/' + g.steps.length + ' milestones' + (g.due ? ', by ' + g.due : '') + ')' + (g.result ? ' — ' + g.result.label + ': ' + fmtVal(pc.cur, g.result.unit) + ' of ' + fmtVal(g.result.target, g.result.unit) + ', ' + pc.status : '')); (g.inputs || []).forEach(function (x) { L.push('   input ' + x.name + ' this week: ' + inputWeek(g, x, mondayOf(today())) + ' / ' + x.target); }); g.steps.forEach(function (x) { L.push('   [' + (x.done ? 'x' : ' ') + '] ' + x.t); }); });
  L.push('This week so far:');
  for (var i = 0; i < 7; i++) {
    var d = addDays(m, i); if (d > t) break; var ds = ymd(d), dd = dayDoc(ds);
    L.push('- ' + fmtDate(ds) + ': score ' + Math.round(dayScore(d) * 100) + '%, water ' + (dd.water || 0) + ', sleep ' + (dd.sleep || '-') + 'h, move ' + moveMins(ds) + 'min, read ' + (dd.read || 0) + 'p, mood ' + (dd.mood || '-') + ', energy ' + (dd.energy || '-') + ', habits ' + habitsDue(d).filter(function (h) { return habitDone(h, ds); }).length + '/' + habitsDue(d).length);
  }
  L.push('Training sessions this week: ' + weekSessions(t) + '/' + (EXT.goal && EXT.goal.perWeek || 3));
  s.streaks.forEach(function (x) { L.push('Streak — ' + x.name + ': ' + Math.round((today() - parseYmd(x.since)) / 864e5) + ' days'); });
  L.push('', 'Be direct with me: what is working, what isn’t, and what should I change next week?');
  return L.join('\n');
}
function copy(text) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied — paste it into a chat'); }, function () { fallbackCopy(text); });
  else fallbackCopy(text);
}
function fallbackCopy(text) { sheet('<h2>Copy this</h2><textarea style="min-height:50vh">' + esc(text) + '</textarea><button type="button" class="btn" data-close>Done</button>', function () {}); }

/* ---------- actions ---------- */
var ACT = {
  tab: function (el) { UI.tab = el.dataset.v; try { localStorage.setItem(LS + 'tab', UI.tab); } catch (e) {} render(); window.scrollTo(0, 0); },
  evdone: function (el) { var id = el.dataset.id, ds = ymd(today()); patchDay(ds, function (d) { d.evDone = Object.assign({}, d.evDone); d.evDone[id] = !d.evDone[id]; }); render(); },
  todo: function (el) { var s = Object.assign({}, S()); s.todos = s.todos.map(function (x) { return x.id === el.dataset.id ? Object.assign({}, x, { done: !x.done, doneAt: !x.done ? Date.now() : null }) : x; }); saveS(s); render(); },
  deltodo: function (el) { var s = Object.assign({}, S()); s.todos = s.todos.filter(function (x) { return x.id !== el.dataset.id; }); saveS(s); render(); },
  todo515: function (el) { tickTodo515(el.dataset.path); },
  habit: function (el) { var ds = ymd(today()); patchDay(ds, function (d) { d.habits = Object.assign({}, d.habits); d.habits[el.dataset.id] = !d.habits[el.dataset.id]; }); render(); },
  mood: function (el) { patchDay(ymd(today()), function (d) { d.mood = +el.dataset.v; }); render(); },
  energy: function (el) { patchDay(ymd(today()), function (d) { d.energy = +el.dataset.v; }); render(); },
  water: function (el) { patchDay(ymd(today()), function (d) { d.water = clamp((d.water || 0) + +el.dataset.v, 0, 30); }); render(); },
  sleep: function (el) { patchDay(ymd(today()), function (d) { d.sleep = clamp((d.sleep || S().targets.sleep) + +el.dataset.v, 0, 14); }); render(); },
  sleepset: function (el) { patchDay(ymd(today()), function (d) { d.sleep = +el.dataset.v; }); render(); },
  move: function (el) { patchDay(ymd(today()), function (d) { d.move = Math.max(0, (d.move || 0) + +el.dataset.v); }); render(); },
  read: function (el) { patchDay(ymd(today()), function (d) { d.read = Math.max(0, (d.read || 0) + +el.dataset.v); }); render(); },
  dump: function () { var ta = $('#dump'); if (!ta || !ta.value.trim()) { toast('Write something first'); return; } var r = sortDump(ta.value); ta.value = ''; render(); toast(r.sched + ' scheduled · ' + r.listed + ' to the list'); },
  mic: function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    var rec = new SR(); rec.lang = 'en-GB'; rec.interimResults = false; rec.continuous = false;
    var b = $('#micbtn'); if (b) b.style.background = 'var(--ac)';
    rec.onresult = function (e) { var txt = Array.prototype.map.call(e.results, function (r) { return r[0].transcript; }).join(' '); var ta = $('#dump'); if (ta) ta.value = (ta.value ? ta.value + '\n' : '') + txt; };
    rec.onend = function () { if (b) b.style.background = ''; };
    rec.onerror = function () { toast('Mic not available — try the keyboard mic'); };
    rec.start();
  },
  wk: function (el) { var v = +el.dataset.v; UI.weekOff = v === 0 ? 0 : UI.weekOff + v; render(); },
  example: function (el) { var inp = document.querySelector('[data-form=weekadd] input'); if (inp) { inp.value = el.dataset.v; inp.focus(); } },
  editev: function (el) { editEvent(el.dataset.id, el.dataset.d); },
  editword: editWord,
  wheel: function (el) { var s = Object.assign({}, S()); s.wheel = Object.assign({}, s.wheel); s.wheel[el.dataset.k] = +el.dataset.v; saveS(s); render(); },
  addgoal: function () { editGoal(null); },
  opengoal: function (el) { UI.goal = el.dataset.id; render(); window.scrollTo(0, 0); },
  closegoal: function () { UI.goal = null; render(); },
  ginput: function (el) { var ds = ymd(today()), id = el.dataset.i, v = +el.dataset.v; patchDay(ds, function (d) { d.gi = Object.assign({}, d.gi); d.gi[id] = (+d.gi[id] || 0) + v; }); render(); },
  delresult: function (el) { var s = Object.assign({}, S()); s.goals = s.goals.map(function (g) { if (g.id !== el.dataset.g || !g.result) return g; return Object.assign({}, g, { result: Object.assign({}, g.result, { log: (g.result.log || []).filter(function (l) { return l.d !== el.dataset.d; }) }) }); }); saveS(s); render(); },
  editgoal: function (el) { editGoal(el.dataset.id); },
  step: function (el) { var s = Object.assign({}, S()); s.goals = s.goals.map(function (g) { if (g.id !== el.dataset.g) return g; return Object.assign({}, g, { steps: g.steps.map(function (x) { return x.id === el.dataset.id ? Object.assign({}, x, { done: !x.done }) : x; }) }); }); saveS(s); render(); },
  resetstreak: function (el) { if (!confirm('Reset this streak to day 0?')) return; var s = Object.assign({}, S()); s.streaks = s.streaks.map(function (x) { if (x.id !== el.dataset.id) return x; var n = Math.round((today() - parseYmd(x.since)) / 864e5); return Object.assign({}, x, { since: ymd(today()), best: Math.max(x.best || 0, n) }); }); saveS(s); render(); },
  delstreak: function (el) { if (!confirm('Remove this streak?')) return; var s = Object.assign({}, S()); s.streaks = s.streaks.filter(function (x) { return x.id !== el.dataset.id; }); saveS(s); render(); },
  yearview: function (el) { UI.yearView = +el.dataset.v; render(); },
  copyreview: function () { copy(reviewText()); },
  newnote: function () { var s = Object.assign({}, S()), n = { id: uid(), title: '', body: '', updated: Date.now() }; s.notes = [n].concat(s.notes || []); saveS(s); UI.note = n.id; render(); var t = $('#ntitle'); if (t) t.focus(); },
  opennote: function (el) { UI.note = el.dataset.id; render(); },
  delnote: function (el) { if (!confirm('Delete this note?')) return; var s = Object.assign({}, S()); s.notes = s.notes.filter(function (x) { return x.id !== el.dataset.id; }); saveS(s); UI.note = null; render(); },
  theme: function (el) { saveS(Object.assign({}, S(), { theme: el.dataset.v })); render(); },
  habday: function (el) { var s = Object.assign({}, S()), d = +el.dataset.v; s.habits = s.habits.map(function (h) { if (h.id !== el.dataset.id) return h; var days = h.days.indexOf(d) >= 0 ? h.days.filter(function (x) { return x !== d; }) : h.days.concat([d]); return Object.assign({}, h, { days: days }); }); saveS(s); render(); },
  delhabit: function (el) { if (!confirm('Remove this habit?')) return; var s = Object.assign({}, S()); s.habits = s.habits.filter(function (h) { return h.id !== el.dataset.id; }); saveS(s); render(); },
  export: function () { var blob = new Blob([JSON.stringify(DOCS, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'measure-backup-' + ymd(today()) + '.json'; a.click(); },
  refresh: function () { setSync('busy'); Promise.all([pull(), loadExt()]).then(function () { render(); toast('Up to date'); }); },
  signout: function () { if (!confirm('Sign out on this device?')) return; sb.auth.signOut().then(function () { localStorage.removeItem(LS + 'docs'); location.reload(); }); }
};
var FORMS = {
  quickadd: function (v) { var e = addFromText(v); if (!e) { var p = parseWhen(v + ' today'); e = addFromText(v + ' today'); } if (e) toast('Added · ' + describeEv(e)); render(); },
  weekadd: function (v) {
    var e = addFromText(v);
    if (!e) { toast('Add a day or time — e.g. “' + v + ' fri 3pm”'); return false; }
    if (e.date && !e.repeat) { var diff = Math.floor((mondayOf(parseYmd(e.date)) - mondayOf(today())) / (7 * 864e5)); UI.weekOff = diff; }
    toast('Added · ' + describeEv(e)); render();
  },
  todo: function (v) { var s = Object.assign({}, S()); s.todos = [{ id: uid(), t: v, done: false, created: Date.now() }].concat(s.todos || []); saveS(s); render(); },
  gresult: function (v, f) { var n = parseFloat(v); if (!isFinite(n)) { toast('Type a number'); return false; } var ds = ymd(today()), s = Object.assign({}, S()); s.goals = s.goals.map(function (g) { if (g.id !== f.dataset.g || !g.result) return g; var log = (g.result.log || []).filter(function (l) { return l.d !== ds; }).concat([{ d: ds, v: n }]); return Object.assign({}, g, { result: Object.assign({}, g.result, { log: log }) }); }); saveS(s); toast('Saved'); render(); },
  step: function (v, f) { var gid = f.dataset.g, s = Object.assign({}, S()); s.goals = s.goals.map(function (g) { return g.id === gid ? Object.assign({}, g, { steps: g.steps.concat([{ id: uid(), t: v, done: false }]) }) : g; }); saveS(s); render(); },
  streak: function (v) { var s = Object.assign({}, S()); s.streaks = (s.streaks || []).concat([{ id: uid(), name: v, since: ymd(today()) }]); saveS(s); render(); },
  habit: function (v) { var s = Object.assign({}, S()); s.habits = s.habits.concat([{ id: uid(), name: v, days: [0, 1, 2, 3, 4, 5, 6] }]); saveS(s); render(); }
};

document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]'); if (!el || el.closest('.scrim') && !el.closest('form.sheet')) return;
  if (ACT[el.dataset.act]) { e.preventDefault(); ACT[el.dataset.act](el, e); }
});
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.dataset || !f.dataset.form) return; e.preventDefault();
  if (f.dataset.form === 'password') {
    var pw = f.pw.value; if (pw.length < 8) { toast('Use at least 8 characters'); return; }
    sb.auth.updateUser({ password: pw }).then(function (r) {
      if (r.error) { toast(r.error.message); return; }
      try { localStorage.setItem(LS + 'pwset', '1'); } catch (e) {} f.pw.value = ''; toast('Password saved — use it to sign in anywhere'); render();
    }); return;
  }
  if (f.dataset.form === 'targets') {
    var fd = new FormData(f), s = Object.assign({}, S());
    s.name = (fd.get('name') || 'Manny').trim(); s.targets = { water: +fd.get('water') || 8, sleep: +fd.get('sleep') || 8, move: +fd.get('move') || 30, read: +fd.get('read') || 20 };
    saveS(s); render(); toast('Saved'); return;
  }
  var inp = f.querySelector('input[name=q]'), v = inp && inp.value.trim(); if (!v) return;
  if (FORMS[f.dataset.form](v, f) !== false && inp) inp.value = '';
});
var noteTimer;
document.addEventListener('input', function (e) {
  if (e.target.id !== 'ntitle' && e.target.id !== 'nbody') return;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(function () {
    var s = Object.assign({}, S()), t = $('#ntitle'), b = $('#nbody');
    s.notes = s.notes.map(function (n) { return n.id === UI.note ? Object.assign({}, n, { title: t ? t.value : n.title, body: b ? b.value : n.body, updated: Date.now() }) : n; });
    saveS(s);
  }, 500);
});

/* ---------- boot ---------- */
function loginScreen(msg) {
  applyTheme('ember');
  $('#app').innerHTML = '<div class="login"><div class="box"><span class="mark" style="width:44px;height:44px;border-radius:13px">' + I.spark + '</span><h1>Measure</h1><p class="mute">Your day, your week and your year — on every device.</p>' +
    '<form id="pf"><div class="field"><label>Email</label><input type="email" name="email" required autocomplete="username" placeholder="you@email.com"></div>' +
    '<div class="field"><label>Password</label><input type="password" name="password" required autocomplete="current-password"></div>' +
    '<button class="btn" style="width:100%;justify-content:center;padding:12px">Sign in</button></form>' +
    '<p class="small mute" id="lmsg">' + (msg || '') + '</p>' +
    '<div style="margin-top:22px;border-top:1px solid var(--line);padding-top:16px"><p class="small mute" style="margin-top:0"><b style="color:var(--text)">First time, or forgot your password?</b> Get a sign-in link by email. Open it, then set a password in <b>Me</b>.</p>' +
    '<button class="btn ghost" id="linkbtn" style="width:100%;justify-content:center">Email me a sign-in link</button></div></div></div>';
  $('#pf').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target; $('#lmsg').textContent = 'Signing in…';
    sb.auth.signInWithPassword({ email: f.email.value.trim().toLowerCase(), password: f.password.value }).then(function (r) {
      if (r.error) $('#lmsg').textContent = /invalid/i.test(r.error.message) ? 'Email or password not right. No password yet? Use the sign-in link below first.' : r.error.message;
    });
  });
  $('#linkbtn').addEventListener('click', function () {
    var em = $('#pf').email.value.trim().toLowerCase();
    if (!em) { $('#lmsg').textContent = 'Type your email above first.'; $('#pf').email.focus(); return; }
    $('#lmsg').textContent = 'Sending…';
    sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } }).then(function (r) {
      $('#lmsg').textContent = r.error ? r.error.message : 'Sent. Open the email from Supabase Auth on this device and tap Sign in (check spam if it isn’t there).';
    });
  });
}
var booted = false;
function start(session) {
  USER = session.user;
  if (booted) return; booted = true;
  loadLocal();
  try { var ex = localStorage.getItem(LS + 'ext'); if (ex) Object.assign(EXT, JSON.parse(ex), { loaded: false }); } catch (e) {}
  shell();
  if (S()) render(); else $('#main').innerHTML = '<div class="empty" style="padding:40px;text-align:center">Loading your planner…</div>';
  Promise.all([pull(), loadExt()]).then(function () {
    if (!S()) { put('state', seedState()); }
    if (!get('events')) put('events', seedEvents());
    render();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) Promise.all([pull(), loadExt()]).then(render); else push(); });
  window.addEventListener('online', function () { push(); pull().then(render); });
  var lastDay = ymd(today()); setInterval(function () { if (ymd(today()) !== lastDay) { lastDay = ymd(today()); render(); } }, 60000);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
sb.auth.getSession().then(function (r) { if (r.data.session) start(r.data.session); else loginScreen(); });
sb.auth.onAuthStateChange(function (ev, session) { if (session && !booted) start(session); });
})();
