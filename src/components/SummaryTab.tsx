"use client";

import { useMemo, useState } from "react";
import { Download, Printer, Share2, Check } from "lucide-react";
import * as XLSX from "xlsx";
import { dict, type Lang } from "@/lib/i18n";
import { formatINR } from "@/lib/format";
import type { LocalEntry } from "@/lib/offline-db";
import type { ActiveEvent } from "./EventAuth";

interface SummaryTabProps {
  lang: Lang;
  event: ActiveEvent;
  entries: LocalEntry[];
}

export function SummaryTab({ lang, event, entries }: SummaryTabProps) {
  const t = dict[lang];
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    let total = 0;
    const byPayment: Record<string, number> = {
      cash: 0,
      upi: 0,
      envelope: 0,
    };
    const bySide: Record<string, number> = {
      common: 0,
      bride: 0,
      groom: 0,
    };

    for (const e of entries) {
      total += e.amount;
      byPayment[e.paymentMode] = (byPayment[e.paymentMode] || 0) + e.amount;
      bySide[e.side] = (bySide[e.side] || 0) + e.amount;
    }

    return { total, byPayment, bySide };
  }, [entries]);

  function handleExportExcel() {
    const rows = entries.map((e, i) => ({
      "#": entries.length - i,
      [t.guestName]: e.guestName,
      [t.village]: e.villageOrCity,
      [t.amount]: e.amount,
      [t.paymentMode]: t[e.paymentMode],
      [t.side]: t[e.side],
      [t.phone]: e.phone || "",
      [t.note]: e.note || "",
      Time: new Date(e.createdAt).toLocaleString("en-IN"),
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Chandlo Chopdo");
    const safeName = event.eventCode || "chandlo";
    XLSX.writeFile(wb, `${safeName}-chandlo-ledger.xlsx`);
  }

  function handlePrint() {
    window.print();
  }

  async function handleShareCode() {
    const text = `${event.name}\nEvent Code: ${event.eventCode}\n${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: event.name, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4 pb-24">
      {/* Screen Summary View */}
      <div className="no-print space-y-4">
        <div className="bg-gradient-to-br from-kumkum-700 to-kumkum-900 text-white rounded-2xl p-5 shadow-md">
          <p className="text-xs uppercase tracking-wider text-orange-200 font-semibold">
            {t.totalCollected}
          </p>
          <p className="text-3xl font-extrabold mt-1">{formatINR(stats.total)}</p>
          <p className="text-sm text-orange-100 mt-1">
            {t.totalGuests}: <span className="font-bold">{entries.length}</span>
          </p>
        </div>

        {/* Payment Breakdown */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {t.paymentBreakdown}
          </h3>
          {(
            [
              ["cash", t.cash, "bg-emerald-500"],
              ["upi", t.upi, "bg-blue-500"],
              ["envelope", t.envelope, "bg-amber-500"],
            ] as const
          ).map(([key, label, barColor]) => {
            const val = stats.byPayment[key] || 0;
            const pct = stats.total > 0 ? Math.round((val / stats.total) * 100) : 0;
            return (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-stone-700">{label}</span>
                  <span className="text-stone-900">
                    {formatINR(val)} <span className="text-stone-400">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} rounded-full transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Side Breakdown */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
            {t.sideBreakdown}
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            {(
              [
                ["common", t.common],
                ["bride", t.bride],
                ["groom", t.groom],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="bg-orange-50/70 rounded-xl p-2.5 border border-orange-100">
                <p className="text-[11px] font-medium text-stone-600">{label}</p>
                <p className="text-sm font-bold text-kumkum-900 mt-0.5">
                  {formatINR(stats.bySide[key] || 0)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Export & Share Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={entries.length === 0}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {t.exportExcel}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={entries.length === 0}
            className="w-full py-3 rounded-xl bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            {t.printPdf}
          </button>

          <button
            type="button"
            onClick={handleShareCode}
            className="w-full py-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-kumkum-900 border border-orange-200 font-semibold text-sm flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            {copied ? t.copied : `${t.shareCounter}: ${event.eventCode}`}
          </button>
        </div>
      </div>

      {/* Print-Only Formal Ledger Table */}
      <div className="hidden print-only">
        <div className="text-center mb-4 border-b pb-3">
          <h1 className="text-xl font-bold">{event.name}</h1>
          <p className="text-sm text-stone-600">
            {event.eventDate} • {t.totalCollected}: {formatINR(stats.total)} ({entries.length} {t.entries})
          </p>
        </div>
        <table className="w-full text-xs border-collapse border border-stone-300">
          <thead>
            <tr className="bg-stone-100">
              <th className="border border-stone-300 p-1.5 text-left">#</th>
              <th className="border border-stone-300 p-1.5 text-left">{t.guestName}</th>
              <th className="border border-stone-300 p-1.5 text-left">{t.village}</th>
              <th className="border border-stone-300 p-1.5 text-left">{t.paymentMode}</th>
              <th className="border border-stone-300 p-1.5 text-right">{t.amount}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={e.id}>
                <td className="border border-stone-300 p-1.5">{entries.length - i}</td>
                <td className="border border-stone-300 p-1.5 font-medium">{e.guestName}</td>
                <td className="border border-stone-300 p-1.5">{e.villageOrCity}</td>
                <td className="border border-stone-300 p-1.5">{t[e.paymentMode]}</td>
                <td className="border border-stone-300 p-1.5 text-right font-bold">
                  {formatINR(e.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
