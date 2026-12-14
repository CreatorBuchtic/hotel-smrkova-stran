// Výchozí data – použijí se, když ještě neexistuje data/db.json
module.exports = {
  settings: {
    bannerOn: true,
    banner: 'Od 20. prosince jezdí skibus z Koutů každou hodinu, pro hosty zdarma.',
    snow: 85,
    lifts: 'Vleky Kamzík a Stráň v provozu, večerní lyžování út a pá.',
    phone: '+420 583 000 118',
    email: 'recepce@smrkovastran.cz',
  },
  rooms: [
    {
      id: 'r7', name: 'Půda', capacity: 2, beds: '2 jednolůžka',
      price: 1700, size: 12, view: 'les', photos: ['pudicka', 'kamna-podkrovi'],
      description: 'Nejmenší a nejlevnější pokoj pod střechou. Pro turisty, kteří se přes den stejně nezastaví a večer jen padnou do peřin.',
      available: true,
    },
    {
      id: 'r1', name: 'Kosodřevina', capacity: 2, beds: 'manželská postel',
      price: 2400, size: 18, view: 'les', photos: ['podkrovi', 'podkrovi-2'],
      description: 'Menší pokoj v podkroví s trámy a oknem do smrkového lesa. Pro dva, kteří přijeli hlavně kvůli horám. Psi vítáni.',
      available: true,
    },
    {
      id: 'r2', name: 'Hřebenovka', capacity: 2, beds: 'manželská postel',
      price: 3100, size: 24, view: 'hřeben', photos: ['svetly', 'obyvak-okna'],
      description: 'Světlý pokoj s posezením, kamny a prosklenou stěnou na balkon. Ráno odsud vidíte, jestli se vyplatí vyrazit na túru.',
      available: true,
    },
    {
      id: 'r4', name: 'Kamzík', capacity: 3, beds: 'manželská postel + přistýlka',
      price: 3400, size: 26, view: 'hřeben', photos: ['krb', 'svetylka'],
      description: 'Rohový pokoj s vlastním krbem a světýlky nad postelí. Dřevo do krbu je v ceně.',
      available: true,
    },
    {
      id: 'r3', name: 'Rozcestí', capacity: 4, beds: 'manželská postel + 2 jednolůžka',
      price: 3900, size: 30, view: 'údolí', photos: ['rodinny', 'dve-postele'],
      description: 'Rodinný pokoj se dvěma místnostmi. Děti spí ve vedlejší ložnici a u dveří je sušák na lyžáky.',
      available: true,
    },
    {
      id: 'r6', name: 'Pramen', capacity: 2, beds: 'manželská postel',
      price: 4600, size: 32, view: 'les', photos: ['virivka', 'lustr'],
      description: 'Pokoj pro dva s vířivkou pod oknem do lesa. Na výročí, svatební cestu nebo prostě na víkend bez dětí.',
      available: true,
    },
    {
      id: 'r8', name: 'Srub', capacity: 5, beds: '2 manželské postele + jednolůžko na galerii',
      price: 5200, size: 46, view: 'les', photos: ['srub-patro', 'srub-gauc', 'srub-kamna'],
      description: 'Samostatný srub s galerií, obývákem a kamny. Pro partu, která chce večer sedět spolu a ne každý ve svém pokoji.',
      available: true,
    },
    {
      id: 'r5', name: 'Horská chata', capacity: 6, beds: '3 dvojlůžka, kuchyňka',
      price: 6200, size: 52, view: 'údolí', photos: ['apartman', 'chata-obyvak', 'chata-chodba'],
      description: 'Největší apartmán s vlastním vchodem, obývákem a kuchyňkou. Pro dvě rodiny nebo partu, která chce vařit i po lyžování. Psi vítáni.',
      available: true,
    },
  ],
  reservations: [],
  messages: [],
};
