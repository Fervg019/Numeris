import type { Metadata } from "next";
import { Head, Foot } from "@/components/Chrome";
import { SearchView } from "@/components/SearchView";

export const metadata: Metadata = {
  title: "Search · numeris 4024",
  description:
    "Search all 1,506 Cambridge O Level Mathematics (4024) practice questions by word, topic or question number.",
};

export default function SearchPage() {
  return (
    <>
      <Head active="search" />
      <main id="main" tabIndex={-1}>
        <SearchView />
      </main>
      <Foot />
    </>
  );
}
