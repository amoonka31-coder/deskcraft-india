import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { searchIndianProduct } from "@/lib/serpapi";

const VALID_CATEGORIES = [
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
  "DESK_MAT",
  "AUDIO",
  "LIGHTING",
  "DESK",
  "CHAIR",
  "PC_LAPTOP",
  "ACCESSORIES",
] as const;

const RequestSchema = z.object({
  budgetInr: z.number().min(15000).max(1000000),
  aesthetic: z.string().min(2),
  useCase: z.string().min(2),
  deskSize: z.string().optional().default("Standard 150cm"),
  priority: z.string().optional().default("Balanced"),
  ownedCategories: z.array(z.string()).optional().default([]),
});

let cachedModels: string[] | null = null;

async function getModels(ai: GoogleGenAI): Promise<string[]> {
  if (cachedModels && cachedModels.length > 0) return cachedModels;
  const preferred = [
    "gemini-3.8-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ];
  try {
    const pager = await ai.models.list();
    const found: string[] = [];
    for await (const m of pager) {
      const name = (m.name || "").replace(/^models\//, "");
      if (
        name.startsWith("gemini-") &&
        name.includes("flash") &&
        !name.includes("tts") &&
        !name.includes("image")
      ) {
        found.push(name);
      }
    }
    if (found.length > 0) {
      cachedModels = [
        ...preferred.filter((p) => found.includes(p)),
        ...found.filter((d) => !preferred.includes(d)),
      ];
      return cachedModels;
    }
  } catch {}
  return preferred;
}

function buildCategoryGuidance(
  allowedCategories: string[],
  budgetInr: number,
  priority: string
): string {
  const baseWeights: Record<string, number> = {
    PC_LAPTOP: 38,
    MONITOR: 24,
    CHAIR: 14,
    DESK: 11,
    AUDIO: 8,
    KEYBOARD: 7,
    MOUSE: 4,
    LIGHTING: 3,
    ACCESSORIES: 3,
    DESK_MAT: 2,
  };

  if (priority === "Display & Visuals") {
    baseWeights.MONITOR += 16;
    baseWeights.LIGHTING += 3;
  } else if (priority === "Ergonomics & Comfort") {
    baseWeights.CHAIR += 14;
    baseWeights.DESK += 12;
  } else if (priority === "Peripherals & Audio") {
    baseWeights.KEYBOARD += 10;
    baseWeights.MOUSE += 6;
    baseWeights.AUDIO += 12;
  }

  const totalWeight = allowedCategories.reduce(
    (sum, cat) => sum + (baseWeights[cat] ?? 5),
    0
  );

  return allowedCategories
    .map((cat) => {
      const w = baseWeights[cat] ?? 5;
      const target = Math.round((w / totalWeight) * budgetInr);
      return `${cat}: ~INR ${target.toLocaleString("en-IN")}`;
    })
    .join(" | ");
}

async function callGeminiStructured(
  ai: GoogleGenAI,
  models: string[],
  prompt: string,
  allowedCategories: string[]
) {
  let lastErr: any;
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              architectNotes: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING, enum: allowedCategories },
                    name: { type: Type.STRING },
                    brand: { type: Type.STRING },
                    searchQuery: { type: Type.STRING },
                    estimatedPriceInr: { type: Type.INTEGER },
                    specsSummary: { type: Type.STRING },
                    alternatives: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          brand: { type: Type.STRING },
                          searchQuery: { type: Type.STRING },
                          estimatedPriceInr: { type: Type.INTEGER },
                          specsSummary: { type: Type.STRING },
                        },
                        required: [
                          "name",
                          "brand",
                          "searchQuery",
                          "estimatedPriceInr",
                          "specsSummary",
                        ],
                      },
                    },
                  },
                  required: [
                    "category",
                    "name",
                    "brand",
                    "searchQuery",
                    "estimatedPriceInr",
                    "specsSummary",
                    "alternatives",
                  ],
                },
              },
            },
            required: ["title", "architectNotes", "items"],
          },
        },
      });
      if (res.text) return JSON.parse(res.text);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("All Gemini models busy");
}

async function searchWithTimeout(query: string, maxPrice: number) {
  const fallback = [
    {
      title: query,
      retailerName: "Amazon.in",
      priceInr: Math.round(maxPrice / 1.15),
      productUrl: `https://www.amazon.in/s?k=${encodeURIComponent(query)}`,
      imageUrl: null,
      inStock: true,
    },
  ];
  try {
    return await Promise.race([
      searchIndianProduct(query, maxPrice),
      new Promise<typeof fallback>((resolve) =>
        setTimeout(() => resolve(fallback), 3500)
      ),
    ]);
  } catch {
    return fallback;
  }
}

export async function POST(req: Request) {
  try {
    const {
      budgetInr,
      aesthetic,
      useCase,
      deskSize,
      priority,
      ownedCategories,
    } = RequestSchema.parse(await req.json());

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY missing" },
        { status: 500 }
      );
    }

    const allowedCategories = VALID_CATEGORIES.filter(
      (c) => !ownedCategories.includes(c)
    );
    if (allowedCategories.length === 0) {
      return NextResponse.json(
        { error: "Uncheck at least one owned category." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const models = await getModels(ai);

    const minTargetInr = Math.round(budgetInr * 0.92);
    const chosenCategories = allowedCategories.slice(0, 7);
    const allocationGuide = buildCategoryGuidance(
      chosenCategories,
      budgetInr,
      priority
    );

    const basePrompt = `Design a high-performance Indian desk setup that MAXIMIZES budget utilization:
- Workflow: ${useCase} | Aesthetic: ${aesthetic} | Size: ${deskSize} | Priority: ${priority}
- STRICT BUDGET TARGET WINDOW: Between INR ${minTargetInr.toLocaleString("en-IN")} (92%) and INR ${budgetInr.toLocaleString("en-IN")} (100%). Do NOT under-spend below INR ${minTargetInr.toLocaleString("en-IN")}!
${ownedCategories.length ? `- EXCLUDE ALREADY OWNED: [${ownedCategories.join(", ")}]. Reallocate 100% of the budget to the remaining items.` : ""}
- Use all ${chosenCategories.length} categories: [${chosenCategories.join(", ")}].
- Target spend per category to hit ~96% total budget: ${allocationGuide}
- Pick real, enthusiast/flagship products available in India (Amazon.in, Flipkart, MDComputers, Vedant Computers, PrimeABGB, EliteHubs, Meckeys, Headphone Zone, IKEA India) that match those exact INR price tiers. Include 1 concise alternative per item.`;

    let generated = await callGeminiStructured(
      ai,
      models,
      basePrompt,
      chosenCategories
    );

    const firstPassTotal = (generated.items || []).reduce(
      (sum: number, i: any) => sum + (i.estimatedPriceInr || 0),
      0
    );

    // If Gemini still under-spent (< 85% of budget), force one immediate upgrade pass
    if (firstPassTotal < budgetInr * 0.85) {
      const gap = budgetInr - firstPassTotal;
      const upgradePrompt = `${basePrompt}

PREVIOUS DRAFT ONLY SPENT INR ${firstPassTotal.toLocaleString("en-IN")}, LEAVING INR ${gap.toLocaleString("en-IN")} UNUSED.
Upgrade the monitor (e.g. 27" 1440p 180Hz-240Hz IPS/OLED/Mini-LED), keyboard (e.g. aluminum custom mechanical like Keychron Q/V Max, MonsGeek, Aula), audio (studio monitors/DAC), desk, or chair to higher-tier Indian market models so the sum of estimatedPriceInr lands between INR ${minTargetInr.toLocaleString("en-IN")} and INR ${budgetInr.toLocaleString("en-IN")}.`;

      const upgraded = await callGeminiStructured(
        ai,
        models,
        upgradePrompt,
        chosenCategories
      );
      const upgradedTotal = (upgraded.items || []).reduce(
        (sum: number, i: any) => sum + (i.estimatedPriceInr || 0),
        0
      );
      if (upgradedTotal > firstPassTotal && upgradedTotal <= budgetInr * 1.03) {
        generated = upgraded;
      }
    }

    const filtered = generated.items.filter(
      (i: any) => !ownedCategories.includes(i.category)
    );

    const enriched = await Promise.all(
      filtered.map(async (item: any) => {
        const listings = await searchWithTimeout(
          item.searchQuery,
          Math.round(item.estimatedPriceInr * 1.15)
        );
        return {
          ...item,
          listings,
          bestPriceInr: listings[0]?.priceInr ?? item.estimatedPriceInr,
        };
      })
    );

    const totalPriceInr = enriched.reduce(
      (sum: number, i: any) => sum + i.bestPriceInr,
      0
    );

    let savedSetup: any = null;
    try {
      savedSetup = await prisma.deskSetup.create({
      data: {
        title: generated.title,
        budgetInr,
        aesthetic,
        useCase,
        totalPriceInr,
        items: {
          create: enriched.map((item: any) => ({
            category: item.category,
            product: {
              create: {
                name: item.name,
                brand: item.brand,
                category: item.category,
                imageUrl: item.listings[0]?.imageUrl ?? null,
                specsJson: JSON.stringify({
                  summary: item.specsSummary,
                  alternatives: item.alternatives,
                }),
                listings: {
                  create: item.listings.map((l: any) => ({
                    retailerName: l.retailerName,
                    priceInr: l.priceInr,
                    productUrl: l.productUrl,
                    inStock: l.inStock,
                  })),
                },
              },
            },
          })),
        },
      },
      include: {
        items: {
          include: {
            product: {
              include: { listings: { orderBy: { priceInr: "asc" } } },
            },
          },
        },
      },
    });

    } catch (dbErr) { console.warn('Skipping DB write on read-only host:', dbErr); }
    const fallbackPayload = { id: 'live-' + Date.now(), title: generated.title, budgetInr, aesthetic, useCase, totalPriceInr, items: enriched.map((item: any, idx: number) => ({ id: 'item-' + idx, category: item.category, product: { id: 'prod-' + idx, name: item.name, brand: item.brand, imageUrl: item.listings[0]?.imageUrl ?? null, specsJson: JSON.stringify({ summary: item.specsSummary, alternatives: item.alternatives }), listings: item.listings } })) };
    return NextResponse.json({ ...(savedSetup ?? fallbackPayload),
      architectNotes: generated.architectNotes,
      deskSize,
      priority,
      ownedCategories,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to generate setup" },
      { status: 500 }
    );
  }
}