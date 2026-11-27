export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncH = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Обрезанная строка; не-строки превращаются в пустую строку */
export const str = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

export function slugify(name) {
  return [...name.toLowerCase()]
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const mapProduct = (r) => ({
  id: r.id,
  categoryId: r.category_id,
  categorySlug: r.category_slug,
  name: r.name,
  description: r.description,
  pricePerKg: Number(r.price_per_kg),
  imageUrl: r.image_url,
  inStock: r.in_stock,
  step: Number(r.step),
});

export const mapOrder = (r) => ({
  id: r.id,
  customerName: r.customer_name,
  phone: r.phone,
  address: r.address,
  comment: r.comment,
  goodsTotal: Number(r.goods_total),
  deliveryFee: Number(r.delivery_fee),
  total: Number(r.total),
  status: r.status,
  createdAt: r.created_at,
  items: r.items ?? [],
});

export const ORDER_STATUSES = ['new', 'confirmed', 'delivering', 'done', 'cancelled'];
