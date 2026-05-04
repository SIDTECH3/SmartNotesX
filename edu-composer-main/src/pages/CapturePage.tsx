import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Progress } from "@/components/ui/progress";
import {
  BookmarkPlus, Copy, Loader2, Mic, MicOff, Pencil, ScanText, Sparkles, Trash2,
} from "lucide-react";
import { apiJson, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

// ── Speech Recognition types ─────────────────────────────────────────────────
type SpeechRecInstance = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((ev: Event) => void) | null;
  onerror: ((ev: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
};
type SpeechRecCtor = new () => SpeechRecInstance;
function getSpeechRecognition(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

// ── Inline markdown renderer ──────────────────────────────────────────────────
import React from "react";
function renderInline(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) => {
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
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

// ── Shared Save Panel ─────────────────────────────────────────────────────────
function SavePanel({
  content, defaultTitle, kind, token, onSaved,
}: {
  content: string; defaultTitle: string; kind: "voice" | "capture"; token: string | null; onSaved: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!token) {
      toast({ title: "Sign in required", description: "Sign in to save to your library.", variant: "destructive" });
      return;
    }
    if (!content.trim()) return;
    setSaving(true);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; message?: string; error?: string }>(
        "/notes/save-capture",
        { method: "POST", body: JSON.stringify({ title: title.trim() || defaultTitle, content, kind }) },
      );
      if (!ok) throw new Error(getErrorMessage(data, "Could not save"));
      toast({ title: "Saved to library", description: data.message || "Added to your Captures." });
      onSaved();
    } catch (e) {
      toast({ title: "Save failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
      <p className="text-xs font-semibold text-primary">Save to library → Captures</p>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground font-medium">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Give this a title…"
          className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="default" disabled={!content.trim() || saving} onClick={() => void save()}>
          {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />}
          Save to Captures
        </Button>
        {!token && (
          <p className="text-xs text-muted-foreground">
            <Link to="/login" className="text-primary underline-offset-4 hover:underline">Sign in</Link> first
          </p>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const CapturePage = () => {
  const { toast } = useToast();
  const { token } = useAuth();

  // Voice state
  const [voiceText, setVoiceText] = useState("");
  const [listening, setListening] = useState(false);
  const [showVoiceSave, setShowVoiceSave] = useState(false);
  const recognitionRef = useRef<SpeechRecInstance | null>(null);

  // OCR state
  const [ocrRaw, setOcrRaw] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState("");
  const [summaryEditing, setSummaryEditing] = useState(false);
  const [editedSummary, setEditedSummary] = useState("");
  const [showOcrSave, setShowOcrSave] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Voice ──────────────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      toast({ title: "Not supported", description: "Speech recognition works best in Chrome or Edge.", variant: "destructive" });
      return;
    }
    stopListening();
    const rec = new Ctor();
    rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (ev: Event) => {
      const e = ev as unknown as { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
      let piece = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r?.isFinal && r[0]?.transcript) piece += r[0].transcript;
      }
      const t = piece.trim();
      if (t) setVoiceText((prev) => [prev.trim(), t].filter(Boolean).join(" "));
    };
    rec.onerror = () => { toast({ title: "Voice capture error", variant: "destructive" }); setListening(false); };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start(); setListening(true);
      toast({ title: "Listening…", description: "Speak clearly. Click Stop when finished." });
    } catch {
      toast({ title: "Could not start microphone", variant: "destructive" });
    }
  }, [stopListening, toast]);

  // ── OCR ────────────────────────────────────────────────────────────────────
  const runOcr = async (file: File) => {
    setOcrBusy(true); setOcrProgress(0); setOcrRaw(""); setSummary(""); setShowOcrSave(false);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", undefined, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number")
            setOcrProgress(Math.round(m.progress * 100));
        },
      });
      const ret = await worker.recognize(file);
      await worker.terminate();
      const extracted = ret.data.text.trim();
      setOcrRaw(extracted);
      setOcrProgress(100);
      if (!extracted) toast({ title: "No text detected", description: "Try a clearer photo." });
      else toast({ title: "Text extracted", description: "You can now summarize it with AI." });
    } catch (e) {
      toast({ title: "OCR failed", description: e instanceof Error ? e.message : "Try another image.", variant: "destructive" });
    } finally {
      setOcrBusy(false);
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) {
      toast({ title: "Choose an image", description: "PNG or JPEG works best.", variant: "destructive" });
      return;
    }
    void runOcr(file);
  };

  const summarizeWithAI = async () => {
    if (!ocrRaw.trim()) return;
    setSummarizing(true); setSummary(""); setSummaryEditing(false); setShowOcrSave(false);
    try {
      const { ok, data } = await apiJson<{ success?: boolean; data?: { summary?: string }; error?: string }>(
        "/notes/summarize",
        { method: "POST", body: JSON.stringify({ text: ocrRaw, title: "Image capture" }) },
      );
      if (!ok) throw new Error(getErrorMessage(data, "Summarization failed"));
      const s = data?.data?.summary || "";
      setSummary(s);
      setEditedSummary(s);
      toast({ title: "Summary ready", description: "Review and edit before saving." });
    } catch (e) {
      toast({ title: "Summarize failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setSummarizing(false);
    }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast({ title: "Copied to clipboard" }); }
    catch { toast({ title: "Copy failed", variant: "destructive" }); }
  };

  const displaySummary = summaryEditing ? editedSummary : summary;

  return (
    <section className="py-12 md:py-16">
      <div className="container max-w-3xl space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Voice &amp; image capture</h1>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            Dictate notes with your voice or extract and summarize text from images — then save directly to your library.
          </p>
        </div>

        <Tabs defaultValue="voice" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="voice" className="gap-2"><Mic className="h-4 w-4" />Voice to text</TabsTrigger>
            <TabsTrigger value="ocr" className="gap-2"><ScanText className="h-4 w-4" />Image OCR</TabsTrigger>
          </TabsList>

          {/* ── VOICE TAB ── */}
          <TabsContent value="voice" className="mt-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Dictation</CardTitle>
                <CardDescription>
                  Uses your browser's speech engine. Grant microphone permission when prompted.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Controls */}
                <div className="flex flex-wrap gap-2">
                  {!listening ? (
                    <Button type="button" variant="academic" onClick={startListening}>
                      <Mic className="mr-2 h-4 w-4" />Start listening
                    </Button>
                  ) : (
                    <Button type="button" variant="destructive" onClick={stopListening}>
                      <MicOff className="mr-2 h-4 w-4" />Stop
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="sm" disabled={!voiceText} onClick={() => void copy(voiceText)}>
                    <Copy className="mr-2 h-4 w-4" />Copy
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={!voiceText} onClick={() => { setVoiceText(""); setShowVoiceSave(false); }}>
                    <Trash2 className="mr-2 h-4 w-4" />Clear
                  </Button>
                </div>

                {/* Listening indicator */}
                {listening && (
                  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    <span className="text-xs font-medium text-red-700">Recording… speak clearly</span>
                  </div>
                )}

                {/* Editable transcript */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Transcript (editable)</label>
                  <textarea
                    rows={10}
                    placeholder="Your transcript will appear here as you speak. You can also type or edit directly…"
                    value={voiceText}
                    onChange={(e) => setVoiceText(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                  />
                </div>

                {/* Save trigger */}
                {voiceText.trim() && !listening && (
                  <Button
                    type="button" variant="outline" size="sm"
                    onClick={() => setShowVoiceSave((v) => !v)}
                  >
                    <BookmarkPlus className="mr-1.5 h-4 w-4" />
                    {showVoiceSave ? "Hide save options" : "Save to library"}
                  </Button>
                )}

                {showVoiceSave && voiceText.trim() && (
                  <SavePanel
                    content={voiceText}
                    defaultTitle="Voice note"
                    kind="voice"
                    token={token}
                    onSaved={() => { setShowVoiceSave(false); setVoiceText(""); }}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── OCR TAB ── */}
          <TabsContent value="ocr" className="mt-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Image to text</CardTitle>
                <CardDescription>
                  Runs Tesseract.js in your browser (English). After extraction, use AI to summarize and structure the content.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

                {/* Step 1 — Upload */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Step 1 — Upload image</p>
                  <Button type="button" variant="academic" disabled={ocrBusy} onClick={() => fileInputRef.current?.click()}>
                    {ocrBusy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing…</> : <><ScanText className="mr-2 h-4 w-4" />Choose image</>}
                  </Button>
                  {ocrBusy && (
                    <div className="space-y-1">
                      <Progress value={ocrProgress} className="h-2" />
                      <p className="text-xs text-muted-foreground">First run downloads OCR models — may take a moment.</p>
                    </div>
                  )}
                </div>

                {/* Extracted raw text */}
                {ocrRaw && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Step 2 — Extracted text (editable)</p>
                      <Button type="button" variant="ghost" size="sm" onClick={() => void copy(ocrRaw)}>
                        <Copy className="mr-1.5 h-3.5 w-3.5" />Copy
                      </Button>
                    </div>
                    <textarea
                      rows={8}
                      value={ocrRaw}
                      onChange={(e) => setOcrRaw(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                    />

                    {/* Step 3 — Summarize */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Step 3 — Summarize with AI</p>
                      <Button
                        type="button" variant="secondary" disabled={summarizing || !ocrRaw.trim()}
                        onClick={() => void summarizeWithAI()}
                      >
                        {summarizing
                          ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Summarizing…</>
                          : <><Sparkles className="mr-2 h-4 w-4" />Summarize &amp; structure</>}
                      </Button>
                    </div>
                  </div>
                )}

                {/* AI Summary */}
                {summary && (
                  <div className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" />AI Summary
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button" variant="outline" size="sm"
                          onClick={() => { setSummaryEditing((v) => !v); if (!summaryEditing) setEditedSummary(summary); }}
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          {summaryEditing ? "Preview" : "Edit"}
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => void copy(displaySummary)}>
                          <Copy className="mr-1.5 h-3.5 w-3.5" />Copy
                        </Button>
                      </div>
                    </div>

                    {summaryEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={12}
                          value={editedSummary}
                          onChange={(e) => setEditedSummary(e.target.value)}
                          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                        />
                        <Button
                          type="button" size="sm" variant="default"
                          onClick={() => { setSummary(editedSummary); setSummaryEditing(false); toast({ title: "Changes applied" }); }}
                        >
                          Apply changes
                        </Button>
                      </div>
                    ) : (
                      <div className="max-h-80 overflow-y-auto rounded-lg border bg-muted/30 p-4">
                        <RenderNote content={summary} />
                      </div>
                    )}

                    {/* Save trigger */}
                    <Button
                      type="button" variant="outline" size="sm"
                      onClick={() => setShowOcrSave((v) => !v)}
                    >
                      <BookmarkPlus className="mr-1.5 h-4 w-4" />
                      {showOcrSave ? "Hide save options" : "Save to library"}
                    </Button>

                    {showOcrSave && (
                      <SavePanel
                        content={displaySummary}
                        defaultTitle="Image capture"
                        kind="capture"
                        token={token}
                        onSaved={() => { setShowOcrSave(false); setSummary(""); setOcrRaw(""); setEditedSummary(""); }}
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

export default CapturePage;
