"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const MEASUREMENTS = [
  { label: "Chest", urdu: "چھاتی", range: '38" – 48"' },
  { label: "Shoulder", urdu: "کندھا", range: '16" – 20"' },
  { label: "Kameez Length", urdu: "قمیض کی لمبائی", range: '40" – 46"' },
  { label: "Shalwar Length", urdu: "شلوار کی لمبائی", range: '40" – 44"' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SizeGuideModal({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div
        className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Size guide"
        className="relative w-full sm:max-w-md bg-kora rounded-t-2xl sm:rounded-xl shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-brass/30 sticky top-0 bg-kora">
          <h2 className="font-serif text-2xl text-charcoal">Size Guide</h2>
          <button
            onClick={onClose}
            aria-label="Close size guide"
            className="p-2 text-charcoal/60 hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-charcoal/60 mb-4">
            All measurements in inches. Unstitched pieces are cut at{" "}
            <span className="font-medium text-charcoal">4.5 meters</span> — enough for
            XXL and beyond; your tailor will follow these measurements.
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brass/30 text-left">
                <th className="py-2 pr-2 font-medium text-charcoal/60">Measurement</th>
                <th className="py-2 pr-2 font-medium text-charcoal/60">اندازہ</th>
                <th className="py-2 font-medium text-charcoal/60 text-right">Range</th>
              </tr>
            </thead>
            <tbody>
              {MEASUREMENTS.map((m) => (
                <tr key={m.label} className="border-b border-brass/15 last:border-0">
                  <td className="py-3 pr-2 text-charcoal">{m.label}</td>
                  <td className="py-3 pr-2 text-charcoal/70" dir="rtl">
                    {m.urdu}
                  </td>
                  <td className="py-3 text-right font-medium text-bottle">{m.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-charcoal/55 leading-relaxed">
            Between sizes? We recommend sizing up for the kameez and choosing the
            closer shalwar waist — our stylists are happy to advise on WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
