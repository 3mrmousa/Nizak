import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { apiRouter } from "./modules/index.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { connectRedis } from "./config/redis.config.js";

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = [process.env.CLIENT_URL, process.env.ADMIN_URL];

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use(cookieParser());

app.use("/api", apiRouter);

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", message: "Server is running smoothly" });
});

app.use(errorHandler);

export default app;

if (process.env.NODE_ENV !== "test") {
  await connectRedis();
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}
