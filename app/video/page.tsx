import { Suspense } from "react";
import ResultScreen from "@/components/ResultScreen";

export const metadata = { title: "Your video — Velune" };

export default function Page() {
  return (
    <Suspense>
      <ResultScreen />
    </Suspense>
  );
}
