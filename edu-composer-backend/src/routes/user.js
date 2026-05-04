import express from "express";
import { authenticate } from "../middleware/auth.js";
import { getResourceLibrary, deleteResource } from "../controllers/userResourcesController.js";

const router = express.Router();

router.get("/resources", authenticate, getResourceLibrary);
router.delete("/resources/:id", authenticate, deleteResource);

export default router;
