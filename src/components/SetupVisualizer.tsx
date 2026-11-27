"use client";

import { useState } from "react";
import { Eye, Copy, Check, Monitor, Laptop, Keyboard, Mouse, Speaker, Lamp, Armchair, Cpu } from "lucide-react";

interface VisualizerItem {
  id: string;
  category: string;
  product: {
    name: string;
    brand: string;
  };
}

interface SetupVisualizerProps {
  title: string;
  aesthetic: string;
  deskSize?: string;
  useCase: string;
  items: VisualizerItem[];
}

const AESTHETIC_PALETTES: Record<
  string,
  {
    wallBg: string;
    ambientGlow: string;
    deskTop: string;
    deskEdge: string;
    matBg: string;
    accent: string;
    hardwareBg: string;
    hardwareBorder: string;
  }
> = {
  "Minimalist White": {
    wallBg: "from-zinc-900 via-zinc-950 to-[#070709]",
    ambientGlow: "rgba(255, 255, 255, 0.14)",
    deskTop: "bg-zinc-200 text-zinc-900",
    deskEdge: "bg-zinc-400",
    matBg: "bg-zinc-300/90 border-zinc-400",
    accent: "#ffffff",
    hardwareBg: "bg-zinc-100 text-zinc-900",
    hardwareBorder: "border-zinc-300",
  },
  "Stealth Black": {
    wallBg: "from-zinc-900/60 via-[#070708] to-[#040405]",
    ambientGlow: "rgba(16, 185, 129, 0.12)",
    deskTop: "bg-zinc-900 text-zinc-200",
    deskEdge: "bg-zinc-800",
    matBg: "bg-zinc-950 border-zinc-800",
    accent: "#34d399",
    hardwareBg: "bg-zinc-950 text-zinc-100",
    hardwareBorder: "border-zinc-700",
  },
  "Warm Wood": {
    wallBg: "from-amber-950/30 via-[#090807] to-[#050505]",
    ambientGlow: "rgba(251, 191, 36, 0.18)",
    deskTop: "bg-amber-900/75 text-amber-50",
    deskEdge: "bg-amber-950",
    matBg: "bg-stone-900/90 border-amber-800/50",
    accent: "#fbbf24",
    hardwareBg: "bg-stone-950 text-amber-50",
    hardwareBorder: "border-amber-700/50",
  },
  "Cyberpunk Neon": {
    wallBg: "from-fuchsia-950/40 via-indigo-950/25 to-[#050508]",
    ambientGlow: "rgba(217, 70, 239, 0.24)",
    deskTop: "bg-slate-900 text-cyan-100",
    deskEdge: "bg-fuchsia-600/70",
    matBg: "bg-indigo-950/90 border-cyan-400/50",
    accent: "#22d3ee",
    hardwareBg: "bg-slate-950 text-cyan-100",
    hardwareBorder: "border-fuchsia-500/60",
  },
  "Industrial Studio": {
    wallBg: "from-stone-900/70 via-[#080808] to-[#050505]",
    ambientGlow: "rgba(249, 115, 22, 0.15)",
    deskTop: "bg-neutral-800 text-neutral-100",
    deskEdge: "bg-orange-600/60",
    matBg: "bg-neutral-900 border-neutral-700",
    accent: "#fb923c",
    hardwareBg: "bg-neutral-950 text-neutral-100",
    hardwareBorder: "border-neutral-600",
  },
};

export function SetupVisualizer({
  title,
  aesthetic,
  deskSize = "Standard 150cm",
  useCase,
  items,
}: SetupVisualizerProps) {
  const [viewMode, setViewMode] = useState<"elevation" | "topdown">("elevation");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const palette =
    AESTHETIC_PALETTES[aesthetic] ?? AESTHETIC_PALETTES["Stealth Black"];

  const findCat = (cat: string) =>
    items.find((i) => i.category === cat)?.product;

  const monitor = findCat("MONITOR");
  const pcLaptop = findCat("PC_LAPTOP");
  const keyboard = findCat("KEYBOARD");
  const mouse = findCat("MOUSE");
  const audio = findCat("AUDIO");
  const lighting = findCat("LIGHTING");
  const deskMat = findCat("DESK_MAT");
  const chair = findCat("CHAIR");
  const desk = findCat("DESK");
  const accessories = findCat("ACCESSORIES");

  const widthClass = deskSize.includes("120")
    ? "max-w-2xl"
    : deskSize.includes("180")
    ? "max-w-5xl"
    : "max-w-4xl";

  const renderPrompt = `Architectural interior photography of a ${aesthetic} ${useCase} desk setup on a ${deskSize} desk (${
    desk?.name || "minimalist studio desk"
  }), featuring ${items
    .map((i) => `${i.product.brand} ${i.product.name}`)
    .join(", ")}, soft studio key lighting, 8k, shot on 35mm lens`;

  function handleCopyRenderPrompt() {
    navigator.clipboard.writeText(renderPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  }

  return (
    <div className="border border-zinc-800 bg-[#09090B]">
      {/* Top Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-6 py-3.5">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
          <Eye className="h-3.5 w-3.5 text-emerald-400" />
          <span>VISUAL SIMULATION // {deskSize.toUpperCase()}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-zinc-800 bg-zinc-950 p-0.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("elevation")}
              className={`px-2.5 py-1 transition ${
                viewMode === "elevation"
                  ? "bg-white text-black font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              FRONT ELEVATION
            </button>
            <button
              type="button"
              onClick={() => setViewMode("topdown")}
              className={`px-2.5 py-1 transition ${
                viewMode === "topdown"
                  ? "bg-white text-black font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              TOP-DOWN PLAN
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyRenderPrompt}
            className="inline-flex items-center gap-1.5 border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] text-zinc-300 transition hover:border-emerald-400 hover:text-emerald-300"
            title="Copy AI image prompt for Midjourney / Imagen"
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                PROMPT COPIED
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                3D RENDER PROMPT
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Architectural Canvas */}
      <div
        className={`relative overflow-hidden bg-gradient-to-b ${palette.wallBg} px-4 py-10 sm:px-10`}
      >
        {/* Subtle CAD Blueprint Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(to right, #71717a 1px, transparent 1px), linear-gradient(to bottom, #71717a 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Ambient Bias Lighting Glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/3 h-56 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-500"
          style={{ backgroundColor: palette.ambientGlow }}
        />

        {viewMode === "elevation" ? (
          /* FRONT STUDIO ELEVATION VIEW */
          <div className={`relative mx-auto ${widthClass} transition-all duration-300`}>
            {/* Upper Desk Hardware Tier */}
            <div className="flex items-end justify-center gap-4 sm:gap-8 px-4">
              {/* Left Speaker / Audio */}
              {audio && (
                <div
                  className={`hidden sm:flex h-24 w-16 flex-col items-center justify-between border ${palette.hardwareBorder} ${palette.hardwareBg} p-2 shadow-lg`}
                >
                  <div className="h-4 w-4 rounded-full border border-zinc-500" />
                  <div className="h-8 w-8 rounded-full border-2 border-zinc-500 flex items-center justify-center">
                    <div className="h-2 w-2 rounded-full bg-zinc-400" />
                  </div>
                  <span className="w-full truncate text-center font-mono text-[8px] opacity-75">
                    {audio.brand}
                  </span>
                </div>
              )}

              {/* Center Primary Display + Light Bar */}
              <div className="flex flex-col items-center">
                {lighting && (
                  <div className="mb-1.5 flex flex-col items-center">
                    <div
                      className="h-1.5 w-44 sm:w-64 rounded-full shadow-md"
                      style={{
                        backgroundColor: palette.accent,
                        boxShadow: `0 4px 18px ${palette.accent}`,
                      }}
                    />
                    <span className="mt-1 font-mono text-[9px] text-zinc-400">
                      {lighting.brand} {lighting.name}
                    </span>
                  </div>
                )}

                {/* Monitor Screen */}
                <div
                  className={`relative flex h-36 w-64 sm:h-44 sm:w-80 flex-col justify-between border-2 ${palette.hardwareBorder} ${palette.hardwareBg} p-3.5 shadow-2xl`}
                >
                  <div className="flex items-center justify-between font-mono text-[9px] opacity-60">
                    <span>{monitor ? "PRIMARY DISPLAY" : "WORKSPACE VIEW"}</span>
                    <span style={{ color: palette.accent }}>● ACTIVE</span>
                  </div>

                  <div className="my-auto text-center">
                    <Monitor className="mx-auto h-5 w-5 opacity-60 mb-1" />
                    <div className="font-mono text-xs font-semibold line-clamp-2">
                      {monitor
                        ? `${monitor.brand} ${monitor.name}`
                        : "Your Existing Display"}
                    </div>
                  </div>

                  <div className="flex justify-between font-mono text-[8px] opacity-50">
                    <span>{useCase.toUpperCase()}</span>
                    <span>{aesthetic.toUpperCase()}</span>
                  </div>
                </div>

                {/* Monitor Arm / Stand */}
                <div className="h-6 w-4 bg-zinc-700 border-x border-zinc-600" />
                <div className="h-1.5 w-24 bg-zinc-600" />
              </div>

              {/* Right PC Tower / Laptop / Second Speaker */}
              {pcLaptop ? (
                <div
                  className={`flex h-36 w-20 sm:w-24 flex-col justify-between border ${palette.hardwareBorder} ${palette.hardwareBg} p-2.5 shadow-xl`}
                >
                  <Cpu className="h-4 w-4 opacity-70" />
                  <div className="font-mono text-[9px] font-medium leading-tight line-clamp-3">
                    {pcLaptop.brand} {pcLaptop.name}
                  </div>
                  <div
                    className="h-1 w-full"
                    style={{ backgroundColor: palette.accent }}
                  />
                </div>
              ) : (
                audio && (
                  <div
                    className={`hidden sm:flex h-24 w-16 flex-col items-center justify-between border ${palette.hardwareBorder} ${palette.hardwareBg} p-2 shadow-lg`}
                  >
                    <div className="h-4 w-4 rounded-full border border-zinc-500" />
                    <div className="h-8 w-8 rounded-full border-2 border-zinc-500 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-zinc-400" />
                    </div>
                    <span className="w-full truncate text-center font-mono text-[8px] opacity-75">
                      AUDIO R
                    </span>
                  </div>
                )
              )}
            </div>

            {/* Desk Surface & Input Tier */}
            <div className="relative mt-0">
              {/* Desk Mat + Keyboard + Mouse */}
              <div
                className={`mx-auto flex w-4/5 items-center justify-center gap-4 border-x border-t ${palette.matBg} px-4 py-2.5`}
              >
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-300">
                  <Keyboard className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="truncate max-w-[140px] sm:max-w-[220px]">
                    {keyboard ? `${keyboard.brand} ${keyboard.name}` : "Keyboard"}
                  </span>
                </div>
                <span className="text-zinc-600">|</span>
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-300">
                  <Mouse className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="truncate max-w-[110px] sm:max-w-[160px]">
                    {mouse ? `${mouse.brand} ${mouse.name}` : "Mouse"}
                  </span>
                </div>
              </div>

              {/* Tabletop Slab */}
              <div
                className={`flex items-center justify-between px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider shadow-xl ${palette.deskTop}`}
              >
                <span>{desk ? `${desk.brand} ${desk.name}` : `SURFACE // ${deskSize}`}</span>
                <span>{deskMat ? `MAT: ${deskMat.brand}` : aesthetic}</span>
              </div>
              <div className={`h-2 w-full ${palette.deskEdge}`} />

              {/* Desk Legs & Under-Desk Chair */}
              <div className="relative flex justify-between px-8 sm:px-14">
                <div className="h-24 w-3 bg-zinc-800 border-x border-zinc-700" />

                {chair && (
                  <div className="mt-3 flex flex-col items-center">
                    <div className="flex items-center gap-1.5 border border-zinc-700 bg-zinc-900/95 px-3 py-1.5 font-mono text-[10px] text-zinc-200 shadow-lg">
                      <Armchair className="h-3.5 w-3.5 text-emerald-400" />
                      <span>
                        {chair.brand} {chair.name}
                      </span>
                    </div>
                    <div className="h-6 w-2 bg-zinc-700" />
                    <div className="h-1.5 w-20 bg-zinc-700" />
                  </div>
                )}

                <div className="h-24 w-3 bg-zinc-800 border-x border-zinc-700" />
              </div>
            </div>
          </div>
        ) : (
          /* TOP-DOWN ARCHITECTURAL FLOOR PLAN VIEW */
          <div className={`relative mx-auto ${widthClass} border-2 border-zinc-700 ${palette.deskTop} p-6 shadow-2xl`}>
            <div className="flex justify-between font-mono text-[10px] uppercase opacity-70 mb-4">
              <span>PLAN VIEW // {deskSize}</span>
              <span>{title}</span>
            </div>

            {/* Rear Zone: Monitor, Speakers, PC */}
            <div className="grid grid-cols-12 gap-3 items-center mb-6">
              <div className="col-span-3 border border-current/30 bg-black/20 p-2 text-center font-mono text-[10px]">
                <Speaker className="mx-auto h-3.5 w-3.5 mb-1" />
                {audio ? audio.name : "Audio Zone"}
              </div>
              <div className="col-span-6 border-2 border-current/60 bg-black/30 p-3 text-center font-mono text-xs font-semibold">
                {monitor ? `${monitor.brand} ${monitor.name}` : "Display Zone"}
                {lighting && (
                  <div className="mt-1 text-[10px] font-normal opacity-80">
                    + {lighting.name}
                  </div>
                )}
              </div>
              <div className="col-span-3 border border-current/30 bg-black/20 p-2 text-center font-mono text-[10px]">
                {pcLaptop ? pcLaptop.name : accessories ? accessories.name : "Accessory Zone"}
              </div>
            </div>

            {/* Front Zone: Desk Mat + Keyboard + Mouse */}
            <div className={`mx-auto max-w-xl border ${palette.matBg} p-4 text-zinc-100`}>
              <div className="font-mono text-[9px] uppercase text-zinc-400 mb-2">
                {deskMat ? `${deskMat.brand} ${deskMat.name}` : "PRIMARY INPUT ZONE"}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 border border-zinc-700 bg-zinc-900 p-2.5 font-mono text-xs">
                  {keyboard ? `${keyboard.brand} ${keyboard.name}` : "Keyboard Slot"}
                </div>
                <div className="col-span-1 border border-zinc-700 bg-zinc-900 p-2.5 font-mono text-xs">
                  {mouse ? `${mouse.brand} ${mouse.name}` : "Mouse Slot"}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dimension Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          <span>PALETTE: {aesthetic}</span>
          <span>•</span>
          <span>MODULES PLACED: {items.length}</span>
          {accessories && (
            <>
              <span>•</span>
              <span>MOUNTING: {accessories.name}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}