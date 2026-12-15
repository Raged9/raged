import { IM_Fell_English, IM_Fell_English_SC } from "next/font/google";
import PaperWorldLobby from "@/components/world/PaperWorldLobby";

const imFellSC = IM_Fell_English_SC({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-cartography",
  display: "swap",
});

const imFell = IM_Fell_English({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-parchment",
  display: "swap",
});

export const metadata = {
  title: "Carta Marina • Edgar ('Raged')",
  description:
    "Unfold Edgar's medieval pop-up cartography map and fly a paper glider across interactive tools and mini-games.",
};

export default function WorldPage() {
  return (
    <div className={`${imFellSC.variable} ${imFell.variable}`}>
      <PaperWorldLobby />
    </div>
  );
}
