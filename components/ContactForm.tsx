"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";

const SUBJECT_OPTIONS = [
  "Order Inquiry",
  "Fabric & Sizing",
  "Bulk / Festive Order",
  "General",
] as const;

const INITIAL_FORM = {
  fullName: "",
  contact: "",
  subject: "",
  message: "",
};

type InquiryForm = typeof INITIAL_FORM;
type FormErrors = Partial<Record<keyof InquiryForm, string>>;
type SubmitStatus = "idle" | "sending" | "success";

const inputClass =
  "min-h-12 w-full rounded-md border border-brass/40 bg-kora px-4 py-3 text-sm text-charcoal placeholder:text-charcoal/40 transition-colors focus:outline-none focus:ring-1 focus:ring-bottle";

const labelClass = "mb-2 block text-sm font-medium text-charcoal/75";
const errorClass = "mt-1 text-xs text-red-800";

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

function validateInquiry(form: InquiryForm): FormErrors {
  const errors: FormErrors = {};
  const contact = form.contact.trim();

  if (form.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name.";
  }

  if (!contact) {
    errors.contact = "Please enter your phone number or email.";
  } else if (contact.includes("@")) {
    if (!isEmail(contact)) {
      errors.contact = "Enter a valid email address.";
    }
  } else if (!isPhone(contact)) {
    errors.contact = "Enter a valid phone number or email.";
  }

  if (!form.subject) {
    errors.subject = "Please choose a subject.";
  }

  if (form.message.trim().length < 10) {
    errors.message = "Please share a little more detail — at least 10 characters.";
  }

  return errors;
}

export default function ContactForm() {
  const [form, setForm] = useState<InquiryForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");

  function updateField(field: keyof InquiryForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateInquiry(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus("idle");
      return;
    }

    setStatus("sending");
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    setForm(INITIAL_FORM);
    setErrors({});
    setStatus("success");
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-xl border border-bottle/30 bg-sand/70 p-6 text-center sm:p-8"
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bottle/10 text-bottle">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-serif text-2xl text-charcoal">
          Thank you — we’ve got your inquiry.
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-charcoal/65">
          We’ll reply on WhatsApp or email during business hours — Monday to
          Saturday, 10:00 AM to 8:00 PM PKT.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-6 min-h-11 rounded-md border border-bottle/35 px-5 py-2.5 text-sm font-medium text-bottle transition-colors hover:bg-bottle hover:text-kora"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-brass/25 bg-sand/60 p-5 sm:p-7"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-full-name" className={labelClass}>
            Full Name
          </label>
          <input
            id="contact-full-name"
            type="text"
            value={form.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            className={inputClass}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "contact-full-name-error" : undefined}
          />
          {errors.fullName && (
            <p id="contact-full-name-error" className={errorClass}>
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-phone-email" className={labelClass}>
            Phone or Email
          </label>
          <input
            id="contact-phone-email"
            type="text"
            value={form.contact}
            onChange={(event) => updateField("contact", event.target.value)}
            placeholder="03XX-XXXXXXX or you@email.com"
            autoComplete="email"
            className={inputClass}
            aria-invalid={Boolean(errors.contact)}
            aria-describedby={errors.contact ? "contact-phone-email-error" : undefined}
          />
          {errors.contact && (
            <p id="contact-phone-email-error" className={errorClass}>
              {errors.contact}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="contact-subject" className={labelClass}>
          Subject
        </label>
        <select
          id="contact-subject"
          value={form.subject}
          onChange={(event) => updateField("subject", event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? "contact-subject-error" : undefined}
        >
          <option value="" disabled>
            Select a subject
          </option>
          {SUBJECT_OPTIONS.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
        {errors.subject && (
          <p id="contact-subject-error" className={errorClass}>
            {errors.subject}
          </p>
        )}
      </div>

      <div className="mt-5">
        <label htmlFor="contact-message" className={labelClass}>
          Message
        </label>
        <textarea
          id="contact-message"
          value={form.message}
          onChange={(event) => updateField("message", event.target.value)}
          placeholder="Tell us what you need — order details, size help, fabric questions, or a bulk festive request."
          rows={6}
          className={`${inputClass} min-h-32 resize-y py-3`}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
        />
        {errors.message && (
          <p id="contact-message-error" className={errorClass}>
            {errors.message}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-charcoal/50">
          Prefer WhatsApp? Use the direct chat card above for the fastest reply.
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-bottle px-6 py-3 text-sm font-medium tracking-wide text-kora transition-colors hover:bg-bottle/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {status === "sending" ? "Sending…" : "Send Inquiry"}
        </button>
      </div>
    </form>
  );
}
