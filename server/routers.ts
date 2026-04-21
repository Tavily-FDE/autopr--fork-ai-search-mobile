import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { ENV } from "./_core/env";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import * as db from "./db";
import { tavily } from "@tavily/core";

// Google Custom Search API configuration
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const GOOGLE_SEARCH_ENGINE_ID = process.env.GOOGLE_SEARCH_ENGINE_ID;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Tavily client (lazily initialized)
let tavilyClient: ReturnType<typeof tavily> | null = null;
function getTavilyClient() {
  if (!tavilyClient) {
    if (!ENV.tavilyApiKey) {
      throw new Error("Tavily API key not configured");
    }
    tavilyClient = tavily({ apiKey: ENV.tavilyApiKey });
  }
  return tavilyClient;
}

// Cache for search results (in-memory, can be replaced with Redis)
const searchCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

/**
 * Perform a Google Custom Search API query
 */
interface SearchOptions {
  limit?: number;
  dateRange?: "any" | "day" | "week" | "month" | "year";
  contentType?: "all" | "news" | "images" | "videos" | "documents";
  language?: string;
}

async function googleSearch(query: string, options: SearchOptions = {}) {
  if (!GOOGLE_API_KEY || !GOOGLE_SEARCH_ENGINE_ID) {
    throw new Error("Google API credentials not configured");
  }

  const { limit = 10, dateRange = "any", contentType = "all", language = "en" } = options;
  const cacheKey = `google:${query}:${limit}:${dateRange}:${contentType}:${language}`;
  const cached = searchCache.get(cacheKey);

  // Return cached results if available and fresh
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    const url = new URL("https://www.googleapis.com/customsearch/v1");
    url.searchParams.append("q", query);
    url.searchParams.append("key", GOOGLE_API_KEY);
    url.searchParams.append("cx", GOOGLE_SEARCH_ENGINE_ID);
    url.searchParams.append("num", Math.min(limit, 10).toString());

    // Add date range filter
    if (dateRange !== "any") {
      const dateFilters = {
        day: "qdr:d",
        week: "qdr:w",
        month: "qdr:m",
        year: "qdr:y",
      };
      url.searchParams.append("tbs", dateFilters[dateRange] || "");
    }

    // Add language filter
    if (language && language !== "en") {
      url.searchParams.append("lr", `lang_${language}`);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`Google API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Transform Google results to our format
    const results = (data.items || []).map((item: any) => ({
      title: item.title,
      url: item.link,
      snippet: item.snippet,
      source: new URL(item.link).hostname || "Unknown",
      favicon: `https://www.google.com/s2/favicons?domain=${new URL(item.link).hostname}`,
    }));

    // Cache the results
    searchCache.set(cacheKey, { data: results, timestamp: Date.now() });

    return results;
  } catch (error) {
    console.error("Google Search API error:", error);
    throw new Error("Failed to fetch search results from Google");
  }
}

/**
 * Perform a Tavily Search API query
 */
async function tavilySearch(query: string, options: SearchOptions = {}) {
  const client = getTavilyClient();
  const { limit = 10, dateRange = "any", contentType = "all" } = options;
  const cacheKey = `tavily:${query}:${limit}:${dateRange}:${contentType}`;
  const cached = searchCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    // Map contentType to Tavily topic
    const topicMap: Record<string, "general" | "news"> = {
      news: "news",
    };
    const topic = topicMap[contentType] || "general";

    // Map dateRange to Tavily time_range
    const timeRangeMap: Record<string, "day" | "week" | "month" | "year" | undefined> = {
      day: "day",
      week: "week",
      month: "month",
      year: "year",
    };
    const timeRange = dateRange !== "any" ? timeRangeMap[dateRange] : undefined;

    const response = await client.search(query, {
      maxResults: Math.min(limit, 20),
      topic,
      ...(timeRange ? { timeRange } : {}),
      includeAnswer: true,
    });

    const results = (response.results || []).map((item) => ({
      title: item.title,
      url: item.url,
      snippet: item.content,
      source: new URL(item.url).hostname || "Unknown",
      favicon: `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}`,
    }));

    // Cache the results (include the answer for later use)
    const cacheData = { results, tavilyAnswer: response.answer };
    searchCache.set(cacheKey, { data: cacheData, timestamp: Date.now() });

    return cacheData;
  } catch (error) {
    console.error("Tavily Search API error:", error);
    throw new Error("Failed to fetch search results from Tavily");
  }
}

/**
 * Generate AI answer using OpenAI
 */
async function generateAIAnswer(query: string, searchResults: any[]) {
  if (!OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    // Prepare context from search results
    const context = searchResults
      .slice(0, 5)
      .map((r: any) => `- ${r.title}: ${r.snippet}`)
      .join("\n");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful search assistant. Provide concise, accurate answers based on search results. Keep responses to 2-3 sentences. Be direct and informative.",
          },
          {
            role: "user",
            content: `Based on these search results:\n${context}\n\nProvide a brief answer to: ${query}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || "Unable to generate answer";
  } catch (error) {
    console.error("OpenAI API error:", error);
    throw new Error("Failed to generate AI answer");
  }
}

/**
 * Get semantic embeddings for a query (using OpenAI embeddings)
 */
async function getEmbeddings(text: string) {
  if (!OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI Embeddings API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data[0]?.embedding || [];
  } catch (error) {
    console.error("OpenAI Embeddings API error:", error);
    throw new Error("Failed to generate embeddings");
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  search: router({
    web: publicProcedure
      .input(
        z.object({
          query: z.string().min(1).max(500),
          limit: z.number().int().min(1).max(20).default(10),
          dateRange: z.enum(["any", "day", "week", "month", "year"]).default("any"),
          contentType: z.enum(["all", "news", "images", "videos", "documents"]).default("all"),
          language: z.string().default("en"),
        })
      )
      .mutation(async ({ input }) => {
        try {
          let results: any[];
          let aiAnswer: string;

          if (ENV.searchProvider === "tavily") {
            const tavilyData = await tavilySearch(input.query, {
              limit: input.limit,
              dateRange: input.dateRange,
              contentType: input.contentType,
              language: input.language,
            });
            results = tavilyData.results;
            // Use Tavily's built-in answer if available, otherwise fall back to OpenAI
            aiAnswer = tavilyData.tavilyAnswer || await generateAIAnswer(input.query, results);
          } else {
            results = await googleSearch(input.query, {
              limit: input.limit,
              dateRange: input.dateRange,
              contentType: input.contentType,
              language: input.language,
            });
            aiAnswer = await generateAIAnswer(input.query, results);
          }

          return {
            query: input.query,
            aiAnswer,
            results: results.slice(0, input.limit),
            timestamp: new Date(),
          };
        } catch (error) {
          console.error("Search error:", error);
          throw new Error(
            error instanceof Error ? error.message : "Failed to perform search"
          );
        }
      }),

    semantic: publicProcedure
      .input(
        z.object({
          query: z.string().min(1).max(500),
          limit: z.number().int().min(1).max(20).default(10),
          dateRange: z.enum(["any", "day", "week", "month", "year"]).default("any"),
          contentType: z.enum(["all", "news", "images", "videos", "documents"]).default("all"),
          language: z.string().default("en"),
        })
      )
      .mutation(async ({ input }) => {
        try {
          // Get embeddings for semantic search
          const queryEmbeddings = await getEmbeddings(input.query);

          let results: any[];
          let aiAnswer: string;

          if (ENV.searchProvider === "tavily") {
            const tavilyData = await tavilySearch(input.query, {
              limit: input.limit,
              dateRange: input.dateRange,
              contentType: input.contentType,
              language: input.language,
            });
            results = tavilyData.results;
            aiAnswer = tavilyData.tavilyAnswer || await generateAIAnswer(input.query, results);
          } else {
            results = await googleSearch(input.query, {
              limit: input.limit,
              dateRange: input.dateRange,
              contentType: input.contentType,
              language: input.language,
            });
            aiAnswer = await generateAIAnswer(input.query, results);
          }

          return {
            query: input.query,
            aiAnswer,
            results,
            embeddings: queryEmbeddings,
            timestamp: new Date(),
          };
        } catch (error) {
          console.error("Semantic search error:", error);
          throw new Error(
            error instanceof Error ? error.message : "Failed to perform semantic search"
          );
        }
      }),

    saveHistory: protectedProcedure
      .input(
        z.object({
          query: z.string().min(1).max(500),
          aiAnswer: z.string().optional(),
          webResults: z.any().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const id = await db.saveSearchHistory({
            userId: ctx.user.id,
            query: input.query,
            aiAnswer: input.aiAnswer,
            webResults: input.webResults,
          });
          return { success: true, id };
        } catch (error) {
          console.error("Failed to save search history:", error);
          throw new Error("Failed to save search history");
        }
      }),

    getHistory: protectedProcedure
      .input(
        z.object({
          limit: z.number().int().min(1).max(100).default(20),
        })
      )
      .query(async ({ ctx, input }) => {
        try {
          return await db.getSearchHistory(ctx.user.id, input.limit);
        } catch (error) {
          console.error("Failed to get search history:", error);
          throw new Error("Failed to get search history");
        }
      }),

    clearHistory: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        await db.clearSearchHistory(ctx.user.id);
        return { success: true };
      } catch (error) {
        console.error("Failed to clear search history:", error);
        throw new Error("Failed to clear search history");
      }
    }),
  }),

  results: router({
    save: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1).max(500),
          url: z.string().url(),
          snippet: z.string().optional(),
          source: z.string().optional(),
          favicon: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const id = await db.saveResult({
            userId: ctx.user.id,
            ...input,
          });
          return { success: true, id };
        } catch (error) {
          console.error("Failed to save result:", error);
          throw new Error("Failed to save result");
        }
      }),

    getSaved: protectedProcedure
      .input(
        z.object({
          limit: z.number().int().min(1).max(100).default(50),
        })
      )
      .query(async ({ ctx, input }) => {
        try {
          return await db.getSavedResults(ctx.user.id, input.limit);
        } catch (error) {
          console.error("Failed to get saved results:", error);
          throw new Error("Failed to get saved results");
        }
      }),

    remove: protectedProcedure
      .input(
        z.object({
          id: z.number().int(),
        })
      )
      .mutation(async ({ input }) => {
        try {
          await db.removeSavedResult(input.id);
          return { success: true };
        } catch (error) {
          console.error("Failed to remove saved result:", error);
          throw new Error("Failed to remove saved result");
        }
      }),
  }),

  // Health check endpoint
  health: publicProcedure.query(async () => {
    const checks = {
      googleApiConfigured: !!GOOGLE_API_KEY && !!GOOGLE_SEARCH_ENGINE_ID,
      openaiConfigured: !!OPENAI_API_KEY,
      tavilyConfigured: !!ENV.tavilyApiKey,
      searchProvider: ENV.searchProvider,
      timestamp: new Date(),
    };

    return checks;
  }),
});

export type AppRouter = typeof appRouter;
