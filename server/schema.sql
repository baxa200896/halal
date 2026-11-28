CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL UNIQUE,
  emoji       TEXT NOT NULL DEFAULT '',
  sort_order  INT  NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id           SERIAL PRIMARY KEY,
  category_id  INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  price_per_kg NUMERIC(10,2) NOT NULL CHECK (price_per_kg > 0),
  image_url    TEXT NOT NULL DEFAULT '',
  in_stock     BOOLEAN NOT NULL DEFAULT TRUE,
  step         NUMERIC(4,2) NOT NULL DEFAULT 0.5 CHECK (step > 0 AND step <= 10),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id            SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone         TEXT NOT NULL,
  address       TEXT NOT NULL,
  comment       TEXT NOT NULL DEFAULT '',
  goods_total   NUMERIC(12,2) NOT NULL,
  delivery_fee  NUMERIC(10,2) NOT NULL DEFAULT 0,
  total         NUMERIC(12,2) NOT NULL,
  status        TEXT NOT NULL DEFAULT 'new'
                CHECK (status IN ('new','confirmed','delivering','done','cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   INT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  price_per_kg NUMERIC(10,2) NOT NULL,
  weight_kg    NUMERIC(6,3) NOT NULL,
  line_total   NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id         SERIAL PRIMARY KEY,
  author     TEXT NOT NULL,
  rating     INT  NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text       TEXT NOT NULL,
  approved   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admins (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  token_version INT NOT NULL DEFAULT 0
);

-- Для уже существующей базы: колонка добавляется при каждом запуске, если её нет.
-- Увеличение версии сразу аннулирует все выданные токены (выход, смена пароля).
ALTER TABLE admins ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_date ON orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON reviews (approved, created_at DESC);
