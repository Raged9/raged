"use client";

import React, { useMemo, useState, useRef } from "react";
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
} from "lucide-react";

interface Person {
  id: string;
  name: string;
  color: string;
  paid: boolean;
}

interface BillItem {
  id: string;
  name: string;
  price: number; // unit price in IDR
  qty: number;
  assignedIds: string[];
}

const AVATAR_COLORS = [
  "#4E6F49", // olive
  "#C85B3C", // terracotta
  "#2F6B8E", // cerulean
  "#B8862D", // ochre
  "#8C3F5D", // plum
  "#3E7B6D", // teal
  "#6B5294", // indigo
  "#A94A32", // rust
];

function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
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

  // =========================================================================
  // HANDLERS: PEOPLE
  // =========================================================================
  const handleAddPerson = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPersonName.trim();
    if (!trimmed) return;
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const color = AVATAR_COLORS[people.length % AVATAR_COLORS.length];
    const nextPerson: Person = { id, name: trimmed, color, paid: false };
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

    // Track any unassigned items so user gets a helpful gentle warning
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
    if (summary.serviceAmount > 0) lines.push(`Service (${servicePct}%): ${formatIDR(summary.serviceAmount)}`);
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
          title: `Split Bill — ${billTitle}`,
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
    const estLines =
      14 +
      activePeople.reduce((acc, e) => acc + 3 + e.shares.length, 0);
    const height = Math.max(520, estLines * 28 + 120);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm thermal paper backdrop
    ctx.fillStyle = "#FBF7EE";
    ctx.fillRect(0, 0, width, height);

    // Top & bottom zigzag paper edges
    ctx.fillStyle = "#E5DDD0";
    for (let x = 0; x < width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, 10);
      ctx.lineTo(x + 20, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x + 10, height - 10);
      ctx.lineTo(x + 20, height);
      ctx.fill();
    }

    const padX = 44;
    let y = 58;
    const ink = "#231E18";
    const muted = "#6B6358";

    ctx.fillStyle = ink;
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SPLIT BILL DINER", width / 2, y);
    y += 28;
    ctx.fillStyle = muted;
    ctx.font = "16px monospace";
    ctx.fillText(`${billTitle.toUpperCase()} • ${new Date().toLocaleDateString("id-ID")}`, width / 2, y);
    y += 26;

    const drawDash = () => {
      ctx.strokeStyle = "rgba(35,30,24,0.28)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(width - padX, y);
      ctx.stroke();
      ctx.setLineDash([]);
      y += 26;
    };

    drawDash();

    // Per person breakdown
    activePeople.forEach((entry) => {
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = "bold 18px monospace";
      ctx.fillText(
        `${entry.person.name.toUpperCase()}${entry.person.paid ? " [PAID]" : ""}`,
        padX,
        y
      );
      ctx.textAlign = "right";
      ctx.fillText(formatIDR(entry.totalDue), width - padX, y);
      y += 24;

      ctx.font = "14px monospace";
      ctx.fillStyle = muted;
      entry.shares.forEach((sh) => {
        ctx.textAlign = "left";
        const splitStr = sh.splitCount > 1 ? ` (1/${sh.splitCount})` : "";
        const qtyStr = sh.qty > 1 ? `${sh.qty}x ` : "";
        ctx.fillText(`  ${qtyStr}${sh.name}${splitStr}`.slice(0, 34), padX, y);
        ctx.textAlign = "right";
        ctx.fillText(formatIDR(sh.shareAmount), width - padX, y);
        y += 22;
      });
      y += 10;
    });

    drawDash();

    const drawRow = (label: string, val: string, bold = false) => {
      ctx.font = bold ? "bold 20px monospace" : "15px monospace";
      ctx.fillStyle = bold ? ink : muted;
      ctx.textAlign = "left";
      ctx.fillText(label, padX, y);
      ctx.textAlign = "right";
      ctx.fillText(val, width - padX, y);
      y += bold ? 32 : 24;
    };

    drawRow("SUBTOTAL", formatIDR(summary.subtotal));
    if (summary.discountAmount > 0) drawRow("DISCOUNT", `-${formatIDR(summary.discountAmount)}`);
    if (summary.serviceAmount > 0) drawRow(`SERVICE (${servicePct}%)`, formatIDR(summary.serviceAmount));
    if (summary.taxAmount > 0) drawRow(`TAX / PB1 (${taxPct}%)`, formatIDR(summary.taxAmount));
    y += 6;
    drawRow("GRAND TOTAL", formatIDR(summary.grandTotal), true);

    if (payerName) {
      y += 6;
      ctx.textAlign = "center";
      ctx.fillStyle = "#C85B3C";
      ctx.font = "bold 16px monospace";
      ctx.fillText(`TRANSFER TO: ${payerName.toUpperCase()}`, width / 2, y);
    }

    const link = document.createElement("a");
    link.download = `split-bill-${billTitle.toLowerCase().replace(/\s+/g, "-") || "receipt"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // =========================================================================
  // RENDER (MOBILE-FIRST WITH CLEAN DESKTOP 2-COLUMN WORKSPACE)
  // =========================================================================
  return (
    <div className="w-full max-w-md lg:max-w-5xl mx-auto pb-24 lg:pb-12">
      {/* Header Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <span className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-fg/55 mb-1">
            Island II • Browser Tool
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              aria-label="Bill title"
              placeholder="Nama acara / kafe..."
              className="bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-fg focus:outline-none border-b-2 border-transparent focus:border-base/30 transition-colors w-full max-w-[290px]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetEmpty}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-muted hover:bg-base/10 text-fg/75 border border-base/10 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Mobile-Only View Switcher Tabs (Thumb-friendly!) */}
      <div className="lg:hidden sticky top-3 z-30 mb-4 p-1 rounded-2xl bg-surface border border-base/15 shadow-md grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            mobileTab === "edit"
              ? "bg-base text-bg shadow-sm"
              : "text-fg/70 hover:text-fg"
          }`}
        >
          <UtensilsCrossed className="w-3.5 h-3.5" />
          <span>Input ({items.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("receipt")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            mobileTab === "receipt"
              ? "bg-base text-bg shadow-sm"
              : "text-fg/70 hover:text-fg"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Struk ({formatIDR(summary.grandTotal)})</span>
        </button>
      </div>

      {/* Main Layout: 1-Col Mobile / 2-Col Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ===============================================================
            LEFT COLUMN: PEOPLE, FOOD ITEMS & TAX/DISCOUNT CONTROLS
           =============================================================== */}
        <div
          className={`lg:col-span-7 space-y-4 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          {/* 1. PEOPLE SECTION */}
          <section className="rounded-2xl bg-surface border border-base/10 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#C85B3C]/15 text-[#C85B3C] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
                <h2 className="font-bold text-sm sm:text-[16px] text-fg">
                  1. Siapa Aja yang Ikut?
                </h2>
              </div>
              <span className="font-mono text-xs text-fg/55">{people.length} orang</span>
            </div>

            {/* Add Person Input */}
            <form onSubmit={handleAddPerson} className="flex gap-2 mb-3.5">
              <input
                type="text"
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
                placeholder="Tambah nama teman (mis. Budi)..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-surface-muted border border-base/10 text-sm text-fg placeholder:text-fg/40 focus:outline-none focus:border-base/40"
              />
              <button
                type="submit"
                disabled={!newPersonName.trim()}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-base text-bg text-xs font-bold disabled:opacity-40 hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </form>

            {/* People Chips */}
            {people.length === 0 ? (
              <p className="text-xs text-fg/50 italic py-2">
                Tambahkan minimal 1 orang untuk mulai membagi tagihan.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {people.map((p) => {
                  const isPayer = paidById === p.id;
                  return (
                    <div
                      key={p.id}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-full bg-surface-muted border border-base/15 text-xs font-semibold text-fg"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <button
                        type="button"
                        onClick={() => setPaidById(p.id)}
                        title="Jadikan pembayar / yang nalangin"
                        className="cursor-pointer hover:underline"
                      >
                        {p.name}
                      </button>
                      {isPayer && (
                        <span className="text-[9.5px] font-mono uppercase px-1.5 py-0.5 rounded-full bg-[#C85B3C]/15 text-[#C85B3C] font-bold">
                          Bayar
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePerson(p.id)}
                        aria-label={`Hapus ${p.name}`}
                        className="p-1 rounded-full text-fg/45 hover:text-red-500 hover:bg-base/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {people.length > 0 && (
              <p className="text-[11px] text-fg/45 mt-2.5">
                Tip: tap nama teman untuk menandai siapa yang nalangin bayar.
              </p>
            )}
          </section>

          {/* 2. ADD FOOD / DRINK ITEM SECTION */}
          <section className="rounded-2xl bg-surface border border-base/10 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#4E6F49]/15 text-[#4E6F49] flex items-center justify-center">
                  <UtensilsCrossed className="w-4 h-4" />
                </span>
                <h2 className="font-bold text-sm sm:text-[16px] text-fg">
                  2. Tambah Makanan &amp; Minuman
                </h2>
              </div>
              <span className="font-mono text-xs text-fg/55">{items.length} menu</span>
            </div>

            <form onSubmit={handleAddItem} className="space-y-3">
              {/* Name + Price + Qty */}
              <div className="grid grid-cols-12 gap-2">
                <input
                  ref={itemNameInputRef}
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Nama menu (mis. Ramen, Kopi)"
                  className="col-span-12 sm:col-span-6 px-3.5 py-2.5 rounded-xl bg-surface-muted border border-base/10 text-sm text-fg placeholder:text-fg/40 focus:outline-none focus:border-base/40"
                />
                <div className="col-span-7 sm:col-span-4 relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-fg/45 pointer-events-none">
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
                    placeholder="45.000"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-surface-muted border border-base/10 font-mono text-sm text-fg placeholder:text-fg/40 focus:outline-none focus:border-base/40"
                  />
                </div>
                <div className="col-span-5 sm:col-span-2 flex items-center justify-between rounded-xl bg-surface-muted border border-base/10 px-1.5">
                  <button
                    type="button"
                    onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah"
                    className="p-1.5 text-fg/65 hover:text-fg cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-sm font-bold text-fg">{itemQty}</span>
                  <button
                    type="button"
                    onClick={() => setItemQty((q) => q + 1)}
                    aria-label="Tambah jumlah"
                    className="p-1.5 text-fg/65 hover:text-fg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Who ordered this item? */}
              {people.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-medium text-fg/60">
                      Dipesan oleh (bisa pilih lebih dari 1 untuk sharing):
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftAssignedIds(
                          draftAssignedIds.length === people.length
                            ? []
                            : people.map((p) => p.id)
                        )
                      }
                      className="text-[11px] font-mono font-bold text-[#C85B3C] hover:underline cursor-pointer"
                    >
                      {draftAssignedIds.length === people.length ? "Clear" : "Pilih Semua"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {people.map((p) => {
                      const selected = draftAssignedIds.includes(p.id);
                      return (
                        <button
                          key={`draft-${p.id}`}
                          type="button"
                          onClick={() => toggleDraftAssignee(p.id)}
                          style={
                            selected
                              ? { backgroundColor: p.color, borderColor: p.color }
                              : undefined
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            selected
                              ? "text-white shadow-sm"
                              : "bg-surface-muted border-base/15 text-fg/75 hover:border-base/30"
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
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
                className="w-full py-2.5 rounded-xl bg-base text-bg text-xs font-bold tracking-wide disabled:opacity-35 hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Masukkan ke Daftar Bill</span>
              </button>
            </form>

            {/* Added Items List (with Inline One-Tap Person Assignment!) */}
            {items.length > 0 && (
              <div className="mt-4 pt-4 border-t border-base/10 space-y-2.5">
                {items.map((it) => {
                  const lineTotal = it.price * it.qty;
                  const noAssignee = it.assignedIds.length === 0;
                  return (
                    <div
                      key={it.id}
                      className={`rounded-xl p-3 border transition-colors ${
                        noAssignee
                          ? "bg-amber-500/10 border-amber-500/40"
                          : "bg-surface-muted/70 border-base/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-fg leading-snug">
                            {it.name}
                          </div>
                          <div className="font-mono text-xs text-fg/55 mt-0.5">
                            {formatIDR(it.price)} × {it.qty} ={" "}
                            <span className="font-bold text-fg">{formatIDR(lineTotal)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(it.id, -1)}
                            className="w-7 h-7 rounded-lg bg-surface border border-base/10 flex items-center justify-center text-fg/70 hover:text-fg cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold text-fg">
                            {it.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(it.id, 1)}
                            className="w-7 h-7 rounded-lg bg-surface border border-base/10 flex items-center justify-center text-fg/70 hover:text-fg cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(it.id)}
                            aria-label={`Hapus ${it.name}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-fg/45 hover:text-red-500 hover:bg-base/10 ml-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Inline Assignee Chips */}
                      {people.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <button
                            type="button"
                            onClick={() => handleAssignAllToItem(it.id)}
                            className="px-2 py-1 rounded-full text-[10.5px] font-mono font-bold border border-base/15 bg-surface text-fg/70 hover:text-fg cursor-pointer"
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
                                style={
                                  active
                                    ? { backgroundColor: p.color, borderColor: p.color }
                                    : undefined
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                                  active
                                    ? "text-white"
                                    : "bg-surface border-base/15 text-fg/60 hover:text-fg"
                                }`}
                              >
                                <span>{p.name}</span>
                              </button>
                            );
                          })}
                          {noAssignee && (
                            <span className="text-[10.5px] font-medium text-amber-600 dark:text-amber-400">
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

          {/* 3. TAX, SERVICE & DISCOUNT SECTION */}
          <section className="rounded-2xl bg-surface border border-base/10 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#2F6B8E]/15 text-[#2F6B8E] flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </span>
              <h2 className="font-bold text-sm sm:text-[16px] text-fg">
                3. Pajak, Service &amp; Diskon
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Service Charge */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-fg/75">Service Charge</label>
                  <span className="font-mono text-xs font-bold text-fg">{servicePct}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 5, 7, 10].map((v) => (
                    <button
                      key={`svc-${v}`}
                      type="button"
                      onClick={() => setServicePct(v)}
                      className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
                        servicePct === v
                          ? "bg-base text-bg border-base"
                          : "bg-surface-muted border-base/10 text-fg/70 hover:text-fg"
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
                    onChange={(e) => setServicePct(Math.max(0, parseFloat(e.target.value) || 0))}
                    aria-label="Custom service charge percentage"
                    className="w-14 px-2 py-1.5 rounded-lg bg-surface-muted border border-base/10 font-mono text-xs text-center text-fg focus:outline-none"
                  />
                </div>
              </div>

              {/* Tax / PB1 / PPN */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-fg/75">Pajak (PB1 / PPN)</label>
                  <span className="font-mono text-xs font-bold text-fg">{taxPct}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[0, 10, 11].map((v) => (
                    <button
                      key={`tax-${v}`}
                      type="button"
                      onClick={() => setTaxPct(v)}
                      className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
                        taxPct === v
                          ? "bg-base text-bg border-base"
                          : "bg-surface-muted border-base/10 text-fg/70 hover:text-fg"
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
                    className="w-14 px-2 py-1.5 rounded-lg bg-surface-muted border border-base/10 font-mono text-xs text-center text-fg focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Promo / Discount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-fg/75">
                  Diskon / Voucher Promo (opsional)
                </label>
                <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-base/10">
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountMode("amount");
                      setDiscountRaw("");
                    }}
                    className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold cursor-pointer ${
                      discountMode === "amount" ? "bg-base text-bg" : "text-fg/65"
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
                    className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold cursor-pointer ${
                      discountMode === "percent" ? "bg-base text-bg" : "text-fg/65"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-muted border border-base/10 font-mono text-sm text-fg placeholder:text-fg/40 focus:outline-none focus:border-base/40"
              />
            </div>
          </section>
        </div>

        {/* ===============================================================
            RIGHT COLUMN: LIVE THERMAL PAPER RECEIPT & PER-PERSON BREAKDOWN
           =============================================================== */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-6 space-y-4 ${
            mobileTab === "receipt" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Thermal Paper Receipt Card */}
          <div className="relative rounded-2xl bg-[#FBF7EE] dark:bg-[#1C1B19] text-[#241E18] dark:text-[#F2ECE0] border border-[#241E18]/15 dark:border-white/15 shadow-lg overflow-hidden">
            {/* Top café decorative stripe */}
            <div className="h-2 w-full bg-gradient-to-r from-[#C85B3C] via-[#E2A84B] to-[#4E6F49]" />

            <div className="p-5 font-mono">
              <div className="text-center pb-4 border-b border-dashed border-[#241E18]/25 dark:border-white/20">
                <div className="text-xs tracking-[0.22em] uppercase opacity-60">
                  SPLIT BILL DINER
                </div>
                <div className="text-lg font-bold tracking-tight mt-0.5 truncate">
                  {billTitle || "Hangout Bill"}
                </div>
                {payerName && (
                  <div className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-[#C85B3C]/15 text-[#C85B3C] text-[11px] font-bold">
                    Transfer ke {payerName}
                  </div>
                )}
              </div>

              {/* Per-Person Breakdown */}
              <div className="py-4 space-y-3 border-b border-dashed border-[#241E18]/25 dark:border-white/20">
                {summary.perPerson.length === 0 ? (
                  <p className="text-center text-xs opacity-55 py-4">
                    Belum ada orang yang ditambahkan.
                  </p>
                ) : (
                  summary.perPerson.map((entry) => (
                    <div
                      key={`rec-${entry.person.id}`}
                      className={`rounded-xl p-3 border transition-all ${
                        entry.person.paid
                          ? "bg-emerald-600/10 border-emerald-600/30"
                          : "bg-black/[0.03] dark:bg-white/[0.03] border-black/10 dark:border-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: entry.person.color }}
                          />
                          <span className="font-bold text-sm truncate">{entry.person.name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-sm">
                            {formatIDR(entry.totalDue)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTogglePaid(entry.person.id)}
                            title={entry.person.paid ? "Tandai belum lunas" : "Tandai lunas"}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                              entry.person.paid
                                ? "bg-emerald-700 text-white border-emerald-700"
                                : "border-current/25 opacity-60 hover:opacity-100"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{entry.person.paid ? "PAID" : "UNPAID"}</span>
                          </button>
                        </div>
                      </div>

                      {entry.shares.length > 0 ? (
                        <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10 space-y-1 text-[11.5px] opacity-80">
                          {entry.shares.map((sh) => (
                            <div
                              key={`${entry.person.id}-${sh.itemId}`}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                {sh.qty > 1 ? `${sh.qty}× ` : ""}
                                {sh.name}
                                {sh.splitCount > 1 ? ` (1/${sh.splitCount})` : ""}
                              </span>
                              <span className="shrink-0">{formatIDR(sh.shareAmount)}</span>
                            </div>
                          ))}
                          {(entry.discount > 0 || entry.service > 0 || entry.tax > 0) && (
                            <div className="flex items-center justify-between gap-2 text-[10.5px] opacity-70 pt-0.5">
                              <span>
                                {entry.discount > 0 ? "Disc + " : ""}
                                {entry.service > 0 ? "Svc + " : ""}
                                {entry.tax > 0 ? "Tax" : ""}
                              </span>
                              <span>
                                {entry.service + entry.tax - entry.discount >= 0 ? "+" : ""}
                                {formatIDR(entry.service + entry.tax - entry.discount)}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] opacity-45 mt-1">Belum ada menu dipilih</div>
                      )}
                    </div>
                  ))
                )}

                {summary.unassignedTotal > 0 && (
                  <div className="rounded-lg bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                    Ada menu senilai <strong>{formatIDR(summary.unassignedTotal)}</strong> yang belum
                    dipilih pemesannya.
                  </div>
                )}
              </div>

              {/* Receipt Totals */}
              <div className="pt-4 space-y-1.5 text-xs">
                <div className="flex justify-between opacity-75">
                  <span>SUBTOTAL</span>
                  <span>{formatIDR(summary.subtotal)}</span>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>DISKON</span>
                    <span>-{formatIDR(summary.discountAmount)}</span>
                  </div>
                )}
                {summary.serviceAmount > 0 && (
                  <div className="flex justify-between opacity-75">
                    <span>SERVICE ({servicePct}%)</span>
                    <span>{formatIDR(summary.serviceAmount)}</span>
                  </div>
                )}
                {summary.taxAmount > 0 && (
                  <div className="flex justify-between opacity-75">
                    <span>PAJAK / PB1 ({taxPct}%)</span>
                    <span>{formatIDR(summary.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline text-[16px] font-bold pt-2.5 mt-2 border-t border-dashed border-[#241E18]/25 dark:border-white/20">
                  <span>GRAND TOTAL</span>
                  <span>{formatIDR(summary.grandTotal)}</span>
                </div>
              </div>

              {/* Action Buttons: Copy WA / Share / Download PNG */}
              <div className="grid grid-cols-2 gap-2 mt-5 font-sans">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="col-span-2 py-2.5 px-4 rounded-xl bg-[#241E18] dark:bg-[#F2ECE0] text-[#FBF7EE] dark:text-[#1C1B19] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? "Tersalin untuk WhatsApp!" : "Copy Ringkasan WhatsApp"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="py-2.5 px-3 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReceiptPng}
                  className="py-2.5 px-3 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Struk PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar (Quick Total + Switch to Receipt) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-bg/95 backdrop-blur-md border-t border-base/15 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-fg/55">
            Grand Total ({people.length} org)
          </div>
          <div className="font-mono text-[16px] font-bold text-fg leading-tight">
            {formatIDR(summary.grandTotal)}
          </div>
        </div>
        {mobileTab === "edit" ? (
          <button
            type="button"
            onClick={() => setMobileTab("receipt")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-base text-bg text-xs font-bold shadow-sm cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            <span>Lihat Struk</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C85B3C] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Tersalin!" : "Copy WA"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
