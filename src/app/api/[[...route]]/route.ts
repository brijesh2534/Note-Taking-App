import { Hono } from "hono";
import { handle } from "hono/vercel";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  generateShareKey,
} from "@/lib/auth";

// In-memory rate limiting map for brute-force password-sharing links
// Key: "token:ip" -> { attempts: number, lockUntil: number }
const bruteForceMap = new Map<string, { attempts: number; lockUntil: number }>();

const app = new Hono().basePath("/api");

// Helper to check authentication
async function getAuthUser(c: any) {
  let token = getCookie(c, "auth_token");
  if (!token) {
    const authHeader = c.req.header("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) return null;
  return verifyToken(token);
}

// Check expiration of a note helper
function isNoteExpired(note: { expiryDate: Date | null }) {
  if (!note.expiryDate) return false;
  return new Date(note.expiryDate).getTime() < Date.now();
}

// ----------------- AUTH ROUTES -----------------

app.post("/auth/register", async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    if (password.length < 6) {
      return c.json({ error: "Password must be at least 6 characters long" }, 400);
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return c.json({ error: "User already exists" }, 400);
    }

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    const token = await generateToken({ userId: user.id, email: user.email });

    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return c.json({
      success: true,
      user: { id: user.id, email: user.email },
    });
  } catch (error: any) {
    return c.json({ error: error.message || "Registration failed" }, 500);
  }
});

app.post("/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    const token = await generateToken({ userId: user.id, email: user.email });

    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return c.json({
      success: true,
      user: { id: user.id, email: user.email },
    });
  } catch (error: any) {
    return c.json({ error: error.message || "Login failed" }, 500);
  }
});

app.post("/auth/logout", async (c) => {
  deleteCookie(c, "auth_token", { path: "/" });
  return c.json({ success: true });
});

app.get("/auth/me", async (c) => {
  const userPayload = await getAuthUser(c);
  if (!userPayload) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  return c.json({ user: userPayload });
});

// ----------------- NOTES MANAGEMENT ROUTES -----------------

app.post("/notes", async (c) => {
  const userPayload = await getAuthUser(c);
  if (!userPayload) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const { title, content, expiryDate, shareType, accessType, password } = await c.req.json();

    if (!title || !content || !shareType || !accessType) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    if (!["one-time", "time-based"].includes(shareType)) {
      return c.json({ error: "Invalid share type" }, 400);
    }

    if (!["public", "password"].includes(accessType)) {
      return c.json({ error: "Invalid access type" }, 400);
    }

    let passwordHash = null;
    let rawPassword = null;

    if (accessType === "password") {
      // If user provided a password, use it. Otherwise, generate a secure dynamic password/key
      rawPassword = password && password.trim() ? password.trim() : generateShareKey();
      passwordHash = await hashPassword(rawPassword);
    }

    const shareToken = crypto.randomUUID();

    const note = await prisma.note.create({
      data: {
        title,
        content,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        shareType,
        accessType,
        passwordHash,
        rawPassword,
        shareToken,
        ownerId: userPayload.userId,
      },
    });

    return c.json({ success: true, note });
  } catch (error: any) {
    return c.json({ error: error.message || "Failed to create note" }, 500);
  }
});

app.get("/notes", async (c) => {
  const userPayload = await getAuthUser(c);
  if (!userPayload) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const notes = await prisma.note.findMany({
      where: { ownerId: userPayload.userId },
      orderBy: { createdAt: "desc" },
    });
    return c.json({ success: true, notes });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

app.get("/notes/:id", async (c) => {
  const userPayload = await getAuthUser(c);
  if (!userPayload) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  try {
    const note = await prisma.note.findFirst({
      where: { id, ownerId: userPayload.userId },
    });

    if (!note) {
      return c.json({ error: "Note not found" }, 404);
    }

    return c.json({ success: true, note });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Force Invalidate / Revoke Share Link
app.post("/notes/:id/revoke", async (c) => {
  const userPayload = await getAuthUser(c);
  if (!userPayload) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  try {
    const note = await prisma.note.findFirst({
      where: { id, ownerId: userPayload.userId },
    });

    if (!note) {
      return c.json({ error: "Note not found" }, 404);
    }

    const updatedNote = await prisma.note.update({
      where: { id },
      data: { isRevoked: true },
    });

    return c.json({ success: true, note: updatedNote });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// ----------------- PUBLIC SHARE ROUTES -----------------

// Fetch share metadata (checks validity, doesn't return content if password protected)
app.get("/share/:token", async (c) => {
  const token = c.req.param("token");

  try {
    const note = await prisma.note.findUnique({
      where: { shareToken: token },
    });

    if (!note) {
      return c.json({ error: "Share link not found", code: "NOT_FOUND" }, 404);
    }

    if (note.isRevoked) {
      return c.json({ error: "This share link has been revoked", code: "REVOKED" }, 410);
    }

    if (isNoteExpired(note)) {
      return c.json({ error: "This share link has expired", code: "EXPIRED" }, 410);
    }

    if (note.shareType === "one-time" && note.viewCount > 0) {
      return c.json({ error: "This one-time link has already been used", code: "USED" }, 410);
    }

    // Return metadata only
    return c.json({
      success: true,
      note: {
        title: note.title,
        shareType: note.shareType,
        accessType: note.accessType,
        expiryDate: note.expiryDate,
        createdAt: note.createdAt,
      },
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Access/View Public Link (Increments View Count Atomically)
app.get("/share/:token/view", async (c) => {
  const token = c.req.param("token");

  try {
    const note = await prisma.note.findUnique({
      where: { shareToken: token },
    });

    if (!note) {
      return c.json({ error: "Note not found", code: "NOT_FOUND" }, 404);
    }

    if (note.isRevoked) {
      return c.json({ error: "Link revoked", code: "REVOKED" }, 410);
    }

    if (isNoteExpired(note)) {
      return c.json({ error: "Link expired", code: "EXPIRED" }, 410);
    }

    if (note.accessType !== "public") {
      return c.json({ error: "This link is password-protected", code: "PASSWORD_REQUIRED" }, 403);
    }

    // Handle One-Time Access with Atomic check-and-update to prevent race conditions!
    if (note.shareType === "one-time") {
      // atomically set viewCount = 1 ONLY if viewCount is currently 0.
      // This guarantees that only one request can ever set it and get the content.
      const updateResult = await prisma.note.updateMany({
        where: {
          shareToken: token,
          shareType: "one-time",
          viewCount: 0,
          isRevoked: false,
          OR: [
            { expiryDate: null },
            { expiryDate: { gt: new Date() } }
          ]
        },
        data: {
          viewCount: 1,
        },
      });

      if (updateResult.count === 0) {
        return c.json({ error: "This one-time link has already been used", code: "USED" }, 410);
      }

      // Read note again to return the content
      const freshNote = await prisma.note.findUnique({
        where: { shareToken: token },
      });

      return c.json({ success: true, content: freshNote?.content });
    }

    // Handle Time-Based Access (Atomically increment view count)
    const updatedNote = await prisma.note.update({
      where: { shareToken: token },
      data: {
        viewCount: { increment: 1 },
      },
    });

    return c.json({ success: true, content: updatedNote.content });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Unlock Password Protected Link (Checks password and increments view count atomically)
app.post("/share/:token/unlock", async (c) => {
  const token = c.req.param("token");
  const { password } = await c.req.json();
  const clientIp = c.req.header("x-forwarded-for") || "unknown-ip";
  const rateLimitKey = `${token}:${clientIp}`;

  try {
    // 1. Check brute-force lockout
    const rateLimit = bruteForceMap.get(rateLimitKey);
    if (rateLimit && rateLimit.lockUntil > Date.now()) {
      const waitMinutes = Math.ceil((rateLimit.lockUntil - Date.now()) / (1000 * 60));
      return c.json(
        {
          error: `Too many wrong attempts. Locked out. Try again in ${waitMinutes} minute(s).`,
          code: "LOCKED_OUT",
        },
        429
      );
    }

    const note = await prisma.note.findUnique({
      where: { shareToken: token },
    });

    if (!note) {
      return c.json({ error: "Note not found", code: "NOT_FOUND" }, 404);
    }

    if (note.isRevoked) {
      return c.json({ error: "Link revoked", code: "REVOKED" }, 410);
    }

    if (isNoteExpired(note)) {
      return c.json({ error: "Link expired", code: "EXPIRED" }, 410);
    }

    if (note.shareType === "one-time" && note.viewCount > 0) {
      return c.json({ error: "This one-time link has already been used", code: "USED" }, 410);
    }

    if (note.accessType !== "password" || !note.passwordHash) {
      return c.json({ error: "This note is not password protected", code: "NOT_PASSWORD_PROTECTED" }, 400);
    }

    // 2. Validate password
    const isCorrect = await comparePassword(password || "", note.passwordHash);

    if (!isCorrect) {
      // Record wrong attempt
      const attempts = (rateLimit?.attempts || 0) + 1;
      let lockUntil = 0;
      if (attempts >= 5) {
        lockUntil = Date.now() + 15 * 60 * 1000; // 15 min lock
      }
      bruteForceMap.set(rateLimitKey, { attempts, lockUntil });

      return c.json(
        {
          error: "Incorrect password",
          code: "INCORRECT_PASSWORD",
          attemptsRemaining: Math.max(0, 5 - attempts),
        },
        401
      );
    }

    // Reset rate-limiting count on successful unlock
    bruteForceMap.delete(rateLimitKey);

    // 3. Increment view count atomically & unlock
    if (note.shareType === "one-time") {
      // atomically set viewCount = 1 ONLY if viewCount is currently 0.
      const updateResult = await prisma.note.updateMany({
        where: {
          shareToken: token,
          shareType: "one-time",
          viewCount: 0,
          isRevoked: false,
          OR: [
            { expiryDate: null },
            { expiryDate: { gt: new Date() } }
          ]
        },
        data: {
          viewCount: 1,
        },
      });

      if (updateResult.count === 0) {
        return c.json({ error: "This one-time link has already been used", code: "USED" }, 410);
      }

      // Read note again to get the content
      const freshNote = await prisma.note.findUnique({
        where: { shareToken: token },
      });

      return c.json({ success: true, content: freshNote?.content });
    }

    // Time-based access view count increment
    const updatedNote = await prisma.note.update({
      where: { shareToken: token },
      data: {
        viewCount: { increment: 1 },
      },
    });

    return c.json({ success: true, content: updatedNote.content });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);
