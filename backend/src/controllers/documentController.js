import path from "node:path";
import fs from "node:fs/promises";
import { uploadDir } from "../middleware/upload.js";
import { httpError } from "../utils/httpError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { canAccessDocument } from "./visitorController.js";
import DocumentFile from "../models/DocumentFile.js";

export const getDocument = asyncHandler(async (req, res) => {
  const filename = path.basename(String(req.params.filename || ""));
  if (!filename || filename !== req.params.filename) throw httpError(400, "Invalid document filename.");
  if (!(await canAccessDocument(req, filename))) throw httpError(403, "You do not have permission to view this identity document.");

  // 1. Try finding in persistent MongoDB Atlas collection (persists across Render restarts/redeploys)
  const dbDoc = await DocumentFile.findOne({ filename });
  if (dbDoc && dbDoc.data) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Type", dbDoc.mimetype || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(dbDoc.originalName)}"`);
    return res.send(dbDoc.data);
  }

  // 2. Fallback to local server disk
  const fullPath = path.resolve(uploadDir, filename);
  if (!fullPath.startsWith(`${path.resolve(uploadDir)}${path.sep}`)) throw httpError(400, "Invalid document path.");
  try {
    await fs.access(fullPath);
  } catch {
    throw httpError(404, "Document not found. The file may have been cleared during a server redeployment.");
  }

  res.setHeader("Cache-Control", "private, no-store");
  res.sendFile(fullPath);
});
