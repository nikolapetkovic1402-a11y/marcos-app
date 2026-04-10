
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';

const db = new Database('orders.db');
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT DEFAULT '',
  items_json TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'nova',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const MENU = [
  { category: 'Burgeri', name: 'Special Marcos Burger', price: 860 },
  { category: 'Burgeri', name: 'BBQ Burger', price: 740 },
  { category: 'Burgeri', name: 'Classic Burger', price: 710 },
  { category: 'Burgeri', name: 'Crispy Chicken', price: 610 },

  { category: 'Tortilje', name: 'Drpano prase', price: 610 },
  { category: 'Tortilje', name: 'Burger tortilja', price: 590 },
  { category: 'Tortilje', name: 'Socna piletina', price: 540 },
  { category: 'Tortilje', name: 'Chicken wrap', price: 480 },

  { category: 'Pasta', name: 'Mac n Cheese', price: 570 },
  { category: 'Pasta', name: 'Bolonjeze spagete', price: 510 },
  { category: 'Pasta', name: 'Alfredo Chicken', price: 490 },

  { category: 'Pomfrit i prilozi', name: 'Loaded Spicy Chicken', price: 460 },
  { category: 'Pomfrit i prilozi', name: 'Loaded drpano prase', price: 510 },
  { category: 'Pomfrit i prilozi', name: 'Pomfrit XL', price: 240 },
  { category: 'Pomfrit i prilozi', name: 'Pomfrit M', price: 210 },

  { category: 'Sendvici', name: 'Sendvic drpano prase', price: 470 },
  { category: 'Sendvici', name: 'Sendvic sa piletinom', price: 410 },
  { category: 'Sendvici', name: 'Sendvic sa tunjevinom', price: 390 },
  { category: 'Sendvici', name: 'Dimljeni vrat + govedja salata', price: 610 },

  { category: 'Palacinke', name: 'Black Forest palacinke', price: 390 },
  { category: 'Palacinke', name: 'Krem + Plazma', price: 310 },
  { category: 'Palacinke', name: 'Nutela + Plazma', price: 370 },
  { category: 'Palacinke', name: 'Banoffe', price: 350 }
];

app.get('/api/menu', (req, res) => {
  res.json(MENU);
});

app.post('/api/orders', (req, res) => {
  const { customer_name, address, phone, note = '', items } = req.body || {};

  if (!customer_name || !address || !phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Nedostaju podaci za porudzbinu.' });
  }

  let total = 0;
  const normalizedItems = [];

  for (const item of items) {
    const menuItem = MENU.find(m => m.name === item.name);
    const qty = Number(item.qty || 0);
    if (!menuItem || qty <= 0) {
      return res.status(400).json({ error: 'Neispravna stavka u korpi.' });
    }
    total += menuItem.price * qty;
    normalizedItems.push({
      name: menuItem.name,
      price: menuItem.price,
      qty
    });
  }

  const stmt = db.prepare(`
    INSERT INTO orders (customer_name, address, phone, note, items_json, total, status)
    VALUES (?, ?, ?, ?, ?, ?, 'nova')
  `);

  const info = stmt.run(
    customer_name.trim(),
    address.trim(),
    phone.trim(),
    String(note || '').trim(),
    JSON.stringify(normalizedItems),
    total
  );

  res.json({
    success: true,
    order_id: info.lastInsertRowid,
    total
  });
});

app.post('/api/admin/login', (req, res) => {
  const { pin } = req.body || {};
  if (String(pin) === String(ADMIN_PIN)) {
    return res.json({ success: true });
  }
  res.status(401).json({ error: 'Pogresan PIN.' });
});

app.get('/api/admin/orders', (req, res) => {
  if (req.query.pin !== String(ADMIN_PIN)) {
    return res.status(401).json({ error: 'Nedozvoljen pristup.' });
  }

  const rows = db.prepare(`
    SELECT id, customer_name, address, phone, note, items_json, total, status, created_at
    FROM orders
    ORDER BY id DESC
  `).all();

  const orders = rows.map(row => ({
    ...row,
    items: JSON.parse(row.items_json)
  }));

  res.json(orders);
});

app.patch('/api/admin/orders/:id', (req, res) => {
  if (String(req.body?.pin || '') !== String(ADMIN_PIN)) {
    return res.status(401).json({ error: 'Nedozvoljen pristup.' });
  }

  const allowed = new Set(['nova', 'u pripremi', 'poslato', 'zavrseno']);
  const status = String(req.body?.status || '').trim().toLowerCase();

  if (!allowed.has(status)) {
    return res.status(400).json({ error: 'Neispravan status.' });
  }

  const stmt = db.prepare(`UPDATE orders SET status = ? WHERE id = ?`);
  stmt.run(status, Number(req.params.id));

  res.json({ success: true });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.listen(PORT, () => {
  console.log(`Marco's system running on port ${PORT}`);
});
