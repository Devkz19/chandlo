"use client";

import { useMemo, useState } from "react";
import { Search, Pencil, Trash2, MessageCircle, X } from "lucide-react";
import { dict, type Lang } from "@/lib/i18n";
import { formatINR } from "@/lib/format";
import type { LocalEntry } from "@/lib/offline-db";

interface BookTabProps {
  lang: Lang;
  eventName: string;
  entries: LocalEntry[];
  onUpdateEntry: (entry: LocalEntry) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
}

export function BookTab({
  lang,
  eventName,
  entries,
  onUpdateEntry,
  onDeleteEntry,
}: BookTabProps) {
  const t = dict[lang];
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<string>("all");
  const [editing, setEditing] = useState<LocalEntry | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterMode !== "all") {
        if (["cash", "upi", "envelope"].includes(filterMode)) {
          if (e.paymentMode !== filterMode) return false;
        } else if (["bride", "groom", "common"].includes(filterMode)) {
          if (e.side !== filterMode) return false;
        }
      }
      if (!q) return true;
      return (
        e.guestName.toLowerCase().includes(q) ||
        e.villageOrCity.toLowerCase().includes(q) ||
        (e.note || "").toLowerCase().includes(q)
      );
    });
  }, [entries, search, filterMode]);

  function openWhatsApp(entry: LocalEntry) {
    if (!entry.phone) return;
    const digits = entry.phone.replace(/[^0-9]/g, "");
    const phoneWithCode = digits.length === 10 ? `91${digits}` : digits;
    const msg =
      lang === "gu"
        ? `જય શ્રી કૃષ્ણ ${entry.guestName},\n${eventName} પ્રસંગે આપના શુભ આશીર્વાદ અને ${formatINR(entry.amount)} ના ચાંદલા બદલ ખૂબ ખૂબ આભાર!`
        : `Jay Shree Krishna ${entry.guestName},\nThank you for your warm blessings and ${formatINR(entry.amount)} Chandlo on the occasion of ${eventName}!`;
    window.open(`https://wa.me/${phoneWithCode}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <div className="space-y-3 pb-24">
      {/* Search + Filter */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-3 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-kumkum-500 text-sm"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ["all", t.all],
              ["cash", t.cash],
              ["upi", t.upi],
              ["envelope", t.envelope],
              ["bride", t.bride],
              ["groom", t.groom],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterMode(key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                filterMode === key
                  ? "bg-kumkum-600 text-white border-kumkum-600"
                  : "bg-stone-50 text-stone-600 border-stone-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-orange-100 p-8 text-center text-sm text-stone-400">
            {t.noEntriesYet}
          </div>
        ) : (
          filtered.map((entry, idx) => (
            <div
              key={entry.id}
              className="bg-white rounded-2xl border border-orange-100 shadow-sm p-3.5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-stone-400">
                    #{filtered.length - idx}
                  </span>
                  <h3 className="text-sm font-bold text-stone-900 truncate">
                    {entry.guestName}
                  </h3>
                </div>
                <p className="text-xs text-stone-600 mt-0.5">
                  {entry.villageOrCity}
                  {entry.side !== "common" ? ` • ${t[entry.side]}` : ""}
                </p>
                {entry.note && (
                  <p className="text-xs text-stone-400 mt-0.5 italic">{entry.note}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className="px-2 py-0.5 rounded-md bg-orange-50 text-kumkum-800 text-[11px] font-semibold">
                    {t[entry.paymentMode]}
                  </span>
                  {entry.syncStatus === "pending" && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-medium">
                      {t.offlinePending}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-base font-extrabold text-emerald-700">
                  {formatINR(entry.amount)}
                </span>
                <div className="flex items-center gap-1.5">
                  {entry.phone && (
                    <button
                      type="button"
                      onClick={() => openWhatsApp(entry)}
                      title={t.whatsappReceipt}
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditing(entry)}
                    title={t.edit}
                    className="p-1.5 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.confirmDelete)) {
                        onDeleteEntry(entry.id);
                      }
                    }}
                    title={t.delete}
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-stone-900">{t.edit}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg text-stone-400 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                {t.guestName}
              </label>
              <input
                type="text"
                value={editing.guestName}
                onChange={(e) =>
                  setEditing({ ...editing, guestName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                {t.village}
              </label>
              <input
                type="text"
                value={editing.villageOrCity}
                onChange={(e) =>
                  setEditing({ ...editing, villageOrCity: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  {t.amount}
                </label>
                <input
                  type="number"
                  value={editing.amount}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      amount: parseInt(e.target.value || "0", 10),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  {t.paymentMode}
                </label>
                <select
                  value={editing.paymentMode}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      paymentMode: e.target.value as LocalEntry["paymentMode"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value="cash">{t.cash}</option>
                  <option value="upi">{t.upi}</option>
                  <option value="envelope">{t.envelope}</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateEntry(editing);
                  setEditing(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-kumkum-600 text-white text-sm font-semibold"
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
