"use client";

import { SetupVisualizer } from "@/components/SetupVisualizer";

import { useState, useEffect } from "react";
import {
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Plus,
  Bookmark,
  Check,
  SlidersHorizontal,
  ArrowUpRight,
  Layers,
  CheckSquare,
  Square,
} from "lucide-react";

interface RetailerListing {
  id?: string;
  retailerName: string;
  priceInr: number;
  productUrl: string | null;
  inStock: boolean;
}

interface AlternativeOption {
  name: string;
  brand: string;
  searchQuery: string;
  estimatedPriceInr: number;
  specsSummary: string;
  listings?: RetailerListing[];
}

interface SetupItem {
  id: string;
  category: string;
  product: {
    id: string;
    name: string;
    brand: string;
    imageUrl: string | null;
    specsJson: string | null;
    listings: RetailerListing[];
  };
}

interface DeskSetupResponse {
  id: string;
  title: string;
  architectNotes?: string;
  budgetInr: number;
  aesthetic: string;
  useCase: string;
  deskSize?: string;
  priority?: string;
  ownedCategories?: string[];
  totalPriceInr: number;
  items: SetupItem[];
}

const AESTHETICS = [
  "Minimalist White",
  "Stealth Black",
  "Warm Wood",
  "Cyberpunk Neon",
  "Industrial Studio",
];

const USE_CASES = [
  "Coding & Dev",
  "Gaming",
  "Creator & Productivity",
  "Trading & Finance",
];

const DESK_SIZES = ["Compact 120cm", "Standard 150cm", "Executive 180cm+"];

const PRIORITIES = [
  "Balanced",
  "Display & Visuals",
  "Ergonomics & Comfort",
  "Peripherals & Audio",
];

const ALL_CATEGORIES = [
  { key: "PC_LAPTOP", label: "PC / Laptop" },
  { key: "MONITOR", label: "Monitor" },
  { key: "KEYBOARD", label: "Keyboard" },
  { key: "MOUSE", label: "Mouse" },
  { key: "AUDIO", label: "Speakers / Headphones" },
  { key: "DESK", label: "Desk" },
  { key: "CHAIR", label: "Chair" },
  { key: "LIGHTING", label: "Lighting" },
  { key: "DESK_MAT", label: "Desk Mat" },
  { key: "ACCESSORIES", label: "Accessories / Arm" },
];

const EXTRA_CATEGORIES = [
  { key: "LIGHTING", label: "Monitor Light Bar / Ambient" },
  { key: "AUDIO", label: "Studio Monitors / DAC" },
  { key: "DESK_MAT", label: "Architectural Desk Mat" },
  { key: "ACCESSORIES", label: "Monitor Arm / Cable Tray" },
  { key: "CHAIR", label: "Ergonomic Task Chair" },
  { key: "DESK", label: "Standing / Studio Desk" },
];

function formatInr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function HomePage() {
  const [budgetInr, setBudgetInr] = useState<number>(150000);
  const [aesthetic, setAesthetic] = useState<string>("Stealth Black");
  const [useCase, setUseCase] = useState<string>("Coding & Dev");
  const [deskSize, setDeskSize] = useState<string>("Standard 150cm");
  const [priority, setPriority] = useState<string>("Balanced");
  const [ownedCategories, setOwnedCategories] = useState<string[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [setup, setSetup] = useState<DeskSetupResponse | null>(null);

  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [openSwapCardId, setOpenSwapCardId] = useState<string | null>(null);
  const [liveAlternatives, setLiveAlternatives] = useState<
    Record<string, AlternativeOption[]>
  >({});
  const [addingExtra, setAddingExtra] = useState<string | null>(null);

  const [savedBuilds, setSavedBuilds] = useState<DeskSetupResponse[]>([]);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("deskcraft_saved_builds");
      if (raw) setSavedBuilds(JSON.parse(raw));
    } catch {}
  }, []);

  function toggleOwnedCategory(key: string) {
    setOwnedCategories((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  const liveTotalInr = setup
    ? setup.items.reduce(
        (sum, item) => sum + (item.product.listings[0]?.priceInr ?? 0),
        0
      )
    : 0;

  const remainingInr = (setup?.budgetInr ?? budgetInr) - liveTotalInr;
  const utilizationPct = setup
    ? Math.min(100, Math.round((liveTotalInr / setup.budgetInr) * 100))
    : 0;

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setOpenSwapCardId(null);
    try {
      const res = await fetch("/api/generate-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budgetInr,
          aesthetic,
          useCase,
          deskSize,
          priority,
          ownedCategories,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate setup");
      }
      setSetup(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleFetchMoreAlternatives(item: SetupItem) {
    setSwappingId(item.id);
    try {
      const currentPrice = item.product.listings[0]?.priceInr ?? 15000;
      const res = await fetch("/api/swap-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: item.category,
          aesthetic: setup?.aesthetic ?? aesthetic,
          maxPriceInr: Math.max(2500, Math.round(currentPrice * 1.25)),
          excludeName: item.product.name,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.alternatives)) {
        setLiveAlternatives((prev) => ({
          ...prev,
          [item.id]: data.alternatives,
        }));
        setOpenSwapCardId(item.id);
      }
    } finally {
      setSwappingId(null);
    }
  }

  function applySwap(itemId: string, alt: AlternativeOption) {
    if (!setup) return;
    const newListings: RetailerListing[] =
      alt.listings && alt.listings.length > 0
        ? alt.listings
        : [
            {
              retailerName: "Amazon.in",
              priceInr: alt.estimatedPriceInr,
              productUrl: `https://www.amazon.in/s?k=${encodeURIComponent(alt.searchQuery)}`,
              inStock: true,
            },
          ];

    setSetup({
      ...setup,
      items: setup.items.map((item) => {
        if (item.id !== itemId) return item;
        const oldSpecs = item.product.specsJson
          ? JSON.parse(item.product.specsJson)
          : {};
        return {
          ...item,
          product: {
            ...item.product,
            name: alt.name,
            brand: alt.brand,
            specsJson: JSON.stringify({
              ...oldSpecs,
              summary: alt.specsSummary,
            }),
            listings: newListings,
          },
        };
      }),
    });
    setOpenSwapCardId(null);
  }

  function handleRemoveItem(itemId: string) {
    if (!setup) return;
    setSetup({
      ...setup,
      items: setup.items.filter((i) => i.id !== itemId),
    });
  }

  async function handleAddExtra(category: string) {
    if (!setup) return;
    setAddingExtra(category);
    try {
      const targetBudget = Math.max(
        3000,
        Math.min(25000, remainingInr > 3000 ? remainingInr : 12000)
      );
      const res = await fetch("/api/swap-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          aesthetic: setup.aesthetic,
          maxPriceInr: targetBudget,
        }),
      });
      const data = await res.json();
      if (res.ok && data.alternatives?.[0]) {
        const pick: AlternativeOption = data.alternatives[0];
        const newItem: SetupItem = {
          id: `extra-${Date.now()}`,
          category,
          product: {
            id: `prod-${Date.now()}`,
            name: pick.name,
            brand: pick.brand,
            imageUrl: null,
            specsJson: JSON.stringify({
              summary: pick.specsSummary,
              alternatives: data.alternatives.slice(1),
            }),
            listings: pick.listings ?? [
              {
                retailerName: "Amazon.in",
                priceInr: pick.estimatedPriceInr,
                productUrl: `https://www.amazon.in/s?k=${encodeURIComponent(pick.searchQuery)}`,
                inStock: true,
              },
            ],
          },
        };
        setSetup({
          ...setup,
          items: [...setup.items, newItem],
        });
      }
    } finally {
      setAddingExtra(null);
    }
  }

  function handleSaveBuild() {
    if (!setup) return;
    const snapshot: DeskSetupResponse = {
      ...setup,
      id: `${setup.id}-${Date.now()}`,
      totalPriceInr: liveTotalInr,
    };
    const updated = [snapshot, ...savedBuilds].slice(0, 6);
    setSavedBuilds(updated);
    localStorage.setItem("deskcraft_saved_builds", JSON.stringify(updated));
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  }

  function handleDeleteArchive(idToDelete: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setSavedSetups((prev: any[]) => {
      const updated = prev.filter((s: any) => s.id !== idToDelete);
      try {
        localStorage.setItem("deskcraft_saved_setups", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }

  function handleClearAllArchives() {
    setSavedSetups([]);
    try {
      localStorage.removeItem("deskcraft_saved_setups");
    } catch {}
  }

  return (
    <main className="min-h-screen bg-[#050505] text-zinc-100 pb-28 selection:bg-white selection:text-black">
      {/* Subtle architectural background grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-10 sm:px-8">
        {/* Project 831 Architectural Top Bar */}
        <header className="flex flex-col justify-between gap-4 border-b border-zinc-800/90 pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-zinc-500">
              <span>PROJECT // DESKCRAFT-IN</span>
              <span>/</span>
              <span className="text-emerald-400">SYS.ONLINE</span>
            </div>
            <h1 className="mt-2 text-3xl font-light tracking-tight text-white sm:text-4xl">
              DESKCRAFT <span className="font-semibold text-zinc-400">INDIA</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-400">
            <span className="border border-zinc-800 bg-zinc-950 px-3 py-1.5">
              REGION: IN (INR)
            </span>
            <span className="border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-300">
              ENGINE: GEMINI FLASH
            </span>
          </div>
        </header>

        {/* Saved Builds Strip */}
        {savedBuilds.length > 0 && (
          <div className="mt-6 flex items-center gap-2 overflow-x-auto border border-zinc-900 bg-zinc-950/80 p-3">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-zinc-500 px-2">
              SAVED ARCHIVES ({savedBuilds.length}):
            </span>
            {savedBuilds.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSetup(b)}
                className="shrink-0 border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-xs text-zinc-300 transition hover:border-white hover:text-white"
              >
                {b.title} ({formatInr(b.totalPriceInr)})
              </button>
            ))}
          </div>
        )}

        {/* SetupReady Multi-Parameter Architectural Matrix */}
        <section className="mt-8 border border-zinc-800 bg-[#09090B]">
          <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-3.5 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
              [01] CONFIGURATION PARAMETERS
            </span>
            <span>INR / EN-IN</span>
          </div>

          <div className="grid divide-y divide-zinc-800/90 md:grid-cols-12 md:divide-x md:divide-y-0">
            {/* Budget Allocation */}
            <div className="p-6 md:col-span-12 border-b border-zinc-800/90">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                  01.1 // TARGET BUDGET CEILING (FOR MISSING GEAR)
                </label>
                <span className="font-mono text-3xl font-semibold tracking-tight text-white">
                  {formatInr(budgetInr)}
                </span>
              </div>
              <input
                type="range"
                min={25000}
                max={300000}
                step={5000}
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value))}
                className="mt-4 h-1.5 w-full cursor-pointer appearance-none bg-zinc-800 accent-white"
              />
              <div className="mt-2 flex justify-between font-mono text-[11px] text-zinc-500">
                <span>{"\u20B9"}25,000</span>
                <span>{"\u20B9"}1,50,000</span>
                <span>{"\u20B9"}3,00,000</span>
              </div>
            </div>

            {/* Aesthetic Style */}
            <div className="p-6 md:col-span-6">
              <label className="block font-mono text-xs uppercase tracking-widest text-zinc-400">
                01.2 // VISUAL AESTHETIC
              </label>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {AESTHETICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setAesthetic(item)}
                    className={`border px-3.5 py-2 font-mono text-xs transition ${
                      aesthetic === item
                        ? "border-white bg-white text-black font-semibold"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Workflow */}
            <div className="p-6 md:col-span-6">
              <label className="block font-mono text-xs uppercase tracking-widest text-zinc-400">
                01.3 // PRIMARY WORKFLOW
              </label>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {USE_CASES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setUseCase(item)}
                    className={`border px-3.5 py-2 font-mono text-xs transition ${
                      useCase === item
                        ? "border-white bg-white text-black font-semibold"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Desk Footprint */}
            <div className="border-t border-zinc-800/90 p-6 md:col-span-6">
              <label className="block font-mono text-xs uppercase tracking-widest text-zinc-400">
                01.4 // DESK FOOTPRINT
              </label>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {DESK_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setDeskSize(size)}
                    className={`border px-3.5 py-2 font-mono text-xs transition ${
                      deskSize === size
                        ? "border-emerald-400 bg-emerald-400/10 text-emerald-300"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority Focus */}
            <div className="border-t border-zinc-800/90 p-6 md:col-span-6">
              <label className="block font-mono text-xs uppercase tracking-widest text-zinc-400">
                01.5 // ALLOCATION PRIORITY
              </label>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`border px-3.5 py-2 font-mono text-xs transition ${
                      priority === p
                        ? "border-emerald-400 bg-emerald-400/10 text-emerald-300"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Already Owned Gear Exclusion Matrix */}
            <div className="border-t border-zinc-800/90 p-6 md:col-span-12 bg-zinc-950/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                  01.6 // ALREADY OWNED GEAR (SKIP &amp; REALLOCATE BUDGET)
                </label>
                {ownedCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOwnedCategories([])}
                    className="font-mono text-[11px] uppercase text-zinc-500 underline hover:text-white"
                  >
                    CLEAR ({ownedCategories.length})
                  </button>
                )}
              </div>
              <p className="mt-1 font-mono text-[11px] text-zinc-500">
                Select items you already have on your deskÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Âwe will exclude them and put 100% of your budget into the remaining setup.
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ALL_CATEGORIES.map((cat) => {
                  const isOwned = ownedCategories.includes(cat.key);
                  function handleDeleteArchive(idToDelete: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setSavedSetups((prev: any[]) => {
      const updated = prev.filter((s: any) => s.id !== idToDelete);
      try {
        localStorage.setItem("deskcraft_saved_setups", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }

  function handleClearAllArchives() {
    setSavedSetups([]);
    try {
      localStorage.removeItem("deskcraft_saved_setups");
    } catch {}
  }

  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => toggleOwnedCategory(cat.key)}
                      className={`flex items-center gap-2 border px-3 py-2 text-left font-mono text-xs transition ${
                        isOwned
                          ? "border-amber-400/70 bg-amber-400/10 text-amber-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                      }`}
                    >
                      {isOwned ? (
                        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <Square className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                      )}
                      <span className="truncate">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-zinc-800 bg-zinc-950 px-6 py-4 sm:flex-row">
            <span className="font-mono text-xs text-zinc-500">
              {ownedCategories.length > 0
                ? `EXCLUDING ${ownedCategories.length} OWNED ITEM(S) FROM BUILD`
                : "STORES: AMAZON.IN / FLIPKART / MDCOMPUTERS / VEDANT / MECKEYS / IKEA"}
            </span>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 bg-white px-7 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  COMPILING ARCHITECTURE...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  GENERATE SPECIFICATION
                </>
              )}
            </button>
          </div>
        </section>

        {/* Error Output */}
        {error && (
          <div className="mt-6 flex items-center gap-3 border border-red-500/40 bg-red-950/20 p-4 font-mono text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Generated Architectural Spec Sheet */}
        {setup && (
          <section className="mt-10 space-y-6">
            {/* Spec Header */}
            <div className="border border-zinc-800 bg-[#09090B] p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400">
                    [02] GENERATED SPECIFICATION // {setup.aesthetic}
                  </div>
                  <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
                    {setup.title}
                  </h2>
                  {setup.architectNotes && (
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">
                      {setup.architectNotes}
                    </p>
                  )}
                  {setup.ownedCategories && setup.ownedCategories.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                      <span className="text-amber-400">ALREADY OWNED (SKIPPED):</span>
                      {setup.ownedCategories.map((c) => (
                        <span
                          key={c}
                          className="border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-200"
                        >
                          {c.replace("_", " ")}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSaveBuild}
                  className="inline-flex shrink-0 items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 font-mono text-xs text-zinc-200 transition hover:border-white hover:text-white"
                >
                  {justSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ARCHIVED
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" />
                      ARCHIVE BUILD
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live Visual Setup Preview */}
            <SetupVisualizer
              title={setup.title}
              aesthetic={setup.aesthetic}
              deskSize={setup.deskSize}
              useCase={setup.useCase}
              items={setup.items}
            />

            {/* Component Matrix */}
            <div className="grid gap-px bg-zinc-800 border border-zinc-800 md:grid-cols-2">
              {setup.items.map((item, idx) => {
                const parsedSpecs = item.product.specsJson
                  ? JSON.parse(item.product.specsJson)
                  : {};
                const summary: string = parsedSpecs.summary || "";
                const storedAlts: AlternativeOption[] =
                  parsedSpecs.alternatives || [];
                const activeAlts = liveAlternatives[item.id] ?? storedAlts;
                const bestListing = item.product.listings[0];
                const isSwapOpen = openSwapCardId === item.id;

                function handleDeleteArchive(idToDelete: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setSavedSetups((prev: any[]) => {
      const updated = prev.filter((s: any) => s.id !== idToDelete);
      try {
        localStorage.setItem("deskcraft_saved_setups", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }

  function handleClearAllArchives() {
    setSavedSetups([]);
    try {
      localStorage.removeItem("deskcraft_saved_setups");
    } catch {}
  }

  return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between bg-[#09090B] p-6 transition hover:bg-zinc-950"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                          {String(idx + 1).padStart(2, "0")} //{" "}
                          <span className="text-white">
                            {item.category.replace("_", " ")}
                          </span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSwapCardId(isSwapOpen ? null : item.id)
                            }
                            className="inline-flex items-center gap-1 border border-zinc-800 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition hover:border-emerald-400 hover:text-emerald-300"
                            title="Swap this component"
                          >
                            <RefreshCw className="h-3 w-3" />
                            SWAP
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="inline-flex items-center border border-zinc-800 p-1 text-zinc-500 transition hover:border-red-500/50 hover:text-red-400"
                            title="Already own / remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 font-mono text-xs uppercase text-zinc-500">
                        {item.product.brand}
                      </div>
                      <h3 className="mt-0.5 text-lg font-medium text-white">
                        {item.product.name}
                      </h3>
                      {summary && (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          {summary}
                        </p>
                      )}

                      {/* Swap Drawer */}
                      {isSwapOpen && (
                        <div className="mt-4 border border-zinc-800 bg-zinc-950 p-3.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
                              SELECT ALTERNATIVE
                            </span>
                            <button
                              type="button"
                              disabled={swappingId === item.id}
                              onClick={() => handleFetchMoreAlternatives(item)}
                              className="font-mono text-[10px] uppercase text-zinc-400 underline hover:text-white disabled:opacity-50"
                            >
                              {swappingId === item.id
                                ? "SEARCHING..."
                                : "REFRESH OPTIONS"}
                            </button>
                          </div>

                          <div className="mt-2.5 space-y-2">
                            {activeAlts.length === 0 ? (
                              <p className="font-mono text-xs text-zinc-500">
                                Click Refresh Options to load Indian store alternatives.
                              </p>
                            ) : (
                              activeAlts.map((alt, aIdx) => {
                                const altPrice =
                                  alt.listings?.[0]?.priceInr ??
                                  alt.estimatedPriceInr;
                                function handleDeleteArchive(idToDelete: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setSavedSetups((prev: any[]) => {
      const updated = prev.filter((s: any) => s.id !== idToDelete);
      try {
        localStorage.setItem("deskcraft_saved_setups", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }

  function handleClearAllArchives() {
    setSavedSetups([]);
    try {
      localStorage.removeItem("deskcraft_saved_setups");
    } catch {}
  }

  return (
                                  <button
                                    key={aIdx}
                                    type="button"
                                    onClick={() => applySwap(item.id, alt)}
                                    className="flex w-full items-center justify-between gap-2 border border-zinc-800/90 bg-[#09090B] p-2.5 text-left transition hover:border-emerald-400"
                                  >
                                    <div>
                                      <div className="text-xs font-medium text-zinc-200">
                                        {alt.name}
                                      </div>
                                      <div className="text-[11px] text-zinc-500">
                                        {alt.brand}
                                      </div>
                                    </div>
                                    <span className="shrink-0 font-mono text-xs font-semibold text-emerald-400">
                                      {formatInr(altPrice)}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Retailer Listings & Buy Links */}
                    {bestListing && (
                      <div className="mt-6 border-t border-zinc-900 pt-4">
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                              BEST LISTING // {bestListing.retailerName}
                            </div>
                            <div className="mt-0.5 font-mono text-xl font-bold text-white">
                              {formatInr(bestListing.priceInr)}
                            </div>
                          </div>

                          {bestListing.productUrl && (
                            <a
                              href={bestListing.productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3.5 py-2 font-mono text-xs text-white transition hover:border-white hover:bg-white hover:text-black"
                            >
                              BUY
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        {item.product.listings.length > 1 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.product.listings.slice(1).map((altL, lIdx) => (
                              <a
                                key={lIdx}
                                href={altL.productUrl || "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 border border-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                              >
                                {altL.retailerName}: {formatInr(altL.priceInr)}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* SetupReady "Beyond Core Setup" Extras Drawer */}
            <div className="border border-zinc-800 bg-[#09090B] p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                [03] BEYOND CORE SETUP // ADD OPTIONAL MODULES
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {EXTRA_CATEGORIES.map((extra) => (
                  <button
                    key={extra.key}
                    type="button"
                    disabled={addingExtra === extra.key}
                    onClick={() => handleAddExtra(extra.key)}
                    className="inline-flex items-center gap-1.5 border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs text-zinc-300 transition hover:border-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                  >
                    {addingExtra === extra.key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {extra.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Sticky Live Budget Bar */}
      {setup && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800 bg-[#050505]/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-6 font-mono text-xs">
              <div>
                <span className="text-zinc-500">ALLOCATED: </span>
                <span className="text-base font-bold text-white">
                  {formatInr(liveTotalInr)}
                </span>
              </div>
              <div>
                <span className="text-zinc-500">REMAINING: </span>
                <span
                  className={`text-base font-bold ${
                    remainingInr >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {remainingInr >= 0
                    ? formatInr(remainingInr)
                    : `-${formatInr(Math.abs(remainingInr))}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:w-72">
              <div className="h-2 flex-1 bg-zinc-900 overflow-hidden border border-zinc-800">
                <div
                  className={`h-full transition-all ${
                    remainingInr >= 0 ? "bg-emerald-400" : "bg-red-500"
                  }`}
                  style={{ width: `${utilizationPct}%` }}
                />
              </div>
              <span className="font-mono text-xs text-zinc-400">
                {utilizationPct}%
              </span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
