import { CATS } from './config.js';
import { ART, svgWrap, baArt } from './art.js';
import { REMOTE, loadLocal, fetchRemote, saveSite, clearSite, defaults, normalise, newId, fileToDataUrl, fileToBlob } from './store.js';

const $ = function (s, r) { return (r || document).querySelector(s); };
const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
const catName = function (k) { return CATS[k] || ''; };
const ICON = {
  left: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  up: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg>',
  down: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>',
  knob: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>'
};

let state = normalise(null);   // what is on screen; only written to the browser after the first change
let filter = 'all';            // trade filter on the Projects screen
let pairSel = null;            // id of the before/after pair being edited
let timer = null, dirty = false, chain = Promise.resolve();
let backend = null;   // where content is kept: this browser, or Supabase
let remote = null;    // the Supabase helpers (src/admin-remote.js), only when Supabase is switched on
const errText = function (e) { return backend && backend.remote ? remote.friendly(e) : ((e && e.message) || String(e)); };

/* ---------------- saving ---------------- */
const statusEl = $('#status');
function say(msg, bad) { statusEl.textContent = msg; statusEl.classList.toggle('err', !!bad); }
function writeNow() {   // saves run one after another, so an older save can never land after a newer one
  clearTimeout(timer); dirty = false;
  chain = chain.then(function () { return backend.save(state); })
    .then(function () { say(backend.remote ? 'All changes saved. Visitors can see them now.' : 'All changes saved on this device.'); },
      function (e) { dirty = true; say(backend.remote ? errText(e) : 'Could not save. Your browser may be blocking storage, or it is full.', true); });
  return chain;
}
function persist(now) {
  dirty = true; clearTimeout(timer);
  if (now) return writeNow();
  say('Saving…'); timer = setTimeout(writeNow, 300);
}
function flush() { if (dirty) writeNow(); }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });

/* ---------------- screens ---------------- */
const VIEWS = ['projects', 'before-after', 'reviews', 'details'];
function route() {
  const h = (location.hash || '#projects').slice(1), v = VIEWS.indexOf(h) > -1 ? h : 'projects';
  document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== v; });
  document.querySelectorAll('[data-nav]').forEach(function (a) {
    if (a.dataset.nav === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------------- projects ---------------- */
function media(p) {
  return p.img ? '<img src="' + esc(p.img) + '" alt="">' : svgWrap((ART[p.cat] || ART.stone)(true));
}
function renderFilters() {
  $('#p-filters').innerHTML = ['all'].concat(Object.keys(CATS)).map(function (k) {
    return '<button type="button" class="chip" data-key="' + k + '" aria-pressed="' + (k === filter) + '">' + (k === 'all' ? 'All work' : esc(CATS[k])) + '</button>';
  }).join('');
}
function matching() {
  const out = [];
  state.projects.forEach(function (p, i) { if (filter === 'all' || p.cat === filter) out.push(i); });
  return out;
}
function renderProjects() {
  const idxs = matching(), total = state.projects.length;
  $('#p-count').textContent = total + (total === 1 ? ' project. ' : ' projects. ') + 'Use the arrows to change the order on your site.';
  $('#p-cards').innerHTML = idxs.length ? idxs.map(function (i, pos) {
    const p = state.projects[i], on = p.show !== false;
    return '<article class="card" data-id="' + p.id + '">'
      + '<div class="card-media chamfer">' + media(p) + (p.img ? '' : '<span class="card-tag">No photo yet</span>') + '</div>'
      + '<div class="card-body"><h2 class="card-title">' + esc(p.title) + '</h2><p class="card-cat">' + esc(catName(p.cat)) + '</p></div>'
      + '<div class="card-row">'
      + '<button type="button" class="switch" role="switch" aria-checked="' + on + '" data-act="toggle" aria-label="Show ' + esc(p.title) + ' on your site"><span class="sw" aria-hidden="true"></span><span>' + (on ? 'On site' : 'Hidden') + '</span></button>'
      + '<span class="mv"><button type="button" class="icon-btn" data-act="left" aria-label="Move ' + esc(p.title) + ' earlier"' + (pos === 0 ? ' disabled' : '') + '>' + ICON.left + '</button>'
      + '<button type="button" class="icon-btn" data-act="right" aria-label="Move ' + esc(p.title) + ' later"' + (pos === idxs.length - 1 ? ' disabled' : '') + '>' + ICON.right + '</button></span>'
      + '<button type="button" class="btn btn-line" data-act="edit">Edit</button>'
      + '</div></article>';
  }).join('') : '<p class="empty">No projects here yet. Choose Add project, or drop photos below.</p>';
}
$('#p-filters').addEventListener('click', function (e) {
  const b = e.target.closest('.chip'); if (!b) return;
  filter = b.dataset.key; renderFilters(); renderProjects();
});
$('#p-cards').addEventListener('click', function (e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.card').dataset.id, i = state.projects.findIndex(function (p) { return p.id === id; });
  if (i < 0) return;
  const act = b.dataset.act;
  if (act === 'edit') { openProject(id); return; }
  if (act === 'toggle') { state.projects[i].show = state.projects[i].show === false; }
  if (act === 'left' || act === 'right') {
    const idxs = matching(), pos = idxs.indexOf(i), j = idxs[pos + (act === 'left' ? -1 : 1)];
    if (j == null) return;
    const t = state.projects[i]; state.projects[i] = state.projects[j]; state.projects[j] = t;
  }
  persist(); renderProjects();
  if (act === 'left' || act === 'right') {   // keep the keyboard focus on the same button
    const again = $('#p-cards [data-id="' + id + '"] [data-act="' + act + '"]');
    if (again && !again.disabled) again.focus(); else { const other = $('#p-cards [data-id="' + id + '"] [data-act="edit"]'); if (other) other.focus(); }
  }
});

/* project dialog */
const dlg = $('#pdlg'), pform = $('#pform');
let draft = null, editingId = null;
function renderDraftPhoto() {
  $('#pd-photo').innerHTML = media(draft) + (draft.img ? '' : '<span class="card-tag">No photo yet</span>');
  $('#pd-remove').hidden = !draft.img;
  $('#pd-pick').textContent = draft.img ? 'Replace photo' : 'Choose photo';
}
function setSwitch(btn, on) { btn.setAttribute('aria-checked', String(on)); }
function openProject(id) {
  editingId = id;
  const p = id ? state.projects.find(function (x) { return x.id === id; }) : null;
  draft = p ? Object.assign({}, p) : { id: newId(), title: '', cat: filter !== 'all' ? filter : 'stone', img: '', show: true };
  $('#pdlg-title').textContent = p ? 'Edit project' : 'New project';
  $('#pd-delete').hidden = !p;
  $('#pd-title').value = draft.title;
  $('#pd-cat').value = draft.cat;
  setSwitch($('#pd-show'), draft.show !== false);
  renderDraftPhoto();
  dlg.showModal();
  $('#pd-title').focus();
}
$('#pd-cat').innerHTML = Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + esc(CATS[k]) + '</option>'; }).join('');
$('#pd-cat').addEventListener('change', function () { draft.cat = this.value; if (!draft.img) renderDraftPhoto(); });
$('#pd-show').addEventListener('click', function () { draft.show = draft.show === false; setSwitch(this, draft.show !== false); });
$('#pd-pick').addEventListener('click', function () { $('#pd-file').click(); });
$('#pd-remove').addEventListener('click', function () { draft.img = ''; renderDraftPhoto(); });
$('#pd-file').addEventListener('change', function () {
  const f = this.files[0]; this.value = ''; if (!f) return;
  const pick = $('#pd-pick'); pick.disabled = true; pick.textContent = 'Uploading…';
  backend.upload(f).then(function (url) { draft.img = url; }, function (err) { alert(errText(err)); })
    .then(function () { pick.disabled = false; renderDraftPhoto(); });
});
$('#pd-cancel').addEventListener('click', function () { dlg.close(); });
$('#pd-delete').addEventListener('click', function () {
  if (!confirm('Delete this project? This cannot be undone.')) return;
  state.projects = state.projects.filter(function (p) { return p.id !== editingId; });
  persist(true); renderProjects(); dlg.close();
});
pform.addEventListener('submit', function (e) {
  e.preventDefault();
  draft.title = $('#pd-title').value.trim();
  if (!draft.title) { $('#pd-title').focus(); return; }
  const i = state.projects.findIndex(function (p) { return p.id === draft.id; });
  if (i > -1) state.projects[i] = draft; else state.projects.push(draft);
  persist(true); renderProjects(); dlg.close();
});

/* add by dropping or choosing photos */
function prettify(name) {
  const t = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'New project';
  return t.charAt(0).toUpperCase() + t.slice(1);
}
async function addFiles(files) {
  const list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); });
  if (!list.length) { say('Those files are not photos. Use JPG or PNG.', true); return; }
  let added = 0, lastId = null;
  if (backend.remote) say('Uploading ' + list.length + (list.length === 1 ? ' photo…' : ' photos…'));
  for (const f of list) {
    try {
      const url = await backend.upload(f);
      lastId = newId();
      state.projects.push({ id: lastId, title: prettify(f.name), cat: filter !== 'all' ? filter : 'stone', img: url, show: true });
      added++;
    } catch (err) { say(errText(err), true); }
  }
  if (!added) return;
  await persist(true); renderProjects();
  if (added === 1) openProject(lastId);
  else say('Added ' + added + ' projects. Choose Edit on each one to set its name and trade.');
}
const drop = $('#p-drop'), pfiles = $('#p-files');
$('#p-choose').addEventListener('click', function () { pfiles.click(); });
pfiles.addEventListener('change', function () { const fs = Array.prototype.slice.call(this.files); this.value = ''; addFiles(fs); });
['dragenter', 'dragover'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });
$('#add-project').addEventListener('click', function () { openProject(null); });

/* ---------------- before and after ---------------- */
function pairById(id) { return state.pairs.find(function (p) { return p.id === id; }); }
function renderPairList() {
  const n = state.pairs.length;
  $('#pair-count').textContent = n + (n === 1 ? ' pair' : ' pairs');
  $('#pair-list').innerHTML = state.pairs.map(function (p) {
    const thumb = p.after ? '<img src="' + esc(p.after) + '" alt="">' : svgWrap(baArt(p.cat, 'after'));
    return '<li><button type="button" class="pair-item" data-id="' + p.id + '"' + (p.id === pairSel ? ' aria-current="true"' : '') + '>'
      + '<span class="pair-thumb">' + thumb + '</span>'
      + '<span class="pair-text"><span class="pair-title">' + esc(p.title || 'Untitled') + '</span><span class="pair-cat">' + esc(catName(p.cat)) + (p.show === false ? ' · Hidden' : '') + '</span></span></button></li>';
  }).join('');
}
function slot(p, which) {
  const has = !!p[which], label = which === 'before' ? 'Before photo' : 'After photo';
  return '<div class="slot"><h3>' + label + '</h3>'
    + '<div class="slot-box"><span class="slot-thumb">' + (has ? '<img src="' + esc(p[which]) + '" alt="">' : svgWrap(baArt(p.cat, which))) + '</span>'
    + '<span class="slot-text"><strong>' + (has ? 'Photo added' : 'No photo yet') + '</strong><span>' + (has ? 'Shown on your site' : 'A drawing is shown for now') + '</span></span></div>'
    + '<div class="row"><button type="button" class="btn btn-line" data-act="pick" data-slot="' + which + '">' + (has ? 'Replace photo' : 'Choose photo') + '</button>'
    + (has ? '<button type="button" class="btn btn-quiet" data-act="clear" data-slot="' + which + '">Remove</button>' : '')
    + '<input type="file" accept="image/*" hidden data-file="' + which + '"></div></div>';
}
function renderEditor(focusTitle) {
  const ed = $('#pair-editor'), p = pairById(pairSel);
  if (!p) { ed.innerHTML = '<p class="empty">No before and after pairs yet. Choose New pair to add one.</p>'; return; }
  const both = !!(p.before && p.after);
  const layer = function (which) { return both ? '<img src="' + esc(p[which]) + '" alt="" draggable="false">' : svgWrap(baArt(p.cat, which)); };
  const idx = state.pairs.indexOf(p), on = p.show !== false;
  ed.innerHTML = '<div class="panel">'
    + '<div class="prev-head"><h2>What visitors will see</h2><p class="sub">Try it: drag the handle.' + (both ? '' : ' Add both photos to replace the drawing.') + '</p></div>'
    + '<div class="ba chamfer" id="pe-ba"><div class="ba-layer">' + layer('before') + '</div><div class="ba-layer ba-after">' + layer('after') + '</div>'
    + '<span class="ba-tag ba-tag-b">Before</span><span class="ba-tag ba-tag-a">After</span>'
    + '<span class="ba-handle" aria-hidden="true"><span class="ba-knob">' + ICON.knob + '</span></span>'
    + '<input class="ba-range" type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div>'
    + '<div class="grid2">' + slot(p, 'before') + slot(p, 'after') + '</div>'
    + '<p class="tip">Tip: take both photos from the same spot and angle. The slider looks best when the two photos line up.</p>'
    + '<div class="grid2"><div class="field"><label for="pe-title">Title</label><input id="pe-title" type="text" maxlength="80" value="' + esc(p.title) + '"></div>'
    + '<div class="field"><label for="pe-cat">Trade</label><select id="pe-cat">' + Object.keys(CATS).map(function (k) { return '<option value="' + k + '"' + (k === p.cat ? ' selected' : '') + '>' + esc(CATS[k]) + '</option>'; }).join('') + '</select></div></div>'
    + '<button type="button" class="switch-row" role="switch" aria-checked="' + on + '" data-act="show"><span>Show on my website</span><span class="sw" aria-hidden="true"></span></button>'
    + '<div class="dlg-foot"><button type="button" class="btn btn-quiet danger" data-act="delete">Delete this pair</button><span class="spacer"></span>'
    + '<button type="button" class="icon-btn" data-act="up" aria-label="Move this pair earlier"' + (idx === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>'
    + '<button type="button" class="icon-btn" data-act="down" aria-label="Move this pair later"' + (idx === state.pairs.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button></div>'
    + '</div>';
  const box = $('#pe-ba'), range = $('.ba-range', box);
  range.addEventListener('input', function () { box.style.setProperty('--pos', range.value + '%'); });
  if (focusTitle) { const t = $('#pe-title'); t.focus(); t.select(); }
}
function renderPairs(focusTitle) { renderPairList(); renderEditor(focusTitle); }
$('#pair-list').addEventListener('click', function (e) {
  const b = e.target.closest('.pair-item'); if (!b) return;
  pairSel = b.dataset.id; renderPairs();
});
$('#add-pair').addEventListener('click', function () {
  const p = { id: newId(), title: 'New before and after', cat: 'stone', before: '', after: '', show: true };
  state.pairs.push(p); pairSel = p.id; persist(true); renderPairs(true);
});
const editor = $('#pair-editor');
editor.addEventListener('click', function (e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const p = pairById(pairSel); if (!p) return;
  const act = b.dataset.act;
  if (act === 'pick') { $('[data-file="' + b.dataset.slot + '"]', editor).click(); return; }
  if (act === 'clear') { p[b.dataset.slot] = ''; persist(true); renderPairs(); return; }
  if (act === 'show') { p.show = p.show === false; persist(); renderPairs(); return; }
  if (act === 'delete') {
    if (!confirm('Delete this before and after pair? This cannot be undone.')) return;
    const i = state.pairs.indexOf(p); state.pairs.splice(i, 1);
    pairSel = state.pairs.length ? state.pairs[Math.min(i, state.pairs.length - 1)].id : null;
    persist(true); renderPairs(); return;
  }
  if (act === 'up' || act === 'down') {
    const i = state.pairs.indexOf(p), j = i + (act === 'up' ? -1 : 1);
    if (j < 0 || j >= state.pairs.length) return;
    state.pairs.splice(i, 1); state.pairs.splice(j, 0, p);
    persist(); renderPairs();
    const again = $('[data-act="' + act + '"]', editor); if (again && !again.disabled) again.focus();
  }
});
editor.addEventListener('change', function (e) {
  const p = pairById(pairSel); if (!p) return;
  if (e.target.id === 'pe-cat') { p.cat = e.target.value; persist(); renderPairs(); return; }
  const which = e.target.dataset && e.target.dataset.file;
  if (which) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    say('Uploading photo…');
    backend.upload(f).then(function (url) { p[which] = url; persist(true); renderPairs(); }, function (err) { say(errText(err), true); alert(errText(err)); });
  }
});
editor.addEventListener('input', function (e) {
  if (e.target.id !== 'pe-title') return;
  const p = pairById(pairSel); if (!p) return;
  p.title = e.target.value; persist(); renderPairList();
});

/* ---------------- reviews ---------------- */
function starsText(n) { n = Number(n) || 0; return n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''; }
function renderReviews() {
  const list = state.reviews, total = list.length;
  $('#r-count').textContent = total ? total + (total === 1 ? ' review. ' : ' reviews. ') + 'Use the arrows to change the order on your site.' : '';
  $('#r-cards').innerHTML = total ? list.map(function (r, i) {
    const on = r.show !== false, meta = [r.place, catName(r.cat)].filter(Boolean).join(' · '), n = Number(r.stars) || 0;
    return '<article class="card rcard" data-id="' + r.id + '">'
      + (n ? '<p class="rc-stars" role="img" aria-label="' + n + ' out of 5 stars">' + starsText(n) + '</p>' : '')
      + '<p class="rc-text">' + esc(r.text) + '</p>'
      + '<div class="card-body"><h2 class="card-title">' + esc(r.name || 'Client') + '</h2>' + (meta ? '<p class="card-cat">' + esc(meta) + '</p>' : '') + '</div>'
      + '<div class="card-row">'
      + '<button type="button" class="switch" role="switch" aria-checked="' + on + '" data-act="toggle" aria-label="Show the review by ' + esc(r.name) + ' on your site"><span class="sw" aria-hidden="true"></span><span>' + (on ? 'On site' : 'Hidden') + '</span></button>'
      + '<span class="mv"><button type="button" class="icon-btn" data-act="left" aria-label="Move the review by ' + esc(r.name) + ' earlier"' + (i === 0 ? ' disabled' : '') + '>' + ICON.left + '</button>'
      + '<button type="button" class="icon-btn" data-act="right" aria-label="Move the review by ' + esc(r.name) + ' later"' + (i === total - 1 ? ' disabled' : '') + '>' + ICON.right + '</button></span>'
      + '<button type="button" class="btn btn-line" data-act="edit">Edit</button>'
      + '</div></article>';
  }).join('') : '<p class="empty">No reviews yet. When a client gives you a review, choose Add review and type it in. Until then the section stays hidden on your website.</p>';
}
$('#r-cards').addEventListener('click', function (e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.card').dataset.id, i = state.reviews.findIndex(function (r) { return r.id === id; });
  if (i < 0) return;
  const act = b.dataset.act;
  if (act === 'edit') { openReview(id); return; }
  if (act === 'toggle') state.reviews[i].show = state.reviews[i].show === false;
  if (act === 'left' || act === 'right') {
    const k = i + (act === 'left' ? -1 : 1);
    if (k < 0 || k >= state.reviews.length) return;
    const t = state.reviews[i]; state.reviews[i] = state.reviews[k]; state.reviews[k] = t;
  }
  persist(); renderReviews();
  if (act === 'left' || act === 'right') {
    const again = $('#r-cards [data-id="' + id + '"] [data-act="' + act + '"]');
    if (again && !again.disabled) again.focus(); else { const o = $('#r-cards [data-id="' + id + '"] [data-act="edit"]'); if (o) o.focus(); }
  }
});

const rdlg = $('#rdlg'), rform = $('#rform');
let rdraft = null, rEditing = null;
$('#rd-cat').innerHTML = '<option value="">Not specified</option>' + Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + esc(CATS[k]) + '</option>'; }).join('');
function updateCount() { $('#rd-count').textContent = $('#rd-text').value.length + ' of 600 characters'; }
$('#rd-text').addEventListener('input', updateCount);
$('#rd-show').addEventListener('click', function () { rdraft.show = rdraft.show === false; setSwitch(this, rdraft.show !== false); });
function openReview(id) {
  rEditing = id;
  const r = id ? state.reviews.find(function (x) { return x.id === id; }) : null;
  rdraft = r ? Object.assign({}, r) : { id: newId(), name: '', place: '', cat: '', stars: 5, text: '', show: true };
  $('#rdlg-title').textContent = r ? 'Edit review' : 'New review';
  $('#rd-delete').hidden = !r;
  $('#rd-text').value = rdraft.text; $('#rd-name').value = rdraft.name; $('#rd-place').value = rdraft.place || '';
  $('#rd-cat').value = rdraft.cat || ''; $('#rd-stars').value = String(rdraft.stars == null ? 5 : rdraft.stars);
  setSwitch($('#rd-show'), rdraft.show !== false); updateCount();
  rdlg.showModal(); $('#rd-text').focus();
}
$('#add-review').addEventListener('click', function () { openReview(null); });
$('#rd-cancel').addEventListener('click', function () { rdlg.close(); });
$('#rd-delete').addEventListener('click', function () {
  if (!confirm('Delete this review? This cannot be undone.')) return;
  state.reviews = state.reviews.filter(function (r) { return r.id !== rEditing; });
  persist(true); renderReviews(); rdlg.close();
});
rform.addEventListener('submit', function (e) {
  e.preventDefault();
  rdraft.text = $('#rd-text').value.trim(); rdraft.name = $('#rd-name').value.trim();
  if (!rdraft.text) { $('#rd-text').focus(); return; }
  if (!rdraft.name) { $('#rd-name').focus(); return; }
  rdraft.place = $('#rd-place').value.trim(); rdraft.cat = $('#rd-cat').value; rdraft.stars = Number($('#rd-stars').value);
  const i = state.reviews.findIndex(function (r) { return r.id === rdraft.id; });
  if (i > -1) state.reviews[i] = rdraft; else state.reviews.push(rdraft);
  persist(true); renderReviews(); rdlg.close();
});

/* ---------------- site details ---------------- */
const FIELDS = { phone1: '#d-phone1', phone2: '#d-phone2', whatsapp: '#d-wa', location: '#d-loc' };
function renderDetails() { Object.keys(FIELDS).forEach(function (k) { $(FIELDS[k]).value = state.details[k] || ''; }); }
Object.keys(FIELDS).forEach(function (k) {
  $(FIELDS[k]).addEventListener('input', function () { state.details[k] = this.value; persist(); });
});

/* ---------------- backup and reset ---------------- */
function downloadBackup() {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const a = document.createElement('a'), d = new Date().toISOString().slice(0, 10);
  a.href = URL.createObjectURL(blob); a.download = 'west-site-backup-' + d + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  say('Backup downloaded.');
}
$('#backup').addEventListener('click', downloadBackup);
$('#note-backup').addEventListener('click', downloadBackup);
$('#restore').addEventListener('click', function () { $('#restore-file').click(); });
$('#restore-file').addEventListener('change', function () {
  const f = this.files[0]; this.value = ''; if (!f) return;
  f.text().then(function (txt) {
    let data; try { data = JSON.parse(txt); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.projects) || !Array.isArray(data.pairs)) { say('That file is not a backup from this admin page.', true); return; }
    if (!confirm('Replace what is on this page with the backup? Your current projects and photos here will be overwritten.')) return;
    const next = normalise(data);
    materialize(next).then(function () { state = next; pairSel = null; renderAll(); persist(true); }, function (e) { say(errText(e), true); });
  });
});
$('#reset').addEventListener('click', function () {
  const where = backend.remote ? 'in your database' : 'saved in this browser';
  if (!confirm('Reset to the original site? This removes your projects, photos and details ' + where + '. Download a backup first if you may need them.')) return;
  clearTimeout(timer); dirty = false;
  chain.then(function () { return backend.reset(); }).then(function () {
    state = defaults(); pairSel = null; renderAll();
    say('Reset. The website shows the original content again.');
  }, function (e) { say(backend.remote ? errText(e) : 'Could not reset. Your browser may be blocking storage.', true); });
});

/* ---------------- photos that are still data URLs (from a backup or from browser-only mode) ---------------- */
/* In Supabase mode, uploads them to storage and swaps in their web addresses, so the database
   holds links instead of megabytes of picture data. In browser-only mode there is nothing to do. */
async function materialize(st) {
  if (!backend.remote) return;
  const jobs = [];
  const fix = function (obj, key) {
    if (/^data:/.test(obj[key] || '')) jobs.push(fetch(obj[key]).then(function (r) { return r.blob(); }).then(backend.uploadBlob).then(function (url) { obj[key] = url; }));
  };
  st.projects.forEach(function (p) { fix(p, 'img'); });
  st.pairs.forEach(function (p) { fix(p, 'before'); fix(p, 'after'); });
  if (jobs.length) say('Uploading ' + jobs.length + (jobs.length === 1 ? ' photo…' : ' photos…'));
  await Promise.all(jobs);
}

/* ---------------- start ---------------- */
function renderAll() {
  renderFilters(); renderProjects();
  if (!pairById(pairSel)) pairSel = state.pairs.length ? state.pairs[0].id : null;
  renderPairs(); renderReviews(); renderDetails();
}
const screen = function (id) { ['boot', 'login', 'fatal', 'app'].forEach(function (k) { $('#' + k).hidden = k !== id; }); };
function fatal(msg, retry) { $('#fatal-msg').textContent = msg; $('#fatal-retry').onclick = retry; screen('fatal'); }

async function startApp() {
  let saved;
  try { saved = await backend.load(); }
  catch (e) { fatal('Could not load your content from the database, so nothing was changed. ' + errText(e), startApp); return; }
  state = saved ? normalise(saved) : defaults();
  if (backend.remote) {
    $('#note-text').innerHTML = '<strong>Connected to your database.</strong> Changes save by themselves and visitors see them straight away. Download a backup now and then.';
    $('#note-signout').hidden = false;
    $('#backup-text').textContent = 'Your content is stored in your Supabase project. A backup file holds your projects, photo links and details, so you can restore them later.';
    loadLocal().then(function (local) { $('#migrate').hidden = !local; });
  }
  screen('app'); renderAll(); route();
  say(saved ? 'Loaded your saved content.' : 'Nothing changed yet. The site shows the original content.');
}

/* sign in / out (Supabase mode) */
function showLogin() { screen('login'); $('#l-email').focus(); }
$('#login-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const email = $('#l-email').value.trim(), pw = $('#l-pw').value, err = $('#login-err'), btn = $('#l-submit');
  err.textContent = '';
  if (!email || !pw) { err.textContent = 'Enter your email and password.'; return; }
  btn.disabled = true; btn.textContent = 'Signing in…';
  remote.signIn(email, pw).then(function () { $('#l-pw').value = ''; return startApp(); },
    function (e2) { err.textContent = remote.friendly(e2); })
    .then(function () { btn.disabled = false; btn.textContent = 'Sign in'; });
});
$('#l-show').addEventListener('click', function () {
  const pw = $('#l-pw'), show = pw.type === 'password';
  pw.type = show ? 'text' : 'password'; this.textContent = show ? 'Hide' : 'Show'; this.setAttribute('aria-pressed', String(show));
});
$('#note-signout').addEventListener('click', function () {
  flush();   // finish saving first
  chain.then(function () { return remote.signOut(); }).then(function () {
    state = normalise(null); pairSel = null; history.replaceState(null, '', location.pathname); showLogin();
  });
});

/* move what was saved in this browser (browser-only mode) up to the database */
$('#migrate').addEventListener('click', async function () {
  if (!confirm('Upload what you saved in this browser to your database? This replaces the content that is there now.')) return;
  try {
    const local = await loadLocal();
    if (!local) { this.hidden = true; return; }
    const next = normalise(local);
    await materialize(next);
    state = next; pairSel = null; renderAll();
    await persist(true);
  } catch (e) { say(errText(e), true); }
});

async function boot() {
  screen('boot');
  if (!REMOTE) {
    backend = { remote: false, load: loadLocal, save: saveSite, upload: fileToDataUrl, reset: clearSite };
    startApp(); return;
  }
  try { remote = await import('./admin-remote.js'); }
  catch (e) { fatal('The Supabase library is not installed. In the project folder, run: npm install', boot); return; }
  backend = {
    remote: true,
    load: function () { return fetchRemote(8000); },
    save: remote.saveContent,
    upload: function (f) { return fileToBlob(f).then(remote.uploadImage); },
    uploadBlob: remote.uploadImage,
    reset: function () { return remote.saveContent(null); }
  };
  let user = null;
  try { user = await remote.getUser(); } catch (e) { /* treated as signed out */ }
  if (user) startApp(); else showLogin();
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
boot();