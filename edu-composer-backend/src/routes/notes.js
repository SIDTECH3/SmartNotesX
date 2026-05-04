import express from "express";
import {
  generateNotes,
  saveNote,
  saveCapture,
  getNoteById,
  getUserNotes,
  deleteNote,
  summarizeText,
} from "../controllers/notesController.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.post("/generate", generateNotes);
router.post("/summarize", summarizeText);
router.post("/save", authenticate, saveNote);
router.post("/save-capture", authenticate, saveCapture);
router.get("/", authenticate, getUserNotes);
router.get("/:id", authenticate, getNoteById);
router.delete("/:id", authenticate, deleteNote);

export default router;
