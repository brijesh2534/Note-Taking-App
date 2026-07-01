"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import {
  FileText,
  Clock,
  Eye,
  Lock,
  ChevronLeft,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

export default function NoteDetailsPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [note, setNote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revoking, setRevoking] = useState(false);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  const fetchNote = useCallback(async () => {
    try {
      const res = await fetch(`/api/notes/${id}`);
      const data = await res.json();

      if (res.ok && data.success) {
        setNote(data.note);
      } else {
        setError(data.error || "Failed to load note details.");
      }
    } catch (err) {
      setError("An error occurred while fetching details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user && id) {
      fetchNote();
    }
  }, [user, authLoading, id, router, fetchNote]);

  const handleRevoke = async () => {
    if (!confirm("Are you sure you want to revoke this link? This will immediately self-destruct it and prevent anyone from accessing it.")) {
      return;
    }

    setRevoking(true);
    try {
      const res = await fetch(`/api/notes/${id}/revoke`, {
        method: "POST",
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setNote(data.note);
      } else {
        alert(data.error || "Failed to revoke note.");
      }
    } catch (err) {
      alert("Error occurred. Try again.");
    } finally {
      setRevoking(false);
    }
  };

  const getFullShareLink = () => {
    if (!note) return "";
    return `${window.location.origin}/share/${note.shareToken}`;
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
      console.error("Failed to copy", err);
    }
  };

  const isExpired = () => {
    if (!note) return false;
    if (note.expiryDate && new Date(note.expiryDate).getTime() < Date.now()) {
      return true;
    }
    if (note.shareType === "one-time" && note.viewCount > 0) {
      return true;
    }
    return false;
  };

  if (authLoading || loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 text-center">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 shadow-xl">
          <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500" />
          <h2 className="mt-4 text-lg font-bold text-white">Error</h2>
          <p className="mt-2 text-sm text-zinc-400">{error || "Note not found."}</p>
          <Link
            href="/notes/new"
            className="mt-6 inline-block rounded-xl bg-indigo-650 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Create New Note
          </Link>
        </div>
      </div>
    );
  }

  const expired = isExpired();
  const active = !note.isRevoked && !expired;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-12 sm:px-6 lg:px-8">
      {/* Back Button */}
      <div className="mb-6">
        <Link
          href="/notes/new"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition duration-200"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to New Note
        </Link>
      </div>

      {/* Main Container */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Side: Note Content Preview (Take 2/3 cols) */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-xl backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="text-xl font-bold text-white">{note.title}</h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  active
                    ? "bg-green-500/10 text-green-400 border border-green-500/20"
                    : note.isRevoked
                    ? "bg-red-500/10 text-red-400 border border-red-500/20"
                    : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                }`}
              >
                {active ? "Active" : note.isRevoked ? "Revoked" : "Expired / Used"}
              </span>
            </div>

            <div className="mt-6">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Note Content Preview
              </label>
              <pre className="mt-2 block w-full overflow-x-auto rounded-xl border border-zinc-850 bg-zinc-950/60 p-4 text-sm font-mono text-zinc-300 whitespace-pre-wrap">
                {note.content}
              </pre>
            </div>
          </div>

          {/* Share link and Password details */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-xl backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-zinc-200 mb-4">Sharing Details</h3>
            
            <div className="space-y-4">
              {/* Share Link input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400">Recipient Share Link</label>
                <div className="flex rounded-xl border border-zinc-850 bg-zinc-950/60 p-1.5 items-center">
                  <input
                    type="text"
                    readOnly
                    value={getFullShareLink()}
                    className="flex-1 bg-transparent px-3 py-1.5 text-xs text-zinc-400 outline-none select-all"
                  />
                  {active && (
                    <button
                      onClick={() => copyToClipboard(getFullShareLink(), false)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400 hover:text-white transition duration-200"
                    >
                      {copiedLink ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Password info */}
              {note.accessType === "password" && (
                <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-300">Access Password (Key)</span>
                    <span className="text-zinc-500">Shared Secret</span>
                  </div>
                  <div className="flex rounded-lg border border-indigo-950/50 bg-zinc-950/80 p-1 items-center">
                    <code className="flex-1 bg-transparent px-2.5 py-1 text-xs font-mono text-indigo-300">
                      {note.rawPassword}
                    </code>
                    <button
                      onClick={() => copyToClipboard(note.rawPassword, true)}
                      className="flex h-7 w-7 items-center justify-center rounded bg-zinc-900 text-zinc-400 hover:text-white transition duration-200"
                    >
                      {copiedPass ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Metrics & Actions (Take 1/3 col) */}
        <div className="space-y-6">
          {/* View Count Metrics */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-xl backdrop-blur-sm text-center">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Total Views
            </label>
            <div className="mt-2 text-5xl font-extrabold text-white">{note.viewCount}</div>
            <p className="mt-2 text-xs text-zinc-400">
              {note.shareType === "one-time"
                ? "This is a one-time note. It will expire immediately upon first view."
                : "This note can be viewed multiple times before its expiry time."}
            </p>

            <button
              onClick={fetchNote}
              className="mt-6 inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition duration-200"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh count
            </button>
          </div>

          {/* Configuration Settings */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/25 p-6 backdrop-blur-sm space-y-4">
            <h4 className="text-sm font-bold text-zinc-200">Properties</h4>

            <div className="space-y-3 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Access Type</span>
                <span className="font-semibold text-zinc-200 uppercase">{note.accessType}</span>
              </div>
              <div className="flex justify-between">
                <span>Share Type</span>
                <span className="font-semibold text-zinc-200 uppercase">{note.shareType}</span>
              </div>
              {note.expiryDate ? (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Expiry Date/Time</span>
                  </div>
                  <div className="text-zinc-200 font-semibold text-right">
                    {new Date(note.expiryDate).toLocaleString()}
                  </div>
                </div>
              ) : (
                <div className="flex justify-between">
                  <span>Expiry Date/Time</span>
                  <span className="font-semibold text-zinc-200">No Hard Expiration</span>
                </div>
              )}
            </div>

            {/* Invalidation/Revocation Button */}
            {active && (
              <button
                onClick={handleRevoke}
                disabled={revoking}
                className="mt-4 flex w-full justify-center items-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 py-3 text-sm font-bold text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition duration-200"
              >
                <XCircle className="h-4 w-4" />
                {revoking ? "Revoking..." : "Revoke / Invalidate Link"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
