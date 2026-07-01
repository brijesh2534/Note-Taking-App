"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ShieldAlert, Plus, LogOut, Key, FileText, User } from "lucide-react";

export default function Navbar() {
  const { user, loading, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        {/* Brand/Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
            <Key className="h-5 w-5 text-white" />
          </div>
          <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-xl font-bold tracking-tight text-transparent">
            SecureNotes
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-4">
          {!loading && (
            <>
              {user ? (
                <>
                  <div className="hidden items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/50 px-3 py-1 text-sm text-zinc-400 md:flex">
                    <User className="h-3.5 w-3.5" />
                    <span>{user.email}</span>
                  </div>
                  <Link
                    href="/notes/new"
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 hover:from-indigo-600 hover:to-violet-700 transition duration-200"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">New Note</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-850 hover:text-white transition duration-200"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-sm font-semibold text-zinc-400 hover:text-white transition duration-200"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 transition duration-200"
                  >
                    Register
                  </Link>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
