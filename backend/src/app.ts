import "./config.js";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { apiRouter, paymentWebhook } from "./routes.js";

const app = express();
const frontendOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:3000")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || frontendOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type"],
}));

app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), paymentWebhook);
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRouter);
app.get("/", (_req, res) => res.json({
  name: "Jal Access API",
  status: "ok",
  health: "/api/health",
  apiBase: "/api",
}));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use((_req, res) => res.status(404).json({ error: "Route not found." }));

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof Error && error.message === "Origin is not allowed by CORS.") {
    res.status(403).json({ error: "Origin is not allowed." });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "Invalid JSON." });
    return;
  }
  console.error("Unhandled API request error.", error);
  res.status(500).json({ error: "Internal server error." });
};
app.use(errorHandler);

export default app;
