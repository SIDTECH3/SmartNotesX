import mongoose from "mongoose";
import Groq from "groq-sdk";
import SavedResource from "../models/SavedResource.js";

export const generateAssignment = async (req, res) => {
  try {
    const { topic, numQuestions = 5, instructions } = req.body;

    if (!topic || topic.trim() === "") {
      return res.status(400).json({ error: "Topic is required" });
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `Generate ${numQuestions} multiple choice questions (MCQs) on the topic: "${topic}".
${instructions ? `Additional instructions: ${instructions}` : ""}
Return ONLY a valid JSON array in this exact format, no extra text:
[
  {
    "id": 1,
    "question": "question text",
    "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
    "correctAnswer": "A",
    "explanation": "brief explanation"
  }
]`,
        },
      ],
    });

    let questions;
    try {
      const raw = completion.choices[0]?.message?.content || "[]";
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      questions = [];
    }

    res.json({
      success: true,
      data: {
        title: `Assignment: ${topic}`,
        topic,
        instructions: instructions || "Answer all questions",
        questions,
        totalQuestions: questions.length,
        createdAt: new Date(),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const saveAssignment = async (req, res) => {
  try {
    const { topic, title, instructions, questions, totalQuestions } = req.body;

    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({ error: "Questions array is required" });
    }

    const docTitle =
      (title && String(title).trim()) ||
      (topic && `Assignment: ${String(topic).trim()}`) ||
      "Saved assignment";

    const doc = await SavedResource.create({
      user: req.user.id,
      kind: "assignment",
      title: docTitle.slice(0, 300),
      payload: {
        topic: topic || "",
        title: docTitle,
        instructions: instructions || "",
        questions,
        totalQuestions: totalQuestions ?? questions.length,
      },
      meta: {},
    });

    res.status(201).json({
      success: true,
      message: "Assignment saved to your library",
      data: { id: doc._id.toString(), title: doc.title },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getUserAssignments = async (req, res) => {
  try {
    const rows = await SavedResource.find({ user: req.user.id, kind: "assignment" })
      .sort({ createdAt: -1 })
      .lean();

    const data = rows.map((a) => ({
      id: a._id.toString(),
      title: a.title,
      ...a.payload,
      createdAt: a.createdAt,
    }));

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const row = await SavedResource.findOne({
      _id: id,
      user: req.user.id,
      kind: "assignment",
    }).lean();

    if (!row) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    res.json({
      success: true,
      data: {
        id: row._id.toString(),
        title: row.title,
        ...row.payload,
        createdAt: row.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
