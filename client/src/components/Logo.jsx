export default function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0" aria-hidden="true">
        <rect width="48" height="48" rx="11" fill={light ? '#e6bf5c' : '#146542'} />
        <path
          d="M32 27.5A11.5 11.5 0 1 1 21 12.6a8.8 8.8 0 0 0 11 14.9z"
          fill={light ? '#07251a' : '#e6bf5c'}
        />
      </svg>
      <span className="leading-none">
        <span
          className={`block font-serif text-xl font-extrabold tracking-wide ${light ? 'text-white' : 'text-brand-800'}`}
        >
          HALAL
        </span>
        <span className={`mt-0.5 block text-[11px] font-medium uppercase tracking-[0.18em] ${light ? 'text-gold-300' : 'text-gold-600'}`}>
          Свежее мясо
        </span>
      </span>
    </span>
  );
}
