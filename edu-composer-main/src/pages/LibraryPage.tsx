import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { apiJson, getErrorMessage } from "@/lib/api";
import { downloadPdfFile, formatAssignmentForPdf, formatQuestionsForPdf } from "@/lib/pdfDownload";
import { BookOpen, Download, Loader2, PenTool, School, Trash2, FileQuestion, Eye, X, CheckCircle2, Mic, ScanText } from "lucide-react";
import { format } from "date-fns";

type LibraryItem = {
  id: string;
  kind: "question" | "note" | "assignment" | "voice" | "capture";
  title: string;
  meta?: {
    university?: string | null;
    searchQuery?: string | null;
    subject?: string | null;
    difficulty?: string | null;
    topic?: string | null;
    source?: string | null;
  };
  createdAt?: string;
  payload: Record<string, unknown>;
};

type Tab = "notes" | "questions" | "assignments" | "captures";

// ── Inline markdown renderer (same as NotesTool) ──────────────────────────────
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function RenderNote({ content }: { content: string }) {
  return (
    <div className="space-y-1">
      {content.split("\n").map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-2" />;
        if (/^#{1,2}\s/.test(t)) return <h2 key={i} className="mt-4 mb-1 text-base font-bold text-foreground">{t.replace(/^#{1,2}\s/, "")}</h2>;
        if (/^#{3,}\s/.test(t)) return <h3 key={i} className="mt-3 mb-1 text-sm font-semibold text-foreground">{t.replace(/^#{3,}\s/, "")}</h3>;
        if (/^[-*]\s/.test(t)) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{renderInline(t.replace(/^[-*]\s/, ""))}</li>;
        if (/^\d+\.\s/.test(t)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{renderInline(t.replace(/^\d+\.\s/, ""))}</li>;
        if (/^---+$/.test(t)) return <hr key={i} className="my-3 border-border" />;
        return <p key={i} className="text-sm leading-relaxed">{renderInline(t)}</p>;
      })}
    </div>
  );
}

// ── Note preview (first 5 lines, plain text) ─────────────────────────────────
function NotePreview({ content }: { content: string }) {
  const lines = content.split("\n").filter((l) => l.trim()).slice(0, 5);
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        const t = line.trim().replace(/^#{1,6}\s/, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/^[-*]\s/, "• ");
        return <p key={i} className="truncate text-xs text-muted-foreground">{t}</p>;
      })}
      {content.split("\n").filter((l) => l.trim()).length > 5 && (
        <p className="text-xs text-muted-foreground">…more</p>
      )}
    </div>
  );
}

const difficultyColor = (d?: string | null) => {
  if (d === "Easy") return "bg-green-100 text-green-700 border-green-200";
  if (d === "Hard") return "bg-red-100 text-red-700 border-red-200";
  return "bg-yellow-100 text-yellow-700 border-yellow-200";
};

// ── Full-screen View Modal ────────────────────────────────────────────────────
function ViewModal({ item, onClose }: { item: LibraryItem; onClose: () => void }) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const assignmentQuestions = item.kind === "assignment"
    ? (Array.isArray((item.payload as { questions?: unknown[] }).questions)
        ? (item.payload as { questions: { question?: string; options?: string[]; correctAnswer?: string; explanation?: string }[] }).questions
        : [])
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full max-w-2xl rounded-xl border bg-background shadow-2xl">
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4 border-b px-6 py-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {item.kind === "note" && <Badge variant="secondary" className="gap-1 text-xs"><BookOpen className="h-3 w-3" /> Note</Badge>}
              {item.kind === "question" && <Badge variant="secondary" className="gap-1 text-xs"><FileQuestion className="h-3 w-3" /> Question</Badge>}
              {item.kind === "assignment" && <Badge variant="secondary" className="gap-1 text-xs"><PenTool className="h-3 w-3" /> Assignment</Badge>}
              {item.kind === "voice" && <Badge variant="secondary" className="gap-1 text-xs"><Mic className="h-3 w-3" /> Voice note</Badge>}
              {item.kind === "capture" && <Badge variant="secondary" className="gap-1 text-xs"><ScanText className="h-3 w-3" /> Image capture</Badge>}
              {item.meta?.subject && <Badge variant="outline" className="text-xs">{item.meta.subject}</Badge>}
              {item.meta?.difficulty && (
                <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${difficultyColor(item.meta.difficulty)}`}>
                  {item.meta.difficulty}
                </span>
              )}
              {(item.payload as { topic?: string }).topic && (
                <Badge variant="outline" className="text-xs">{(item.payload as { topic: string }).topic}</Badge>
              )}
            </div>
            <h2 className="text-lg font-bold leading-snug text-foreground">{item.title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {item.meta?.university && <span className="flex items-center gap-1"><School className="h-3 w-3" />{item.meta.university}</span>}
              {item.meta?.searchQuery && <span>Topic: <span className="font-medium text-foreground">{item.meta.searchQuery}</span></span>}
              {item.createdAt && <span>{format(new Date(item.createdAt), "MMM d, yyyy · h:mm a")}</span>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal body */}
        <div className="px-6 py-5">
          {/* NOTE / VOICE / CAPTURE */}
          {(item.kind === "note" || item.kind === "voice" || item.kind === "capture") && typeof item.payload.content === "string" && (
            <RenderNote content={item.payload.content} />
          )}

          {/* QUESTION */}
          {item.kind === "question" && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-sm font-medium leading-relaxed text-foreground">
                  {(item.payload.question as { question?: string })?.question ?? item.title}
                </p>
              </div>
              {(item.payload.question as { myNote?: string })?.myNote && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <p className="mb-1 text-xs font-semibold text-primary">My note</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{(item.payload.question as { myNote: string }).myNote}</p>
                </div>
              )}
            </div>
          )}

          {/* ASSIGNMENT */}
          {item.kind === "assignment" && (
            <div className="space-y-5">
              {(item.payload as { instructions?: string }).instructions && (
                <p className="text-sm text-muted-foreground italic">
                  {(item.payload as { instructions: string }).instructions}
                </p>
              )}
              {assignmentQuestions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No questions found in this assignment.</p>
              ) : (
                assignmentQuestions.map((q, idx) => (
                  <div key={idx} className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{idx + 1}</span>
                      {q.question}
                    </p>
                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <ul className="mb-3 space-y-1.5">
                        {q.options.map((opt, oi) => {
                          const letter = String.fromCharCode(65 + oi);
                          const isCorrect = q.correctAnswer === opt || q.correctAnswer === letter;
                          return (
                            <li key={oi} className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm ${isCorrect ? "bg-green-50 text-green-800 border border-green-200" : "bg-muted/40 text-foreground"}`}>
                              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isCorrect ? "bg-green-200 text-green-800" : "bg-muted text-muted-foreground"}`}>{letter}</span>
                              {opt}
                              {isCorrect && <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {q.explanation && (
                      <div className="rounded-md bg-blue-50 border border-blue-100 px-3 py-2">
                        <p className="text-xs font-semibold text-blue-700 mb-0.5">Explanation</p>
                        <p className="text-xs text-blue-800">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const LibraryPage = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pdfId, setPdfId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("notes");
  const [viewItem, setViewItem] = useState<LibraryItem | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; data?: LibraryItem[]; error?: string }>("/user/resources");
      if (!ok) throw new Error(getErrorMessage(data, "Could not load library"));
      setItems(Array.isArray(data.data) ? data.data : []);
    } catch (e) {
      toast({ title: "Could not load library", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    if (!token) { navigate("/login", { replace: true }); return; }
    void load();
  }, [token, navigate, load]);

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      const { ok, data } = await apiJson<{ error?: string }>(`/user/resources/${id}`, { method: "DELETE" });
      if (!ok) throw new Error(getErrorMessage(data, "Delete failed"));
      setItems((prev) => prev.filter((x) => x.id !== id));
      if (viewItem?.id === id) setViewItem(null);
      toast({ title: "Removed from library" });
    } catch (e) {
      toast({ title: "Delete failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const downloadItemPdf = async (item: LibraryItem) => {
    setPdfId(item.id);
    try {
      if (item.kind === "note" || item.kind === "voice" || item.kind === "capture") {
        const content = typeof item.payload.content === "string" ? item.payload.content : "";
        await downloadPdfFile(item.title || "Notes", content, item.title || "notes");
      } else if (item.kind === "assignment") {
        const p = item.payload as { title?: string; topic?: string; instructions?: string; questions?: { question?: string; options?: string[]; correctAnswer?: string; explanation?: string }[] };
        const body = formatAssignmentForPdf(p.title || item.title, String(p.topic || ""), String(p.instructions || ""), Array.isArray(p.questions) ? p.questions : []);
        await downloadPdfFile(p.title || item.title, body, String(p.topic || "assignment"));
      } else {
        const q = item.payload.question as { question?: string; subject?: string; difficulty?: string } | undefined;
        const heading = item.meta?.university || (item.meta?.searchQuery ? `Search: ${item.meta.searchQuery}` : "Saved question");
        const body = formatQuestionsForPdf(heading, q ? [q] : []);
        await downloadPdfFile(item.title || "Question", body, "question");
      }
      toast({ title: "PDF downloaded" });
    } catch (e) {
      toast({ title: "PDF failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setPdfId(null);
    }
  };

  if (!token) return null;

  const notes = items.filter((x) => x.kind === "note");
  const questions = items.filter((x) => x.kind === "question");
  const assignments = items.filter((x) => x.kind === "assignment");
  const captures = items.filter((x) => x.kind === "voice" || x.kind === "capture");

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count: number; emptyRoute: string; emptyLabel: string }[] = [
    { key: "notes", label: "Notes", icon: <BookOpen className="h-4 w-4" />, count: notes.length, emptyRoute: "/notes", emptyLabel: "Generate Notes" },
    { key: "questions", label: "Questions", icon: <FileQuestion className="h-4 w-4" />, count: questions.length, emptyRoute: "/questions", emptyLabel: "Browse Questions" },
    { key: "assignments", label: "Assignments", icon: <PenTool className="h-4 w-4" />, count: assignments.length, emptyRoute: "/assignments", emptyLabel: "Create Assignment" },
    { key: "captures", label: "Captures", icon: <Mic className="h-4 w-4" />, count: captures.length, emptyRoute: "/capture", emptyLabel: "Go to Voice & OCR" },
  ];

  const activeItems = activeTab === "notes" ? notes : activeTab === "questions" ? questions : activeTab === "assignments" ? assignments : captures;
  const currentTab = tabs.find((t) => t.key === activeTab)!;

  return (
    <>
      {viewItem && <ViewModal item={viewItem} onClose={() => setViewItem(null)} />}

      <section className="py-12 md:py-16">
        <div className="container max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Your library</h1>
            <p className="mt-2 text-muted-foreground">
              All your saved content organised by type. {items.length} item{items.length !== 1 ? "s" : ""} total.
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="mb-6 flex gap-2 border-b">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                      activeTab === tab.key
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                    <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${activeTab === tab.key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {activeItems.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center gap-4 py-16 text-center text-muted-foreground">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                      {currentTab.icon}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">No {activeTab} saved yet</p>
                      <p className="mt-1 text-sm">Save items from the {activeTab} page and they'll appear here.</p>
                    </div>
                    <Button asChild variant="academic" size="sm">
                      <Link to={currentTab.emptyRoute}>{currentTab.emptyLabel}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <ul className="space-y-4">
                  {activeItems.map((item) => (
                    <li key={item.id}>
                      <Card className="overflow-hidden transition-shadow hover:shadow-md">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              {/* Badges row */}
                              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                                {item.kind === "note" && <Badge variant="secondary" className="gap-1 text-xs"><BookOpen className="h-3 w-3" /> Note</Badge>}
                                {item.kind === "question" && <Badge variant="secondary" className="gap-1 text-xs"><FileQuestion className="h-3 w-3" /> Question</Badge>}
                                {item.kind === "assignment" && <Badge variant="secondary" className="gap-1 text-xs"><PenTool className="h-3 w-3" /> Assignment</Badge>}
                                {item.kind === "voice" && <Badge variant="secondary" className="gap-1 text-xs bg-purple-100 text-purple-700 border-purple-200"><Mic className="h-3 w-3" /> Voice note</Badge>}
                                {item.kind === "capture" && <Badge variant="secondary" className="gap-1 text-xs bg-blue-100 text-blue-700 border-blue-200"><ScanText className="h-3 w-3" /> Image capture</Badge>}
                                {item.meta?.subject && <Badge variant="outline" className="text-xs">{item.meta.subject}</Badge>}
                                {item.meta?.difficulty && (
                                  <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${difficultyColor(item.meta.difficulty)}`}>
                                    {item.meta.difficulty}
                                  </span>
                                )}
                                {(item.payload as { topic?: string }).topic && (
                                  <Badge variant="outline" className="text-xs">{(item.payload as { topic: string }).topic}</Badge>
                                )}
                                {item.createdAt && (
                                  <span className="text-xs text-muted-foreground">{format(new Date(item.createdAt), "MMM d, yyyy")}</span>
                                )}
                              </div>
                              <CardTitle className="truncate text-base leading-snug">{item.title}</CardTitle>
                              {/* Source info */}
                              {(item.meta?.university || item.meta?.searchQuery) && (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  {item.meta.university && <span className="flex items-center gap-1"><School className="h-3 w-3" />{item.meta.university}</span>}
                                  {item.meta.searchQuery && <span>Topic: <span className="font-medium text-foreground">{item.meta.searchQuery}</span></span>}
                                </div>
                              )}
                            </div>
                            {/* Action buttons */}
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="gap-1.5 text-xs"
                                onClick={() => setViewItem(item)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </Button>
                              <Button type="button" variant="outline" size="sm" disabled={pdfId === item.id} onClick={() => void downloadItemPdf(item)}>
                                {pdfId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                              </Button>
                              <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={deletingId === item.id} onClick={() => void remove(item.id)}>
                                {deletingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                              </Button>
                            </div>
                          </div>
                        </CardHeader>

                        {/* Compact preview */}
                        <CardContent className="pt-0">
                          {item.kind === "note" && typeof item.payload.content === "string" && (
                            <div className="rounded-lg border bg-muted/30 p-3">
                              <NotePreview content={item.payload.content} />
                            </div>
                          )}
                          {(item.kind === "voice" || item.kind === "capture") && typeof item.payload.content === "string" && (
                            <div className="rounded-lg border bg-muted/30 p-3">
                              <NotePreview content={item.payload.content} />
                            </div>
                          )}
                          {item.kind === "question" && (
                            <p className="line-clamp-2 rounded-lg border bg-muted/30 p-3 text-sm text-foreground">
                              {(item.payload.question as { question?: string })?.question ?? item.title}
                            </p>
                          )}
                          {item.kind === "question" && (item.payload.question as { myNote?: string })?.myNote && (
                            <p className="mt-1 rounded-md border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs text-primary">
                              📝 Has note attached
                            </p>
                          )}
                          {item.kind === "assignment" && (
                            <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
                              <span className="font-bold text-primary">
                                {Array.isArray((item.payload as { questions?: unknown[] }).questions)
                                  ? (item.payload as { questions: unknown[] }).questions.length
                                  : (item.payload as { totalQuestions?: number }).totalQuestions ?? 0}
                              </span>
                              <span className="text-muted-foreground">questions</span>
                              {(item.payload as { topic?: string }).topic && (
                                <span className="text-muted-foreground">· {(item.payload as { topic: string }).topic}</span>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default LibraryPage;
