import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { BookmarkPlus, ChevronDown, ChevronUp, Download, Loader2, NotebookPen, School, Search, X } from "lucide-react";
import { apiJson, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { downloadPdfFile, formatQuestionsForPdf } from "@/lib/pdfDownload";

export type BankQuestion = {
  id?: number;
  question: string;
  subject?: string;
  difficulty?: string;
};

type UniversityResponse = {
  success?: boolean;
  university?: string;
  data?: BankQuestion[];
  count?: number;
  error?: string;
};

type SearchResponse = {
  success?: boolean;
  data?: BankQuestion[];
  count?: number;
  error?: string;
};

const universities = [
  "MIT",
  "Stanford",
  "Harvard",
  "Oxford",
  "Cambridge",
  "IIT Delhi",
  "IIT Bombay",
  "NIT Trichy",
];

type ResultsContext = {
  university?: string;
  searchQuery?: string;
};

export function QuestionBankTool() {
  const { token } = useAuth();
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [sourceLabel, setSourceLabel] = useState("");
  const [resultsContext, setResultsContext] = useState<ResultsContext>({});
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [openNoteIndex, setOpenNoteIndex] = useState<number | null>(null);
  const [noteTexts, setNoteTexts] = useState<Map<number, string>>(new Map());
  const [savingNoteIndex, setSavingNoteIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const runUniversitySearch = async () => {
    const uni = selectedUniversity.trim();
    if (!uni) {
      toast({
        title: "University required",
        description: "Pick a badge or type a university name.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setQuestions([]);
    setSourceLabel("");
    setResultsContext({});
    try {
      const path = `/questions/university/${encodeURIComponent(uni)}`;
      const { ok, data } = await apiJson<UniversityResponse>(path);

      if (!ok) {
        throw new Error(getErrorMessage(data, "Failed to load questions"));
      }

      const list = Array.isArray(data.data) ? data.data : [];
      setQuestions(list);
      const label = data.university || uni;
      setSourceLabel(label);
      setResultsContext({ university: label, searchQuery: undefined });
      toast({
        title: "Questions loaded",
        description: `${list.length} sample questions for ${data.university || uni}.`,
      });
    } catch (e) {
      console.error(e);
      toast({
        title: "Request failed",
        description: e instanceof Error ? e.message : "Could not fetch questions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const runTopicSearch = async () => {
    const q = searchQuery.trim();
    if (!q) {
      toast({
        title: "Query required",
        description: "Enter a subject or keyword to search.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setQuestions([]);
    setSourceLabel("");
    setResultsContext({});
    try {
      const qs = new URLSearchParams({ query: q });
      const { ok, data } = await apiJson<SearchResponse>(`/questions/search?${qs.toString()}`);

      if (!ok) {
        throw new Error(getErrorMessage(data, "Search failed"));
      }

      const list = Array.isArray(data.data) ? data.data : [];
      setQuestions(list);
      setSourceLabel(`Search: ${q}`);
      setResultsContext({ searchQuery: q, university: undefined });
      toast({
        title: "Search complete",
        description: `Found ${list.length} questions.`,
      });
    } catch (e) {
      console.error(e);
      toast({
        title: "Request failed",
        description: e instanceof Error ? e.message : "Could not search questions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveQuestion = async (q: BankQuestion, index: number) => {
    if (!token) {
      toast({
        title: "Sign in required",
        description: "Create an account and sign in to save questions.",
        variant: "destructive",
      });
      return;
    }

    const key = `q-${index}-${q.id ?? "noid"}`;
    setSavingKey(key);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; message?: string; error?: string }>(
        "/questions/save",
        {
          method: "POST",
          body: JSON.stringify({
            question: q,
            university: resultsContext.university,
            searchQuery: resultsContext.searchQuery,
          }),
        },
      );

      if (!ok) {
        throw new Error(getErrorMessage(data, "Save failed"));
      }

      toast({
        title: "Saved",
        description: data.message || "Question saved to your workspace.",
      });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Try again later",
        variant: "destructive",
      });
    } finally {
      setSavingKey(null);
    }
  };

  const exportQuestionsPdf = async () => {
    if (!questions.length) return;
    setPdfLoading(true);
    try {
      const heading = sourceLabel || "Question bank";
      const body = formatQuestionsForPdf(heading, questions);
      await downloadPdfFile(heading, body, "questions");
      toast({ title: "PDF downloaded" });
    } catch (e) {
      toast({
        title: "PDF failed",
        description: e instanceof Error ? e.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setPdfLoading(false);
    }
  };

  const toggleNote = (index: number) => {
    setOpenNoteIndex((prev) => (prev === index ? null : index));
  };

  const setNoteText = (index: number, text: string) => {
    setNoteTexts((prev) => new Map(prev).set(index, text));
  };

  const saveQuestionNote = async (q: BankQuestion, index: number) => {
    if (!token) {
      toast({ title: "Sign in required", description: "Sign in to save notes.", variant: "destructive" });
      return;
    }
    const noteContent = noteTexts.get(index)?.trim();
    if (!noteContent) {
      toast({ title: "Note is empty", description: "Write something before saving.", variant: "destructive" });
      return;
    }
    setSavingNoteIndex(index);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; message?: string; error?: string }>(
        "/questions/save",
        {
          method: "POST",
          body: JSON.stringify({
            question: { ...q, myNote: noteContent },
            university: resultsContext.university,
            searchQuery: resultsContext.searchQuery,
          }),
        },
      );
      if (!ok) throw new Error(getErrorMessage(data, "Could not save note"));
      toast({ title: "Note saved", description: "Saved to Questions in your library." });
      setNoteTexts((prev) => { const m = new Map(prev); m.delete(index); return m; });
      setOpenNoteIndex(null);
    } catch (e) {
      toast({ title: "Save failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setSavingNoteIndex(null);
    }
  };

  return (
    <section className="py-12 md:py-16">
      <div className="container">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight lg:text-4xl">Question bank</h1>
          <p className="text-lg text-muted-foreground">
            Pick a university or search by topic. Signed-in users can bookmark questions to save them.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <School className="h-5 w-5 text-primary" />
                Find questions
              </CardTitle>
              <CardDescription>Browse by university or search by topic to get sample exam-style questions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="uni-input">
                  University
                </label>
                <Input
                  id="uni-input"
                  placeholder="e.g., MIT"
                  value={selectedUniversity}
                  onChange={(e) => setSelectedUniversity(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  {universities.map((uni) => (
                    <Badge
                      key={uni}
                      variant={selectedUniversity === uni ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => setSelectedUniversity(uni)}
                    >
                      {uni}
                    </Badge>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="academic"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void runUniversitySearch()}
                >
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Load university set
                </Button>
              </div>

              <div className="space-y-2 border-t pt-6">
                <label className="text-sm font-medium" htmlFor="topic-search">
                  Search by topic
                </label>
                <Input
                  id="topic-search"
                  placeholder="e.g., thermodynamics, databases…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim() && !loading) {
                      e.preventDefault();
                      void runTopicSearch();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void runTopicSearch()}
                >
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </Button>
              </div>

              {!token ? (
                <p className="text-xs text-muted-foreground">
                  <Link to="/login" className="text-primary underline-offset-4 hover:underline">
                    Sign in
                  </Link>{" "}
                  to save questions to your workspace from each card.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Results</CardTitle>
                  <CardDescription>
                    {sourceLabel ? <span className="text-foreground">{sourceLabel}</span> : "No query yet"}
                  </CardDescription>
                </div>
                {questions.length > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pdfLoading}
                    onClick={() => void exportQuestionsPdf()}
                  >
                    {pdfLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    Download PDF
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex min-h-64 items-center justify-center text-muted-foreground">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
              ) : questions.length === 0 ? (
                <div className="flex min-h-64 items-center justify-center px-4 text-center text-sm text-muted-foreground">
                  Run a university load or a topic search to see questions here.
                </div>
              ) : (
                <ul className="max-h-[32rem] space-y-4 overflow-y-auto pr-1">
                  {questions.map((q, i) => {
                    const key = `q-${i}-${q.id ?? "noid"}`;
                    const isNoteOpen = openNoteIndex === i;
                    const noteText = noteTexts.get(i) ?? "";
                    const difficultyColor =
                      q.difficulty === "Easy"
                        ? "bg-green-100 text-green-700 border-green-200"
                        : q.difficulty === "Hard"
                        ? "bg-red-100 text-red-700 border-red-200"
                        : "bg-yellow-100 text-yellow-700 border-yellow-200";

                    return (
                      <li key={key} className="rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md">
                        {/* Question header */}
                        <div className="p-4">
                          <div className="mb-2 flex items-start gap-3">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {i + 1}
                            </span>
                            <p className="text-sm font-medium leading-snug text-foreground">{q.question}</p>
                          </div>
                          <div className="ml-9 flex flex-wrap items-center gap-2">
                            {q.subject && (
                              <Badge variant="secondary" className="text-xs">{q.subject}</Badge>
                            )}
                            {q.difficulty && (
                              <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${difficultyColor}`}>
                                {q.difficulty}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Inline note panel */}
                        {isNoteOpen && (
                          <div className="border-t bg-muted/30 px-4 pb-4 pt-3">
                            <div className="mb-2 flex items-center justify-between">
                              <p className="text-xs font-semibold text-foreground">My note on this question</p>
                              <button
                                type="button"
                                onClick={() => setOpenNoteIndex(null)}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <textarea
                              rows={3}
                              placeholder="Write your thoughts, answer attempt, or key points here…"
                              value={noteText}
                              onChange={(e) => setNoteText(i, e.target.value)}
                              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                            />
                            <div className="mt-2 flex justify-end gap-2">
                              {!token && (
                                <p className="mr-auto self-center text-xs text-muted-foreground">
                                  <Link to="/login" className="text-primary underline-offset-4 hover:underline">Sign in</Link> to save
                                </p>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                variant="default"
                                disabled={!noteText.trim() || savingNoteIndex === i}
                                onClick={() => void saveQuestionNote(q, i)}
                              >
                                {savingNoteIndex === i ? (
                                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />
                                )}
                                Save note
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Action row */}
                        <div className="flex items-center justify-end gap-2 border-t px-4 py-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => toggleNote(i)}
                          >
                            <NotebookPen className="mr-1.5 h-3.5 w-3.5" />
                            {isNoteOpen ? (
                              <><ChevronUp className="h-3 w-3" /> Hide note</>
                            ) : (
                              <><ChevronDown className="h-3 w-3" /> Add note</>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            disabled={savingKey !== null}
                            onClick={() => void saveQuestion(q, i)}
                          >
                            {savingKey === key ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            Save
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
