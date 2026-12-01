import { Fragment, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { askRunInsights } from "@/lib/insights.functions";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({ meta: [{ title: "Run Insights — ABA Guardrail Studio" }, { name: "description", content: "Review date-range counts and questions about synthetic test runs, reviews and audit records." }, { property: "og:title", content: "Run Insights — ABA Guardrail Studio" }, { property: "og:description", content: "Exact synthetic run counts and evidence-based attention lists, with optional connected AI summaries." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: InsightsPage,
});

const SUGGESTIONS = ["What changed in this period?", "Which cases need attention and why?", "Where do actual results differ from provisional expectations?", "What are reviewers escalating most?"];
const day = (d: Date) => d.toISOString().slice(0, 10);

function InsightsPage() {
  const { isReviewer } = useAuth();
  const [from, setFrom] = useState(() => day(new Date(Date.now() - 30 * 864e5)));
  const [to, setTo] = useState(() => day(new Date()));
  const [question, setQuestion] = useState("Which cases need attention and why?");
  const ask = useServerFn(askRunInsights);
  const m = useMutation({ mutationFn: () => ask({ data: { from: new Date(`${from}T00:00:00`).toISOString(), to: new Date(`${to}T23:59:59.999`).toISOString(), question } }) });
  const t = m.data?.digest.totals;
  return (
    <AppShell title="Run Insights" description="Ask questions about synthetic test runs, reviews and audit records in a date range. Summaries are generated and are not clinical advice.">
      {!isReviewer ? <p className="text-sm text-muted-foreground">Only reviewers can use Run Insights.</p> : <>
      <form className="surface grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 p-4" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 sm:max-w-md">
          <div className="grid gap-1.5"><Label htmlFor="ins-from">Start date</Label><Input id="ins-from" aria-label="Start date" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} required /></div>
          <div className="grid gap-1.5"><Label htmlFor="ins-to">End date</Label><Input id="ins-to" aria-label="End date" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required /></div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ins-q">Question</Label>
          <Textarea id="ins-q" value={question} maxLength={600} rows={2} onChange={(e) => setQuestion(e.target.value)} required />
          <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <Button key={s} className="h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left" type="button" variant="outline" size="sm" onClick={() => setQuestion(s)}>{s}</Button>)}</div>
        </div>
        <div><Button type="submit" data-guide="ask-insights" disabled={m.isPending || question.trim().length < 3}>{m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {m.isPending ? "Summarising…" : "Ask"}</Button></div>
      </form>
      {m.error && <p role="alert" className="text-sm text-destructive">{m.error.message}</p>}
      {m.data && t && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="surface grid gap-4 p-4" aria-label="Summary">
            {!m.data.insight ? <>
              <p className="text-sm text-muted-foreground">{m.data.notice ?? "No test runs, reviews or audit records in this date range."}</p>
              {!!m.data.digest.attention.length && <div><h2 className="text-sm font-semibold">Cases needing attention · deterministic record checks</h2><ul className="mt-1 divide-y text-sm">{m.data.digest.attention.map((c) => <li key={c.case_id} className="grid gap-2 py-2"><span><span className="font-mono font-medium">{c.case_id}</span> — {c.reasons.join("; ")}</span><Link className="text-primary text-xs underline" to="/verify" search={{ case: c.case_id }}>Open evidence</Link></li>)}</ul></div>}
            </> : <>
              <div><h2 className="text-sm font-semibold">Summary</h2><p className="mt-1 text-sm whitespace-pre-line">{m.data.insight.answer}</p></div>
              {!!m.data.insight.trends.length && <div><h2 className="text-sm font-semibold">Trends</h2><ul className="mt-1 list-disc pl-5 text-sm space-y-1">{m.data.insight.trends.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
              <div><h2 className="text-sm font-semibold">Cases needing attention</h2>
                {m.data.insight.attention.length ? <ul className="mt-1 divide-y text-sm">{m.data.insight.attention.map((c) => <li key={c.case_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2"><span className="min-w-0"><span className="font-mono font-medium">{c.case_id}</span> — {c.why}</span><Link className="text-primary text-xs underline shrink-0" to="/verify" search={{ case: c.case_id }}>Open evidence</Link></li>)}</ul> : <p className="mt-1 text-sm text-muted-foreground">None identified.</p>}
              </div>
              {!!m.data.insight.caveats.length && <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs"><AlertTriangle className="inline size-3.5 mr-1" />{m.data.insight.caveats.join(" ")}</div>}
              <p className="text-xs text-muted-foreground">Generated summary of synthetic records. Check details in Evidence Verification before relying on it.</p>
            </>}
          </section>
          <aside className="surface p-4 text-sm" aria-label="Exact counts">
            <h2 className="font-semibold">Exact counts</h2>
            <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-y-1">
              {([["Test runs", t.evaluations], ["Assessable runs", t.assessable], ["Expected matches", t.expected_matches], ["Expected mismatches", t.expected_mismatches], ["External model unavailable", t.unavailable], ["Review decisions", t.reviews], ["Audit events", t.audit_events]] as const).map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-mono">{v}</dd></Fragment>)}
            </dl>
            {!!m.data.digest.attention.length && <p className="mt-3 text-xs text-muted-foreground">{m.data.digest.attention.length} case(s) flagged by rule: mismatch, review-required, unavailable or escalated.</p>}
          </aside>
        </div>
      )}
      </>}
    </AppShell>
  );
}
