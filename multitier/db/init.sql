CREATE TABLE IF NOT EXISTS categories (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  sku         VARCHAR(50) UNIQUE NOT NULL,
  category_id INT REFERENCES categories(id) ON DELETE RESTRICT,
  price       NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  quantity    INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_stock   INT NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movements (
  id         SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type       VARCHAR(3) NOT NULL CHECK (type IN ('IN','OUT')),
  quantity   INT NOT NULL CHECK (quantity > 0),
  note       VARCHAR(200),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO categories (name) VALUES ('Informatique'), ('Bureautique'), ('Électroménager'), ('Accessoires');

INSERT INTO products (name, sku, category_id, price, quantity, min_stock) VALUES
  ('Ordinateur portable 15"', 'INF-001', 1, 1850.00, 12, 5),
  ('Clavier sans fil',        'INF-002', 1,   45.00,  3, 10),
  ('Souris optique',          'INF-003', 1,   25.00, 40, 10),
  ('Ramette papier A4',       'BUR-001', 2,   12.50, 80, 20),
  ('Stylos (boîte de 50)',    'BUR-002', 2,   18.00,  4,  8),
  ('Bouilloire électrique',   'ELE-001', 3,   65.00, 15,  5),
  ('Câble HDMI 2 m',          'ACC-001', 4,   15.00,  0, 10),
  ('Sac à dos ordinateur',    'ACC-002', 4,   89.00, 22,  6);

INSERT INTO movements (product_id, type, quantity, note, created_at) VALUES
  (1, 'IN', 15, 'Réception fournisseur',  NOW() - interval '6 days'),
  (1, 'OUT', 3, 'Commande client',        NOW() - interval '4 days'),
  (3, 'IN', 50, 'Réception fournisseur',  NOW() - interval '5 days'),
  (3, 'OUT', 10, 'Commande client',       NOW() - interval '2 days'),
  (7, 'OUT', 20, 'Vente en gros',         NOW() - interval '3 days'),
  (2, 'OUT', 7, 'Commande client',        NOW() - interval '1 day'),
  (4, 'IN', 30, 'Réception fournisseur',  NOW() - interval '1 day');
