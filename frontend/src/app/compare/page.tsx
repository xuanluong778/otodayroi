import { Suspense } from "react";
import ComparePageClient from "./ComparePageClient";

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="compare-page__status">Đang tải...</div>}>
      <ComparePageClient />
    </Suspense>
  );
}
