import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { searchIndianProduct } from "@/lib/serpapi";

const SwapSchema = z.object({
  category: z.string(),
  aesthetic: z.string(),
  maxPriceInr: z.number().min(500).max(500000),
  excludeName: z.string().optional(),
});

async function getFirstWorkingModel(ai: GoogleGenAI): Promise<string[]> {
  const preferred = [
    "gemini-3.8-flash",
    "gemini-3.8-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
  ];
  try {
    const pager = await ai.models.list();
    const list: string[] = [];
    for await (const m of pager) {
      const name = (m.name || "").replace(/^models\//, "");
      if (name.startsWith("gemini-") && name.includes("flash")) {
        list.push(name);
      }
    }
    if (list.length > 0) {
      return [
        ...preferred.filter((p) => list.includes(p)),
        ...list.filter((d) => !preferred.includes(d)),
      ];
    }
  } catch {}
  return preferred;
}

export async function POST(req: Request) {
  try {
    const { category, aesthetic, maxPriceInr, excludeName } = SwapSchema.parse(
      await req.json()
    );

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY missing" },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const models = await getFirstWorkingModel(ai);

    const prompt = `Recommend 3 real products sold in India for the category "${category}" matching a "${aesthetic}" desk setup aesthetic, each priced around or below INR ${maxPriceInr.toLocaleString("en-IN")}.${
      excludeName ? ` Do NOT include "${excludeName}".` : ""
    }`;

    let rawText = "";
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
              required: ["alternatives"],
            },
          },
        });
        if (res.text) {
          rawText = res.text;
          break;
        }
      } catch {}
    }

    if (!rawText) {
      throw new Error("Unable to fetch alternatives right now");
    }

    const parsed = JSON.parse(rawText) as {
      alternatives: Array<{
        name: string;
        brand: string;
        searchQuery: string;
        estimatedPriceInr: number;
        specsSummary: string;
      }>;
    };

    const enriched = await Promise.all(
      parsed.alternatives.map(async (alt) => {
        const listings = await searchIndianProduct(
          alt.searchQuery,
          Math.round(alt.estimatedPriceInr * 1.15)
        );
        return {
          ...alt,
          listings:
            listings.length > 0
              ? listings
              : [
                  {
                    retailerName: "Amazon.in",
                    priceInr: alt.estimatedPriceInr,
                    productUrl: `https://www.amazon.in/s?k=${encodeURIComponent(alt.searchQuery)}`,
                    inStock: true,
                  },
                ],
        };
      })
    );

    return NextResponse.json({ alternatives: enriched });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch alternatives" },
      { status: 500 }
    );
  }
}