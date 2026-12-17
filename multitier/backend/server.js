const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Gestion d'erreurs commune à toutes les routes
const route = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Cette valeur existe déjà (nom ou SKU)' });
    if (e.code === '23503') return res.status(409).json({ error: 'Opération impossible : élément lié à d\'autres données' });
    console.error(e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
const bad = (res, msg) => res.status(400).json({ error: msg });
const int = v => (Number.isInteger(Number(v)) ? Number(v) : NaN);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

/* ---------- Catégories ---------- */
app.get('/api/categories', route(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.name, COUNT(p.id)::int AS products
     FROM categories c LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id ORDER BY c.name`);
  res.json(rows);
}));

app.post('/api/categories', route(async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return bad(res, 'Le nom est obligatoire');
  const { rows } = await pool.query('INSERT INTO categories (name) VALUES ($1) RETURNING *', [name.slice(0, 100)]);
  res.status(201).json(rows[0]);
}));

app.delete('/api/categories/:id', route(async (req, res) => {
  await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

/* ---------- Produits ---------- */
app.get('/api/products', route(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.sku, p.price::float AS price, p.quantity, p.min_stock,
            p.category_id, c.name AS category
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.name`);
  res.json(rows);
}));

app.post('/api/products', route(async (req, res) => {
  const { name, sku, category_id, price, quantity, min_stock } = req.body;
  if (!name || !name.trim() || !sku || !sku.trim()) return bad(res, 'Nom et SKU obligatoires');
  const p = Number(price), q = int(quantity ?? 0), m = int(min_stock ?? 5);
  if (!(p >= 0) || !(q >= 0) || !(m >= 0)) return bad(res, 'Prix, quantité et seuil doivent être positifs');
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, category_id, price, quantity, min_stock)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [name.trim(), sku.trim().toUpperCase(), category_id || null, p, q, m]);
  if (q > 0)
    await pool.query(`INSERT INTO movements (product_id, type, quantity, note) VALUES ($1,'IN',$2,'Stock initial')`, [rows[0].id, q]);
  res.status(201).json(rows[0]);
}));

app.delete('/api/products/:id', route(async (req, res) => {
  await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

/* ---------- Mouvements de stock ---------- */
app.get('/api/movements', route(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT m.id, m.type, m.quantity, m.note, m.created_at, p.name AS product, p.sku
     FROM movements m JOIN products p ON p.id = m.product_id
     ORDER BY m.created_at DESC, m.id DESC LIMIT 50`);
  res.json(rows);
}));

app.post('/api/movements', route(async (req, res) => {
  const { product_id, type, note } = req.body;
  const qty = int(req.body.quantity);
  if (!['IN', 'OUT'].includes(type)) return bad(res, 'Type invalide');
  if (!(qty > 0)) return bad(res, 'La quantité doit être un entier positif');
  if (!product_id) return bad(res, 'Choisissez un produit');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // La condition quantity >= $1 empêche un stock négatif, même en cas d'accès concurrents
    const sql = type === 'IN'
      ? 'UPDATE products SET quantity = quantity + $1 WHERE id = $2 RETURNING quantity'
      : 'UPDATE products SET quantity = quantity - $1 WHERE id = $2 AND quantity >= $1 RETURNING quantity';
    const r = await client.query(sql, [qty, product_id]);
    if (!r.rowCount) {
      await client.query('ROLLBACK');
      return bad(res, type === 'OUT' ? 'Stock insuffisant ou produit introuvable' : 'Produit introuvable');
    }
    await client.query(
      'INSERT INTO movements (product_id, type, quantity, note) VALUES ($1,$2,$3,$4)',
      [product_id, type, qty, (note || '').trim().slice(0, 200) || null]);
    await client.query('COMMIT');
    res.status(201).json({ quantity: r.rows[0].quantity });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally { client.release(); }
}));

/* ---------- Alertes et statistiques ---------- */
app.get('/api/alerts', route(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, name, sku, quantity, min_stock FROM products
     WHERE quantity <= min_stock ORDER BY quantity ASC, name`);
  res.json(rows);
}));

app.get('/api/stats', route(async (_req, res) => {
  const [totals, byCategory, flow] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS products,
                       COALESCE(SUM(quantity),0)::int AS units,
                       COALESCE(SUM(quantity*price),0)::float AS value,
                       COUNT(*) FILTER (WHERE quantity <= min_stock)::int AS low
                FROM products`),
    pool.query(`SELECT COALESCE(c.name,'Sans catégorie') AS name, COALESCE(SUM(p.quantity),0)::int AS units
                FROM products p LEFT JOIN categories c ON c.id = p.category_id
                GROUP BY 1 ORDER BY 2 DESC`),
    pool.query(`SELECT to_char(d,'YYYY-MM-DD') AS day, SUM(i)::int AS in_qty, SUM(o)::int AS out_qty FROM (
                  SELECT created_at::date AS d,
                         CASE WHEN type='IN'  THEN quantity ELSE 0 END AS i,
                         CASE WHEN type='OUT' THEN quantity ELSE 0 END AS o
                  FROM movements WHERE created_at >= NOW() - interval '7 days'
                ) t GROUP BY d ORDER BY d`),
  ]);
  res.json({ ...totals.rows[0], byCategory: byCategory.rows, flow: flow.rows });
}));

app.listen(process.env.PORT || 3000, () => console.log('API SmartStock démarrée'));
