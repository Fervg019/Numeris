import type { Metadata } from "next";
import { ComingSoon } from "@/components/nx/ComingSoon";

export const metadata: Metadata = { title: "Mock exams · Numeris 4024" };

export default function MocksPage() {
  return (
    <ComingSoon
      title="Mock exams"
      body="This page is not built yet. You will build a paper from past-paper questions and practise it with exam timing."
      active="mocks"
    />
  );
}
