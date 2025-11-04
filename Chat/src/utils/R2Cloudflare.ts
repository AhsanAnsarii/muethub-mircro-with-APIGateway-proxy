import { S3Client } from "@aws-sdk/client-s3";
import { R2_ACCESS_KEY, R2_ENDPOINT, R2_SECRET_KEY } from "../config/index.js";
import { Request } from "express";
import multer from "multer";

if (!R2_ENDPOINT || !R2_ACCESS_KEY || !R2_SECRET_KEY) {
  throw new Error("Missing R2 configuration environment variables");
}
// ✅ S3 Client for Cloudflare R2 (S3-compatible)
export const s3 = new S3Client({
  endpoint: R2_ENDPOINT,
  region: "auto",
  credentials: {
    accessKeyId: R2_ACCESS_KEY,
    secretAccessKey: R2_SECRET_KEY,
  },
});

// ✅ Allowed file types
const allowedTypes = [
  "application/pdf",
  "application/msword", // .doc
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  "application/vnd.ms-powerpoint", // .ppt
  "application/vnd.openxmlformats-officedocument.presentationml.presentation", // .pptx
  "application/zip",
  "image/jpeg",
  "image/png",
];

// ✅ Multer file filter
export const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type."));
  }
};

// ✅ Multer memory storage (keeps files in RAM before upload to R2)
const storage = multer.memoryStorage();
export const uploadCloudflare = multer({ storage, fileFilter });
