import type { Metadata } from "next";
import MealGate from "./MealGate";

export const metadata: Metadata = {
  title: "Namma Bengaluru",
  description: "Ten days in Bangalore, 4–13 December 2026.",
};

export default function BangalorePage() {
  return <MealGate />;
}
