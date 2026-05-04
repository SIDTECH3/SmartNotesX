import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { BookOpen, BookmarkPlus, Download, FileText, Lightbulb, Loader2, Pencil, Plus } from "lucide-react";
import { apiJson, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { downloadPdfFile } from "@/lib/pdfDownload";

type GenerateNotesResponse = {
  success?: boolean;
  data?: { content?: string; topic?: string };
  error?: string;
};

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part))
      return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function NotesTool() {
  const { token } = useAuth();
  const [notesTopic, setNotesTopic] = useState("");
  const [subtopic, setSubtopic] = useState("");
  const [description, setDescription] = useState("");
  const [generatedNotes, setGeneratedNotes] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedNotes, setEditedNotes] = useState("");
  const { toast } = useToast();

  const displayNotes = isEditing ? editedNotes : generatedNotes;

  const startEditing = () => {
    setEditedNotes(generatedNotes);
    setIsEditing(true);
  };

  const saveEdit = () => {
    setGeneratedNotes(editedNotes);
    setIsEditing(false);
    toast({ title: "Notes updated" });
  };

  const cancelEdit = () => {
    setEditedNotes("");
    setIsEditing(false);
  };

  const generateNotes = async () => {
    const topic = notesTopic.trim();
    if (!topic) return;

    setIsEditing(false);
    setNotesLoading(true);
    try {
      const { ok, data } = await apiJson<GenerateNotesResponse>("/notes/generate", {
        method: "POST",
        body: JSON.stringify({
          topic,
          subtopic: subtopic.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });

      if (!ok) {
        throw new Error(getErrorMessage(data, "Could not generate notes"));
      }

      const content = data?.data?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new Error("We couldn't load the notes from this response. Please try again.");
      }

      setGeneratedNotes(content);
      setEditedNotes("");
      toast({ title: "Notes ready", description: `Generated notes for "${topic}".` });
    } catch (error) {
      console.error("Error generating notes:", error);
      const description =
        error instanceof Error ? error.message : "Something went wrong while generating notes.";
      toast({ title: "Could not generate notes", description, variant: "destructive" });
    } finally {
      setNotesLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!displayNotes.trim()) return;
    setPdfLoading(true);
    try {
      const title = notesTopic.trim() || "Study notes";
      await downloadPdfFile(title, displayNotes, title);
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

  const handleExportText = () => {
    const safeName = (notesTopic.trim() || "notes").replace(/[/\\?%*:|"<>]/g, "-");
    const element = document.createElement("a");
    const file = new Blob([displayNotes], { type: "text/plain" });
    const url = URL.createObjectURL(file);
    element.href = url;
    element.download = `${safeName}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
  };

  const saveToLibrary = async () => {
    if (!token) {
      toast({
        title: "Sign in required",
        description: "Create an account to save notes to your library.",
        variant: "destructive",
      });
      return;
    }
    if (!displayNotes.trim()) return;

    setSaveLoading(true);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; message?: string; error?: string }>(
        "/notes/save",
        {
          method: "POST",
          body: JSON.stringify({
            topic: notesTopic.trim() || "Note",
            content: displayNotes,
            style: "detailed",
          }),
        },
      );

      if (!ok) {
        throw new Error(getErrorMessage(data, "Could not save note"));
      }

      toast({
        title: "Saved",
        description: data.message || "Note added to your library.",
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

  return (
    <section className="py-12 md:py-16">
      <div className="container">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight lg:text-4xl">AI note generation</h1>
          <p className="text-lg text-muted-foreground">
            Enter a topic and get structured academic notes in seconds.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-primary" />
                Generate notes
              </CardTitle>
              <CardDescription>Type what you want to learn about, then generate.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="notes-topic">
                  Topic <span className="text-destructive">*</span>
                </label>
                <Input
                  id="notes-topic"
                  placeholder="e.g., Quantum Physics, Machine Learning…"
                  value={notesTopic}
                  onChange={(e) => setNotesTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && notesTopic.trim() && !notesLoading) {
                      e.preventDefault();
                      void generateNotes();
                    }
                  }}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="notes-subtopic">
                  Subtopic <span className="text-muted-foreground text-xs font-normal">(optional)</span>
                </label>
                <Input
                  id="notes-subtopic"
                  placeholder="e.g., Wave-particle duality, Backpropagation…"
                  value={subtopic}
                  onChange={(e) => setSubtopic(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="notes-description">
                  Focus / Description <span className="text-muted-foreground text-xs font-normal">(optional)</span>
                </label>
                <textarea
                  id="notes-description"
                  rows={3}
                  placeholder="Describe what you want covered, e.g., focus on real-world applications, include formulas, beginner-friendly…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
              </div>
              <Button
                type="button"
                onClick={() => void generateNotes()}
                variant="academic"
                className="w-full"
                disabled={!notesTopic.trim() || notesLoading}
              >
                {notesLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Generate notes
                  </>
                )}
              </Button>
              {!token ? (
                <p className="text-xs text-muted-foreground">
                  <Link to="/login" className="text-primary underline-offset-4 hover:underline">
                    Sign in
                  </Link>{" "}
                  to save notes to your library.
                </p>
              ) : null}
              {generatedNotes && !notesLoading && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    disabled={pdfLoading}
                    onClick={() => void handleExportPdf()}
                  >
                    {pdfLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    PDF
                  </Button>
                  <Button variant="outline" size="sm" type="button" onClick={handleExportText}>
                    <FileText className="mr-2 h-4 w-4" />
                    Text
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    disabled={!token || saveLoading}
                    onClick={() => void saveToLibrary()}
                  >
                    {saveLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <BookmarkPlus className="mr-2 h-4 w-4" />
                    )}
                    Save to library
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Generated notes</CardTitle>
                  <CardDescription>Your notes will show up here when they are ready.</CardDescription>
                </div>
                {generatedNotes && !notesLoading && (
                  <div className="flex gap-2">
                    {isEditing ? (
                      <>
                        <Button size="sm" variant="default" type="button" onClick={saveEdit}>
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" type="button" onClick={cancelEdit}>
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" type="button" onClick={startEditing}>
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {notesLoading ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
                  <p className="text-sm font-medium text-foreground">Generating your notes…</p>
                  <p className="max-w-sm text-center text-xs">
                    This usually takes a few seconds. Keep this tab open.
                  </p>
                </div>
              ) : generatedNotes ? (
                <div className="space-y-3">
                  {notesTopic.trim() ? (
                    <p className="text-xs text-muted-foreground">
                      Topic:{" "}
                      <span className="font-medium text-foreground">{notesTopic.trim()}</span>
                      {subtopic.trim() && (
                        <> · <span className="font-medium text-foreground">{subtopic.trim()}</span></>
                      )}
                    </p>
                  ) : null}
                  {isEditing ? (
                    <textarea
                      value={editedNotes}
                      onChange={(e) => setEditedNotes(e.target.value)}
                      className="w-full min-h-[28rem] rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                      spellCheck={false}
                    />
                  ) : (
                  <div className="max-h-[28rem] overflow-y-auto rounded-lg border bg-muted/30 p-4 prose prose-sm max-w-none dark:prose-invert">
                    {generatedNotes.split("\n").map((line, i) => {
                      const trimmed = line.trim();
                      if (!trimmed) return <div key={i} className="h-2" />;
                      if (/^#{1,2}\s/.test(trimmed))
                        return <h2 key={i} className="text-base font-bold mt-4 mb-1 text-foreground">{trimmed.replace(/^#{1,2}\s/, "")}</h2>;
                      if (/^#{3,}\s/.test(trimmed))
                        return <h3 key={i} className="text-sm font-semibold mt-3 mb-1 text-foreground">{trimmed.replace(/^#{3,}\s/, "")}</h3>;
                      if (/^[-*]\s/.test(trimmed))
                        return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{renderInline(trimmed.replace(/^[-*]\s/, ""))}</li>;
                      if (/^\d+\.\s/.test(trimmed))
                        return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{renderInline(trimmed.replace(/^\d+\.\s/, ""))}</li>;
                      if (/^---+$/.test(trimmed))
                        return <hr key={i} className="my-3 border-border" />;
                      return <p key={i} className="text-sm leading-relaxed">{renderInline(trimmed)}</p>;
                    })}
                  </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
                  <BookOpen className="h-10 w-10 opacity-40" aria-hidden />
                  <p className="text-sm">
                    Enter a topic, then click <span className="font-medium text-foreground">Generate notes</span> or
                    press{" "}
                    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">Enter</kbd>.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
