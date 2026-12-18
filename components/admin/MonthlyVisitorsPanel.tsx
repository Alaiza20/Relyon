// =====================================================================
// PASTE THIS FILE AT: components/admin/MonthlyVisitorsPanel.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// The popup (modal) that opens when the admin clicks the "Monthly
// Visitors" card. Explains what that number means, in English or
// Urdu depending on a small toggle at the top.
//
// WHO USES THIS FILE:
// components/admin/StatCard.tsx renders this, but only actually shows
// it on screen when its "open" prop is true (the popup is always
// present in the code, just invisible until opened — see the
// `if (!open) return null;` line below).
//
// THE TWO STATES THIS PANEL HANDLES (per what was agreed):
// 1. hasTracking = true  → show the real number + explain what it means
// 2. hasTracking = false → show "tracking unavailable" message
// (This logic is calculated in StatCard.tsx and passed in as a prop —
// this file just displays whichever state it's told.)
//
// THE LANGUAGE TOGGLE:
// Always starts on English every time the panel is opened (no
// language choice is remembered between visits, as requested). The
// admin can switch to Urdu using the small "English | اردو" buttons.
// =====================================================================

"use client";

import { useEffect, useState } from "react";
// useState: remembers which language is currently selected.
// useEffect: lets us run code automatically when something changes —
// here, we use it twice: (1) reset language to English every time the
// panel opens, (2) listen for the Escape key to close the panel.

// The data this component needs from its parent (StatCard.tsx):
type MonthlyVisitorsPanelProps = {
  open: boolean;              // is the panel currently visible?
  onClose: () => void;        // function to call to close the panel
  hasTracking: boolean;       // true = show the real number; false = show "unavailable"
  value: number | null;       // the actual visitor count, if available
};

// All the panel's text, in both languages, kept in one place so
// nothing is scattered around the file. "en" = English, "ur" = Urdu.
const TEXT = {
  en: {
    title: "Monthly Visitors",
    available: (n: number) =>
      `This represents the number of visitors recorded during the current monthly tracking period: ${n}.`,
    availableSub:
      "A visitor does not need to submit an inquiry to be counted. Simply visiting the website can be counted as a visit.",
    unavailableTitle: "Monthly Visitor Tracking Unavailable",
    unavailableBody:
      "No monthly visitor tracking data is currently available. Please contact the developer if this issue continues.",
    close: "Close",
  },
  ur: {
    title: "ماہانہ ویزیٹرز",
    available: (n: number) =>
      `یہ موجودہ ماہانہ مدت کے دوران ریکارڈ ہونے والے ویزیٹرز کی تعداد ظاہر کرتا ہے: ${n}۔`,
    availableSub:
      "کسی ویزیٹر کو شمار ہونے کے لیے انکوائری بھیجنا ضروری نہیں۔ صرف ویب سائٹ کھولنا بھی ایک وزٹ شمار ہوتا ہے۔",
    unavailableTitle: "ماہانہ ویزیٹر ٹریکنگ دستیاب نہیں",
    unavailableBody:
      "اس وقت کوئی ویزیٹر ٹریکنگ ڈیٹا دستیاب نہیں ہے۔ اگر یہ مسئلہ برقرار رہے تو ڈویلپر سے رابطہ کریں۔",
    close: "بند کریں",
  },
} as const;

export function MonthlyVisitorsPanel({ open, onClose, hasTracking, value }: MonthlyVisitorsPanelProps) {
  // Which language is currently showing. Starts as "en" (English).
  const [lang, setLang] = useState<"en" | "ur">("en");

  // Every time the panel OPENS, force the language back to English —
  // this is what makes it "always default to English", even if the
  // admin had picked Urdu last time they opened it.
  useEffect(() => {
    if (open) setLang("en");
  }, [open]);

  // Lets the admin press the Escape key to close the panel, same as
  // clicking the Close button or clicking outside it.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // If the panel isn't open, render nothing at all.
  if (!open) return null;

  // Pick out the correct set of text for whichever language is
  // currently selected.
  const t = TEXT[lang];

  return (
    // The dark see-through background behind the popup. Clicking it
    // closes the panel (clicking the popup itself does NOT close it —
    // see stopPropagation below).
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mv-panel-title"
        dir={lang === "ur" ? "rtl" : "ltr"} // flips text direction for Urdu
        onClick={(e) => e.stopPropagation()} // stops a click inside the box from also closing it
        className="bg-white rounded-xl max-w-sm w-full p-6"
      >
        {/* Title + language toggle, side by side */}
        <div className="flex items-center justify-between mb-4">
          <h2 id="mv-panel-title" className="font-semibold text-gray-900">
            {t.title}
          </h2>
          <div className="flex gap-2 text-sm">
            <button type="button" onClick={() => setLang("en")} className={lang === "en" ? "font-semibold text-brand-navy" : "text-gray-400"}>
              English
            </button>
            <span className="text-gray-300">|</span>
            <button type="button" onClick={() => setLang("ur")} className={lang === "ur" ? "font-semibold text-brand-navy" : "text-gray-400"}>
              اردو
            </button>
          </div>
        </div>

        {/* Show one of two possible messages, depending on hasTracking */}
        {hasTracking && value !== null ? (
          <>
            <p className="text-2xl font-semibold text-gray-900 mb-2">{value}</p>
            <p className="text-sm text-gray-600 mb-1">{t.available(value)}</p>
            <p className="text-sm text-gray-600">{t.availableSub}</p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-gray-900 mb-2">{t.unavailableTitle}</p>
            <p className="text-sm text-gray-600">{t.unavailableBody}</p>
          </>
        )}

        <button type="button" onClick={onClose} className="mt-5 w-full bg-brand-navy text-white rounded-md py-2 text-sm font-medium">
          {t.close}
        </button>
      </div>
    </div>
  );
}