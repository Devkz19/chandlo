import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { chandloEntries, entryAuditLogs } from "@/db/schema";
import {
  isPostgresConfigured,
  readLocalDb,
  writeLocalDb,
} from "@/lib/local-store";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");
    if (!eventId) {
      return NextResponse.json({ error: "eventId is required" }, { status: 400 });
    }

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      const rows = store.entries
        .filter((e) => e.eventId === eventId && !e.isDeleted)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      return NextResponse.json({ entries: rows });
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(chandloEntries)
      .where(and(eq(chandloEntries.eventId, eventId), eq(chandloEntries.isDeleted, false)))
      .orderBy(desc(chandloEntries.createdAt));

    return NextResponse.json({ entries: rows });
  } catch (err) {
    console.error("GET /api/entries error:", err);
    return NextResponse.json({ error: "Failed to load entries" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      eventId,
      guestName,
      villageOrCity,
      side = "common",
      amount,
      paymentMode = "cash",
      phone = null,
      note = null,
      createdAt,
    } = body;

    if (!id || !eventId || !guestName || !villageOrCity || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json({ error: "Invalid entry payload" }, { status: 400 });
    }

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      const idx = store.entries.findIndex((e) => e.id === id);
      const now = new Date().toISOString();
      if (idx >= 0) {
        const updated = {
          ...store.entries[idx],
          guestName: String(guestName).trim(),
          villageOrCity: String(villageOrCity).trim(),
          side,
          amount,
          paymentMode,
          phone: phone ? String(phone).trim() : null,
          note: note ? String(note).trim() : null,
          updatedAt: now,
        };
        store.entries[idx] = updated;
        writeLocalDb(store);
        return NextResponse.json({ entry: updated });
      }

      const created = {
        id,
        eventId,
        guestName: String(guestName).trim(),
        villageOrCity: String(villageOrCity).trim(),
        side,
        amount,
        paymentMode,
        phone: phone ? String(phone).trim() : null,
        note: note ? String(note).trim() : null,
        isDeleted: false,
        createdAt: createdAt ? new Date(createdAt).toISOString() : now,
        updatedAt: now,
      };
      store.entries.push(created);
      writeLocalDb(store);
      return NextResponse.json({ entry: created }, { status: 201 });
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(chandloEntries)
      .where(eq(chandloEntries.id, id))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(chandloEntries)
        .set({
          guestName: String(guestName).trim(),
          villageOrCity: String(villageOrCity).trim(),
          side,
          amount,
          paymentMode,
          phone: phone ? String(phone).trim() : null,
          note: note ? String(note).trim() : null,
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
    }

    const [created] = await db
      .insert(chandloEntries)
      .values({
        id,
        eventId,
        guestName: String(guestName).trim(),
        villageOrCity: String(villageOrCity).trim(),
        side,
        amount,
        paymentMode,
        phone: phone ? String(phone).trim() : null,
        note: note ? String(note).trim() : null,
        isDeleted: false,
        createdAt: createdAt ? new Date(createdAt) : new Date(),
        updatedAt: new Date(),
      })
      .returning();

    await db.insert(entryAuditLogs).values({
      entryId: created.id,
      action: "create",
      previousData: null,
    });

    return NextResponse.json({ entry: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/entries error:", err);
    return NextResponse.json({ error: "Failed to save entry" }, { status: 500 });
  }
}
