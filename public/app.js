// Veřejná část webu – sdílené funkce a skripty jednotlivých stránek
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const kc = n => n.toLocaleString('cs-CZ') + ' Kč';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const osob = n => (n === 1 ? 'osoba' : n >= 2 && n <= 4 ? 'osoby' : 'osob');
const noci = n => (n === 1 ? 'noc' : n >= 2 && n <= 4 ? 'noci' : 'nocí');
const czDate = s => new Date(s + 'T12:00:00').toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' });
const iso = d => d.toISOString().slice(0, 10);
const page = document.body.dataset.page;

// fotka výhledu podle toho, co má pokoj za oknem
const VIEW_PHOTO = { les: 'les-okno', 'hřeben': 'hreben-zima', 'údolí': 'udoli-zima' };
const viewPhoto = (room, size = 900) => `/img/${VIEW_PHOTO[room.view] || 'chaty-slunce'}-${size}.webp`;
// fotka interiéru, když ji pokoj nemá, ukáže se výhled
const photoUrl = (slug, size = 900) => `/img/pokoj-${slug}-${size}.webp`;
const roomPhoto = (room, size = 900) => (room.photos?.length ? photoUrl(room.photos[0], size) : viewPhoto(room, size));

const api = {
  settings: null,
  rooms: null,
  async getSettings() { return (this.settings ??= fetch('/api/settings').then(r => r.json())); },
  async getRooms() { return (this.rooms ??= fetch('/api/rooms').then(r => r.json())); },
};

// ---------- hlavička a menu ----------
const header = $('#siteHeader');
$('#menuBtn').addEventListener('click', () => {
  const open = header.classList.toggle('open');
  $('#menuBtn').setAttribute('aria-expanded', open);
  $('#menuBtn').textContent = open ? 'Zavřít' : 'Menu';
});
if (header.classList.contains('over')) {
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// ---------- údaje z administrace (lišta, sníh, kontakt) ----------
api.getSettings().then(s => {
  if (s.bannerOn && s.banner && $('#news')) { $('#newsText').textContent = s.banner; $('#news').hidden = false; }
  $$('[data-snow]').forEach(el => (el.textContent = s.snow));
  $$('[data-lifts]').forEach(el => (el.textContent = s.lifts));
  $$('[data-phone]').forEach(el => { el.textContent = s.phone; el.href = 'tel:' + s.phone.replace(/\s/g, ''); });
  $$('[data-email]').forEach(el => { el.textContent = s.email; el.href = 'mailto:' + s.email; });
  $$('[data-citytax]').forEach(el => (el.textContent = kc(s.cityTax)));
});

// počet pokojů a nejnižší cena (rozcestník, odkazy)
api.getRooms().then(rooms => {
  $$('[data-room-count]').forEach(el => (el.textContent = rooms.length));
  if (rooms.length) $$('[data-min-price]').forEach(el => (el.textContent = kc(Math.min(...rooms.map(r => r.price)))));
});

// ---------- formulářové chyby ----------
function clearErrors(form, keys) {
  form.querySelectorAll('.field-error').forEach(p => { if (!keys || keys.includes(p.dataset.for)) p.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach(i => { if (!keys || keys.includes(i.name)) i.removeAttribute('aria-invalid'); });
}
function showErrors(form, errors) {
  let first = null;
  for (const [k, msg] of Object.entries(errors)) {
    const p = form.querySelector(`.field-error[data-for="${k}"]`);
    if (p) p.textContent = msg;
    const input = form.querySelector(`[name="${k}"]`);
    if (input) { input.setAttribute('aria-invalid', 'true'); first = first || input; }
  }
  if (first && first.type !== 'radio') first.focus();
}

// ---------- úvodní stránka ----------
async function initHome() {
  const q = $('#quick');
  const tomorrow = new Date(Date.now() + 86400000);
  q.from.min = iso(new Date());
  q.from.addEventListener('change', () => {
    const next = new Date(q.from.value); next.setDate(next.getDate() + 1);
    q.to.min = iso(next);
    if (!q.to.value || q.to.value <= q.from.value) q.to.value = iso(next);
  });
  q.to.min = iso(tomorrow);

  const rooms = await api.getRooms();
  $('#roomTeasers').innerHTML = rooms.slice(0, 3).map(r => `
    <li class="teaser"><a href="/pokoje#${r.id}">
      <img src="${roomPhoto(r)}" alt="Pokoj ${esc(r.name)}" loading="lazy">
      <h3>${esc(r.name)}</h3>
      <p>${r.capacity} ${osob(r.capacity)}, výhled na ${esc(r.view)}</p>
      <p class="price">od ${kc(r.price)} za noc</p>
    </a></li>`).join('');
}

// ---------- pokoje ----------
async function initRooms() {
  const rooms = await api.getRooms();
  const list = $('#roomList');
  list.innerHTML = rooms.map(r => {
    const photos = r.photos?.length ? r.photos : [];
    const main = photos.length ? photos[0] : null;
    return `
    <li class="room-row" id="${r.id}" data-capacity="${r.capacity}">
      <div class="room-media">
        <figure class="room-photo">
          <img class="room-main" src="${roomPhoto(r, 1800)}" srcset="${roomPhoto(r, 900)} 900w, ${roomPhoto(r, 1800)} 1800w"
               sizes="(max-width: 880px) 100vw, 55vw" alt="Pokoj ${esc(r.name)}, fotka 1 z ${photos.length || 1}" loading="lazy">
          <figure class="view-inset"><img src="${viewPhoto(r)}" alt="Výhled z okna na ${esc(r.view)}" loading="lazy"><figcaption>Z okna: ${esc(r.view)}</figcaption></figure>
        </figure>
        ${photos.length > 1 ? `<div class="thumbs" role="group" aria-label="Fotky pokoje ${esc(r.name)}">
          ${photos.map((p, i) => `<button type="button" data-photo="${p}" data-i="${i}" aria-pressed="${i === 0}" aria-label="Fotka ${i + 1}">
            <img src="${photoUrl(p)}" alt="" loading="lazy"></button>`).join('')}
        </div>` : ''}
      </div>
      <div>
        <h2>${esc(r.name)}</h2>
        <ul class="room-facts">
          <li>${r.capacity} ${osob(r.capacity)}</li>
          <li>${esc(r.beds)}</li>
          <li>${r.size} m²</li>
        </ul>
        <p>${esc(r.description)}</p>
        <div class="room-buy">
          <div><strong>${kc(r.price)}</strong><span>za noc se snídaní</span></div>
          <a class="btn" href="/rezervace?pokoj=${r.id}">Rezervovat ${esc(r.name)}</a>
        </div>
      </div>
    </li>`;
  }).join('') || '<li class="muted">Momentálně nenabízíme žádné pokoje.</li>';

  // přepínání fotek pokoje
  list.addEventListener('click', e => {
    const btn = e.target.closest('[data-photo]');
    if (!btn) return;
    const row = btn.closest('.room-row');
    const img = row.querySelector('.room-main');
    const total = row.querySelectorAll('[data-photo]').length;
    img.src = photoUrl(btn.dataset.photo, 1800);
    img.srcset = `${photoUrl(btn.dataset.photo, 900)} 900w, ${photoUrl(btn.dataset.photo, 1800)} 1800w`;
    img.alt = `Pokoj ${row.querySelector('h2').textContent}, fotka ${Number(btn.dataset.i) + 1} z ${total}`;
    row.querySelectorAll('[data-photo]').forEach(b => b.setAttribute('aria-pressed', b === btn));
  });

  // filtr podle počtu hostů
  const filterBtns = $$('.room-filter [data-size]');
  const applyFilter = size => {
    let shown = 0;
    list.querySelectorAll('.room-row').forEach(row => {
      const c = Number(row.dataset.capacity);
      const ok = size === 'all'
        || (size === '2' && c <= 3)
        || (size === '4' && c >= 3 && c <= 5)
        || (size === '6' && c >= 5);
      row.hidden = !ok;
      if (ok) shown++;
    });
    $('#filterCount').textContent = `${shown} ${shown === 1 ? 'pokoj' : shown >= 2 && shown <= 4 ? 'pokoje' : 'pokojů'}`;
    filterBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.size === size));
  };
  filterBtns.forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.size)));
  applyFilter('all');

  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

// ---------- ceník ----------
async function initPrices() {
  const rooms = await api.getRooms();
  $('#priceBody').innerHTML = rooms.map(r => `
    <tr>
      <td>${esc(r.name)}</td>
      <td>${r.capacity} ${osob(r.capacity)}</td>
      <td class="num">${kc(r.price)}</td>
      <td><a class="btn ghost small" href="/rezervace?pokoj=${r.id}">Rezervovat</a></td>
    </tr>`).join('');
}

// ---------- rezervace ----------
async function initBooking() {
  const form = $('#booking');
  const [rooms, settings] = await Promise.all([api.getRooms(), api.getSettings()]);
  const params = new URLSearchParams(location.search);
  let free = null;
  let preselect = params.get('pokoj');

  const max = Math.max(2, ...rooms.map(r => r.capacity));
  form.guests.innerHTML = Array.from({ length: max }, (_, i) => `<option>${i + 1}</option>`).join('');
  form.guests.value = params.get('guests') || 2;
  const pre = rooms.find(r => r.id === preselect);
  if (pre && Number(form.guests.value) > pre.capacity) form.guests.value = pre.capacity;

  const today = new Date();
  form.from.min = iso(today);
  const nights = () => {
    const { from, to } = form;
    if (!from.value || !to.value || to.value <= from.value) return 0;
    return Math.round((new Date(to.value) - new Date(from.value)) / 86400000);
  };
  const selectedRoom = () => {
    const c = form.querySelector('input[name="roomId"]:checked');
    return c ? rooms.find(r => r.id === c.value) : null;
  };

  function renderPick() {
    const guests = Number(form.guests.value);
    const current = form.querySelector('input[name="roomId"]:checked')?.value || preselect;
    if (!free) {
      $('#roomPick').innerHTML = '<p class="muted">Nejdřív vyberte příjezd a odjezd.</p>';
      return updateSummary();
    }
    $('#roomPick').innerHTML = rooms.map(r => {
      const isFree = free.includes(r.id);
      const fits = guests <= r.capacity;
      const ok = isFree && fits;
      const tag = !isFree ? 'obsazeno' : !fits ? `jen pro ${r.capacity} ${osob(r.capacity)}` : kc(r.price) + ' / noc';
      return `<label class="pick ${ok ? '' : 'taken'}">
        <input type="radio" name="roomId" value="${r.id}" ${ok ? '' : 'disabled'} ${ok && current === r.id ? 'checked' : ''}>
        <img src="${roomPhoto(r)}" alt="" loading="lazy">
        <span><b>${esc(r.name)}</b><br><span class="pick-meta">${r.capacity} ${osob(r.capacity)}, ${r.size} m², výhled na ${esc(r.view)}</span></span>
        <span class="tag">${tag}</span>
      </label>`;
    }).join('');
    updateSummary();
  }

  function updateSummary() {
    const room = selectedRoom();
    const n = nights();
    const g = Number(form.guests.value);
    const lodging = room ? room.price * n : 0;
    const tax = room ? settings.cityTax * g * n : 0;
    $('#sRoom').textContent = room ? room.name : 'nevybráno';
    $('#sNights').textContent = n ? `${n} ${noci(n)}` : '0';
    $('#sLodging').textContent = kc(lodging);
    $('#sTax').textContent = kc(tax);
    $('#sTotal').textContent = kc(lodging + tax);
  }

  async function checkAvailability() {
    clearErrors(form, ['from', 'to']);
    const { from, to } = form;
    if (to.value && from.value && to.value <= from.value) {
      showErrors(form, { to: 'Odjezd musí být po příjezdu.' });
      free = null; return renderPick();
    }
    if (!from.value || !to.value) { free = null; return renderPick(); }
    $('#roomPick').innerHTML = '<p class="muted">Ověřuji volné pokoje…</p>';
    const res = await fetch(`/api/availability?from=${from.value}&to=${to.value}`);
    const data = await res.json();
    free = res.ok ? data.free : null;
    if (!res.ok) showErrors(form, { to: data.error });
    renderPick();
  }

  form.from.addEventListener('change', () => {
    const next = new Date(form.from.value); next.setDate(next.getDate() + 1);
    form.to.min = iso(next);
    if (!form.to.value || form.to.value <= form.from.value) form.to.value = iso(next);
    checkAvailability();
  });
  form.to.addEventListener('change', checkAvailability);
  form.guests.addEventListener('change', renderPick);
  form.addEventListener('change', e => { if (e.target.name === 'roomId') { preselect = e.target.value; updateSummary(); } });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    const local = {};
    if (!form.from.value) local.from = 'Vyberte den příjezdu.';
    if (!form.to.value) local.to = 'Vyberte den odjezdu.';
    if (!selectedRoom()) local.roomId = 'Vyberte pokoj.';
    if (Object.keys(local).length) return showErrors(form, local);

    const body = Object.fromEntries(new FormData(form));
    const btn = $('#submitBtn');
    btn.disabled = true; btn.textContent = 'Odesílám…';
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { showErrors(form, data.errors || {}); if (data.errors?.roomId) checkAvailability(); return; }
      const r = data.reservation;
      $('#confirmText').textContent =
        `Pokoj ${r.roomName}, ${czDate(r.from)} až ${czDate(r.to)} (${r.nights} ${noci(r.nights)}), celkem ${kc(r.total)}. ` +
        `Číslo rezervace ${r.code}. Potvrzení pošleme na ${body.email}.`;
      form.hidden = true;
      $('#confirm').hidden = false;
      $('#confirm').focus();
    } catch {
      showErrors(form, { roomId: 'Rezervaci se nepodařilo odeslat. Zkontrolujte připojení a zkuste to znovu.' });
    } finally {
      btn.disabled = false; btn.textContent = 'Odeslat rezervaci';
    }
  });

  $('#again').addEventListener('click', () => {
    form.reset(); free = null; preselect = null; renderPick();
    $('#confirm').hidden = true; form.hidden = false; form.from.focus();
  });

  // termín předaný z úvodní stránky nebo z odkazu
  const pf = params.get('from'), pt = params.get('to');
  if (pf && pf >= iso(today)) {
    form.from.value = pf;
    form.to.value = pt && pt > pf ? pt : iso(new Date(new Date(pf).getTime() + 86400000));
    checkAvailability();
  } else {
    renderPick();
  }
}

// ---------- kontakt ----------
function initContact() {
  const form = $('#messageForm');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json();
      if (!res.ok) return showErrors(form, data.errors || {});
      form.reset();
      $('#messageDone').hidden = false;
      $('#messageDone').focus();
    } catch {
      showErrors(form, { text: 'Zprávu se nepodařilo odeslat. Zkuste to znovu, nebo nám zavolejte.' });
    } finally {
      btn.disabled = false;
    }
  });
}

({ home: initHome, pokoje: initRooms, cenik: initPrices, rezervace: initBooking, kontakt: initContact })[page]?.();
