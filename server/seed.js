// Начальный каталог. Цены и описания — ПРИМЕРНЫЕ: владелец меняет их в админ-панели.
// Отзывы намеренно не создаются: на сайте показываются только реальные отзывы покупателей.

const CATEGORIES = [
  { slug: 'govyadina', name: 'Говядина', emoji: '🥩' },
  { slug: 'baranina', name: 'Баранина', emoji: '🐑' },
  { slug: 'kurica', name: 'Домашняя курица', emoji: '🐔' },
  { slug: 'farsh', name: 'Фарш', emoji: '🫓' },
  { slug: 'nabory', name: 'Мясные наборы', emoji: '🧺' },
];

// [категория, название, описание, цена ₽/кг, картинка, шаг веса (кг)]
const PRODUCTS = [
  ['govyadina', 'Вырезка говяжья', 'Нежная постная часть для стейков, медальонов и быстрой жарки.', 1890, 'beef-steak', 0.5],
  ['govyadina', 'Лопатка говяжья', 'Универсальный кусок для тушения, гуляша, супов и рагу.', 790, 'beef-chunk', 0.5],
  ['govyadina', 'Рёбра говяжьи', 'Мясистые рёбра для запекания, томления и наваристого бульона.', 650, 'beef-ribs', 0.5],
  ['govyadina', 'Голяшка говяжья', 'Для холодца, наваристых супов и долгого тушения.', 590, 'beef-shank', 0.5],

  ['baranina', 'Нога баранья', 'Классический кусок для запекания целиком или нарезки на шашлык.', 1190, 'lamb-leg', 0.5],
  ['baranina', 'Лопатка баранья', 'Сочная часть для плова, тушения и запекания.', 990, 'lamb-shoulder', 0.5],
  ['baranina', 'Рёбрышки бараньи', 'Для гриля, мангала и запекания в духовке.', 1090, 'lamb-rack', 0.5],
  ['baranina', 'Каре ягнёнка', 'Рёбрышки на косточке для запекания и гриля.', 1690, 'lamb-carre', 0.5],

  ['kurica', 'Тушка домашней курицы', 'Целая тушка для бульона, запекания и жаркого.', 420, 'chicken-whole', 0.5],
  ['kurica', 'Грудка куриная', 'Постное мясо для отбивных, салатов и диетических блюд.', 520, 'chicken-breast', 0.5],
  ['kurica', 'Окорочка куриные', 'Для запекания, жарки и тушения.', 340, 'chicken-legs', 0.5],
  ['kurica', 'Крылья куриные', 'Для гриля, духовки и закусок.', 310, 'chicken-wings', 0.5],

  ['farsh', 'Фарш говяжий', 'Свежий говяжий фарш для котлет, тефтелей и соусов.', 690, 'mince-beef', 0.5],
  ['farsh', 'Фарш бараний', 'Для люля-кебаб, самсы, чебуреков и мантов.', 790, 'mince-lamb', 0.5],
  ['farsh', 'Фарш домашний', 'Смесь говядины и баранины для котлет, пельменей и голубцов.', 740, 'mince-mix', 0.5],

  ['nabory', 'Набор для шашлыка', 'Баранина и говядина, нарезанные для шашлыка. Маринуйте по своему рецепту.', 980, 'set-bbq', 1],
  ['nabory', 'Набор для бешбармака', 'Баранина на кости и говядина для классического бешбармака.', 880, 'set-beshbarmak', 1],
  ['nabory', 'Семейный набор', 'Говядина, курица и фарш — основа для обедов на всю неделю.', 760, 'set-family', 1],
];

export async function seedIfEmpty(pool) {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM categories');
  if (rows[0].n > 0) return false;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ids = {};
    for (const [i, c] of CATEGORIES.entries()) {
      const r = await client.query(
        'INSERT INTO categories (slug, name, emoji, sort_order) VALUES ($1,$2,$3,$4) RETURNING id',
        [c.slug, c.name, c.emoji, i],
      );
      ids[c.slug] = r.rows[0].id;
    }
    for (const [cat, name, description, price, image, step] of PRODUCTS) {
      await client.query(
        `INSERT INTO products (category_id, name, description, price_per_kg, image_url, step)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [ids[cat], name, description, price, `/img/${image}.svg`, step],
      );
    }
    await client.query('COMMIT');
    return true;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
