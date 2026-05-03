import { Router, type IRouter } from "express";
import { z } from "zod";
import { timingSafeEqual } from "node:crypto";

const router: IRouter = Router();

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
  throw new Error(
    "ADMIN_USERNAME and ADMIN_PASSWORD env vars are required. " +
      "Set them in .env (see .env.example).",
  );
}

const expectedUsername = ADMIN_USERNAME.toLowerCase();
const expectedPasswordBuf = Buffer.from(ADMIN_PASSWORD, "utf8");

const LoginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

function passwordMatchesConstantTime(input: string): boolean {
  const inputBuf = Buffer.from(input, "utf8");
  // timingSafeEqual requires equal-length buffers. Always compare against a
  // same-length scratch buffer to keep timing constant when lengths differ.
  if (inputBuf.length !== expectedPasswordBuf.length) {
    timingSafeEqual(
      Buffer.alloc(expectedPasswordBuf.length),
      expectedPasswordBuf,
    );
    return false;
  }
  return timingSafeEqual(inputBuf, expectedPasswordBuf);
}

router.post("/auth/login", (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid request" });
    return;
  }
  const { username, password } = parsed.data;
  const userOk = username.toLowerCase() === expectedUsername;
  const passOk = passwordMatchesConstantTime(password);
  if (userOk && passOk) {
    res.json({ ok: true, username });
    return;
  }
  res.status(401).json({ message: "Invalid credentials" });
});

export default router;
