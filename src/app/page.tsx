import type { Metadata } from "next";
import WarRoom from "@/table/WarRoom";

export const metadata: Metadata = {
  alternates: { canonical: "https://ishaanpotle.github.io/" },
};

export default function Home() {
  return <WarRoom />;
}
