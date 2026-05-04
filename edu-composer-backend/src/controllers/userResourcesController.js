import mongoose from "mongoose";
import SavedResource from "../models/SavedResource.js";

export const getResourceLibrary = async (req, res) => {
  try {
    const items = await SavedResource.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    const data = items.map((doc) => ({
      id: doc._id.toString(),
      kind: doc.kind,
      title: doc.title,
      meta: doc.meta || {},
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      payload: doc.payload,
    }));

    res.json({ success: true, count: data.length, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteResource = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const result = await SavedResource.findOneAndDelete({
      _id: id,
      user: req.user.id,
    });

    if (!result) {
      return res.status(404).json({ error: "Resource not found" });
    }

    res.json({ success: true, message: "Deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
