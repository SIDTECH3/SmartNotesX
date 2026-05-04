import express from "express";
import {
  generateAssignment,
  saveAssignment,
  getUserAssignments,
  getAssignmentById,
} from "../controllers/assignmentController.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.post("/generate", generateAssignment);
router.post("/save", authenticate, saveAssignment);

router.get("/", authenticate, getUserAssignments);
router.get("/:id", authenticate, getAssignmentById);

export default router;
