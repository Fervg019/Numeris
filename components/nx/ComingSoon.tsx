import Link from "next/link";
import { TopBar, type NxSection } from "./TopBar";

export function ComingSoon({
  title,
  body,
  active,
}: {
  title: string;
  body: string;
  active?: NxSection;
}) {
  return (
    <div className="nx">
      <TopBar active={active} />
      <main className="nx-stub">
        <h1>{title}</h1>
        <p>{body}</p>
        <Link className="nx-btn nx-btn-primary nx-btn-lg" href="/bank">
          Open the question bank
        </Link>
      </main>
    </div>
  );
}
