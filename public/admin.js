// Administrace: rezervace, pokoje, nastavení webu
const $ = s => document.querySelector(s);
const kc = n => n.toLocaleString('cs-CZ') + ' Kč';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const d = s => new Date(s + 'T12:00:00').toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });

let reservations = [];
let rooms = [];
let editingRoom = null;
let messages = [];
let photoList = [];
let pickedPhotos = [];

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { showLogin(); throw new Error(data.error); }
  if (!res.ok) throw new Error(data.error || 'Akce se nepovedla.');
  return data;
}

function toast(msg, err = false) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3000);
}

// ---------- přihlášení ----------
function showLogin() { $('#app').hidden = true; $('#login').hidden = false; $('#loginForm').password.focus(); }
async function showApp() {
  $('#login').hidden = true; $('#app').hidden = false;
  await Promise.all([loadReservations(), loadRooms(), loadSettings(), loadMessages(), loadPhotos()]);
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#loginError').textContent = '';
  const res = await fetch('/api/admin/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: e.target.password.value }),
  });
  if (!res.ok) { $('#loginError').textContent = 'Nesprávné heslo. Zkuste to znovu.'; return; }
  e.target.reset();
  showApp();
});
$('#logout').addEventListener('click', async () => { await fetch('/api/admin/logout', { method: 'POST' }); showLogin(); });

// ---------- záložky ----------
document.querySelectorAll('[role="tab"]').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('[role="tab"]').forEach(t => t.setAttribute('aria-selected', t === tab));
  document.querySelectorAll('[data-panel]').forEach(p => (p.hidden = p.dataset.panel !== tab.dataset.tab));
}));

// ---------- rezervace ----------
async function loadReservations() { reservations = await api('/api/admin/reservations'); renderReservations(); }

function renderReservations() {
  const f = $('#filter').value;
  const list = reservations
    .filter(r => f === 'vse' || (f === 'aktivni' ? r.status !== 'zrusena' : r.status === f))
    .sort((a, b) => a.from.localeCompare(b.from));
  const n = reservations.filter(r => r.status === 'nova').length;
  $('#newCount').textContent = n || '';
  $('#resBody').innerHTML = list.map(r => `
    <tr class="status-${r.status}">
      <td>${esc(r.name)}<span class="sub">${esc(r.email)}${r.phone ? ', ' + esc(r.phone) : ''}</span>
        ${r.note ? `<span class="sub">„${esc(r.note)}“</span>` : ''}</td>
      <td>${esc(r.roomName)}</td>
      <td>${d(r.from)} – ${d(r.to)}<span class="sub">${r.nights} ${r.nights === 1 ? "noc" : r.nights < 5 ? "noci" : "nocí"}</span></td>
      <td>${r.guests}</td>
      <td>${kc(r.total)}</td>
      <td>
        <select data-status="${r.id}" aria-label="Stav rezervace ${esc(r.name)}">
          <option value="nova" ${r.status === 'nova' ? 'selected' : ''}>nová</option>
          <option value="potvrzena" ${r.status === 'potvrzena' ? 'selected' : ''}>potvrzená</option>
          <option value="zrusena" ${r.status === 'zrusena' ? 'selected' : ''}>zrušená</option>
        </select>
      </td>
      <td class="actions"><button class="btn danger small" data-del-res="${r.id}">Smazat</button></td>
    </tr>`).join('') || '<tr class="empty"><td colspan="7">Žádné rezervace v tomto výběru. Nové se tu objeví, jakmile je host odešle z webu.</td></tr>';
}

$('#filter').addEventListener('change', renderReservations);
$('#resBody').addEventListener('change', async e => {
  const id = e.target.dataset.status;
  if (!id) return;
  try {
    const updated = await api('/api/admin/reservations/' + id, { method: 'PATCH', body: { status: e.target.value } });
    reservations = reservations.map(r => (r.id === id ? updated : r));
    toast('Stav rezervace změněn.');
  } catch (err) { toast(err.message, true); }
  renderReservations();
});
$('#resBody').addEventListener('click', async e => {
  const id = e.target.dataset.delRes;
  if (!id) return;
  const r = reservations.find(x => x.id === id);
  if (!confirm(`Smazat rezervaci ${r.name}? Tuto akci nejde vrátit.`)) return;
  await api('/api/admin/reservations/' + id, { method: 'DELETE' });
  reservations = reservations.filter(x => x.id !== id);
  renderReservations();
  toast('Rezervace smazána.');
});

// ---------- zprávy ----------
async function loadMessages() { messages = await api('/api/admin/messages'); renderMessages(); }
function renderMessages() {
  const unread = messages.filter(m => !m.read).length;
  $('#msgCount').textContent = unread || '';
  $('#msgList').innerHTML = messages.map(m => `
    <li class="msg ${m.read ? '' : 'unread'}">
      <div class="msg-head">
        <strong>${esc(m.name)}</strong>
        <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>
        <span class="sub">${new Date(m.created).toLocaleString('cs-CZ')}</span>
      </div>
      <p>${esc(m.text)}</p>
      <div class="msg-actions">
        <button class="btn ghost small" data-read="${m.id}">${m.read ? 'Označit jako nepřečtené' : 'Označit jako přečtené'}</button>
        <button class="btn danger small" data-del-msg="${m.id}">Smazat</button>
      </div>
    </li>`).join('') || '<li class="msg empty-msg">Žádné zprávy. Objeví se tu, když host napíše přes formulář na stránce Kontakt.</li>';
}
$('#msgList').addEventListener('click', async e => {
  const readId = e.target.dataset.read, delId = e.target.dataset.delMsg;
  try {
    if (readId) {
      const m = messages.find(x => x.id === readId);
      const updated = await api('/api/admin/messages/' + readId, { method: 'PATCH', body: { read: !m.read } });
      messages = messages.map(x => (x.id === readId ? updated : x));
    }
    if (delId) {
      if (!confirm('Smazat zprávu? Tuto akci nejde vrátit.')) return;
      await api('/api/admin/messages/' + delId, { method: 'DELETE' });
      messages = messages.filter(x => x.id !== delId);
      toast('Zpráva smazána.');
    }
    renderMessages();
  } catch (err) { toast(err.message, true); }
});

// ---------- výběr fotek pokoje ----------
async function loadPhotos() { photoList = await api('/api/admin/photos'); }
function renderPicker() {
  $('#photoPicker').innerHTML = photoList.map(p => {
    const i = pickedPhotos.indexOf(p.slug);
    return `<button type="button" class="pp ${i >= 0 ? 'on' : ''}" data-slug="${p.slug}" aria-pressed="${i >= 0}" title="${esc(p.label)}">
      <img src="/img/pokoj-${p.slug}-900.webp" alt="">
      <span>${i >= 0 ? (i === 0 ? 'hlavní' : i + 1) : esc(p.label)}</span>
    </button>`;
  }).join('');
}
$('#photoPicker').addEventListener('click', e => {
  const btn = e.target.closest('[data-slug]');
  if (!btn) return;
  const slug = btn.dataset.slug;
  if (pickedPhotos.includes(slug)) pickedPhotos = pickedPhotos.filter(x => x !== slug);
  else if (pickedPhotos.length < 6) pickedPhotos.push(slug);
  renderPicker();
});

// ---------- pokoje ----------
async function loadRooms() { rooms = await api('/api/admin/rooms'); renderRooms(); }

function renderRooms() {
  $('#roomBody').innerHTML = rooms.map(r => `
    <tr>
      <td class="room-cell">${r.photos?.[0] ? `<img src="/img/pokoj-${r.photos[0]}-900.webp" alt="">` : ''}<span>${esc(r.name)}<span class="sub">${esc(r.beds)}, ${(r.photos || []).length} fotek</span></span></td>
      <td>${r.capacity}</td>
      <td>${kc(r.price)}</td>
      <td>${r.size}</td>
      <td>${r.available ? 'ano' : 'skrytý'}</td>
      <td class="actions">
        <button class="btn ghost small" data-edit="${r.id}">Upravit</button>
        <button class="btn danger small" data-del-room="${r.id}">Smazat</button>
      </td>
    </tr>`).join('') || '<tr class="empty"><td colspan="6">Zatím žádné pokoje. Přidejte první tlačítkem Přidat pokoj.</td></tr>';
}

const dialog = $('#roomDialog');
const rf = $('#roomForm');
function openRoom(room) {
  editingRoom = room;
  $('#roomDialogTitle').textContent = room ? `Upravit pokoj ${room.name}` : 'Přidat pokoj';
  $('#saveRoom').textContent = room ? 'Uložit změny' : 'Přidat pokoj';
  $('#roomError').textContent = '';
  const v = room || { name: '', price: '', capacity: 2, size: '', beds: '', view: 'les', photos: [], description: '', available: true };
  for (const k of ['name', 'price', 'capacity', 'size', 'beds', 'view', 'description']) rf[k].value = v[k] ?? '';
  pickedPhotos = [...(v.photos || [])];
  renderPicker();
  rf.available.checked = v.available;
  dialog.showModal();
}
$('#addRoom').addEventListener('click', () => openRoom(null));
$('#cancelRoom').addEventListener('click', () => dialog.close());
$('#roomBody').addEventListener('click', async e => {
  if (e.target.dataset.edit) openRoom(rooms.find(r => r.id === e.target.dataset.edit));
  const id = e.target.dataset.delRoom;
  if (id) {
    const room = rooms.find(r => r.id === id);
    if (!confirm(`Smazat pokoj ${room.name}? Pokud ho chcete jen dočasně stáhnout, upravte ho a vypněte „Zobrazit na webu“.`)) return;
    try {
      await api('/api/admin/rooms/' + id, { method: 'DELETE' });
      rooms = rooms.filter(r => r.id !== id);
      renderRooms();
      toast('Pokoj smazán.');
    } catch (err) { toast(err.message, true); }
  }
});
rf.addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(rf));
  body.available = rf.available.checked;
  body.photos = pickedPhotos;
  try {
    if (editingRoom) {
      const saved = await api('/api/admin/rooms/' + editingRoom.id, { method: 'PUT', body });
      rooms = rooms.map(r => (r.id === saved.id ? saved : r));
      toast('Pokoj uložen.');
    } else {
      rooms.push(await api('/api/admin/rooms', { method: 'POST', body }));
      toast('Pokoj přidán.');
    }
    renderRooms();
    dialog.close();
  } catch (err) { $('#roomError').textContent = err.message; }
});

// ---------- nastavení webu ----------
const sf = $('#settingsForm');
async function loadSettings() {
  const s = await api('/api/settings');
  for (const k of ['banner', 'snow', 'lifts', 'phone', 'email']) sf[k].value = s[k];
  sf.bannerOn.checked = s.bannerOn;
}
sf.addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(sf));
  body.bannerOn = sf.bannerOn.checked;
  try { await api('/api/admin/settings', { method: 'PUT', body }); toast('Změny webu uloženy.'); }
  catch (err) { toast(err.message, true); }
});

// ---------- start ----------
fetch('/api/admin/me').then(r => (r.ok ? showApp() : showLogin()));
