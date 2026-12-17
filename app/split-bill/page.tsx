import Link from "next/link";
import { Patrick_Hand } from "next/font/google";
import { ArrowLeft, Compass } from "lucide-react";
import SplitBillApp from "@/components/tools/SplitBillApp";

const patrickHand = Patrick_Hand({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pencil",
  display: "swap",
});

export const metadata = {
  title: "Split Bill",
  description:
    "Mobile-first stacked notepad split bill calculator — add people, assign dishes, split tax/service/discounts proportionally, and share crisp receipts.",
};

export default function SplitBillPage() {
  return (
    <main
      className={`${patrickHand.variable} min-h-screen relative flex flex-col bg-[#E8E2D6] dark:bg-[#151517] text-[#23211E] dark:text-[#EFECE6] px-3.5 sm:px-6 py-5 sm:py-8 overflow-x-clip`}
    >
      {/* Subtle stationery desk dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-45 dark:opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(35, 33, 30, 0.18) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Top Navigation Bar */}
      <header className="w-full max-w-md lg:max-w-5xl mx-auto flex items-center justify-between pb-4 mb-6 sm:mb-9 border-b border-[#23211E]/15 dark:border-white/10 relative z-10">
        <Link
          href="/"
          className="font-bold text-xl tracking-tight text-[#23211E] dark:text-[#F4F1EA] hover:opacity-80 transition-opacity"
        >
          edgar<span className="opacity-40">.</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/world"
            className="font-pencil inline-flex items-center gap-1.5 text-[15px] px-3.5 py-1.5 rounded-md bg-[#FDFBF4] dark:bg-[#232220] hover:bg-[#F5EFE0] dark:hover:bg-[#2D2B28] text-[#23211E] dark:text-[#F4F1EA] border border-[#23211E]/20 dark:border-white/15 shadow-[2px_2px_0_rgba(35,33,30,0.14)] transition-all"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Paper World</span>
          </Link>

          <Link
            href="/"
            className="font-pencil inline-flex items-center gap-1.5 text-[15px] px-3.5 py-1.5 rounded-md bg-[#FDFBF4] dark:bg-[#232220] hover:bg-[#F5EFE0] dark:hover:bg-[#2D2B28] text-[#23211E]/85 dark:text-[#F4F1EA]/85 border border-[#23211E]/20 dark:border-white/15 shadow-[2px_2px_0_rgba(35,33,30,0.14)] transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Home</span>
            <span className="sm:hidden">Home</span>
          </Link>
        </div>
      </header>

      {/* Main Split Bill Notepad App */}
      <div className="flex-1 w-full relative z-10">
        <SplitBillApp />
      </div>
    </main>
  );
}
