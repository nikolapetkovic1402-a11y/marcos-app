# Marco's Pro Order System

Ovo je profi verzija:
- kupac narucuje kroz aplikaciju
- porudzbina se upisuje u bazu
- otvaras `/admin` na drugom telefonu
- vidis sve porudzbine sistemski
- menjas status: nova / u pripremi / poslato / zavrseno

## Sta dobijas
- `public/index.html` = kupacka aplikacija
- `public/admin.html` = admin panel
- `server.js` = backend
- `orders.db` se pravi automatski

## Pokretanje
1. instaliraj Node.js
2. otvori folder
3. pokreni:
   npm install
   npm start

## Admin PIN
Po defaultu: `1234`

Za sigurnije pokretanje:
- Windows PowerShell:
  $env:ADMIN_PIN="4321"; npm start
- Linux/macOS:
  ADMIN_PIN=4321 npm start

## Deploy
Najlakse:
- Railway
- Render

## Napomena
Ovo je pravi sistem sa backendom i bazom.
Nije App Store aplikacija, ali radi kao ozbiljan order panel i mozes ga otvoriti sa drugog telefona.
