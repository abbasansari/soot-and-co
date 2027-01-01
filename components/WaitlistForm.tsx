"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { COPY } from "@/lib/constants";

const EMAIL_OR_PHONE = /^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[\d][\d\s-]{6,}$/;

type Status = "idle" | "error" | "success";

export default function WaitlistForm() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = contact.trim();

    if (!trimmed) {
      setStatus("error");
      setError("Please enter your WhatsApp number or email.");
      return;
    }
    if (!EMAIL_OR_PHONE.test(trimmed)) {
      setStatus("error");
      setError("That doesn't look like a valid number or email — please check it.");
      return;
    }

    setSubmitting(true);
    setStatus("idle");
    setError("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          contact: trimmed,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      // 409 duplicate = already on the list — treat as success.
      if (res.ok || res.status === 409) {
        setStatus("success");
      } else {
        setStatus("error");
        setError(json?.error ?? "Something went wrong. Please try again.");
      }
    } catch {
      setStatus("error");
      setError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "success") {
    return (
      <div className="bg-sand border border-brass/60 rounded-sm p-7 sm:p-9 text-center fade-in-up fade-in-up-delay-3">
        <p
          dir="rtl"
          lang="ur"
          className="font-urdu text-lg leading-[2] text-bottle mb-2"
        >
          {COPY.waitlistUrdu}
        </p>
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-sm border border-bottle/30 bg-kora/70 p-5 text-left"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-bottle" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-charcoal">{COPY.waitlistSuccess}</p>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-sm border border-brass/60 bg-kora px-4 py-3 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-bottle focus:outline-none focus:ring-1 focus:ring-bottle transition-colors";

  return (
    <div className="bg-sand border border-brass/60 rounded-sm p-7 sm:p-9 text-center fade-in-up fade-in-up-delay-3">
      <p
        dir="rtl"
        lang="ur"
        className="font-urdu text-lg leading-[2] text-bottle mb-2"
      >
        {COPY.waitlistUrdu}
      </p>
      <h2 className="font-serif text-2xl sm:text-[1.7rem] text-charcoal mb-6">
        {COPY.waitlistHeading}
      </h2>
      <form onSubmit={handleSubmit} noValidate className="space-y-3 text-left">
        <div>
          <label htmlFor="waitlist-name" className="sr-only">
            {COPY.waitlistNameLabel}
          </label>
          <input
            id="waitlist-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={COPY.waitlistNamePlaceholder}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="waitlist-contact" className="sr-only">
            {COPY.waitlistContactLabel}
          </label>
          <input
            id="waitlist-contact"
            type="text"
            inputMode="email"
            autoComplete="email"
            required
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder={COPY.waitlistContactPlaceholder}
            aria-invalid={status === "error"}
            aria-describedby={status === "error" ? "waitlist-error" : undefined}
            className={inputClass}
          />
        </div>
        {status === "error" && (
          <p id="waitlist-error" role="alert" className="text-sm text-red-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-sm bg-charcoal px-6 py-3.5 text-sm font-semibold tracking-wide text-kora transition-colors hover:bg-bottle focus:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-sand disabled:opacity-60"
        >
          {submitting ? "Joining…" : COPY.waitlistSubmit}
        </button>
      </form>
    </div>
  );
}
