import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActor } from "@/lib/access/actor-middleware";

const Input = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
  question: z.string().trim().min(3).max(600),
}).refine((d) => d.from <= d.to, { message: "The start date must be before the end date." });

export const askRunInsights = createServerFn({ method: "POST" })
  .middleware([requireActor])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    if (!context.demo) {
      const [r, a] = await Promise.all([
        context.supabase.rpc("has_role", { _user_id: context.userId, _role: "reviewer" }),
        context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      ]);
      if (!r.data && !a.data) throw new Error("Only reviewers can ask questions about run records.");
    }
    const { loadDigest, summarizeDigest } = await import("./insights/insights.server");
    const digest = await loadDigest(context.supabase, data.from, data.to);
    if (!digest.totals.evaluations && !digest.totals.reviews && !digest.totals.audit_events) return { digest, insight: null, notice: null };
    const { insight, notice } = await summarizeDigest(data.question, digest, context.local);
    const known = new Set(digest.attention.map((c) => c.case_id).concat(digest.recent_review_notes.map((n) => n.case_id)));
    if (insight) insight.attention = insight.attention.filter((c) => known.has(c.case_id));
    return { digest, insight, notice };
  });
