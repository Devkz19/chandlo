"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PenLine, BookOpen, BarChart3, LogOut, Wifi, WifiOff } from "lucide-react";
import { dict, type Lang } from "@/lib/i18n";
import { formatINR, generateUuid } from "@/lib/format";
import {
  getLocalEntries,
  getPendingSyncActions,
  removeSyncAction,
  replaceLocalEntriesForEvent,
  saveLocalEntry,
  type LocalEntry,
} from "@/lib/offline-db";
import { EventAuth, type ActiveEvent } from "./EventAuth";
import { EntryTab } from "./EntryTab";
import { BookTab } from "./BookTab";
import { SummaryTab } from "./SummaryTab";

const STORAGE_EVENT_KEY = "chandlo_active_event";
const STORAGE_LANG_KEY = "chandlo_lang";

export function ChandloApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [event, setEvent] = useState<ActiveEvent | null>(null);
  const [tab, setTab] = useState<"entry" | "book" | "summary">("entry");
  const [entries, setEntries] = useState<LocalEntry[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate lang + active event from localStorage
  useEffect(() => {
    const savedLang = localStorage.getItem(STORAGE_LANG_KEY);
    if (savedLang === "en" || savedLang === "gu") {
      setLang(savedLang);
    }
    const savedEvent = localStorage.getItem(STORAGE_EVENT_KEY);
    if (savedEvent) {
      try {
        setEvent(JSON.parse(savedEvent));
      } catch {
        localStorage.removeItem(STORAGE_EVENT_KEY);
      }
    }
    setIsOnline(navigator.onLine);
    setHydrated(true);
  }, []);

  // Online / Offline listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const syncWithServer = useCallback(async (ev: ActiveEvent) => {
    if (ev.isDemo || !navigator.onLine) {
      const local = await getLocalEntries(ev.id);
      setEntries(local);
      const pending = await getPendingSyncActions(ev.id);
      setPendingCount(pending.length);
      return;
    }

    // 1. Push pending offline queue first
    const pending = await getPendingSyncActions(ev.id);
    for (const action of pending) {
      try {
        if (action.type === "delete") {
          const res = await fetch(`/api/entries/${action.id}`, { method: "DELETE" });
          if (res.ok || res.status === 404) {
            await removeSyncAction(action.id);
          }
        } else if (action.payload) {
          const res = await fetch("/api/entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(action.payload),
          });
          if (res.ok) {
            await removeSyncAction(action.id);
          }
        }
      } catch {
        // Still offline or network hiccup; keep in queue
      }
    }

    // 2. Pull latest server entries
    try {
      const res = await fetch(`/api/entries?eventId=${encodeURIComponent(ev.id)}`);
      if (res.ok) {
        const data = await res.json();
        await replaceLocalEntriesForEvent(ev.id, data.entries || []);
      }
    } catch {
      // Fallback to local entries
    }

    const updatedLocal = await getLocalEntries(ev.id);
    setEntries(updatedLocal);
    const remainingPending = await getPendingSyncActions(ev.id);
    setPendingCount(remainingPending.length);
  }, []);

  useEffect(() => {
    if (!event) return;
    // Load local immediately for instant UI, then sync
    getLocalEntries(event.id).then(setEntries);
    syncWithServer(event);
  }, [event, isOnline, syncWithServer]);

  function toggleLang() {
    const next: Lang = lang === "en" ? "gu" : "en";
    setLang(next);
    localStorage.setItem(STORAGE_LANG_KEY, next);
  }

  function handleAuthenticated(ev: ActiveEvent) {
    setEvent(ev);
    localStorage.setItem(STORAGE_EVENT_KEY, JSON.stringify(ev));
  }

  function handleLogout() {
    setEvent(null);
    setEntries([]);
    localStorage.removeItem(STORAGE_EVENT_KEY);
  }

  async function handleSaveEntry(data: {
    guestName: string;
    villageOrCity: string;
    amount: number;
    paymentMode: "cash" | "upi" | "envelope";
    side: "bride" | "groom" | "common";
    phone?: string;
    note?: string;
  }): Promise<LocalEntry> {
    if (!event) throw new Error("No active event");
    const now = new Date().toISOString();
    const newEntry: LocalEntry = {
      id: generateUuid(),
      eventId: event.id,
      guestName: data.guestName,
      villageOrCity: data.villageOrCity,
      amount: data.amount,
      paymentMode: data.paymentMode,
      side: data.side,
      phone: data.phone || null,
      note: data.note || null,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
      syncStatus: event.isDemo ? "synced" : "pending",
    };

    await saveLocalEntry(newEntry, !event.isDemo);
    setEntries((prev) => [newEntry, ...prev]);
    if (!event.isDemo) {
      setPendingCount((c) => c + 1);
      syncWithServer(event);
    }
    return newEntry;
  }

  async function handleUpdateEntry(updated: LocalEntry) {
    if (!event) return;
    const next: LocalEntry = {
      ...updated,
      updatedAt: new Date().toISOString(),
      syncStatus: event.isDemo ? "synced" : "pending",
    };
    await saveLocalEntry(next, !event.isDemo);
    setEntries((prev) => prev.map((e) => (e.id === next.id ? next : e)));
    if (!event.isDemo) {
      syncWithServer(event);
    }
  }

  async function handleDeleteEntry(id: string) {
    if (!event) return;
    const existing = entries.find((e) => e.id === id);
    if (!existing) return;
    const deleted: LocalEntry = {
      ...existing,
      isDeleted: true,
      updatedAt: new Date().toISOString(),
    };
    await saveLocalEntry(deleted, !event.isDemo);
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (!event.isDemo) {
      syncWithServer(event);
    }
  }

  const totalAmount = useMemo(
    () => entries.reduce((sum, e) => sum + e.amount, 0),
    [entries]
  );

  if (!hydrated) {
    return <div className="min-h-screen bg-ivory" />;
  }

  if (!event) {
    return (
      <EventAuth
        lang={lang}
        onToggleLang={toggleLang}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const t = dict[lang];

  return (
    <div className="min-h-screen bg-ivory flex flex-col max-w-lg mx-auto">
      {/* Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-orange-100 px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-kumkum-900 truncate">
              {event.name}
            </h1>
            <p className="text-xs font-semibold text-emerald-700">
              {t.total}: {formatINR(totalAmount)} • {entries.length} {t.entries}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Sync Status Pill */}
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold ${
                isOnline && pendingCount === 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isOnline ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              {pendingCount > 0
                ? `${t.offlinePending} (${pendingCount})`
                : isOnline
                ? t.synced
                : t.offlinePending}
            </span>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1 rounded-full text-xs font-bold border border-orange-300 bg-orange-50 text-kumkum-900 hover:bg-orange-100"
            >
              {lang === "en" ? "ગુજ" : "EN"}
            </button>

            {/* Switch Event */}
            <button
              type="button"
              onClick={handleLogout}
              title={t.logout}
              className="p-1.5 rounded-full text-stone-500 hover:bg-stone-100"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4">
        {tab === "entry" && (
          <EntryTab
            lang={lang}
            entries={entries}
            onSaveEntry={handleSaveEntry}
            onUndoEntry={handleDeleteEntry}
            onJumpToBook={() => setTab("book")}
          />
        )}
        {tab === "book" && (
          <BookTab
            lang={lang}
            eventName={event.name}
            entries={entries}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
          />
        )}
        {tab === "summary" && (
          <SummaryTab lang={lang} event={event} entries={entries} />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="no-print fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-orange-100 grid grid-cols-3 py-1.5 px-2 z-30 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => setTab("entry")}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-xs font-semibold transition ${
            tab === "entry"
              ? "text-kumkum-700 bg-orange-50"
              : "text-stone-500 hover:text-stone-800"
          }`}
        >
          <PenLine className="w-5 h-5 mb-0.5" />
          {t.tabEntry}
        </button>

        <button
          type="button"
          onClick={() => setTab("book")}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-xs font-semibold transition ${
            tab === "book"
              ? "text-kumkum-700 bg-orange-50"
              : "text-stone-500 hover:text-stone-800"
          }`}
        >
          <BookOpen className="w-5 h-5 mb-0.5" />
          {t.tabBook}
        </button>

        <button
          type="button"
          onClick={() => setTab("summary")}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-xs font-semibold transition ${
            tab === "summary"
              ? "text-kumkum-700 bg-orange-50"
              : "text-stone-500 hover:text-stone-800"
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" />
          {t.tabSummary}
        </button>
      </nav>
    </div>
  );
}
