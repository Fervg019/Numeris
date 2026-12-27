/** The tagline beside the name, in the header and the footer. */
export const TAGLINE = "maths practice";

/** The numeris mark: a refined tile with a geometric "N" and a small prime mark. */
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lm-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop
            offset="100%"
            stopColor="color-mix(in srgb, var(--accent) 62%, #000000)"
          />
        </linearGradient>
      </defs>
      <rect
        className="lm-tile"
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        fill="url(#lm-grad)"
      />
      <rect
        className="lm-highlight"
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        fill="none"
      />
      <path className="lm-n" d="M19 46V18L45 46V18" />
      <circle className="lm-prime" cx="46" cy="15" r="2.6" />
    </svg>
  );
}
