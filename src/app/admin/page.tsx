import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-50" />}>
      <Guarded />
    </Suspense>
  );
}

/** Second check behind the proxy: the page itself refuses to render without a valid session. */
async function Guarded() {
  await io(); // session expiry reads the clock: render per request, not in the static shell
  const jar = await cookies();
  const ok = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!ok) redirect("/admin/login");
  // Remember whether the admin left the sidebar collapsed.
  return <AdminDashboard defaultSidebarOpen={jar.get("sidebar_state")?.value !== "false"} />;
}
