import type { Metadata } from "next";
import { ComingSoon } from "@/components/nx/ComingSoon";

export const metadata: Metadata = { title: "Mistakes · Numeris 4024" };

export default function MistakesPage() {
  return (
    <ComingSoon
      title="Mistakes"
      body="This page is not built yet. When you mark a question as Partly or Missed in practice, it will wait for you here for a retry."
      active="mistakes"
    />
  );
}
