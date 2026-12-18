"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Chrome, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getGoogleSigninUrl, login, register, setAccessToken } from "@/lib/api-client";

function SignInForm() {
  const REMEMBERED_EMAIL_KEY = "content_forger_remembered_email";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (rememberedEmail) {
      setEmail(rememberedEmail);
    }

    const token = searchParams.get("token");
    const oauthError = searchParams.get("oauth_error");
    if (token) {
      setAccessToken(token);
      router.replace("/dashboard");
    } else if (oauthError) {
      setError(oauthError);
    }
  }, [router, searchParams]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const response = mode === "login"
        ? await login(email, password)
        : await register(email, password, displayName);
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
      setAccessToken(response.token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    try {
      window.location.href = await getGoogleSigninUrl();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in is unavailable");
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#eef2ff,_transparent_38%),_#fafafa] px-6 py-12">
      <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden lg:block">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-sm font-medium text-indigo-700 shadow-sm">
            <Sparkles className="h-4 w-4" /> ContentForge
          </div>
          <h1 className="max-w-xl text-5xl font-bold tracking-tight text-slate-900">
            Turn one idea into a whole content engine.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-600">
            Your workspace for sharper stories, faster deliverables, and a growing library of everything you create.
          </p>
        </section>

        <section className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
          <div className="mb-8 lg:hidden">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">ContentForge</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Your content workspace awaits.</h1>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-2 text-sm text-slate-500">{mode === "login" ? "Pick up where your ideas left off." : "Save every transformation to your private workspace."}</p>

          <Button type="button" variant="outline" className="mt-6 w-full gap-2 py-2.5" onClick={handleGoogle}>
            <Chrome className="h-4 w-4" /> Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" /> OR <span className="h-px flex-1 bg-slate-200" /></div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <label className="block text-sm font-medium text-slate-700">Your name
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="Alex Morgan" />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">Email
              <input required autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="you@example.com" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Password
              <input required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="At least 8 characters" />
            </label>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full gap-2 py-2.5">{busy ? "Working..." : mode === "login" ? "Sign in" : "Create account"}<ArrowRight className="h-4 w-4" /></Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {mode === "login" ? "New to ContentForge?" : "Already have an account?"}{" "}
            <button className="font-semibold text-indigo-600 hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}>
              {mode === "login" ? "Create one" : "Sign in"}
            </button>
          </p>
          <Link href="/" className="mt-5 block text-center text-xs text-slate-400 hover:text-slate-600">Back to home</Link>
        </section>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center text-slate-500">Loading sign in…</main>}>
      <SignInForm />
    </Suspense>
  );
}
