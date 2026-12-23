import type { Metadata } from "next";
import { Head, Foot } from "@/components/Chrome";
import { SearchView } from "@/components/SearchView";

export const metadata: Metadata = {
  title: "Search · numeris 4024",
};

export default function SearchPage() {
  return (
    <>
      <Head active="search" />
      <main>
        <SearchView />
      </main>
      <Foot />
    </>
  );
}
