import type { Metadata } from "next";

import OfflineLibrary from "@/components/offline/OfflineLibrary";

export const metadata: Metadata = {
  title: "Livros no aparelho · Rainbound",
  robots: { index: false },
};

export default function OfflinePage() {
  return <OfflineLibrary />;
}
