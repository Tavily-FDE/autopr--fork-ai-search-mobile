import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import * as db from "./db";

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
        })
      )
      .mutation(async ({ input }) => {
        try {
          const mockResults = [
            {
              title: `Results for "${input.query}"`,
              url: "https://example.com/result1",
              snippet:
                "This is a sample search result. In production, this would come from a real search API.",
              source: "example.com",
              favicon: "https://example.com/favicon.ico",
            },
            {
              title: `More about ${input.query}`,
              url: "https://example.com/result2",
              snippet:
                "Another search result with relevant information about your query.",
              source: "example.com",
              favicon: "https://example.com/favicon.ico",
            },
          ];

          const aiResponse = await invokeLLM({
            messages: [
              {
                role: "system",
                content:
                  "You are a helpful search assistant. Provide concise, accurate answers based on search queries. Keep responses to 2-3 sentences.",
              },
              {
                role: "user",
                content: `Provide a brief answer to this search query: ${input.query}`,
              },
            ],
          });

          const aiAnswer =
            aiResponse.choices[0]?.message?.content || "Unable to generate answer";

          return {
            query: input.query,
            aiAnswer,
            results: mockResults.slice(0, input.limit),
            timestamp: new Date(),
          };
        } catch (error) {
          console.error("Search error:", error);
          throw new Error("Failed to perform search");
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
});

export type AppRouter = typeof appRouter;
