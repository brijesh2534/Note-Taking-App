"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Key, Lock, EyeOff, Clock, ShieldCheck, ArrowRight } from "lucide-react";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push("/notes/new");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
      {/* Background Gradients */}
      <div className="absolute inset-0 -z-10 flex items-center justify-center">
        <div className="h-[400px] w-[600px] rounded-full bg-indigo-500/10 blur-[120px]"></div>
        <div className="absolute h-[300px] w-[500px] rounded-full bg-violet-600/10 blur-[100px] translate-x-12 translate-y-12"></div>
      </div>

      <div className="max-w-4xl">
        {/* Badge */}
        <div className="mx-auto mb-6 flex max-w-fit items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1 text-sm font-medium text-indigo-300 backdrop-blur-md">
          <ShieldCheck className="h-4 w-4" />
          <span>Now with Zero-Knowledge Password Protection</span>
        </div>

        {/* Hero Headline */}
        <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
          Share Sensitive Notes <br />
          <span className="bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text">
            Securely & Temporarily
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400 leading-relaxed">
          Create password-protected notes, generate secure links, and let them auto-expire after a single view or a set duration. Protect your secrets from persisting on the web.
        </p>

        {/* Call to Actions */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:scale-[1.02] transition duration-200"
          >
            Get Started Free
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-3.5 text-base font-bold text-zinc-300 hover:bg-zinc-850 hover:text-white transition duration-200"
          >
            Sign In
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="mt-24 grid gap-6 sm:grid-cols-3">
          {/* Card 1 */}
          <div className="flex flex-col items-center rounded-2xl border border-zinc-800/80 bg-zinc-900/25 p-6 backdrop-blur-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <EyeOff className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-zinc-200">One-Time Links</h3>
            <p className="mt-2 text-sm text-zinc-400">
              Link automatically self-destructs and becomes completely invalid after the first view.
            </p>
          </div>

          {/* Card 2 */}
          <div className="flex flex-col items-center rounded-2xl border border-zinc-800/80 bg-zinc-900/25 p-6 backdrop-blur-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-zinc-200">Time-Based Expiry</h3>
            <p className="mt-2 text-sm text-zinc-400">
              Configure a specific date and time after which the link expires automatically.
            </p>
          </div>

          {/* Card 3 */}
          <div className="flex flex-col items-center rounded-2xl border border-zinc-800/80 bg-zinc-900/25 p-6 backdrop-blur-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-zinc-200">Password Lock</h3>
            <p className="mt-2 text-sm text-zinc-400">
              Generate dynamic keys or set a custom password to encrypt/restrict access to your notes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
