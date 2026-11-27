import { IconClock, IconMail, IconPhone, IconPin } from '../components/Icons';
import { useStore } from '../context';

export default function Contacts() {
  const { config } = useStore();
  const s = config.store;
  const tel = s.phone.replace(/[^\d+]/g, '');

  const d = 0.006;
  const bbox = [s.mapLon - d * 1.6, s.mapLat - d, s.mapLon + d * 1.6, s.mapLat + d].join(',');
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${s.mapLat}%2C${s.mapLon}`;
  const mapLink = `https://www.openstreetmap.org/?mlat=${s.mapLat}&mlon=${s.mapLon}#map=16/${s.mapLat}/${s.mapLon}`;

  const rows = [
    { icon: IconPhone, label: 'Телефон', value: s.phone, href: s.phone ? `tel:${tel}` : null },
    { icon: IconPin, label: 'Адрес', value: s.address },
    { icon: IconClock, label: 'График работы', value: s.hours },
    { icon: IconMail, label: 'Email', value: s.email, href: s.email ? `mailto:${s.email}` : null },
  ].filter((r) => r.value);

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">Контакты</h1>
      <div className="gold-rule" />

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <ul className="space-y-4 lg:col-span-2">
          {rows.map(({ icon: Icon, label, value, href }) => (
            <li key={label} className="card flex items-start gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-gold-400/60">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</p>
                {href ? (
                  <a href={href} className="text-lg font-bold text-brand-900 hover:text-brand-700">{value}</a>
                ) : (
                  <p className="text-lg font-bold text-brand-900">{value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div className="lg:col-span-3">
          <div className="card overflow-hidden">
            <iframe
              title="Карта: расположение магазина"
              src={mapSrc}
              className="h-80 w-full border-0 sm:h-96"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          </div>
          <a href={mapLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
            Открыть карту целиком →
          </a>
        </div>
      </div>
    </div>
  );
}
