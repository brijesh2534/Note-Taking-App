"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  FileText,
  Lock,
  Eye,
  Key,
  Copy,
  Check,
  AlertTriangle,
  Clock,
  Trash2,
  LockKeyhole,
  CheckCircle,
} from "lucide-react";

export default function ShareAccessPage() {
  const { token } = useParams();

  // Page States
  const [loading, setLoading] = useState(true);
  const [metadata, setMetadata] = useState<any>(null);
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");

  // Unlock States
  const [password, setPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);

  // Copy States
  const [copied, setCopied] = useState(false);

  // Fetch initial metadata to check validity and access type
  const fetchMetadata = useCallback(async () => {
    try {
      const res = await fetch(`/api/share/${token}`);
      const data = await res.json();

      if (res.ok && data.success) {
        setMetadata(data.note);
        
        // If it's a public note, immediately fetch its content
        if (data.note.accessType === "public") {
          fetchPublicContent();
        } else {
          setLoading(false);
        }
      } else {
        setError(data.error || "Link is invalid or has expired.");
        setErrorCode(data.code || "UNKNOWN");
        setLoading(false);
      }
    } catch (err) {
      setError("An error occurred. Please refresh.");
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchMetadata();
    }
  }, [token, fetchMetadata]);

  // Fetch Public Note Content (atomically increments view count)
  const fetchPublicContent = async () => {
    try {
      const res = await fetch(`/api/share/${token}/view`);
      const data = await res.json();

      if (res.ok && data.success) {
        setContent(data.content);
      } else {
        setError(data.error || "Failed to load note content.");
        setErrorCode(data.code || "UNKNOWN");
      }
    } catch (err) {
      setError("Failed to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  // Submit Password Unlock (atomically increments view count if correct)
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError("");
    setUnlocking(true);

    try {
      const res = await fetch(`/api/share/${token}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setContent(data.content);
      } else {
        setUnlockError(data.error || "Incorrect password.");
        if (data.attemptsRemaining !== undefined) {
          setAttemptsRemaining(data.attemptsRemaining);
        }
        if (data.code === "LOCKED_OUT") {
          setErrorCode("LOCKED_OUT");
        }
      }
    } catch (err) {
      setUnlockError("Failed to verify password. Try again.");
    } finally {
      setUnlocking(false);
    }
  };

  const copyToClipboard = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  // Loading indicator
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  // Handle Error/Expired States
  if (error && !content) {
    let title = "Link Unavailable";
    let message = error;
    let Icon = AlertTriangle;
    let colorClass = "text-yellow-500 bg-yellow-500/10 border-yellow-500/25";

    if (errorCode === "NOT_FOUND") {
      title = "Link Not Found";
      message = "This link does not exist. Please check the spelling or contact the owner.";
      Icon = AlertTriangle;
    } else if (errorCode === "REVOKED") {
      title = "Access Revoked";
      message = "This link was explicitly revoked/canceled by the note owner.";
      Icon = Trash2;
      colorClass = "text-red-400 bg-red-500/10 border-red-500/20";
    } else if (errorCode === "EXPIRED") {
      title = "Link Expired";
      message = "This link has reached its configured expiration date/time and was deleted.";
      Icon = Clock;
      colorClass = "text-amber-400 bg-amber-500/10 border-amber-500/20";
    } else if (errorCode === "USED") {
      title = "One-Time Link Used";
      message = "This is a one-time secure link. It has already been successfully viewed and destroyed.";
      Icon = Trash2;
      colorClass = "text-zinc-400 bg-zinc-900/50 border-zinc-800";
    } else if (errorCode === "LOCKED_OUT") {
      title = "Brute Force Blocked";
      Icon = LockKeyhole;
      colorClass = "text-red-500 bg-red-500/10 border-red-500/20";
    }

    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-20 text-center">
        <div className={`rounded-2xl border p-8 shadow-xl backdrop-blur-sm ${colorClass}`}>
          <Icon className="mx-auto h-12 w-12 shrink-0 mb-4" />
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="mt-3 text-sm text-zinc-300 leading-relaxed">{message}</p>
        </div>
      </div>
    );
  }

  // Handle Password Unlock Screen (Metadata exists, but no content yet)
  if (metadata && metadata.accessType === "password" && content === null) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-20">
        <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 shadow-xl backdrop-blur-sm relative">
          <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-indigo-500/5 to-violet-600/5 rounded-2xl blur-xl"></div>
          
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-400 mb-4">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold text-white">Password Protected</h2>
            <p className="mt-2 text-xs text-zinc-400">
              Note Title: <span className="text-zinc-300 font-semibold">{metadata.title}</span>
            </p>
          </div>

          {unlockError && (
            <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-200">
              <p className="font-semibold">{unlockError}</p>
              {attemptsRemaining !== null && (
                <p className="mt-1 text-red-400">
                  {attemptsRemaining} of 5 attempts remaining before lockout.
                </p>
              )}
            </div>
          )}

          <form className="mt-6 space-y-4" onSubmit={handleUnlock}>
            <div>
              <label className="block text-sm font-medium text-zinc-300">
                Enter Access Key
              </label>
              <input
                type="password"
                required
                placeholder="Paste the 12-char key or password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-zinc-850 bg-zinc-950/60 py-3 px-4 text-sm text-white placeholder-zinc-650 focus:border-indigo-500 focus:outline-none transition duration-200"
              />
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="flex w-full justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3 px-4 text-sm font-semibold text-white shadow-md hover:from-indigo-650 hover:to-violet-700 disabled:opacity-50 transition duration-200"
            >
              {unlocking ? "Verifying..." : "Unlock Note"}
            </button>
          </form>

          {metadata.shareType === "one-time" && (
            <p className="mt-6 text-center text-xs text-zinc-500">
              ⚠️ Warning: This is a one-time link. Correct credentials will consume the link.
            </p>
          )}
        </div>
      </div>
    );
  }

  // Handle Note Content Display Screen (Content has been fetched/unlocked successfully)
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-20 justify-center">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 shadow-xl backdrop-blur-sm relative">
        <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-green-500/5 to-indigo-600/5 rounded-2xl blur-xl"></div>
        
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              {metadata?.shareType === "one-time" ? "One-Time Access Link" : "Time-Based Sharing Link"}
            </span>
            <h2 className="text-2xl font-bold text-white mt-1">{metadata?.title}</h2>
          </div>
          <button
            onClick={copyToClipboard}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-white hover:bg-zinc-850 transition duration-200"
            title="Copy note content"
          >
            {copied ? <Check className="h-5 w-5 text-green-400" /> : <Copy className="h-5 w-5" />}
          </button>
        </div>

        {metadata?.shareType === "one-time" && (
          <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-xs text-yellow-250 leading-relaxed text-yellow-300">
            <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />
            <div>
              <span className="font-bold">One-Time Expiry Warning: </span>
              This note is now consumed and has been permanently deleted from our database. If you refresh or navigate away from this page, <span className="font-semibold text-yellow-250">this content will be gone forever</span>. Please copy it immediately.
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block mb-2">
            Secure Content
          </label>
          <pre className="block w-full overflow-x-auto rounded-xl border border-zinc-850 bg-zinc-950/80 p-6 text-sm font-mono text-zinc-200 whitespace-pre-wrap select-all leading-relaxed">
            {content}
          </pre>
        </div>

        <div className="mt-8 border-t border-zinc-850 pt-6 flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5 text-green-400" />
            <span>Securely delivered</span>
          </div>
          <span>Powered by SecureNotes</span>
        </div>
      </div>
    </div>
  );
}
