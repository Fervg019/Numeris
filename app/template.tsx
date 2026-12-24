/* Remounts on each navigation, so the page body slides in on every page change. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
