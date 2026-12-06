"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, CheckCircle2, Undo2 } from "lucide-react";
import { dict, type Lang } from "@/lib/i18n";
import { formatINR } from "@/lib/format";
import type { LocalEntry } from "@/lib/offline-db";

const QUICK_AMOUNTS = [101, 201, 251, 501, 1001];

interface EntryTabProps {
  lang: Lang;
  entries: LocalEntry[];
  onSaveEntry: (data: {
    guestName: string;
    villageOrCity: string;
    amount: number;
    paymentMode: "cash" | "upi" | "envelope";
    side: "bride" | "groom" | "common";
    phone?: string;
    note?: string;
  }) => Promise<LocalEntry>;
  onUndoEntry: (id: string) => Promise<void>;
  onJumpToBook: () => void;
}

export function EntryTab({
  lang,
  entries,
  onSaveEntry,
  onUndoEntry,
  onJumpToBook,
}: EntryTabProps) {
  const t = dict[lang];
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [guestName, setGuestName] = useState("");
  const [villageOrCity, setVillageOrCity] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [paymentMode, setPaymentMode] = useState<"cash" | "upi" | "envelope">("cash");
  const [side, setSide] = useState<"bride" | "groom" | "common">("common");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [showOptional, setShowOptional] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);

  const topVillages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      const v = e.villageOrCity.trim();
      if (v) counts.set(v, (counts.get(v) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([v]) => v);
  }, [entries]);

  const uniqueNames = useMemo(() => {
    return Array.from(new Set(entries.map((e) => e.guestName.trim()).filter(Boolean))).slice(0, 50);
  }, [entries]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const amount = parseInt(amountStr.replace(/[^0-9]/g, ""), 10);
    if (!guestName.trim() || !villageOrCity.trim() || !amount || amount <= 0) {
      setError(t.requiredField);
      return;
    }

    setSaving(true);
    try {
      const saved = await onSaveEntry({
        guestName: guestName.trim(),
        villageOrCity: villageOrCity.trim(),
        amount,
        paymentMode,
        side,
        phone: phone.trim() || undefined,
        note: note.trim() || undefined,
      });

      setLastSavedId(saved.id);
      setGuestName("");
      setVillageOrCity("");
      setAmountStr("");
      setPhone("");
      setNote("");
      nameInputRef.current?.focus();

      setTimeout(() => {
        setLastSavedId((curr) => (curr === saved.id ? null : curr));
      }, 5000);
    } finally {
      setSaving(false);
    }
  }

  const recentThree = entries.slice(0, 3);

  return (
    <div className="space-y-4 pb-24">
      {lastSavedId && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t.savedToast}</span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onUndoEntry(lastSavedId);
              setLastSavedId(null);
            }}
            className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900 px-2 py-1 rounded-lg bg-white border border-emerald-200"
          >
            <Undo2 className="w-3.5 h-3.5" />
            {t.undo}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4 space-y-4"
      >
        {/* Guest Name */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            {t.guestName} *
          </label>
          <input
            ref={nameInputRef}
            type="text"
            list="guest-names-list"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder={t.guestNamePlaceholder}
            className="w-full px-3.5 py-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-base font-medium"
          />
          <datalist id="guest-names-list">
            {uniqueNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>

        {/* Gaam / City */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            {t.village} *
          </label>
          <input
            type="text"
            list="villages-list"
            value={villageOrCity}
            onChange={(e) => setVillageOrCity(e.target.value)}
            placeholder={t.villagePlaceholder}
            className="w-full px-3.5 py-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-base"
          />
          <datalist id="villages-list">
            {topVillages.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          {topVillages.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {topVillages.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVillageOrCity(v)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                    villageOrCity === v
                      ? "bg-kumkum-600 text-white border-kumkum-600"
                      : "bg-orange-50 text-kumkum-900 border-orange-200 hover:bg-orange-100"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            {t.amount} *
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-stone-500">
              ₹
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder={t.amountPlaceholder}
              className="w-full pl-9 pr-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-xl font-bold text-stone-900"
            />
          </div>
          <div className="grid grid-cols-5 gap-1.5 mt-2">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmountStr(String(amt))}
                className={`py-2 rounded-lg text-xs font-bold border transition ${
                  amountStr === String(amt)
                    ? "bg-kumkum-600 text-white border-kumkum-600 shadow-sm"
                    : "bg-orange-50/80 text-kumkum-900 border-orange-200 hover:bg-orange-100"
                }`}
              >
                ₹{amt.toLocaleString("en-IN")}
              </button>
            ))}
          </div>
        </div>

        {/* Payment Mode */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1.5">
            {t.paymentMode}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ["cash", t.cash],
                ["upi", t.upi],
                ["envelope", t.envelope],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPaymentMode(val)}
                className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                  paymentMode === val
                    ? "bg-kumkum-900 text-white border-kumkum-900 shadow-sm"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Collapsible */}
        <div className="border-t border-stone-100 pt-2">
          <button
            type="button"
            onClick={() => setShowOptional((s) => !s)}
            className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-kumkum-700 py-1"
          >
            {showOptional ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            {t.optionalDetails}
          </button>

          {showOptional && (
            <div className="mt-3 space-y-3 bg-stone-50/70 p-3 rounded-xl border border-stone-100">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  {t.side}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ["common", t.common],
                      ["bride", t.bride],
                      ["groom", t.groom],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSide(val)}
                      className={`py-2 rounded-lg text-xs font-semibold border transition ${
                        side === val
                          ? "bg-kumkum-600 text-white border-kumkum-600"
                          : "bg-white text-stone-700 border-stone-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    {t.phone}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.phonePlaceholder}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    {t.note}
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl bg-kumkum-600 hover:bg-kumkum-700 active:scale-[0.99] text-white font-bold text-base shadow-md transition disabled:opacity-60"
        >
          {saving ? t.saving : `${t.saveNext} →`}
        </button>
      </form>

      {/* Last 3 Entries Strip */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {t.recentEntries}
          </h2>
          {entries.length > 3 && (
            <button
              type="button"
              onClick={onJumpToBook}
              className="text-xs font-semibold text-kumkum-600 hover:underline"
            >
              {t.all} ({entries.length}) →
            </button>
          )}
        </div>

        {recentThree.length === 0 ? (
          <p className="text-xs text-stone-400 py-2 text-center">{t.noEntriesYet}</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {recentThree.map((entry, idx) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900 truncate">
                    <span className="text-stone-400 text-xs mr-1.5">
                      #{entries.length - idx}
                    </span>
                    {entry.guestName}
                  </p>
                  <p className="text-xs text-stone-500 truncate">
                    {entry.villageOrCity} • {t[entry.paymentMode]}
                  </p>
                </div>
                <span className="text-sm font-bold text-emerald-700 shrink-0">
                  {formatINR(entry.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
