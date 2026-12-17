"use client";

import React, { useMemo, useState, useRef, useLayoutEffect } from "react";
import {
  Plus,
  Trash2,
  Users,
  UtensilsCrossed,
  Receipt,
  Check,
  Copy,
  Share2,
  Download,
  RotateCcw,
  Percent,
  Minus,
  CheckCircle2,
  X,
} from "lucide-react";

interface Person {
  id: string;
  name: string;
  paid: boolean;
}

interface BillItem {
  id: string;
  name: string;
  price: number; // unit price in IDR
  qty: number;
  assignedIds: string[];
}

function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/* =========================================================================
   DECORATIVE STATIONERY HARDWARE: TRUE 2-LAYER 3D COILED SPIRAL WIRE BINDING
   Back half sits BEHIND the top paper sheet (z-5), front half arches OVER
   the top edge of the paper (z-20) and dives cleanly into each punched hole.
   ========================================================================= */

function SpiralBackLoops({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 inset-x-0 px-5 sm:px-8 flex items-start justify-between gap-2 z-[5]"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="relative w-4 sm:w-[18px] h-1 shrink-0">
          <svg
            width="32"
            height="54"
            viewBox="0 0 32 54"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -top-[20px] left-1/2 -translate-x-1/2 overflow-visible"
          >
            {/* Rear coil wire rising up from BEHIND the paper edge to top apex */}
            <path
              d="M21 34 C25 22 24.5 7.5 16 4"
              stroke="#2C2926"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M21 34 C25 22 24.5 7.5 16 4"
              stroke="#57534C"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

function SpiralFrontLoops({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 inset-x-0 px-5 sm:px-8 flex items-start justify-between gap-2 z-20"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="relative w-4 sm:w-[18px] h-1 shrink-0">
          <svg
            width="32"
            height="54"
            viewBox="0 0 32 54"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -top-[20px] left-1/2 -translate-x-1/2 overflow-visible"
          >
            {/* Soft shadow cast by front wire onto top paper margin */}
            <path
              d="M11 20 C9.5 28 11.5 37 16 42"
              stroke="#1E1B17"
              strokeWidth="4.4"
              strokeLinecap="round"
              opacity="0.2"
              transform="translate(2.5, 2)"
            />
            {/* Front helical spring wire arching OVER the top paper edge into the hole */}
            <path
              d="M16 4 C9 6 7.5 18 9.6 29 C11 36.2 13.4 40.4 16 42"
              stroke="#23211E"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            {/* Brushed steel mid-tone */}
            <path
              d="M16 4 C9 6 7.5 18 9.6 29 C11 36.2 13.4 40.4 16 42"
              stroke="#6B675F"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Bright cylindrical metallic highlight along wire crest */}
            <path
              d="M15.4 4.8 C10.2 6.8 8.7 17.8 10.4 28 C11.6 34.5 13.5 38.4 15.2 40.2"
              stroke="#E6E2D9"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

function PunchedHolesHeader({ count = 8 }: { count?: number }) {
  return (
    <div className="relative h-[44px] pt-[14px] px-5 sm:px-8 border-b border-[#D9D0BC] bg-[#FAF6EA] rounded-t-[3px]">
      <div className="flex items-center justify-between gap-2">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className="relative flex items-center justify-center w-4 h-4 sm:w-[18px] sm:h-4 shrink-0"
          >
            <span className="w-4 h-4 rounded-full bg-[#E8E2D6] dark:bg-[#151517] border border-[#BEB39B] shadow-[inset_0_2px_4px_rgba(24,20,14,0.45)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function StackedNotepad({
  children,
  holeCount = 8,
  showMarginLine = true,
  sheetRef,
  className = "",
}: {
  children: React.ReactNode;
  holeCount?: number;
  showMarginLine?: boolean;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      {/* Bottom stacked sheet #3 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[3px] bg-[#E5DDC8] border border-[#C5B99F] translate-x-[6px] translate-y-[8px] sm:translate-x-[9px] sm:translate-y-[10px] rotate-[1.1deg] shadow-[0_10px_24px_rgba(24,20,14,0.14)]"
      />
      {/* Middle stacked sheet #2 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[3px] bg-[#F2ECDA] border border-[#CEC3AA] -translate-x-[3px] translate-y-[4px] sm:-translate-x-[4px] sm:translate-y-[5px] -rotate-[0.75deg] shadow-[0_6px_16px_rgba(24,20,14,0.1)]"
      />

      {/* Spiral wire BACK half (physically tucked behind the top paper sheet) */}
      <SpiralBackLoops count={holeCount} />

      {/* Active top paper sheet */}
      <div className="relative z-10 rounded-[3px] bg-[#FDFBF4] border border-[#C8BDA4] text-[#23211E] shadow-[0_14px_30px_rgba(24,20,14,0.15),0_2px_0_#EBE3CF,0_4px_0_#DDD2B9]">
        {/* Top punched binder holes strip */}
        <PunchedHolesHeader count={holeCount} />

        {/* Ruled content sheet: 32px baseline grid starts cleanly at y = 0 here */}
        <div ref={sheetRef} className="relative notepad-ruled rounded-b-[3px]">
          {showMarginLine && (
            <div
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute top-0 bottom-0 left-9 w-px bg-[#8D99A8]/25"
            />
          )}
          <div className="relative z-10">{children}</div>
        </div>
      </div>

      {/* Spiral wire FRONT half (arches cleanly OVER top edge into each hole) */}
      <SpiralFrontLoops count={holeCount} />
    </div>
  );
}

export default function SplitBillApp() {
  const [billTitle, setBillTitle] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [items, setItems] = useState<BillItem[]>([]);
  const [paidById, setPaidById] = useState<string>("");

  // People input
  const [newPersonName, setNewPersonName] = useState("");

  // Add item form
  const [itemName, setItemName] = useState("");
  const [itemPriceRaw, setItemPriceRaw] = useState("");
  const [itemQty, setItemQty] = useState(1);
  const [draftAssignedIds, setDraftAssignedIds] = useState<string[]>([]);

  // Tax, Service & Discount
  const [servicePct, setServicePct] = useState<number>(0);
  const [taxPct, setTaxPct] = useState<number>(0);
  const [discountMode, setDiscountMode] = useState<"amount" | "percent">("amount");
  const [discountRaw, setDiscountRaw] = useState<string>("");

  // Mobile tab view switcher (edit vs receipt)
  const [mobileTab, setMobileTab] = useState<"edit" | "receipt">("edit");
  const [copied, setCopied] = useState(false);

  const itemNameInputRef = useRef<HTMLInputElement>(null);
  const mainSheetRef = useRef<HTMLDivElement>(null);

  // Snap major section headings onto exact 32px notebook ruled lines
  // while letting inputs, buttons, and chips breathe naturally!
  useLayoutEffect(() => {
    const snapHeadings = () => {
      const sheet = mainSheetRef.current;
      if (!sheet || sheet.offsetParent === null) return;
      const sheetTop = sheet.getBoundingClientRect().top;
      const sections = sheet.querySelectorAll<HTMLElement>("[data-snap-section]");
      const minGap = 24;
      sections.forEach((sec) => {
        sec.style.marginTop = `${minGap}px`;
        const relTop = Math.round(sec.getBoundingClientRect().top - sheetTop);
        const rem = ((relTop % 32) + 32) % 32;
        const delta = rem === 0 ? 0 : 32 - rem;
        sec.style.marginTop = `${minGap + delta}px`;
      });
    };

    snapHeadings();
    const sheet = mainSheetRef.current;
    if (!sheet || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => snapHeadings());
    ro.observe(sheet);
    return () => ro.disconnect();
  }, [people.length, items.length, mobileTab, discountMode]);

  // =========================================================================
  // HANDLERS: PEOPLE
  // =========================================================================
  const handleAddPerson = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPersonName.trim();
    if (!trimmed) return;
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextPerson: Person = { id, name: trimmed, paid: false };
    setPeople((prev) => [...prev, nextPerson]);
    setDraftAssignedIds((prev) => [...prev, id]);
    if (!paidById) setPaidById(id);
    setNewPersonName("");
  };

  const handleRemovePerson = (id: string) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
    setDraftAssignedIds((prev) => prev.filter((pid) => pid !== id));
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        assignedIds: it.assignedIds.filter((pid) => pid !== id),
      }))
    );
    if (paidById === id) {
      const remaining = people.find((p) => p.id !== id);
      setPaidById(remaining?.id ?? "");
    }
  };

  const handleTogglePaid = (id: string) => {
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, paid: !p.paid } : p)));
  };

  // =========================================================================
  // HANDLERS: ITEMS & INLINE ASSIGNMENT
  // =========================================================================
  const toggleDraftAssignee = (pid: string) => {
    setDraftAssignedIds((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
    );
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = itemName.trim();
    const price = parseNumericInput(itemPriceRaw);
    if (!name || price <= 0) return;

    const validAssigned = draftAssignedIds.filter((id) => people.some((p) => p.id === id));
    const fallbackAssigned =
      validAssigned.length > 0 ? validAssigned : people.map((p) => p.id);

    const nextItem: BillItem = {
      id: `i-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      price,
      qty: Math.max(1, itemQty),
      assignedIds: fallbackAssigned,
    };

    setItems((prev) => [...prev, nextItem]);
    setItemName("");
    setItemPriceRaw("");
    setItemQty(1);
    itemNameInputRef.current?.focus();
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, qty: Math.max(1, it.qty + delta) } : it))
    );
  };

  const handleToggleItemPerson = (itemId: string, personId: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const exists = it.assignedIds.includes(personId);
        return {
          ...it,
          assignedIds: exists
            ? it.assignedIds.filter((pid) => pid !== personId)
            : [...it.assignedIds, personId],
        };
      })
    );
  };

  const handleAssignAllToItem = (itemId: string) => {
    const allIds = people.map((p) => p.id);
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? {
              ...it,
              assignedIds: it.assignedIds.length === allIds.length ? [] : allIds,
            }
          : it
      )
    );
  };

  const handleResetEmpty = () => {
    setBillTitle("");
    setPeople([]);
    setItems([]);
    setDraftAssignedIds([]);
    setPaidById("");
    setServicePct(0);
    setTaxPct(0);
    setDiscountRaw("");
  };

  // =========================================================================
  // PROPORTIONAL SPLIT BILL CALCULATION ENGINE
  // =========================================================================
  const summary = useMemo(() => {
    const subtotal = items.reduce((acc, it) => acc + it.price * it.qty, 0);

    const rawDiscountNum =
      discountMode === "amount"
        ? parseNumericInput(discountRaw)
        : Math.min(100, Math.max(0, parseFloat(discountRaw) || 0));

    const discountAmount =
      discountMode === "amount"
        ? Math.min(subtotal, rawDiscountNum)
        : subtotal * (rawDiscountNum / 100);

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const serviceAmount = afterDiscount * (servicePct / 100);
    // Standard Indonesian café PB1/PPN applies on (subtotal - discount + service)
    const taxAmount = (afterDiscount + serviceAmount) * (taxPct / 100);
    const grandTotal = afterDiscount + serviceAmount + taxAmount;

    const unassignedTotal = items
      .filter((it) => it.assignedIds.length === 0)
      .reduce((acc, it) => acc + it.price * it.qty, 0);

    const assignedSubtotal = subtotal - unassignedTotal;

    const perPerson = people.map((person) => {
      const shares: Array<{
        itemId: string;
        name: string;
        qty: number;
        splitCount: number;
        shareAmount: number;
      }> = [];

      let personSub = 0;
      for (const it of items) {
        if (it.assignedIds.includes(person.id) && it.assignedIds.length > 0) {
          const lineTotal = it.price * it.qty;
          const shareAmount = lineTotal / it.assignedIds.length;
          personSub += shareAmount;
          shares.push({
            itemId: it.id,
            name: it.name,
            qty: it.qty,
            splitCount: it.assignedIds.length,
            shareAmount,
          });
        }
      }

      const ratio = assignedSubtotal > 0 ? personSub / assignedSubtotal : 0;
      const personDiscount = discountAmount * ratio;
      const personService = serviceAmount * ratio;
      const personTax = taxAmount * ratio;
      const totalDue = Math.max(0, personSub - personDiscount + personService + personTax);

      return {
        person,
        shares,
        subtotal: personSub,
        discount: personDiscount,
        service: personService,
        tax: personTax,
        totalDue,
      };
    });

    return {
      subtotal,
      discountAmount,
      serviceAmount,
      taxAmount,
      grandTotal,
      unassignedTotal,
      perPerson,
    };
  }, [items, people, servicePct, taxPct, discountMode, discountRaw]);

  const payerName = people.find((p) => p.id === paidById)?.name;

  // =========================================================================
  // SHARE / COPY WHATSAPP SUMMARY & DOWNLOAD PNG RECEIPT
  // =========================================================================
  const buildWhatsAppText = () => {
    const lines: string[] = [];
    lines.push(`🧾 *SPLIT BILL — ${billTitle || "Hangout"}*`);
    lines.push(`────────────────────`);
    summary.perPerson.forEach((entry) => {
      if (entry.shares.length === 0 && entry.totalDue <= 0) return;
      const statusTag = entry.person.paid ? " ✅" : "";
      lines.push(`*${entry.person.name}*${statusTag}: *${formatIDR(entry.totalDue)}*`);
      entry.shares.forEach((sh) => {
        const splitLabel = sh.splitCount > 1 ? ` (1/${sh.splitCount})` : "";
        const qtyLabel = sh.qty > 1 ? `${sh.qty}× ` : "";
        lines.push(`  • ${qtyLabel}${sh.name}${splitLabel} — ${formatIDR(sh.shareAmount)}`);
      });
      if (entry.service > 0 || entry.tax > 0 || entry.discount > 0) {
        const extras: string[] = [];
        if (entry.discount > 0) extras.push(`Disc -${formatIDR(entry.discount)}`);
        if (entry.service > 0) extras.push(`Svc ${formatIDR(entry.service)}`);
        if (entry.tax > 0) extras.push(`Tax ${formatIDR(entry.tax)}`);
        lines.push(`  _↳ ${extras.join(" · ")}_`);
      }
      lines.push("");
    });
    lines.push(`────────────────────`);
    lines.push(`Subtotal: ${formatIDR(summary.subtotal)}`);
    if (summary.discountAmount > 0) lines.push(`Diskon: -${formatIDR(summary.discountAmount)}`);
    if (summary.serviceAmount > 0)
      lines.push(`Service (${servicePct}%): ${formatIDR(summary.serviceAmount)}`);
    if (summary.taxAmount > 0) lines.push(`Pajak (${taxPct}%): ${formatIDR(summary.taxAmount)}`);
    lines.push(`*GRAND TOTAL: ${formatIDR(summary.grandTotal)}*`);
    if (payerName) {
      lines.push(`\n💳 Transfer ke: *${payerName}*`);
    }
    return lines.join("\n");
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleNativeShare = async () => {
    const text = buildWhatsAppText();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Split Bill — ${billTitle || "Catatan"}`,
          text,
        });
        return;
      } catch {
        // User cancelled share sheet
      }
    }
    handleCopySummary();
  };

  const handleDownloadReceiptPng = () => {
    const width = 640;
    const activePeople = summary.perPerson.filter((e) => e.shares.length > 0 || e.totalDue > 0);
    const estLines = 15 + activePeople.reduce((acc, e) => acc + 3 + e.shares.length, 0);
    const height = Math.max(540, estLines * 32 + 160);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm cream notepad paper backdrop
    ctx.fillStyle = "#FDFBF4";
    ctx.fillRect(0, 0, width, height);

    // Subtle horizontal ruled notebook lines (every 32px)
    ctx.strokeStyle = "rgba(116, 130, 148, 0.2)";
    ctx.lineWidth = 1;
    for (let ly = 96; ly < height - 20; ly += 32) {
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(width, ly);
      ctx.stroke();
    }

    // Top punched holes + spiral wire loops
    const holeCount = 7;
    for (let i = 0; i < holeCount; i++) {
      const hx = 68 + ((width - 136) / (holeCount - 1)) * i;
      ctx.beginPath();
      ctx.arc(hx, 34, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#E4DEC9";
      ctx.fill();
      ctx.strokeStyle = "#BDB29B";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Wire loop entering the hole
      ctx.beginPath();
      ctx.moveTo(hx - 6, 4);
      ctx.quadraticCurveTo(hx - 10, 20, hx, 34);
      ctx.strokeStyle = "#3A3733";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Perforation line beneath holes
    ctx.strokeStyle = "rgba(145, 135, 118, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(20, 62);
    ctx.lineTo(width - 20, 62);
    ctx.stroke();
    ctx.setLineDash([]);

    const padX = 48;
    let y = 90;
    const ink = "#23211E";
    const muted = "#645E54";

    ctx.fillStyle = ink;
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText("CATATAN SPLIT BILL", width / 2, y);
    y += 32;
    ctx.fillStyle = muted;
    ctx.font = "15px monospace";
    ctx.fillText(
      `${(billTitle || "HANGOUT").toUpperCase()} • ${new Date().toLocaleDateString("id-ID")}`,
      width / 2,
      y
    );
    y += 32;

    const drawDash = () => {
      ctx.strokeStyle = "rgba(35,33,30,0.3)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(padX, y - 10);
      ctx.lineTo(width - padX, y - 10);
      ctx.stroke();
      ctx.setLineDash([]);
      y += 20;
    };

    drawDash();

    activePeople.forEach((entry) => {
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = "bold 17px monospace";
      ctx.fillText(
        `${entry.person.name.toUpperCase()}${entry.person.paid ? " [LUNAS]" : ""}`,
        padX,
        y
      );
      ctx.textAlign = "right";
      ctx.fillText(formatIDR(entry.totalDue), width - padX, y);
      y += 32;

      ctx.font = "14px monospace";
      ctx.fillStyle = muted;
      entry.shares.forEach((sh) => {
        ctx.textAlign = "left";
        const splitText = sh.splitCount > 1 ? ` (1/${sh.splitCount})` : "";
        const qtyText = sh.qty > 1 ? `${sh.qty}× ` : "";
        ctx.fillText(`  - ${qtyText}${sh.name}${splitText}`, padX, y);
        ctx.textAlign = "right";
        ctx.fillText(formatIDR(sh.shareAmount), width - padX, y);
        y += 32;
      });
    });

    drawDash();

    const drawTotalRow = (label: string, val: string, bold = false) => {
      ctx.font = bold ? "bold 20px monospace" : "15px monospace";
      ctx.fillStyle = bold ? ink : muted;
      ctx.textAlign = "left";
      ctx.fillText(label, padX, y);
      ctx.textAlign = "right";
      ctx.fillText(val, width - padX, y);
      y += 32;
    };

    drawTotalRow("SUBTOTAL", formatIDR(summary.subtotal));
    if (summary.discountAmount > 0) drawTotalRow("DISKON", `-${formatIDR(summary.discountAmount)}`);
    if (summary.serviceAmount > 0)
      drawTotalRow(`SERVICE (${servicePct}%)`, formatIDR(summary.serviceAmount));
    if (summary.taxAmount > 0)
      drawTotalRow(`PAJAK (${taxPct}%)`, formatIDR(summary.taxAmount));
    drawTotalRow("GRAND TOTAL", formatIDR(summary.grandTotal), true);

    if (payerName) {
      y += 10;
      ctx.textAlign = "center";
      ctx.font = "bold 16px monospace";
      ctx.fillStyle = ink;
      ctx.fillText(`TRANSFER KE: ${payerName.toUpperCase()}`, width / 2, y);
    }

    const link = document.createElement("a");
    link.download = `split-bill-${(billTitle || "catatan").toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="font-pencil w-full max-w-md lg:max-w-5xl mx-auto pb-28 lg:pb-12 pt-5 sm:pt-7">
      {/* Mobile Index Tabs */}
      <div className="lg:hidden flex items-end gap-2 px-2 mb-8">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex-1 py-2.5 px-3 rounded-t-md border border-b-2 text-[17px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mobileTab === "edit"
              ? "bg-[#FDFBF4] text-[#23211E] border-[#23211E]/40 border-b-[#FDFBF4] shadow-[0_-2px_8px_rgba(24,20,14,0.08)] -translate-y-0.5"
              : "bg-[#E7DFCB] text-[#5B554C] border-[#C5B99F] border-b-[#C5B99F]"
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          <span>Catat ({items.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("receipt")}
          className={`flex-1 py-2.5 px-3 rounded-t-md border border-b-2 text-[17px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
            mobileTab === "receipt"
              ? "bg-[#FDFBF4] text-[#23211E] border-[#23211E]/40 border-b-[#FDFBF4] shadow-[0_-2px_8px_rgba(24,20,14,0.08)] -translate-y-0.5"
              : "bg-[#E7DFCB] text-[#5B554C] border-[#C5B99F] border-b-[#C5B99F]"
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Struk ({people.length})</span>
        </button>
      </div>

      {/* Main Layout: 1 Column on Mobile, 2 Stacked Spiral Notepads Side-by-Side on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-9 items-start">
        {/* ===============================================================
            LEFT COLUMN: MAIN SPIRAL RULED NOTEPAD (STRICT 32px LINE RHYTHM)
           =============================================================== */}
        <div
          className={`lg:col-span-7 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          <StackedNotepad holeCount={8} showMarginLine sheetRef={mainSheetRef}>
            <div className="px-4 sm:pl-14 sm:pr-7 pt-0 pb-10">
              {/* NOTEPAD HEADER: BILL TITLE & RESET — sits pixel-exact on ruled lines 1 & 2 */}
              <div>
                <div className="h-8 flex items-end justify-between gap-3 pb-[3px]">
                  <label
                    htmlFor="bill-title-input"
                    className="text-[13px] uppercase tracking-wider text-[#6A6358] leading-none"
                  >
                    Catatan Makan / Nama Tempat
                  </label>
                  <button
                    type="button"
                    onClick={handleResetEmpty}
                    title="Bersihkan catatan"
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F4EEDC] hover:bg-[#EAE1CA] text-[14px] text-[#3F3B35] border border-[#23211E]/25 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
                <div className="h-8 flex items-end pb-[2px]">
                  <input
                    id="bill-title-input"
                    type="text"
                    value={billTitle}
                    onChange={(e) => setBillTitle(e.target.value)}
                    placeholder="Contoh: Kopi Sore, Makan Siang..."
                    className="w-full h-8 bg-transparent text-[24px] sm:text-[26px] leading-[32px] text-[#23211E] placeholder:text-[#968E80] focus:outline-none"
                  />
                </div>
              </div>

              {/* 1. PEOPLE SECTION — heading snaps automatically onto a 32px ruled line */}
              <section data-snap-section="true" className="space-y-3.5">
                <div className="h-8 flex items-end justify-between gap-2 pb-[3px]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded bg-[#F2ECDA] border border-[#23211E]/30 text-[#23211E] flex items-center justify-center">
                      <Users className="w-3.5 h-3.5" />
                    </span>
                    <h2 className="text-[21px] sm:text-[22px] text-[#23211E] leading-none">
                      1. Siapa Aja yang Ikut?
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-[#645E54] bg-[#F2ECDA] border border-[#23211E]/20 px-2 py-0.5 rounded">
                    {people.length} org
                  </span>
                </div>

                {/* Add Person Form (comfortable roomy input & button) */}
                <form onSubmit={handleAddPerson} className="flex gap-2">
                  <input
                    type="text"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    placeholder="Tulis nama teman (cth: Edgar, Budi)..."
                    className="flex-1 min-w-0 px-3.5 py-2 rounded-md bg-[#FAF7EE] border border-[#23211E]/30 text-[17px] text-[#23211E] placeholder:text-[#8E8679] focus:outline-none focus:border-[#23211E]"
                  />
                  <button
                    type="submit"
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#23211E] text-[#FDFBF4] text-[16px] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah</span>
                  </button>
                </form>

                {/* People Chips */}
                {people.length > 0 ? (
                  <div className="space-y-2 pt-0.5">
                    <div className="flex flex-wrap gap-2">
                      {people.map((p, idx) => {
                        const isPayer = paidById === p.id;
                        return (
                          <div
                            key={p.id}
                            className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-md border text-[16px] transition-colors ${
                              isPayer
                                ? "bg-[#EFE8D5] border-[#23211E] text-[#23211E]"
                                : "bg-[#FAF7EE] border-[#23211E]/25 text-[#23211E]"
                            }`}
                          >
                            <span className="font-mono text-[11px] text-[#6A6358] font-semibold">
                              {idx + 1}.
                            </span>
                            <span className="leading-snug py-0.5">{p.name}</span>
                            <button
                              type="button"
                              onClick={() => setPaidById(p.id)}
                              title="Tandai yang bayar duluan"
                              className={`ml-1 px-2 py-0.5 rounded text-[12px] border transition-colors cursor-pointer ${
                                isPayer
                                  ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                                  : "bg-[#FDFBF4] text-[#5F594F] border-[#23211E]/25 hover:border-[#23211E]/60"
                              }`}
                            >
                              {isPayer ? "Talangin" : "Bayar?"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePerson(p.id)}
                              aria-label={`Hapus ${p.name}`}
                              className="w-5 h-5 rounded hover:bg-[#23211E]/10 text-[#6A6358] hover:text-[#23211E] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[14px] leading-snug text-[#6A6358]">
                      * Klik <span className="underline underline-offset-2">Bayar?</span> untuk menandai siapa yang nalangin bill duluan.
                    </p>
                  </div>
                ) : (
                  <p className="text-[16px] leading-snug text-[#7A7265] italic">
                    Belum ada nama tercatat. Tambahkan orang dulu di atas ya.
                  </p>
                )}
              </section>

              {/* 2. ITEMS & ASSIGNMENT SECTION — heading snaps automatically onto a 32px ruled line */}
              <section data-snap-section="true" className="space-y-4">
                <div className="h-8 flex items-end justify-between gap-2 pb-[3px]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded bg-[#F2ECDA] border border-[#23211E]/30 text-[#23211E] flex items-center justify-center">
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                    </span>
                    <h2 className="text-[21px] sm:text-[22px] text-[#23211E] leading-none">
                      2. Daftar Pesanan
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-[#645E54] bg-[#F2ECDA] border border-[#23211E]/20 px-2 py-0.5 rounded">
                    {items.length} menu
                  </span>
                </div>

                {/* Add Item Box (airy, solid subtle border — no dashed lines) */}
                <form
                  onSubmit={handleAddItem}
                  className="rounded-md bg-[#F7F2E3]/90 border border-[#23211E]/20 p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      ref={itemNameInputRef}
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="Nama makanan / minuman..."
                      className="sm:col-span-6 px-3 py-2 rounded-md bg-[#FDFBF4] border border-[#23211E]/25 text-[17px] text-[#23211E] placeholder:text-[#8E8679] focus:outline-none focus:border-[#23211E]"
                    />
                    <div className="sm:col-span-4 relative flex items-center">
                      <span className="absolute left-3 font-mono text-xs text-[#6A6358]">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={
                          itemPriceRaw
                            ? parseNumericInput(itemPriceRaw).toLocaleString("id-ID")
                            : ""
                        }
                        onChange={(e) => setItemPriceRaw(e.target.value)}
                        placeholder="Harga satuan"
                        className="w-full pl-9 pr-3 py-2 rounded-md bg-[#FDFBF4] border border-[#23211E]/25 font-mono text-[13.5px] text-[#23211E] placeholder:text-[#8E8679] focus:outline-none focus:border-[#23211E]"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between rounded-md bg-[#FDFBF4] border border-[#23211E]/25 px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                        aria-label="Kurangi qty"
                        className="w-7 h-7 rounded flex items-center justify-center text-[#5B554C] hover:text-[#23211E] hover:bg-[#23211E]/10 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-xs font-bold text-[#23211E]">
                        {itemQty}×
                      </span>
                      <button
                        type="button"
                        onClick={() => setItemQty((q) => q + 1)}
                        aria-label="Tambah qty"
                        className="w-7 h-7 rounded flex items-center justify-center text-[#5B554C] hover:text-[#23211E] hover:bg-[#23211E]/10 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Draft Assignees Selector */}
                  {people.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[14px] text-[#5F594F]">
                        <span>Siapa yang pesan menu ini?</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftAssignedIds(
                              draftAssignedIds.length === people.length
                                ? []
                                : people.map((p) => p.id)
                            )
                          }
                          className="underline underline-offset-2 text-[#23211E] hover:opacity-75 cursor-pointer"
                        >
                          {draftAssignedIds.length === people.length
                            ? "Kosongkan"
                            : "Pilih Semua"}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {people.map((p) => {
                          const selected = draftAssignedIds.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => toggleDraftAssignee(p.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[15px] border transition-colors cursor-pointer ${
                                selected
                                  ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                                  : "bg-[#FDFBF4] text-[#4C4740] border-[#23211E]/25 hover:border-[#23211E]/60"
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5" />}
                              <span>{p.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!itemName.trim() || parseNumericInput(itemPriceRaw) <= 0}
                    className="w-full py-2 rounded-md bg-[#23211E] text-[#FDFBF4] text-[17px] flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-35 transition-opacity cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Catat ke Daftar Pesanan</span>
                  </button>
                </form>

                {/* Added Items List */}
                {items.length === 0 ? (
                  <p className="text-center text-[16px] leading-snug text-[#7A7265] italic">
                    Belum ada menu dicatat. Isi form di atas untuk mulai mencatat.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {items.map((it, idx) => {
                      const lineTotal = it.price * it.qty;
                      const noAssignee = it.assignedIds.length === 0;
                      return (
                        <div
                          key={it.id}
                          className={`rounded-md p-3 border transition-colors ${
                            noAssignee
                              ? "bg-[#F3EBD6] border-[#23211E]"
                              : "bg-[#FAF7EE]/85 border-[#23211E]/20"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[18px] text-[#23211E] leading-snug break-words">
                                <span className="font-mono text-[12px] text-[#7A7265] mr-1.5">
                                  {idx + 1}.
                                </span>
                                {it.name}
                              </div>
                              <div className="font-mono text-[12px] text-[#5F594F] mt-0.5">
                                {formatIDR(it.price)} × {it.qty} ={" "}
                                <span className="font-bold text-[#23211E]">
                                  {formatIDR(lineTotal)}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(it.id, -1)}
                                aria-label="Kurangi jumlah"
                                className="w-7 h-7 rounded bg-[#FDFBF4] border border-[#23211E]/25 flex items-center justify-center text-[#4C4740] hover:text-[#23211E] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(it.id, 1)}
                                aria-label="Tambah jumlah"
                                className="w-7 h-7 rounded bg-[#FDFBF4] border border-[#23211E]/25 flex items-center justify-center text-[#4C4740] hover:text-[#23211E] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(it.id)}
                                aria-label={`Hapus ${it.name}`}
                                className="w-7 h-7 rounded flex items-center justify-center text-[#7A7265] hover:text-[#23211E] hover:bg-[#23211E]/10 ml-0.5 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Inline Assignee Chips */}
                          {people.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-[#23211E]/10">
                              <button
                                type="button"
                                onClick={() => handleAssignAllToItem(it.id)}
                                className="px-2 py-0.5 rounded font-mono text-[11px] font-bold border border-[#23211E]/30 bg-[#F2ECDA] text-[#23211E] hover:bg-[#E7DFCB] cursor-pointer"
                              >
                                All
                              </button>
                              {people.map((p) => {
                                const active = it.assignedIds.includes(p.id);
                                return (
                                  <button
                                    key={`${it.id}-${p.id}`}
                                    type="button"
                                    onClick={() => handleToggleItemPerson(it.id, p.id)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[15px] border transition-colors cursor-pointer ${
                                      active
                                        ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                                        : "bg-[#FDFBF4] border-[#23211E]/25 text-[#5F594F] hover:text-[#23211E]"
                                    }`}
                                  >
                                    {active && <Check className="w-3 h-3" />}
                                    <span>{p.name}</span>
                                  </button>
                                );
                              })}
                              {noAssignee && (
                                <span className="text-[14px] text-[#23211E] underline underline-offset-2 ml-1">
                                  Pilih minimal 1 orang!
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 3. TAX, SERVICE & DISCOUNT SECTION — heading snaps automatically onto a 32px ruled line */}
              <section data-snap-section="true" className="space-y-4">
                <div className="h-8 flex items-end gap-2.5 pb-[3px]">
                  <span className="w-6 h-6 rounded bg-[#F2ECDA] border border-[#23211E]/30 text-[#23211E] flex items-center justify-center">
                    <Percent className="w-3.5 h-3.5" />
                  </span>
                  <h2 className="text-[21px] sm:text-[22px] text-[#23211E] leading-none">
                    3. Pajak, Service &amp; Diskon
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Service Charge */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[16px] text-[#4C4740]">Service Charge</label>
                      <span className="font-mono text-xs font-bold text-[#23211E]">
                        {servicePct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[0, 5, 7, 10].map((v) => (
                        <button
                          key={`svc-${v}`}
                          type="button"
                          onClick={() => setServicePct(v)}
                          className={`flex-1 py-1.5 rounded font-mono text-xs font-bold border transition-colors cursor-pointer ${
                            servicePct === v
                              ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                              : "bg-[#FAF7EE] border-[#23211E]/25 text-[#5B554C] hover:text-[#23211E]"
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.5"
                        value={servicePct}
                        onChange={(e) =>
                          setServicePct(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        aria-label="Custom service charge percentage"
                        className="w-14 px-2 py-1.5 rounded bg-[#FAF7EE] border border-[#23211E]/25 font-mono text-xs text-center text-[#23211E] focus:outline-none focus:border-[#23211E]"
                      />
                    </div>
                  </div>

                  {/* Tax / PB1 / PPN */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[16px] text-[#4C4740]">Pajak (PB1 / PPN)</label>
                      <span className="font-mono text-xs font-bold text-[#23211E]">{taxPct}%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[0, 10, 11].map((v) => (
                        <button
                          key={`tax-${v}`}
                          type="button"
                          onClick={() => setTaxPct(v)}
                          className={`flex-1 py-1.5 rounded font-mono text-xs font-bold border transition-colors cursor-pointer ${
                            taxPct === v
                              ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                              : "bg-[#FAF7EE] border-[#23211E]/25 text-[#5B554C] hover:text-[#23211E]"
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.5"
                        value={taxPct}
                        onChange={(e) => setTaxPct(Math.max(0, parseFloat(e.target.value) || 0))}
                        aria-label="Custom tax percentage"
                        className="w-14 px-2 py-1.5 rounded bg-[#FAF7EE] border border-[#23211E]/25 font-mono text-xs text-center text-[#23211E] focus:outline-none focus:border-[#23211E]"
                      />
                    </div>
                  </div>
                </div>

                {/* Promo / Discount */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[16px] text-[#4C4740]">
                      Diskon / Voucher Promo (opsional)
                    </label>
                    <div className="inline-flex rounded bg-[#EFE8D5] p-0.5 border border-[#23211E]/25">
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode("amount");
                          setDiscountRaw("");
                        }}
                        className={`px-2.5 py-0.5 rounded-sm font-mono text-[11px] font-bold cursor-pointer ${
                          discountMode === "amount"
                            ? "bg-[#23211E] text-[#FDFBF4]"
                            : "text-[#5B554C]"
                        }`}
                      >
                        Rp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountMode("percent");
                          setDiscountRaw("");
                        }}
                        className={`px-2.5 py-0.5 rounded-sm font-mono text-[11px] font-bold cursor-pointer ${
                          discountMode === "percent"
                            ? "bg-[#23211E] text-[#FDFBF4]"
                            : "text-[#5B554C]"
                        }`}
                      >
                        %
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      discountMode === "amount" && discountRaw
                        ? parseNumericInput(discountRaw).toLocaleString("id-ID")
                        : discountRaw
                    }
                    onChange={(e) => setDiscountRaw(e.target.value)}
                    placeholder={discountMode === "amount" ? "Contoh: 20.000" : "Contoh: 15"}
                    className="w-full px-3.5 py-2 rounded-md bg-[#FAF7EE] border border-[#23211E]/25 font-mono text-sm text-[#23211E] placeholder:text-[#8E8679] focus:outline-none focus:border-[#23211E]"
                  />
                </div>
              </section>
            </div>
          </StackedNotepad>
        </div>

        {/* ===============================================================
            RIGHT COLUMN: STACKED RECEIPT SPIRAL NOTEPAD (STRICT 32px RHYTHM)
           =============================================================== */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-8 ${
            mobileTab === "receipt" ? "block" : "hidden lg:block"
          }`}
        >
          <StackedNotepad holeCount={6} showMarginLine={false}>
            <div className="px-5 sm:px-6 pb-8">
              {/* Receipt Header — every line locked to 32px grid */}
              <div className="h-8 flex items-end justify-center pb-[3px]">
                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#6A6358] leading-none">
                  RINGKASAN CATATAN
                </span>
              </div>
              <div className="h-8 flex items-end justify-center pb-[1px]">
                <span className="text-[24px] leading-none text-[#23211E] truncate">
                  {billTitle || "Split Bill"}
                </span>
              </div>
              {payerName && (
                <div className="h-8 flex items-center justify-center">
                  <span className="px-2.5 h-6 inline-flex items-center rounded border border-[#23211E]/35 bg-[#EFE8D5] text-[#23211E] text-[15px]">
                    Transfer ke <span className="underline ml-1">{payerName}</span>
                  </span>
                </div>
              )}

              {/* Empty ruled line spacer (no dashed divider) */}
              <div className="h-8" />

              {/* Per-Person Breakdown — each entry & share sits directly ON the ruled lines */}
              <div>
                {summary.perPerson.length === 0 ? (
                  <p className="h-8 leading-[32px] text-center text-[16px] text-[#7A7265] italic">
                    Belum ada orang yang dicatat.
                  </p>
                ) : (
                  summary.perPerson.map((entry, idx) => (
                    <div key={`rec-${entry.person.id}`} className="mb-0">
                      {/* Person header row (exact 32px) */}
                      <div className="h-8 flex items-end justify-between gap-2 pb-[2px]">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-mono text-[11px] text-[#6A6358] shrink-0">
                            {idx + 1}.
                          </span>
                          <span
                            className={`text-[19px] leading-snug truncate ${
                              entry.person.paid
                                ? "line-through text-[#6A6358]"
                                : "text-[#23211E]"
                            }`}
                          >
                            {entry.person.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 pb-[1px]">
                          <span className="font-mono font-bold text-[13px] text-[#23211E]">
                            {formatIDR(entry.totalDue)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTogglePaid(entry.person.id)}
                            title={entry.person.paid ? "Tandai belum lunas" : "Tandai lunas"}
                            className={`inline-flex items-center gap-1 px-2 h-5 rounded font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
                              entry.person.paid
                                ? "bg-[#23211E] text-[#FDFBF4] border-[#23211E]"
                                : "bg-[#FDFBF4] text-[#5B554C] border-[#23211E]/30 hover:border-[#23211E]"
                            }`}
                          >
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>{entry.person.paid ? "LUNAS" : "BELUM"}</span>
                          </button>
                        </div>
                      </div>

                      {/* Person shares (each share = exact 32px row) */}
                      {entry.shares.length > 0 ? (
                        <div>
                          {entry.shares.map((sh) => (
                            <div
                              key={`${entry.person.id}-${sh.itemId}`}
                              className="h-8 flex items-end justify-between gap-2 pb-[3px] pl-4 text-[15px] text-[#4F4A42]"
                            >
                              <span className="truncate leading-snug">
                                • {sh.qty > 1 ? `${sh.qty}× ` : ""}
                                {sh.name}
                                {sh.splitCount > 1 ? ` (1/${sh.splitCount})` : ""}
                              </span>
                              <span className="font-mono text-[12px] text-[#23211E] shrink-0">
                                {formatIDR(sh.shareAmount)}
                              </span>
                            </div>
                          ))}
                          {(entry.discount > 0 || entry.service > 0 || entry.tax > 0) && (
                            <div className="h-8 flex items-end justify-between gap-2 pb-[4px] pl-4 font-mono text-[11px] text-[#6A6358]">
                              <span>
                                {[
                                  entry.discount > 0 ? "Disc" : "",
                                  entry.service > 0 ? "Svc" : "",
                                  entry.tax > 0 ? "Tax" : "",
                                ]
                                  .filter(Boolean)
                                  .join(" + ")}
                              </span>
                              <span>
                                {entry.service + entry.tax - entry.discount >= 0 ? "+" : ""}
                                {formatIDR(entry.service + entry.tax - entry.discount)}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="h-8 leading-[32px] pl-4 text-[14px] text-[#857D70] italic">
                          Belum ada menu dipilih
                        </div>
                      )}
                    </div>
                  ))
                )}

                {summary.unassignedTotal > 0 && (
                  <div className="min-h-8 leading-[32px] text-[15px] text-[#23211E] underline underline-offset-2">
                    * Menu belum dipilih pemesan:{" "}
                    <strong className="font-mono text-[13px]">
                      {formatIDR(summary.unassignedTotal)}
                    </strong>
                  </div>
                )}
              </div>

              {/* Empty ruled line spacer (no dashed divider) */}
              <div className="h-8" />

              {/* Receipt Totals — every row sits directly on a 32px ruled line */}
              <div className="font-mono text-xs text-[#4F4A42]">
                <div className="h-8 flex items-end justify-between pb-[4px]">
                  <span>SUBTOTAL</span>
                  <span>{formatIDR(summary.subtotal)}</span>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="h-8 flex items-end justify-between pb-[4px] text-[#23211E]">
                    <span>DISKON</span>
                    <span>-{formatIDR(summary.discountAmount)}</span>
                  </div>
                )}
                {summary.serviceAmount > 0 && (
                  <div className="h-8 flex items-end justify-between pb-[4px]">
                    <span>SERVICE ({servicePct}%)</span>
                    <span>{formatIDR(summary.serviceAmount)}</span>
                  </div>
                )}
                {summary.taxAmount > 0 && (
                  <div className="h-8 flex items-end justify-between pb-[4px]">
                    <span>PAJAK / PB1 ({taxPct}%)</span>
                    <span>{formatIDR(summary.taxAmount)}</span>
                  </div>
                )}
                <div className="h-8 flex items-end justify-between pb-[2px] text-[16px] font-bold text-[#23211E]">
                  <span className="font-pencil text-[20px] font-normal leading-none">
                    GRAND TOTAL
                  </span>
                  <span>{formatIDR(summary.grandTotal)}</span>
                </div>
              </div>

              {/* Action Buttons (comfortable roomy height, not forced into 32px) */}
              <div className="grid grid-cols-2 gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="col-span-2 py-2.5 px-4 rounded-md bg-[#23211E] text-[#FDFBF4] text-[17px] flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? "Tersalin untuk WhatsApp!" : "Copy Ringkasan WhatsApp"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="py-2 px-3 rounded-md bg-[#F2ECDA] hover:bg-[#E7DFCB] border border-[#23211E]/25 text-[#23211E] text-[16px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReceiptPng}
                  className="py-2 px-3 rounded-md bg-[#F2ECDA] hover:bg-[#E7DFCB] border border-[#23211E]/25 text-[#23211E] text-[16px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Struk PNG</span>
                </button>
              </div>
            </div>
          </StackedNotepad>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FDFBF4] border-t border-[#23211E]/20 shadow-[0_-6px_20px_rgba(24,20,14,0.12)] px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[13px] text-[#6A6358] leading-none">
            Grand Total ({people.length} org)
          </div>
          <div className="font-mono text-[16px] font-bold text-[#23211E] leading-tight mt-0.5">
            {formatIDR(summary.grandTotal)}
          </div>
        </div>
        {mobileTab === "edit" ? (
          <button
            type="button"
            onClick={() => setMobileTab("receipt")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#23211E] text-[#FDFBF4] text-[16px] shadow-sm cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            <span>Lihat Struk</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#23211E] text-[#FDFBF4] text-[16px] shadow-sm cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Tersalin!" : "Copy WA"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
