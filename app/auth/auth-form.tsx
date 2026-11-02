"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";

export default function AuthForm({ path }: { path: string }) {
  const search = useSearchParams();
  const [name,setName] = useState("");
  const [email,setEmail] = useState(search.get("email") || "");
  const [password,setPassword] = useState("");
  const [otp,setOtp] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const titles: Record<string,string> = { "sign-in":"Welcome back.", "sign-up":"Your money, clearer.", "forgot-password":"Reset your password.", "reset-password":"Choose a new password.", "verify-email":"Verify your email." };
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (path === "forgot-password") {
        const result = await authClient.emailOtp.requestPasswordReset({ email });
        if (result.error) throw new Error(result.error.message || "Could not send a reset code.");
        window.location.assign(`/auth/reset-password?email=${encodeURIComponent(email)}`); return;
      }
      if (path === "reset-password") {
        const result = await authClient.emailOtp.resetPassword({ email, otp, password });
        if (result.error) throw new Error(result.error.message || "Could not reset your password.");
        setMessage("Password updated. You can now sign in."); return;
      }
      if (path === "verify-email") {
        const result = await authClient.emailOtp.verifyEmail({ email, otp });
        if (result.error) throw new Error(result.error.message || "Could not verify your email.");
        window.location.assign("/dashboard"); return;
      }
      const result = path === "sign-up" ? await authClient.signUp.email({ name,email,password }) : await authClient.signIn.email({ email,password });
      if (result.error) throw new Error(result.error.message || "Could not sign in.");
      const session = await authClient.getSession();
      if (!session.data?.user) { window.location.assign(`/auth/verify-email?email=${encodeURIComponent(email)}`); return; }
      window.location.assign("/dashboard");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Request failed. Try again."); }
    finally { setBusy(false); }
  }
  async function resend() {
    setBusy(true); setError("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) throw new Error(result.error.message || "Could not send a code.");
      setMessage("Check your inbox for the verification code.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send a code."); }
    finally { setBusy(false); }
  }
  return <main className="auth-shell"><div className="auth-card"><Link className="auth-brand" href="/">clarity.</Link><p className="auth-eyebrow">YOUR PERSONAL SPACE</p><h1>{titles[path]}</h1><p>One private place for your expenses, documents and repayment plans.</p><form onSubmit={submit}>
    {path === "sign-up" && <label>Name<input required maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>}
    <label>Email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    {["verify-email","reset-password"].includes(path) && <label>Email code<input required inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e=>setOtp(e.target.value)}/></label>}
    {["sign-in","sign-up","reset-password"].includes(path) && <label>Password<input type="password" required minLength={8} maxLength={128} autoComplete={path === "sign-in" ? "current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    {error && <p className="auth-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <button disabled={busy} type="submit">{busy ? "Please wait…" : path === "sign-in" ? "Sign in" : path === "sign-up" ? "Create account" : path === "forgot-password" ? "Send reset code" : path === "verify-email" ? "Verify email" : "Save password"}</button>
  </form>{path === "sign-in" ? <div className="auth-links"><Link href="/auth/sign-up">Create an account</Link><Link href="/auth/forgot-password">Forgot password?</Link></div> : <div className="auth-links"><Link href="/auth/sign-in">Back to sign in</Link>{path === "verify-email" && <button disabled={busy || !email} onClick={resend}>Resend code</button>}</div>}</div><p className="auth-footer">Small habits. A clearer picture.</p></main>;
}
