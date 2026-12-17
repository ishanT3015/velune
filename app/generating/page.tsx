import { Suspense } from "react";
import GeneratingScreen from "@/components/GeneratingScreen";

export const metadata = { title: "Creating your video — Velune" };

export default function Page() {
  return (
    <Suspense>
      <GeneratingScreen />
    </Suspense>
  );
}
