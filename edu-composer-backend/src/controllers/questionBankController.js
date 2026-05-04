import Groq from "groq-sdk";
import SavedResource from "../models/SavedResource.js";

export const getQuestionsByUniversity = async (req, res) => {
  try {
    const { university } = req.params;
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'user',
          content: `Generate 5 typical exam questions that ${university} university is known for asking across its popular subjects.
Return ONLY a valid JSON array, no extra text:
[
  {
    "id": 1,
    "question": "question text",
    "subject": "subject name",
    "difficulty": "Easy/Medium/Hard"
  }
]`
        }
      ]
    });

    let questions;
    try {
      const raw = completion.choices[0]?.message?.content || '[]';
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      questions = [];
    }

    res.json({ success: true, university, data: questions, count: questions.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const searchQuestions = async (req, res) => {
  try {
    const { query, subject } = req.query;

    if (!query && !subject) {
      return res.status(400).json({ error: 'Provide a query or subject to search' });
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const searchTerm = query || subject;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'user',
          content: `Generate 5 exam questions related to: "${searchTerm}".
Return ONLY a valid JSON array, no extra text:
[
  {
    "id": 1,
    "question": "question text",
    "subject": "subject name",
    "difficulty": "Easy/Medium/Hard"
  }
]`
        }
      ]
    });

    let results;
    try {
      const raw = completion.choices[0]?.message?.content || '[]';
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      results = [];
    }

    res.json({ success: true, data: results, count: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const saveQuestion = async (req, res) => {
  try {
    const { question, university, searchQuery } = req.body;

    if (!question || typeof question !== "object") {
      return res.status(400).json({ error: "Question object is required" });
    }

    const qText =
      typeof question.question === "string" ? question.question : "Saved question";

    const doc = await SavedResource.create({
      user: req.user.id,
      kind: "question",
      title: qText.slice(0, 240),
      payload: { question },
      meta: {
        university: university || null,
        searchQuery: searchQuery || null,
        subject: question.subject || null,
        difficulty: question.difficulty || null,
        topic: searchQuery || university || null,
        hasNote: !!question.myNote,
      },
    });

    const msg = question.myNote
      ? "Question and note saved to Questions in your library"
      : "Question saved to Questions in your library";

    res.status(201).json({
      success: true,
      message: msg,
      data: { id: doc._id.toString(), title: doc.title },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
