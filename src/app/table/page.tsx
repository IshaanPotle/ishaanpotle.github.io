import type { Metadata } from "next";
import WarRoom from "@/table/WarRoom";

export const metadata: Metadata = { title: "Ishaan Potle", robots: { index: false } };

export default function TablePage() {
  return <WarRoom />;
}
