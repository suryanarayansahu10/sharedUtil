import winston from "winston";
import { transports, createLogger, format } from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import path from "path";

// Create a timestamp format for logs
// const timestampFormat = () => {
//   const now = new Date();
//   return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
//     2,
//     "0"
//   )}-${String(now.getDate()).padStart(2, "0")} ${String(
//     now.getHours()
//   ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(
//     now.getSeconds()
//   ).padStart(2, "0")}`;
// };

const timestampFormat = () => {
  const date = new Date()
    .toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour12: false,
    })
    .replace(",", "");

  return `${date} IST`;
};

// Logger configuration
export const logger = createLogger({
  level: "debug", // Default log level
  format: format.combine(
    format.timestamp({ format: timestampFormat }), // Add timestamp to logs
    format.errors({ stack: true }), // Ensure stack trace is included for errors
    format.json() // Use JSON format to support structured logs
    // format.printf(({ timestamp, level, message, stack }) => {
    //   return `[${timestamp}] [${level.toUpperCase()}]: ${message}${
    //     stack ? `Stack: ${stack}` : ""
    //   }`; // Include stack trace if available
    // })
  ),
  transports: [
    // File transport: Logs will be saved in daily rotating files
    new DailyRotateFile({
      filename: "logs/%DATE%-log.log",
      datePattern: "YYYY-MM-DD",
      maxFiles: "2d", // Retain logs for 48 hours (2 days)
      zippedArchive: true,
      debug: true, // Optionally compress old log files
    }),
  ],
});

// Helper to log selectively to the Console
export function logToConsole(level, message, logData = null) {
  if ((process.env.NODE_ENV || "").trim() === "development") {
    const logDataFormatted = logData
      ? `\nDetails: ${JSON.stringify(logData, null, 2)}`
      : "";
    console.log(`[${level.toUpperCase()}]: ${message}${logDataFormatted}`);
  }
}

// Helper to log errors with a stack trace
export function logError(error, metadata = {}) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  // Merge the stack trace with additional metadata, if available
  const logData = { ...metadata, ...(errorStack ? { stack: errorStack } : {}) };

  // Log the error with metadata using Winston
  logger.error(errorMessage, logData);

  // Optionally log to the console for debugging
  logToConsole("error", errorMessage, logData);
}
