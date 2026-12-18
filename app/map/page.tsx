import type { Metadata } from "next";
import IslandMap from "./IslandMap";

export const metadata: Metadata = {
  title: "Namma Bengaluru at a glance",
  description: "Every place I went in Bangalore, 4–13 December 2026.",
};

export default function MapPage() {
  return <IslandMap />;
}
