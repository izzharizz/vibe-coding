import { Suspense } from "react";
import { notFound } from "next/navigation";
import AuthForm from "../auth-form";
import "../auth.css";

async function AuthContent({ params }: { params: Promise<{ path: string }> }) {
  const { path } = await params;
  if (!["sign-in","sign-up","forgot-password","reset-password","verify-email"].includes(path)) notFound();
  return <AuthForm path={path}/>;
}
export default function AuthPage(props: { params: Promise<{ path: string }> }) {
  return <Suspense fallback={<main className="auth-shell">Loading your account…</main>}><AuthContent {...props}/></Suspense>;
}
