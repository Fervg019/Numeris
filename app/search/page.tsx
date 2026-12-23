import type { Metadata } from "next";
import { ComingSoon } from "@/components/nx/ComingSoon";

export const metadata: Metadata = { title: "Search · Numeris 4024" };

export default function SearchPage() {
  return (
    <ComingSoon
      title="Search"
      body="Search is not built yet. Open the question bank, pick a chapter, then use the question map to go straight to a question."
    />
  );
}
