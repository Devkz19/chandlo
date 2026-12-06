"use client";

import { useState } from "react";
import { BookOpen, Sparkles, KeyRound, PlusCircle } from "lucide-react";
import { dict, type Lang } from "@/lib/i18n";

export interface ActiveEvent {
  id: string;
  name: string;
  eventDate: string;
  eventCode: string;
  isDemo?: boolean;
}

interface EventAuthProps {
  lang: Lang;
  onToggleLang: () => void;
  onAuthenticated: (ev: ActiveEvent) => void;
}

export function EventAuth({ lang, onToggleLang, onAuthenticated }: EventAuthProps) {
  const t = dict[lang];
  const [mode, setMode] = useState<"join" | "create">("create");
  const [name, setName] = useState("");
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eventCode, setEventCode] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "create") {
        const res = await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, eventDate, eventCode, pin }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error === "EVENT_EXISTS" ? t.eventExists : data.error || "Error");
          return;
        }
        onAuthenticated(data.event);
      } else {
        const res = await fetch("/api/events/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventCode, pin }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error === "INVALID_CREDENTIALS" ? t.invalidPin : data.error || "Error");
          return;
        }
        onAuthenticated(data.event);
      }
    } catch {
      setError("Network error. Try Demo mode if offline.");
    } finally {
      setLoading(false);
    }
  }

  function handleDemo() {
    onAuthenticated({
      id: "demo-wedding-2026",
      name: lang === "gu" ? "પટેલ અને શાહ લગ્ન (ડેમો)" : "Patel & Shah Wedding (Demo)",
      eventDate: new Date().toISOString().slice(0, 10),
      eventCode: "DEMO26",
      isDemo: true,
    });
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-ivory">
      <div className="w-full max-w-md">
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={onToggleLang}
            className="px-3 py-1.5 rounded-full text-xs font-semibold border border-orange-300 bg-white text-kumkum-700 shadow-sm hover:bg-orange-50"
          >
            {lang === "en" ? "ગુજરાતીમાં જુઓ" : "Switch to English"}
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-md border border-orange-100 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-xl bg-kumkum-600 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-kumkum-900">{t.appName}</h1>
              <p className="text-xs text-stone-500">{t.tagline}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 my-5 p-1 bg-orange-50 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode("create");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition ${
                mode === "create"
                  ? "bg-white text-kumkum-700 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              {t.createEvent}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("join");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition ${
                mode === "join"
                  ? "bg-white text-kumkum-700 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              {t.joinEvent}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "create" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {t.eventName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.eventNamePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {t.eventDate} *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t.eventCode} *
              </label>
              <input
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value.toUpperCase())}
                placeholder={t.eventCodePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-sm uppercase tracking-wider font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t.pinLabel} *
              </label>
              <input
                type="password"
                inputMode="numeric"
                minLength={4}
                maxLength={8}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder={t.pinPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-sm tracking-widest"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-kumkum-600 hover:bg-kumkum-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-60"
            >
              {loading ? "..." : mode === "create" ? t.createBtn : t.openBtn}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={handleDemo}
              className="w-full py-2.5 rounded-xl border border-orange-200 bg-orange-50/70 hover:bg-orange-100 text-kumkum-900 font-medium text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4 text-kumkum-600" />
              {t.demoBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
