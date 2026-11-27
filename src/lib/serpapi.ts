export interface RetailerResult {
  title: string;
  retailerName: string;
  priceInr: number;
  productUrl: string;
  imageUrl: string | null;
  inStock: boolean;
}

interface TrustedStore {
  name: string;
  domains: string[];
  keywords: string[];
  buildSearchUrl: (q: string) => string;
  categories?: string[];
}

export const TRUSTED_INDIAN_STORES: TrustedStore[] = [
  {
    name: "Amazon.in",
    domains: ["amazon.in"],
    keywords: ["amazon"],
    buildSearchUrl: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`,
  },
  {
    name: "Flipkart",
    domains: ["flipkart.com"],
    keywords: ["flipkart"],
    buildSearchUrl: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    name: "MDComputers",
    domains: ["mdcomputers.in"],
    keywords: ["mdcomputers", "md computers"],
    buildSearchUrl: (q) => `https://mdcomputers.in/index.php?route=product/search&search=${encodeURIComponent(q)}`,
  },
  {
    name: "Vedant Computers",
    domains: ["vedantcomputers.com"],
    keywords: ["vedant"],
    buildSearchUrl: (q) => `https://www.vedantcomputers.com/index.php?route=product/search&search=${encodeURIComponent(q)}`,
  },
  {
    name: "PrimeABGB",
    domains: ["primeabgb.com"],
    keywords: ["primeabgb", "prime abgb"],
    buildSearchUrl: (q) => `https://www.primeabgb.com/?post_type=product&s=${encodeURIComponent(q)}`,
  },
  {
    name: "EliteHubs",
    domains: ["elitehubs.com"],
    keywords: ["elitehubs", "elite hubs"],
    buildSearchUrl: (q) => `https://elitehubs.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    name: "Computech Store",
    domains: ["computechstore.in"],
    keywords: ["computech"],
    buildSearchUrl: (q) => `https://computechstore.in/?s=${encodeURIComponent(q)}&post_type=product`,
  },
  {
    name: "Clarion Computers",
    domains: ["clarioncomputers.in"],
    keywords: ["clarion"],
    buildSearchUrl: (q) => `https://clarioncomputers.in/?s=${encodeURIComponent(q)}&post_type=product`,
  },
  {
    name: "The IT Depot",
    domains: ["theitdepot.com"],
    keywords: ["it depot", "theitdepot"],
    buildSearchUrl: (q) => `https://www.theitdepot.com/search.html?keywords=${encodeURIComponent(q)}`,
  },
  {
    name: "Meckeys",
    domains: ["meckeys.com"],
    keywords: ["meckeys"],
    buildSearchUrl: (q) => `https://www.meckeys.com/?s=${encodeURIComponent(q)}&post_type=product`,
  },
  {
    name: "GenesisPC",
    domains: ["genesispc.in"],
    keywords: ["genesispc", "genesis pc"],
    buildSearchUrl: (q) => `https://www.genesispc.in/?s=${encodeURIComponent(q)}&post_type=product`,
  },
  {
    name: "Neo Macro",
    domains: ["neomacro.in"],
    keywords: ["neomacro", "neo macro"],
    buildSearchUrl: (q) => `https://neomacro.in/search?q=${encodeURIComponent(q)}`,
  },
  {
    name: "Headphone Zone",
    domains: ["headphonezone.in"],
    keywords: ["headphone zone", "headphonezone"],
    buildSearchUrl: (q) => `https://www.headphonezone.in/search?q=${encodeURIComponent(q)}`,
  },
  {
    name: "IKEA India",
    domains: ["ikea.com"],
    keywords: ["ikea"],
    buildSearchUrl: (q) => `https://www.ikea.com/in/en/search/?q=${encodeURIComponent(q)}`,
  },
];

function matchTrustedStore(source?: string, link?: string): TrustedStore | null {
  const s = (source || "").toLowerCase();
  const l = (link || "").toLowerCase();

  for (const store of TRUSTED_INDIAN_STORES) {
    if (store.domains.some((d) => l.includes(d))) return store;
    if (store.keywords.some((k) => s.includes(k))) return store;
  }
  return null;
}

function parseInrPrice(rawPrice?: string | number): number {
  if (typeof rawPrice === "number") return Math.round(rawPrice);
  if (!rawPrice) return 0;
  const cleaned = rawPrice.replace(/[^0-9.]/g, "");
  return Math.round(parseFloat(cleaned) || 0);
}

function getRelevantStoreLinks(query: string, basePriceInr: number): RetailerResult[] {
  const qLower = query.toLowerCase();
  let selectedStores: TrustedStore[];

  if (qLower.includes("desk") || qLower.includes("chair") || qLower.includes("table") || qLower.includes("ikea")) {
    selectedStores = TRUSTED_INDIAN_STORES.filter((s) =>
      ["IKEA India", "Amazon.in", "Flipkart"].includes(s.name)
    );
  } else if (qLower.includes("keyboard") || qLower.includes("keycap") || qLower.includes("desk mat")) {
    selectedStores = TRUSTED_INDIAN_STORES.filter((s) =>
      ["Meckeys", "GenesisPC", "Neo Macro", "Amazon.in", "EliteHubs"].includes(s.name)
    );
  } else if (qLower.includes("headphone") || qLower.includes("iem") || qLower.includes("dac") || qLower.includes("speaker")) {
    selectedStores = TRUSTED_INDIAN_STORES.filter((s) =>
      ["Headphone Zone", "Amazon.in", "Flipkart"].includes(s.name)
    );
  } else {
    selectedStores = TRUSTED_INDIAN_STORES.filter((s) =>
      ["Amazon.in", "MDComputers", "Vedant Computers", "EliteHubs", "PrimeABGB", "Computech Store", "Flipkart"].includes(s.name)
    );
  }

  return selectedStores.slice(0, 4).map((store) => ({
    title: query,
    retailerName: store.name,
    priceInr: basePriceInr,
    productUrl: store.buildSearchUrl(query),
    imageUrl: null,
    inStock: true,
  }));
}

export async function searchIndianProduct(
  query: string,
  maxPriceInr?: number
): Promise<RetailerResult[]> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  const baseFallbackPrice = maxPriceInr ? Math.round(maxPriceInr / 1.15) : 8999;

  if (apiKey) {
    try {
      const params = new URLSearchParams({
        engine: "google_shopping",
        q: query,
        gl: "in",
        google_domain: "google.co.in",
        hl: "en",
        location: "India",
        api_key: apiKey,
      });

      if (maxPriceInr && maxPriceInr > 0) {
        params.set("max_price", String(maxPriceInr));
      }

      const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        const items: any[] = data.shopping_results ?? [];

        const verifiedResults: RetailerResult[] = [];
        const seenStores = new Set<string>();

        for (const item of items) {
          const rawUrl = item.link || item.product_link || "";
          const matchedStore = matchTrustedStore(item.source, rawUrl);
          if (!matchedStore) continue; // Strictly reject untrusted sellers

          const priceInr = item.extracted_price ?? parseInrPrice(item.price);
          if (priceInr <= 0) continue;

          if (!seenStores.has(matchedStore.name)) {
            seenStores.add(matchedStore.name);
            verifiedResults.push({
              title: item.title || query,
              retailerName: matchedStore.name,
              priceInr,
              productUrl: rawUrl || matchedStore.buildSearchUrl(query),
              imageUrl: item.thumbnail || null,
              inStock: true,
            });
          }
        }

        if (verifiedResults.length > 0) {
          verifiedResults.sort((a, b) => a.priceInr - b.priceInr);
          return verifiedResults.slice(0, 4);
        }
      }
    } catch (error) {
      console.error("SerpApi fetch failed, using trusted store links:", error);
    }
  }

  return getRelevantStoreLinks(query, baseFallbackPrice);
}