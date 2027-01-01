"use client";

import { FormEvent, useState } from "react";

export default function AdminLoginPage() {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (!res.ok) throw new Error("Invalid admin key.");
      window.location.href = "/admin";
    } catch {
      setError("Invalid admin key. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 bg-kora px-4 py-20 sm:py-28">
      <section className="mx-auto max-w-md border border-brass/50 bg-white/50 p-8 sm:p-10 shadow-[0_18px_50px_rgba(27,59,43,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">Soot &amp; Co.</p>
        <h1 className="mt-3 font-serif text-3xl text-bottle">Admin Access</h1>
        <p className="mt-3 text-sm leading-6 text-charcoal/65">
          Enter the operations key to manage orders, stock, and storefront cache.
        </p>
        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <label className="block text-sm font-semibold text-charcoal" htmlFor="admin-key">
            Admin key
            <input
              id="admin-key"
              type="password"
              autoComplete="current-password"
              required
              value={key}
              onChange={(event) => setKey(event.target.value)}
              className="mt-2 w-full border border-brass/60 bg-kora px-4 py-3 text-sm text-charcoal outline-none transition focus:border-bottle focus:ring-2 focus:ring-bottle/15"
            />
          </label>
          {error && <p className="text-sm font-medium text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-bottle px-4 py-3 text-sm font-bold uppercase tracking-[0.16em] text-kora transition hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Verifying…" : "Enter Dashboard"}
          </button>
        </form>
      </section>
    </div>
  );
}
