"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_S, createSession, safeEqual } from "@/lib/session";

export type LoginState = { error?: string; id?: string; at?: number } | null;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const id = String(form.get("id") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const expectedId = process.env.ADMIN_ID;
  const expectedPw = process.env.ADMIN_PASSWORD;

  if (!expectedId || !expectedPw || (process.env.ADMIN_SESSION_SECRET ?? "").length < 32)
    return { error: "Admin sign-in is not configured on the server (set ADMIN_ID, ADMIN_PASSWORD and ADMIN_SESSION_SECRET).", id, at: Date.now() };
  if (!id || !password) return { error: "Enter your login ID and password.", id, at: Date.now() };

  const [idOk, pwOk] = await Promise.all([safeEqual(id, expectedId), safeEqual(password, expectedPw)]);
  if (!idOk || !pwOk) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return { error: "Incorrect login ID or password.", id, at: Date.now() };
  }

  (await cookies()).set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_S,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}
