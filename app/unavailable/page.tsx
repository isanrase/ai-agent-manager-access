import type { Metadata } from "next";
import { Suspense } from "react";

import { UnavailableScreen } from "./screen";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function UnavailablePage() {
  return (
    <Suspense>
      <UnavailableScreen />
    </Suspense>
  );
}
