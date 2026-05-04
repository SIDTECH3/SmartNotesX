import express from 'express';
import { searchQuestions, getQuestionsByUniversity, saveQuestion } from '../controllers/questionBankController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Search questions
router.get('/search', searchQuestions);

// Get questions by university
router.get('/university/:university', getQuestionsByUniversity);

// Save question to personal notes
router.post('/save', authenticate, saveQuestion);

export default router;
