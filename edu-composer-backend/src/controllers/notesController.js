import mongoose from "mongoose";
import Groq from "groq-sdk";
import SavedResource from "../models/SavedResource.js";

export const saveCapture = async (req, res) => {
  try {
    const { title, content, kind } = req.body;
    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ error: "Content is required" });
    }
    if (kind !== "voice" && kind !== "capture") {
      return res.status(400).json({ error: "kind must be voice or capture" });
    }
    const doc = await SavedResource.create({
      user: req.user.id,
      kind,
      title: (title && String(title).trim()) || (kind === "voice" ? "Voice note" : "Image capture"),
      payload: { content },
      meta: { source: kind },
    });
    res.status(201).json({
      success: true,
      message: kind === "voice" ? "Voice note saved" : "Image capture saved",
      data: { id: doc._id.toString(), title: doc.title },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const summarizeText = async (req, res) => {
  try {
    const { text, title } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Text is required" });
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `You are given raw text extracted from an image or voice transcript. Analyse it and produce clean, structured academic notes.

Raw text:
"""${text.trim()}"""

Output structured notes using:
## Summary
## Key Points
## Details
## Takeaways

Rules:
- Use ## for headings, - for bullets, **text** for key terms only
- No HTML, no extra symbols
- Be concise and accurate to the source text`,
        },
      ],
    });

    const summary = completion.choices[0]?.message?.content || "Could not summarize.";
    res.json({ success: true, data: { summary, title: title?.trim() || "Captured note" } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const generateNotes = async (req, res) => {
  try {
    const { topic, subtopic, description, style = "detailed" } = req.body;

    if (!topic || topic.trim() === "") {
      return res.status(400).json({ error: "Topic is required" });
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const focusLine = subtopic?.trim()
      ? `Subtopic to focus on: "${subtopic.trim()}".`
      : "";
    const descLine = description?.trim()
      ? `Additional instructions: ${description.trim()}`
      : "";

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `Generate comprehensive academic notes on: "${topic.trim()}".
${focusLine}
${descLine}

Use this exact structure:
## Introduction
## Key Concepts
## Main Topics
### [Subtopic 1]
### [Subtopic 2]
## Examples
## Summary
## Key Takeaways

Rules:
- Use ## for main headings, ### for subheadings
- Use - for bullet points
- Use **text** for important terms only
- No HTML, no extra symbols, no decorative characters
- Keep it clean and readable`,
        },
      ],
    });

    const notes =
      completion.choices[0]?.message?.content || "Could not generate notes.";

    res.json({
      success: true,
      data: { topic, content: notes, generatedAt: new Date(), style },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const saveNote = async (req, res) => {
  try {
    const { topic, content, style = "detailed" } = req.body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ error: "Note content is required" });
    }

    const title = (topic && String(topic).trim()) || "Saved note";

    const doc = await SavedResource.create({
      user: req.user.id,
      kind: "note",
      title,
      payload: { topic: title, content, style },
      meta: {},
    });

    res.status(201).json({
      success: true,
      message: "Note saved to your library",
      data: { id: doc._id.toString(), title: doc.title },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getUserNotes = async (req, res) => {
  try {
    const notes = await SavedResource.find({ user: req.user.id, kind: "note" })
      .sort({ createdAt: -1 })
      .lean();

    const data = notes.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      topic: n.payload?.topic,
      content: n.payload?.content,
      style: n.payload?.style,
      createdAt: n.createdAt,
    }));

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getNoteById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const note = await SavedResource.findOne({
      _id: id,
      user: req.user.id,
      kind: "note",
    }).lean();

    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json({
      success: true,
      data: {
        id: note._id.toString(),
        title: note.title,
        ...note.payload,
        createdAt: note.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteNote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const result = await SavedResource.findOneAndDelete({
      _id: id,
      user: req.user.id,
      kind: "note",
    });

    if (!result) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json({ success: true, message: "Note deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
