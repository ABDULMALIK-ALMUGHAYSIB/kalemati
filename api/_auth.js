// Shared gate for the AI endpoints.
//
// These routes spend money on every call. Without a check, anyone who finds the
// deployed URL can drive the OpenAI bill. Callers must present the Supabase
// access token the app already holds after signing in.

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

let cachedClient = null;

function getClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  return cachedClient;
}

function readBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || "";
  const match = /^Bearer\s+(.+)$/i.exec(String(header).trim());
  return match ? match[1] : "";
}

/**
 * Resolves the signed-in user, or writes an error response and returns null.
 */
export async function requireUser(req, res) {
  const client = getClient();

  if (!client) {
    res.status(500).json({ error: "Auth is not configured on the server." });
    return null;
  }

  const token = readBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Please sign in again." });
    return null;
  }

  const { data, error } = await client.auth.getUser(token);

  if (error || !data?.user) {
    res.status(401).json({ error: "Your session expired. Please sign in again." });
    return null;
  }

  return data.user;
}

// Per-user call budget. Serverless instances are short-lived so this is a
// coarse brake on runaway loops, not a hard quota.
const WINDOW_MS = 60 * 1000;
const MAX_CALLS_PER_WINDOW = 12;
const callLog = new Map();

export function withinRateLimit(userId) {
  const now = Date.now();
  const recent = (callLog.get(userId) || []).filter((time) => now - time < WINDOW_MS);

  if (recent.length >= MAX_CALLS_PER_WINDOW) {
    callLog.set(userId, recent);
    return false;
  }

  recent.push(now);
  callLog.set(userId, recent);

  if (callLog.size > 200) {
    for (const [key, times] of callLog) {
      if (!times.some((time) => now - time < WINDOW_MS)) callLog.delete(key);
    }
  }

  return true;
}

export async function guard(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;

  if (!withinRateLimit(user.id)) {
    res.status(429).json({ error: "Too many requests. Wait a moment and try again." });
    return null;
  }

  return user;
}
