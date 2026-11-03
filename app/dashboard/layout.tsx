import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { connection } from "next/server";

async function PrivateWorkspace({ children }: { children: ReactNode }) {
  await connection();
  const { data: session } = await getAuth().getSession();
  if (!session?.user) redirect("/auth/sign-in");
  return children;
}
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main style={{padding:40}}>Loading your private workspace…</main>}><PrivateWorkspace>{children}</PrivateWorkspace></Suspense>;
}
