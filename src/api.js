import { supabase } from "./supabaseClient";

/**
 * Calls one of the AI endpoints with the current Supabase access token, which
 * the server checks before spending anything on OpenAI.
 */
export async function callApi(path, body) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;

  if (!token) {
    throw new Error("Your session expired. Please sign in again.");
  }

  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(body)
  });

  const payload = await response.json().catch(() => ({
    error: "The server did not return JSON. Check the deployment API route."
  }));

  if (!response.ok) {
    throw new Error(payload.error || "The request failed. Please try again.");
  }

  return payload;
}
