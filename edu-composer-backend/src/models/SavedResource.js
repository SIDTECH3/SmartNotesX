import mongoose from "mongoose";

const savedResourceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    kind: {
      type: String,
      enum: ["question", "note", "assignment", "voice", "capture"],
      required: true,
      index: true,
    },
    title: { type: String, default: "" },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export default mongoose.models.SavedResource || mongoose.model("SavedResource", savedResourceSchema);
