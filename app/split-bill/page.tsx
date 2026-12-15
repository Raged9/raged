import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import SplitBillApp from "@/components/tools/SplitBillApp";

export const metadata = {
  title: "Split Bill Diner • Edgar ('Raged')",
  description:
    "Mobile-first split bill calculator for group hangouts — assign dishes, split tax/service/discounts proportionally, and share crisp receipts.",
};

export default function SplitBillPage() {
  return (
    <main className="min-h-screen relative flex flex-col bg-bg text-fg px-4 py-5 sm:py-8">
      {/* Subtle vertical dashed page margins on wide desktop */}
      <div className="hidden xl:block h-full min-h-screen z-0 absolute left-16 border text-base/10 border-long-dashed pointer-events-none" />
      <div className="hidden xl:block h-full min-h-screen z-0 absolute right-16 border text-base/10 border-long-dashed pointer-events-none" />

      {/* Top Navigation Bar */}
      <header className="w-full max-w-md lg:max-w-5xl mx-auto flex items-center justify-between pb-4 mb-4 sm:mb-6 border-b border-base/10 relative z-10">
        <Link
          href="/"
          className="font-bold text-xl tracking-tight text-fg hover:opacity-80 transition-opacity"
        >
          edgar<span className="text-fg/40">.</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/world"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full bg-surface-muted hover:bg-base/10 text-fg border border-base/10 transition-all"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Paper World</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full bg-surface-muted hover:bg-base/10 text-fg/80 border border-base/10 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Home</span>
            <span className="sm:hidden">Home</span>
          </Link>
        </div>
      </header>

      {/* Main Split Bill App */}
      <div className="flex-1 w-full relative z-10">
        <SplitBillApp />
      </div>
    </main>
  );
}
