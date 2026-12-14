// Horský hotel Smrková stráň – server (Express + jednoduché JSON úložiště)
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const seed = require('./seed');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'smrk2026';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const CITY_TAX = 50;
// fotky interiérů ve složce public/img (pokoj-<název>-900.webp a -1800.webp)
const ROOM_PHOTOS = {
  'pudicka': 'Malý pokojík pod střechou',
  'kamna-podkrovi': 'Podkroví s kamny',
  'podkrovi': 'Podkroví se šikmým stropem',
  'podkrovi-2': 'Podkroví, postel u okna',
  'svetly': 'Světlý pokoj s obývákem',
  'obyvak-okna': 'Posezení u prosklené stěny',
  'krb': 'Pokoj s krbem',
  'svetylka': 'Postel se světýlky',
  'rodinny': 'Rodinný pokoj',
  'dve-postele': 'Dvě jednolůžka',
  'virivka': 'Vířivka u okna do lesa',
  'lustr': 'Ložnice s lustrem',
  'srub-patro': 'Srub s galerií',
  'srub-gauc': 'Obývák s gaučem',
  'srub-kamna': 'Kamna u cihlové stěny',
  'apartman': 'Ložnice apartmánu',
  'chata-obyvak': 'Obývák s kuchyňkou',
  'chata-chodba': 'Chodba apartmánu',
}; // poplatek z pobytu, Kč za osobu a noc

if (!process.env.ADMIN_PASSWORD) {
  console.warn('Pozor: ADMIN_PASSWORD není nastavené, používá se výchozí heslo "smrk2026".');
}

// ---------- úložiště ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let db;
try {
  db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
} catch {
  db = structuredClone(seed);
  save();
}
db.messages = db.messages || [];
// starší data měla u pokoje jen jednu fotku
db.rooms.forEach(r => { if (!r.photos) { r.photos = r.photo ? [r.photo] : []; delete r.photo; } });
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
const newId = () => crypto.randomBytes(6).toString('hex');

// ---------- přihlášení do administrace (podepsaná cookie) ----------
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
function makeToken() {
  const expires = Date.now() + 1000 * 60 * 60 * 8; // 8 hodin
  return `${expires}.${sign(String(expires))}`;
}
function validToken(token) {
  if (!token) return false;
  const [expires, sig] = token.split('.');
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  const good = sign(expires);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
function readCookie(req, name) {
  const hit = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}
function requireAdmin(req, res, next) {
  if (validToken(readCookie(req, 'hotel_admin'))) return next();
  res.status(401).json({ error: 'Přihlaste se do administrace.' });
}

// ---------- pomocné funkce ----------
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00:00Z'));
const nightsBetween = (from, to) =>
  Math.round((new Date(to + 'T12:00:00Z') - new Date(from + 'T12:00:00Z')) / 86400000);
const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2; // odjezdový den je volný pro další hosty

function isRoomFree(roomId, from, to, ignoreId) {
  return !db.reservations.some(r =>
    r.roomId === roomId && r.status !== 'zrusena' && r.id !== ignoreId && overlaps(from, to, r.from, r.to));
}
function priceFor(room, nights, guests) {
  const lodging = room.price * nights;
  const tax = CITY_TAX * guests * nights;
  return { lodging, tax, total: lodging + tax };
}
function cleanRoom(b) {
  const r = {
    name: str(b.name, 60),
    capacity: Math.round(Number(b.capacity)),
    beds: str(b.beds, 80),
    price: Math.round(Number(b.price)),
    size: Math.round(Number(b.size)),
    view: str(b.view, 30),
    description: str(b.description, 400),
    photos: (Array.isArray(b.photos) ? b.photos : []).filter(x => Object.hasOwn(ROOM_PHOTOS, x)).slice(0, 6),
    available: Boolean(b.available),
  };
  const errors = [];
  if (!r.name) errors.push('Vyplňte název pokoje.');
  if (!(r.capacity >= 1 && r.capacity <= 12)) errors.push('Kapacita musí být 1 až 12 osob.');
  if (!(r.price > 0)) errors.push('Cena za noc musí být kladné číslo.');
  if (!(r.size > 0)) errors.push('Rozloha musí být kladné číslo.');
  return { r, errors };
}

// ---------- aplikace ----------
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// veřejné API
app.get('/api/rooms', (req, res) => res.json(db.rooms.filter(r => r.available)));
app.get('/api/settings', (req, res) => res.json({ ...db.settings, cityTax: CITY_TAX }));

// které pokoje jsou volné v daném termínu
app.get('/api/availability', (req, res) => {
  const from = str(req.query.from, 10), to = str(req.query.to, 10);
  if (!isDate(from) || !isDate(to) || to <= from) return res.status(400).json({ error: 'Neplatný termín.' });
  res.json({ free: db.rooms.filter(r => r.available && isRoomFree(r.id, from, to)).map(r => r.id) });
});

app.post('/api/reservations', (req, res) => {
  const b = req.body;
  const r = {
    roomId: str(b.roomId, 40),
    from: str(b.from, 10),
    to: str(b.to, 10),
    guests: Math.round(Number(b.guests)),
    name: str(b.name, 80),
    email: str(b.email, 120),
    phone: str(b.phone, 30),
    note: str(b.note, 400),
  };
  const errors = {};
  const room = db.rooms.find(x => x.id === r.roomId && x.available);
  const today = new Date().toISOString().slice(0, 10);
  if (!room) errors.roomId = 'Vyberte pokoj.';
  if (!isDate(r.from) || r.from < today) errors.from = 'Příjezd musí být dnes nebo později.';
  if (!isDate(r.to) || r.to <= r.from) errors.to = 'Odjezd musí být po příjezdu.';
  else if (nightsBetween(r.from, r.to) > 21) errors.to = 'Online rezervujeme nejvýš 21 nocí.';
  if (room && !(r.guests >= 1 && r.guests <= room.capacity)) errors.guests = `Pokoj je pro 1 až ${room.capacity} osoby.`;
  if (r.name.length < 3) errors.name = 'Napište jméno a příjmení.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) errors.email = 'Zadejte platný e-mail.';
  if (r.phone && !/^[+\d][\d\s]{7,}$/.test(r.phone)) errors.phone = 'Telefon zadejte jen číslicemi.';
  if (!Object.keys(errors).length && !isRoomFree(room.id, r.from, r.to)) {
    errors.roomId = 'Pokoj je v tomto termínu obsazený. Zkuste jiný termín nebo pokoj.';
  }
  if (Object.keys(errors).length) return res.status(400).json({ errors });

  const nights = nightsBetween(r.from, r.to);
  const reservation = {
    id: newId(), ...r, roomName: room.name, nights, ...priceFor(room, nights, r.guests),
    status: 'nova', created: new Date().toISOString(),
  };
  db.reservations.unshift(reservation);
  save();
  res.status(201).json({
    ok: true,
    reservation: { code: reservation.id.slice(0, 6).toUpperCase(), roomName: room.name,
      from: r.from, to: r.to, nights, total: reservation.total },
  });
});

// zpráva z kontaktního formuláře
app.post('/api/messages', (req, res) => {
  const m = { name: str(req.body.name, 80), email: str(req.body.email, 120), text: str(req.body.text, 2000) };
  const errors = {};
  if (m.name.length < 2) errors.name = 'Napište své jméno.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) errors.email = 'Zadejte platný e-mail, ať vám můžeme odpovědět.';
  if (m.text.length < 5) errors.text = 'Napište, s čím vám můžeme pomoct.';
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  db.messages.unshift({ id: newId(), ...m, read: false, created: new Date().toISOString() });
  save();
  res.status(201).json({ ok: true });
});

// ---------- administrace ----------
app.post('/api/admin/login', (req, res) => {
  const pw = str(req.body.password, 200);
  const ok = pw.length === ADMIN_PASSWORD.length &&
    crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(ADMIN_PASSWORD));
  if (!ok) return res.status(401).json({ error: 'Nesprávné heslo.' });
  res.setHeader('Set-Cookie',
    `hotel_admin=${makeToken()}; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800${req.secure ? '; Secure' : ''}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'hotel_admin=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ ok: true }));

// pokoje
app.get('/api/admin/photos', requireAdmin, (req, res) =>
  res.json(Object.entries(ROOM_PHOTOS).map(([slug, label]) => ({ slug, label }))));
app.get('/api/admin/rooms', requireAdmin, (req, res) => res.json(db.rooms));
app.post('/api/admin/rooms', requireAdmin, (req, res) => {
  const { r, errors } = cleanRoom(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });
  const room = { id: newId(), ...r };
  db.rooms.push(room);
  save();
  res.status(201).json(room);
});
app.put('/api/admin/rooms/:id', requireAdmin, (req, res) => {
  const i = db.rooms.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Pokoj neexistuje.' });
  const { r, errors } = cleanRoom(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });
  db.rooms[i] = { id: db.rooms[i].id, ...r };
  save();
  res.json(db.rooms[i]);
});
app.delete('/api/admin/rooms/:id', requireAdmin, (req, res) => {
  if (db.reservations.some(r => r.roomId === req.params.id && r.status !== 'zrusena')) {
    return res.status(409).json({ error: 'Pokoj má aktivní rezervace. Nejdřív je zrušte, nebo pokoj jen skryjte.' });
  }
  db.rooms = db.rooms.filter(x => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});

// rezervace
app.get('/api/admin/reservations', requireAdmin, (req, res) => res.json(db.reservations));
app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  const r = db.reservations.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Rezervace neexistuje.' });
  const status = str(req.body.status, 20);
  if (!['nova', 'potvrzena', 'zrusena'].includes(status)) return res.status(400).json({ error: 'Neznámý stav.' });
  if (r.status === 'zrusena' && status !== 'zrusena' && !isRoomFree(r.roomId, r.from, r.to, r.id)) {
    return res.status(409).json({ error: 'Pokoj je mezitím obsazený jinou rezervací.' });
  }
  r.status = status;
  save();
  res.json(r);
});
app.delete('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  db.reservations = db.reservations.filter(x => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});

// zprávy
app.get('/api/admin/messages', requireAdmin, (req, res) => res.json(db.messages));
app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const m = db.messages.find(x => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Zpráva neexistuje.' });
  m.read = Boolean(req.body.read);
  save();
  res.json(m);
});
app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
  db.messages = db.messages.filter(x => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});

// nastavení webu
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const snow = Math.round(Number(req.body.snow));
  db.settings = {
    bannerOn: Boolean(req.body.bannerOn),
    banner: str(req.body.banner, 160),
    snow: snow >= 0 && snow < 1000 ? snow : 0,
    lifts: str(req.body.lifts, 160),
    phone: str(req.body.phone, 30),
    email: str(req.body.email, 120),
  };
  save();
  res.json(db.settings);
});

app.listen(PORT, () => console.log(`Hotel běží na http://localhost:${PORT}`));
