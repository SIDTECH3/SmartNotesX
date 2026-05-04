import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { apiJson, getErrorMessage } from "@/lib/api";
import { Loader2, Lightbulb, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";

type LibraryItem = {
  id: string;
  kind: "question" | "note" | "assignment";
  title: string;
  createdAt?: string;
  payload: Record<string, unknown>;
};

const KIND_COLORS: Record<string, string> = {
  note: "hsl(var(--primary))",
  question: "hsl(var(--accent))",
  assignment: "hsl(142 70% 45%)",
};

const AnalyticsPage = () => {
  const { token } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(!!token);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; data?: LibraryItem[]; error?: string }>(
        "/user/resources",
      );
      if (!ok) {
        throw new Error(getErrorMessage(data, "Could not load activity"));
      }
      setItems(Array.isArray(data.data) ? data.data : []);
    } catch (e) {
      toast({
        title: "Analytics unavailable",
        description: e instanceof Error ? e.message : "Try again later",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const kindCounts = useMemo(() => {
    const base = { note: 0, question: 0, assignment: 0 };
    for (const it of items) {
      if (it.kind in base) base[it.kind as keyof typeof base] += 1;
    }
    return [
      { name: "Notes", key: "note", count: base.note, fill: KIND_COLORS.note },
      { name: "Questions", key: "question", count: base.question, fill: KIND_COLORS.question },
      { name: "Assignments", key: "assignment", count: base.assignment, fill: KIND_COLORS.assignment },
    ];
  }, [items]);

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const it of items) {
      if (it.kind !== "question") continue;
      const q = it.payload?.question as { subject?: string } | undefined;
      const sub = (q?.subject && q.subject.trim()) || "General";
      map.set(sub, (map.get(sub) || 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [items]);

  const last7Days = useMemo(() => {
    const days: { label: string; key: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i);
      days.push({
        label: format(d, "EEE M/d"),
        key: format(d, "yyyy-MM-dd"),
        count: 0,
      });
    }
    for (const it of items) {
      if (!it.createdAt) continue;
      const key = format(new Date(it.createdAt), "yyyy-MM-dd");
      const bucket = days.find((b) => b.key === key);
      if (bucket) bucket.count += 1;
    }
    return days.map(({ label, count }) => ({ label, count }));
  }, [items]);

  const recommendations = useMemo(() => {
    const n = items.length;
    const notes = kindCounts.find((k) => k.key === "note")?.count ?? 0;
    const questions = kindCounts.find((k) => k.key === "question")?.count ?? 0;
    const assignments = kindCounts.find((k) => k.key === "assignment")?.count ?? 0;
    const tips: string[] = [];
    if (!token) {
      tips.push("Sign in and save content to your library to unlock personalized insights here.");
      return tips;
    }
    if (n === 0) {
      tips.push("Your library is empty. Generate notes or quizzes, then use Save to build your profile.");
      tips.push("Try the question bank and save topics you care about—we will highlight subject patterns here.");
      return tips;
    }
    if (questions > notes + 2) {
      tips.push("You save many questions. Balance with generated notes on weak topics from the Notes tool.");
    }
    if (notes > questions + 2) {
      tips.push("You have plenty of notes. Test yourself with saved questions from the Question bank.");
    }
    if (assignments === 0) {
      tips.push("Create and save at least one assignment to track MCQ practice alongside your notes.");
    }
    if (subjectBreakdown.length >= 2) {
      tips.push(
        `Strongest focus areas (by saved questions): ${subjectBreakdown
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ")}.`,
      );
    }
    if (tips.length === 0) {
      tips.push("Nice balance across resource types. Keep saving items you review often.");
    }
    return tips;
  }, [items, kindCounts, subjectBreakdown, token]);

  const recent = useMemo(() => {
    return [...items]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 6);
  }, [items]);

  return (
    <section className="py-12 md:py-16">
      <div className="container space-y-10">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Performance analytics</h1>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            Visualize what you save in your library, spot subject focus from questions, and see activity over the last
            week.
          </p>
        </div>

        {!token ? (
          <Card className="mx-auto max-w-lg border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
                Sign in for live data
              </CardTitle>
              <CardDescription className="text-center">
                Analytics use your saved notes, questions, and assignments.{" "}
                <Link to="/login" className="text-primary underline-offset-4 hover:underline">
                  Sign in
                </Link>{" "}
                or{" "}
                <Link to="/register" className="text-primary underline-offset-4 hover:underline">
                  register
                </Link>{" "}
                to connect your library.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : null}

        {token && loading ? (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : null}

        {token && !loading ? (
          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Library mix</CardTitle>
                <CardDescription>Count of each resource type you have saved</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kindCounts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card))",
                      }}
                    />
                    <Bar dataKey="count" name="Saved" radius={[6, 6, 0, 0]}>
                      {kindCounts.map((entry) => (
                        <Cell key={entry.key} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Question subjects</CardTitle>
                <CardDescription>Weak-area style view from saved question subjects</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {subjectBreakdown.length === 0 ? (
                  <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
                    Save questions that include a subject label to populate this chart.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={subjectBreakdown}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {subjectBreakdown.map((_, i) => (
                          <Cell key={i} fill={`hsl(${(i * 47) % 360} 55% 50%)`} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Activity (last 7 days)</CardTitle>
                <CardDescription>When you saved items into your library</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7Days} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card))",
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" name="Saves" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Recommendations
            </CardTitle>
            <CardDescription>Lightweight tips based on your library mix</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">
              {recommendations.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {token && !loading && recent.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Recent saves</CardTitle>
              <CardDescription>Newest items in your library</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y rounded-md border">
                {recent.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="font-medium capitalize text-foreground">{r.kind}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{r.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.createdAt ? format(new Date(r.createdAt), "MMM d, h:mm a") : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </section>
  );
};

export default AnalyticsPage;
