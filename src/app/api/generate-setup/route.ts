import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { searchIndianProduct } from "@/lib/serpapi";

export const maxDuration = 60;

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
      return `${cat}: INR ${target}`;
    })
    .join(", ");
}

async function searchWithFastTimeout(query: string, maxPrice: number) {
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
        setTimeout(() => resolve(fallback), 2200)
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
        { error: "GEMINI_API_KEY is missing in environment variables." },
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
    const minTargetInr = Math.round(budgetInr * 0.92);
    const chosenCategories = allowedCategories.slice(0, 7);
    const allocationGuide = buildCategoryGuidance(
      chosenCategories,
      budgetInr,
      priority
    );

    const prompt = `Design an Indian desk setup.
Workflow: ${useCase} | Aesthetic: ${aesthetic} | Desk: ${deskSize} | Priority: ${priority}
Total Budget: INR ${budgetInr} (target sum between INR ${minTargetInr} and INR ${budgetInr}).
${ownedCategories.length ? `Exclude owned: [${ownedCategories.join(", ")}].` : ""}
Pick 1 real Indian-market product for each of these ${chosenCategories.length} categories [${chosenCategories.join(", ")}] matching these target prices: ${allocationGuide}.
Include 1 concise alternative per item.`;

    const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
    let rawText = "";
    let lastErr: any;

    for (const model of models) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature: 0.4,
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
                      category: { type: Type.STRING, enum: chosenCategories },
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
        if (res.text) {
          rawText = res.text;
          break;
        }
      } catch (e) {
        lastErr = e;
      }
    }

    if (!rawText) {
      throw lastErr || new Error("Gemini API did not return a response.");
    }

    const generated = JSON.parse(rawText);
    const filtered = (generated.items || []).filter(
      (i: any) => !ownedCategories.includes(i.category)
    );

    const enriched = await Promise.all(
      filtered.map(async (item: any) => {
        const listings = await searchWithFastTimeout(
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

    const responsePayload = {
      id: "live-" + Date.now(),
      title: generated.title,
      budgetInr,
      aesthetic,
      useCase,
      totalPriceInr,
      architectNotes: generated.architectNotes,
      deskSize,
      priority,
      ownedCategories,
      items: enriched.map((item: any, idx: number) => ({
        id: "item-" + idx,
        category: item.category,
        product: {
          id: "prod-" + idx,
          name: item.name,
          brand: item.brand,
          imageUrl: item.listings[0]?.imageUrl ?? null,
          specsJson: JSON.stringify({
            summary: item.specsSummary,
            alternatives: item.alternatives,
          }),
          listings: item.listings,
        },
      })),
    };

    // Only write to local SQLite when running locally (skip on Vercel serverless)
    if (!process.env.VERCEL) {
      try {
        const savedSetup = await prisma.deskSetup.create({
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
        return NextResponse.json({
          ...savedSetup,
          architectNotes: generated.architectNotes,
          deskSize,
          priority,
          ownedCategories,
        });
      } catch {}
    }

    return NextResponse.json(responsePayload);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to generate setup" },
      { status: 500 }
    );
  }
}