import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { chandloEntries, entryAuditLogs } from "@/db/schema";
import {
  isPostgresConfigured,
  readLocalDb,
  writeLocalDb,
} from "@/lib/local-store";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const body = await req.json();

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      const idx = store.entries.findIndex((e) => e.id === id);
      if (idx < 0) {
        return NextResponse.json({ error: "Entry not found" }, { status: 404 });
      }
      const existing = store.entries[idx];
      const updated = {
        ...existing,
        guestName: body.guestName ? String(body.guestName).trim() : existing.guestName,
        villageOrCity: body.villageOrCity
          ? String(body.villageOrCity).trim()
          : existing.villageOrCity,
        side: body.side ?? existing.side,
        amount: typeof body.amount === "number" ? body.amount : existing.amount,
        paymentMode: body.paymentMode ?? existing.paymentMode,
        phone:
          body.phone !== undefined
            ? body.phone
              ? String(body.phone).trim()
              : null
            : existing.phone,
        note:
          body.note !== undefined
            ? body.note
              ? String(body.note).trim()
              : null
            : existing.note,
        updatedAt: new Date().toISOString(),
      };
      store.entries[idx] = updated;
      writeLocalDb(store);
      return NextResponse.json({ entry: updated });
    }

    const db = getDb();

    const [existing] = await db
      .select()
      .from(chandloEntries)
      .where(eq(chandloEntries.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(chandloEntries)
      .set({
        guestName: body.guestName ? String(body.guestName).trim() : existing.guestName,
        villageOrCity: body.villageOrCity
          ? String(body.villageOrCity).trim()
          : existing.villageOrCity,
        side: body.side ?? existing.side,
        amount: typeof body.amount === "number" ? body.amount : existing.amount,
        paymentMode: body.paymentMode ?? existing.paymentMode,
        phone: body.phone !== undefined ? (body.phone ? String(body.phone).trim() : null) : existing.phone,
        note: body.note !== undefined ? (body.note ? String(body.note).trim() : null) : existing.note,
        updatedAt: new Date(),
      })
      .where(eq(chandloEntries.id, id))
      .returning();

    await db.insert(entryAuditLogs).values({
      entryId: id,
      action: "update",
      previousData: existing,
    });

    return NextResponse.json({ entry: updated });
  } catch (err) {
    console.error("PATCH /api/entries/[id] error:", err);
    return NextResponse.json({ error: "Failed to update entry" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      const idx = store.entries.findIndex((e) => e.id === id);
      if (idx < 0) {
        return NextResponse.json({ error: "Entry not found" }, { status: 404 });
      }
      store.entries[idx] = {
        ...store.entries[idx],
        isDeleted: true,
        updatedAt: new Date().toISOString(),
      };
      writeLocalDb(store);
      return NextResponse.json({ ok: true });
    }

    const db = getDb();

    const [existing] = await db
      .select()
      .from(chandloEntries)
      .where(eq(chandloEntries.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    await db
      .update(chandloEntries)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(chandloEntries.id, id));

    await db.insert(entryAuditLogs).values({
      entryId: id,
      action: "delete",
      previousData: existing,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/entries/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete entry" }, { status: 500 });
  }
}
