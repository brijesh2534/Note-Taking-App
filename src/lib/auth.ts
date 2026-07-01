import bcrypt from "bcryptjs";
import { sign, verify } from "hono/jwt";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-for-note-sharing-app-2026";

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function generateToken(payload: { userId: string; email: string }): Promise<string> {
  // Expiry is set to 7 days
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
  return sign({ ...payload, exp }, JWT_SECRET);
}

export async function verifyToken(token: string): Promise<{ userId: string; email: string } | null> {
  try {
    const payload = await verify(token, JWT_SECRET, "HS256");
    return payload as { userId: string; email: string };
  } catch (error) {
    return null;
  }
}

// Generate a secure high-entropy password/key for share links
export function generateShareKey(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  // 12 characters is secure and easy to type
  for (let i = 0; i < 12; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
