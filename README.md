# Horský hotel Smrková stráň

Školní projekt z grafiky: web fiktivního horského hotelu vytvořený pomocí vibe codingu.

**Stránky:** Úvod, Pokoje, Ceník, Okolí, O nás, Rezervace, Kontakt (každá stránka má vlastní adresu, např. `/cenik`).
**Rozšíření (aktivní prvek + administrace):**
- rezervační formulář, který po výběru termínu ukáže volné pokoje a spočítá cenu pobytu
- rychlé vyhledání termínu na úvodní stránce, které otevře rezervaci s vyplněnými daty
- kontaktní formulář, jehož zprávy se ukládají do administrace
- rozbalovací časté otázky na stránce Kontakt
- panel „Dnes na hřebeni“ (sníh, vleky, novinka), který jde měnit v administraci
- 8 pokojů, každý s vlastní galerií fotek (přepínání náhledů) a filtr pokojů podle počtu hostů
- administrace na adrese `/admin`: rezervace (potvrdit, zrušit, smazat), zprávy od hostů, pokoje (přidat, upravit, vybrat fotku, skrýt, smazat), texty webu

Technologie: Node.js + Express, data v souboru `data/db.json`, frontend v čistém HTML, CSS a JavaScriptu.

## Spuštění u sebe

1. Nainstaluj Node.js 20 nebo novější (https://nodejs.org).
2. Ve složce projektu spusť:
   ```
   npm install
   npm start
   ```
3. Otevři http://localhost:3000, administrace je na http://localhost:3000/admin.
   Výchozí heslo je `smrk2026` (na Renderu si nastavíš vlastní).

## Nahrání na GitHub

1. Na https://github.com/new vytvoř nový repozitář, třeba `hotel-smrkova-stran`.
2. Ve složce projektu:
   ```
   git init
   git add .
   git commit -m "Web horského hotelu"
   git branch -M main
   git remote add origin https://github.com/TVUJ-UCET/hotel-smrkova-stran.git
   git push -u origin main
   ```
   Složky `node_modules` a `data` se nenahrávají (jsou v `.gitignore`).

## Nasazení zdarma na Render

1. Přihlas se na https://render.com přes GitHub.
2. **New → Blueprint**, vyber repozitář. Render si načte `render.yaml`.
3. Vyplň proměnnou `ADMIN_PASSWORD` (heslo do administrace). `SESSION_SECRET` se vygeneruje sám.
4. Po nasazení dostaneš adresu typu `https://hotel-smrkova-stran.onrender.com`.

Případně ručně: **New → Web Service**, Build Command `npm install`, Start Command `npm start`, Instance Type Free a v Environment přidej `ADMIN_PASSWORD`.

**Na co si dát pozor na bezplatném Renderu:**
- Po 15 minutách bez návštěvy se server uspí a první načtení pak trvá asi minutu. Před ukázkou ve škole web otevři předem.
- Disk není trvalý. Při novém nasazení nebo restartu se rezervace a změny z administrace smažou a web se vrátí k výchozím datům ze `seed.js`. Na školní ukázku to stačí.

## Fotografie

Všechny fotky jsou z Pexels (licence Pexels, použití zdarma). Hotel je fiktivní, fotky jsou ilustrační.

- Chaty v zasněženém lese (úvod): https://www.pexels.com/photo/8065352/ (bayraktarserkan)
- Noční chata (kontakt): https://www.pexels.com/photo/6550352/ (Pavel Danilyuk)
- Interiéry pokojů: https://www.pexels.com/photo/34944270/ (John Moshi), /11479315/, /5439496/ (Get Lost Mike), /12513479/ a /12513480/ a /9056663/ (Matheus Bertelli), /10761020/
- Další interiéry: https://www.pexels.com/photo/38089746/ (Andrea Davis), /14465274/ a /14465273/ (AHMED AQEELY), /9056661/ a /9056703/ a /12513488/ (Matheus Bertelli), /13945431/ (Luan Gracioli), /8040655/, /10560268/, /41427704/ (IRINA), /29887320/ (Alexander Mass)
- Další fotky: https://www.pexels.com/photo/16895124/, /16895138/, /7174398/, /2114206/, /1978085/, /19862029/, /18334181/, /12193426/
