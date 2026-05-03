import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { ZodError } from "zod";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(
  cors({
    origin(origin, cb) {
      // Same-origin / curl / mobile-app requests have no Origin header.
      if (!origin) return cb(null, true);
      if (allowedOrigins.length === 0) {
        // Dev fallback when ALLOWED_ORIGINS is unset: reflect requesting origin
        // but never wildcard cookies. Production must set ALLOWED_ORIGINS.
        if (process.env.NODE_ENV === "production") {
          return cb(new Error("CORS: ALLOWED_ORIGINS must be set in production"));
        }
        return cb(null, true);
      }
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

app.use(
  (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof ZodError) {
      res.status(400).json({
        message: "Validation error",
        issues: err.issues,
      });
      return;
    }
    req.log?.error({ err }, "Unhandled error");
    res.status(500).json({ message: "Internal server error" });
  },
);

export default app;
