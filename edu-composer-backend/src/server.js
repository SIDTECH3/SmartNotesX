import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/database.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

const isProd = process.env.NODE_ENV === "production";
const frontendOrigins = isProd
  ? [process.env.FRONTEND_URL || "http://localhost:8080"].filter(Boolean)
  : [
      process.env.FRONTEND_URL,
      "http://localhost:8080",
      "http://127.0.0.1:8080",
    ].filter(Boolean);

app.use(
  cors({
    origin: [...new Set(frontendOrigins)],
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

import notesRoutes from "./routes/notes.js";
import questionBankRoutes from "./routes/questionBank.js";
import assignmentRoutes from "./routes/assignments.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import exportRoutes from "./routes/export.js";

app.get("/", (req, res) => {
  res.send(
    "Welcome to the Notes and Assignments API! Please use the /api endpoints to access resources.",
  );
});

app.use("/api/notes", notesRoutes);
app.use("/api/questions", questionBankRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/export", exportRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(
        `🌐 Frontend URL: ${process.env.FRONTEND_URL || "http://localhost:8080"}`,
      );
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
