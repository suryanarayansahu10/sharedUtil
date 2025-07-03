import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3"; // AWS S3 Client from v3 SDK
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import multer from "multer";
import multerS3 from "multer-s3";
import path from "path";
import { logger, logError } from "./logger.js";

// Constants
const MAX_FILE_SIZE = 300 * 1024; // 300kb (increase if needed)
const ALLOWED_FILE_TYPES = /jpeg|jpg|png|pdf|doc|docx/; // extended for KYC

// File type check
function checkFileType(file) {
  const extname = ALLOWED_FILE_TYPES.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimetype = ALLOWED_FILE_TYPES.test(file.mimetype);
  return extname && mimetype;
}

// Error handling middleware to catch multer errors
export const handleError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // Multer specific errors
    return res.status(400).json({ message: err.message });
  } else if (err) {
    // Custom errors (like file type mismatch)
    return res.status(400).json({ message: err.message });
  }
  next();
};

// ✅ Create S3 upload middleware dynamically

export const createUploadMiddleware = ({
  accessKeyId,
  secretAccessKey,
  region,
  bucketName,
  type = "single", // 'single', 'array', or 'fields'
  fieldName = "",
  maxCount = 5,
  fieldsConfig = [], // 👈 NEW
}) => {
  // if (
  //   !accessKeyId ||
  //   !secretAccessKey ||
  //   !region ||
  //   !bucketName ||
  //   !fieldName
  // ) {
  //   throw new Error("Missing required S3 config or fieldName");
  // }
  if (!accessKeyId || !secretAccessKey || !region || !bucketName) {
    throw new Error("Missing required S3 configuration.");
  }

  if (type === "single" || type === "array") {
    if (!fieldName) {
      throw new Error("fieldName is required for 'single' or 'array' type.");
    }
  }

  if (type === "fields") {
    if (!Array.isArray(fieldsConfig) || fieldsConfig.length === 0) {
      throw new Error(
        "fieldsConfig is required and must be a non-empty array for 'fields' type."
      );
    }
  }

  const s3 = new S3Client({
    credentials: { accessKeyId, secretAccessKey },
    region,
  });

  const storage = multerS3({
    s3,
    bucket: bucketName,
    contentDisposition: "inline", // 👈 makes browser open instead of download
    metadata: (req, file, cb) => {
      cb(null, { fieldName: file.fieldname });
    },
    key: (req, file, cb) => {
      const uniqueKey = `public/uploads/${Date.now()}_${file.originalname}`;
      cb(null, uniqueKey);
    },
  });

  const multerUploader = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
      if (!checkFileType(file)) {
        return cb(new Error("Invalid file type."));
      }
      cb(null, true);
    },
  });

  let uploadFn;
  if (type === "array") {
    uploadFn = multerUploader.array(fieldName, maxCount);
  } else if (type === "fields") {
    if (!Array.isArray(fieldsConfig)) {
      throw new Error("For 'fields' type, fieldsConfig array is required");
    }
    uploadFn = multerUploader.fields(fieldsConfig);
  } else {
    uploadFn = multerUploader.single(fieldName);
  }

  return (req, res, next) => {
    uploadFn(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File size exceeds limit." });
        }
        return res.status(400).json({ message: err.message });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }

      const hasFiles =
        type === "fields"
          ? req.files && Object.keys(req.files).length > 0
          : type === "array"
          ? req.files && req.files.length > 0
          : req.file;

      if (!hasFiles) {
        return res.status(400).json({ message: "No file uploaded." });
      }

      next();
    });
  };
};

// ✅ Signed URL Generator (independent)
export const generateSignedUrl = async ({
  accessKeyId,
  secretAccessKey,
  region,
  bucketName,
  fileKey,
}) => {
  const s3 = new S3Client({
    credentials: { accessKeyId, secretAccessKey },
    region,
  });

  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      ResponseContentDisposition: "inline", // 👈 important
    });

    const url = await getSignedUrl(s3, command, { expiresIn: 15 * 60 }); // 15 mins
    logger.info("Generated URL is ", { url });
    return url;
  } catch (error) {
    logError("Error generating signed URL:", {
      error: error.message,
      functionName: "generateSignedUrl",
    });
  }
};
