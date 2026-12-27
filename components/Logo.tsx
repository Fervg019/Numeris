/** The tagline beside the name, in the header and the footer. */
export const TAGLINE = "maths practice";

/** The numeris mark: a rounded tile with a geometric "N". It takes the accent colour of the current theme. */
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect className="lm-tile" x="2" y="2" width="60" height="60" rx="15" />
      <path className="lm-n" d="M18.5 46.5V17.5L45.5 46.5V17.5" />
    </svg>
  );
}
