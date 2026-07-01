"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  Lock,
  Eye,
  Clock,
  Key,
  Copy,
  Check,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function NewNotePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Form State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [shareType, setShareType] = useState("one-time"); // "one-time" | "time-based"
  const [accessType, setAccessType] = useState("public"); // "public" | "password"
  const [customPassword, setCustomPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Result State
  const [createdNote, setCreatedNote] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    if (!title.trim() || !content.trim()) {
      setError("Please fill in the title and content.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          content,
          expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
          shareType,
          accessType,
          password: accessType === "password" ? customPassword : null,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setCreatedNote(data.note);
        // Clear form
        setTitle("");
        setContent("");
        setExpiryDate("");
        setShareType("one-time");
        setAccessType("public");
        setCustomPassword("");
      } else {
        setError(data.error || "Failed to create note.");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const getFullShareLink = () => {
    if (!createdNote) return "";
    return `${window.location.origin}/share/${createdNote.shareToken}`;
  };

  const copyToClipboard = async (text: string, isPass = false) => {
    try {
      await navigator.clipboard.writeText(text);
      if (isPass) {
        setCopiedPass(true);
        setTimeout(() => setCopiedPass(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-10 text-center sm:text-left">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Create Secure Note
        </h1>
        <p className="mt-2 text-zinc-400">
          Draft a message, configure encryption or expiry settings, and retrieve a temporary share link.
        </p>
      </div>

      {createdNote ? (
        /* SUCCESS VIEW: SHOW SHARING DETAILS */
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 shadow-xl backdrop-blur-sm relative animate-fade-in">
          <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-indigo-500/5 to-violet-600/5 rounded-2xl blur-xl"></div>
          
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 text-green-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Note Generated Successfully!</h2>
              <p className="text-sm text-zinc-400">Your secure link is active and ready to share.</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Share Link Block */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-300">Share Link</label>
              <div className="flex rounded-xl border border-zinc-800 bg-zinc-950/60 p-1.5 items-center">
                <input
                  type="text"
                  readOnly
                  value={getFullShareLink()}
                  className="flex-1 bg-transparent px-3 py-2 text-sm text-zinc-300 outline-none select-all"
                />
                <button
                  onClick={() => copyToClipboard(getFullShareLink(), false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition duration-200"
                  title="Copy link"
                >
                  {copiedLink ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Password Block */}
            {createdNote.accessType === "password" && (
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-indigo-300">
                    <Key className="h-4 w-4" />
                    Access Key Required
                  </span>
                  <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-200 font-semibold">
                    Dynamic
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  This key was generated dynamically. It is hashed in the database for safety. Give this key to the recipient so they can unlock the note.
                </p>
                <div className="flex rounded-lg border border-indigo-950 bg-zinc-950/80 p-1.5 items-center">
                  <code className="flex-1 bg-transparent px-3 py-1.5 text-sm font-mono text-indigo-300 tracking-wider">
                    {createdNote.rawPassword}
                  </code>
                  <button
                    onClick={() => copyToClipboard(createdNote.rawPassword, true)}
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-zinc-900 text-zinc-400 hover:text-white hover:bg-indigo-950 transition duration-200"
                    title="Copy access key"
                  >
                    {copiedPass ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Note Information / Settings */}
            <div className="grid gap-4 rounded-xl border border-zinc-800 bg-zinc-900/20 p-4 sm:grid-cols-2 text-sm text-zinc-400">
              <div>
                <span className="font-semibold text-zinc-300">Share Type: </span>
                {createdNote.shareType === "one-time" ? "One-Time Access (Self-Destructs)" : "Time-Based Access"}
              </div>
              <div>
                <span className="font-semibold text-zinc-300">Access: </span>
                {createdNote.accessType === "public" ? "Public (No Password)" : "Password Protected"}
              </div>
              {createdNote.expiryDate && (
                <div className="sm:col-span-2">
                  <span className="font-semibold text-zinc-300">Expires On: </span>
                  {new Date(createdNote.expiryDate).toLocaleString()}
                </div>
              )}
            </div>

            {/* Navigation buttons */}
            <div className="flex flex-wrap gap-4 pt-4 border-t border-zinc-850 justify-between items-center">
              <button
                onClick={() => setCreatedNote(null)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition duration-200"
              >
                Create Another Note
              </button>
              
              <Link
                href={`/notes/${createdNote.id}`}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:from-indigo-650 hover:to-violet-700 transition duration-200"
              >
                Go to Details Dashboard
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* FORM VIEW */
        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Form Inputs (Left side, takes 2/3 cols) */}
            <div className="space-y-6 lg:col-span-2">
              {/* Title */}
              <div>
                <label className="block text-sm font-semibold text-zinc-300">Note Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Database Credentials, API Tokens..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-2 block w-full rounded-xl border border-zinc-850 bg-zinc-900/40 p-4 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition duration-200"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-sm font-semibold text-zinc-300">Note Content</label>
                <textarea
                  required
                  rows={8}
                  placeholder="Write your sensitive message, codes, or secrets here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="mt-2 block w-full rounded-xl border border-zinc-850 bg-zinc-900/40 p-4 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition duration-200 font-mono"
                />
              </div>
            </div>

            {/* Sidebar Settings (Right side, takes 1/3 col) */}
            <div className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/25 p-6 backdrop-blur-sm">
              <h3 className="flex items-center gap-2 text-base font-bold text-zinc-200">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Sharing Configuration
              </h3>
              
              {/* Share Type */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Share Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShareType("one-time")}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition duration-200 ${
                      shareType === "one-time"
                        ? "border-indigo-500 bg-indigo-500/10 text-white font-semibold"
                        : "border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:border-zinc-750"
                    }`}
                  >
                    <Eye className="mb-1 h-4 w-4" />
                    <span className="text-xs">One-Time</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareType("time-based")}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition duration-200 ${
                      shareType === "time-based"
                        ? "border-indigo-500 bg-indigo-500/10 text-white font-semibold"
                        : "border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:border-zinc-750"
                    }`}
                  >
                    <Clock className="mb-1 h-4 w-4" />
                    <span className="text-xs">Time-Based</span>
                  </button>
                </div>
              </div>

              {/* Access Type */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Access Protection
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccessType("public")}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition duration-200 ${
                      accessType === "public"
                        ? "border-indigo-500 bg-indigo-500/10 text-white font-semibold"
                        : "border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:border-zinc-750"
                    }`}
                  >
                    <ExternalLink className="mb-1 h-4 w-4" />
                    <span className="text-xs">Public</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccessType("password")}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition duration-200 ${
                      accessType === "password"
                        ? "border-indigo-500 bg-indigo-500/10 text-white font-semibold"
                        : "border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:border-zinc-750"
                    }`}
                  >
                    <Lock className="mb-1 h-4 w-4" />
                    <span className="text-xs">Password</span>
                  </button>
                </div>
              </div>

              {/* Password Input (Optional custom password) */}
              {accessType === "password" && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Custom Password <span className="text-zinc-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="password"
                    placeholder="Leave blank to auto-generate"
                    value={customPassword}
                    onChange={(e) => setCustomPassword(e.target.value)}
                    className="block w-full rounded-xl border border-zinc-850 bg-zinc-950/60 p-3 text-sm text-white placeholder-zinc-650 focus:border-indigo-500 focus:outline-none transition duration-200"
                  />
                </div>
              )}

              {/* Expiry Date/Time */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Expiration Time <span className="text-zinc-600 font-normal">(Optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="block w-full rounded-xl border border-zinc-850 bg-zinc-950/60 p-3 text-sm text-white focus:border-indigo-500 focus:outline-none transition duration-200"
                />
                <p className="text-[11px] text-zinc-500">
                  If set, the link will expire after this date/time regardless of view count.
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="mt-4 flex w-full justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 px-4 text-sm font-semibold text-white shadow-md hover:from-indigo-600 hover:to-violet-700 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
              >
                {submitting ? "Generating Link..." : "Create Secure Link"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
