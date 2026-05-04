import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { BookmarkPlus, Download, Loader2, PenTool, Plus } from "lucide-react";
import { apiJson, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { downloadPdfFile, formatAssignmentForPdf } from "@/lib/pdfDownload";

type Mcq = {
  id?: number;
  question: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
};

type GenerateAssignmentResponse = {
  success?: boolean;
  data?: {
    title?: string;
    topic?: string;
    questions?: Mcq[];
    totalQuestions?: number;
    instructions?: string;
  };
  error?: string;
};

type AssignmentSnapshot = {
  title: string;
  topic: string;
  instructions: string;
  questions: Mcq[];
  totalQuestions: number;
};

export function AssignmentTool() {
  const { token } = useAuth();
  const [topic, setTopic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [questions, setQuestions] = useState<Mcq[]>([]);
  const [snapshot, setSnapshot] = useState<AssignmentSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const { toast } = useToast();

  const generateAssignment = async () => {
    const t = topic.trim();
    if (!t) {
      toast({
        title: "Topic required",
        description: "Enter an assignment topic.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiJson<GenerateAssignmentResponse>("/assignments/generate", {
        method: "POST",
        body: JSON.stringify({
          topic: t,
          numQuestions: 5,
          instructions: instructions.trim() || undefined,
        }),
      });

      if (!ok) {
        throw new Error(getErrorMessage(data, "Failed to generate assignment"));
      }

      const payload = data?.data;
      const qs = Array.isArray(payload?.questions) ? payload.questions : [];
      const title = payload?.title || `Assignment: ${t}`;
      const instr = payload?.instructions || instructions.trim() || "Answer all questions";
      setQuestions(qs);
      setAssignmentTitle(title);
      setSnapshot({
        title,
        topic: payload?.topic || t,
        instructions: instr,
        questions: qs,
        totalQuestions: payload?.totalQuestions ?? qs.length,
      });

      toast({
        title: "Assignment ready",
        description: `Generated ${payload?.totalQuestions ?? qs.length} questions.`,
      });
    } catch (e) {
      console.error(e);
      toast({
        title: "Could not generate",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveToLibrary = async () => {
    if (!token) {
      toast({
        title: "Sign in required",
        description: "Sign in to save this assignment to your library.",
        variant: "destructive",
      });
      return;
    }
    if (!snapshot?.questions.length) return;

    setSaveLoading(true);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; message?: string; error?: string }>(
        "/assignments/save",
        {
          method: "POST",
          body: JSON.stringify({
            topic: snapshot.topic,
            title: snapshot.title,
            instructions: snapshot.instructions,
            questions: snapshot.questions,
            totalQuestions: snapshot.totalQuestions,
          }),
        },
      );

      if (!ok) {
        throw new Error(getErrorMessage(data, "Save failed"));
      }

      toast({
        title: "Saved",
        description: data.message || "Assignment saved to your library.",
      });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setSaveLoading(false);
    }
  };

  const exportPdf = async () => {
    if (!snapshot?.questions.length) return;
    setPdfLoading(true);
    try {
      const body = formatAssignmentForPdf(
        snapshot.title,
        snapshot.topic,
        snapshot.instructions,
        snapshot.questions,
      );
      await downloadPdfFile(snapshot.title, body, snapshot.topic || "assignment");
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

  return (
    <section className="py-12 md:py-16">
      <div className="container">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight lg:text-4xl">Assignments</h1>
          <p className="text-lg text-muted-foreground">
            Create multiple-choice questions with options, answers, and short explanations.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PenTool className="h-5 w-5 text-primary" />
                Create assignment
              </CardTitle>
              <CardDescription>Optional instructions help tailor difficulty and focus.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="assign-topic">
                  Topic
                </label>
                <Input
                  id="assign-topic"
                  placeholder="Assignment topic…"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && topic.trim() && !loading) {
                      e.preventDefault();
                      void generateAssignment();
                    }
                  }}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="assign-instructions">
                  Instructions
                </label>
                <Textarea
                  id="assign-instructions"
                  placeholder="Additional instructions for the assignment…"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={4}
                />
              </div>
              <Button
                type="button"
                variant="academic"
                className="w-full"
                disabled={loading || !topic.trim()}
                onClick={() => void generateAssignment()}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Generate assignment
                  </>
                )}
              </Button>
              {!token ? (
                <p className="text-xs text-muted-foreground">
                  <Link to="/login" className="text-primary underline-offset-4 hover:underline">
                    Sign in
                  </Link>{" "}
                  to save assignments to your library.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Preview</CardTitle>
                  <CardDescription>
                    {assignmentTitle || "Your generated quiz will appear here."}
                  </CardDescription>
                </div>
                {snapshot && questions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pdfLoading}
                      onClick={() => void exportPdf()}
                    >
                      {pdfLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      PDF
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!token || saveLoading}
                      onClick={() => void saveToLibrary()}
                    >
                      {saveLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <BookmarkPlus className="mr-2 h-4 w-4" />
                      )}
                      Save
                    </Button>
                  </div>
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
                  Fill in a topic and generate to preview MCQs here.
                </div>
              ) : (
                <ol className="max-h-[36rem] space-y-6 overflow-y-auto pr-1">
                  {questions.map((mcq, idx) => (
                    <li key={mcq.id ?? idx} className="rounded-lg border bg-muted/20 p-4">
                      <p className="text-sm font-semibold text-foreground">
                        {idx + 1}. {mcq.question}
                      </p>
                      {mcq.options?.length ? (
                        <ul className="mt-2 space-y-1 pl-4 text-sm text-muted-foreground">
                          {mcq.options.map((opt, j) => (
                            <li key={j}>{opt}</li>
                          ))}
                        </ul>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {mcq.correctAnswer ? (
                          <Badge variant="secondary">Answer: {mcq.correctAnswer}</Badge>
                        ) : null}
                      </div>
                      {mcq.explanation ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Explanation: </span>
                          {mcq.explanation}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
