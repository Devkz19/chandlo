import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import {
  isPostgresConfigured,
  newLocalUuid,
  readLocalDb,
  writeLocalDb,
} from "@/lib/local-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const eventDate = String(body.eventDate || "").trim();
    const eventCode = String(body.eventCode || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const pin = String(body.pin || "").trim();

    if (!name || !eventDate || !eventCode || pin.length < 4) {
      return NextResponse.json(
        { error: "Name, date, event code, and 4-digit PIN are required" },
        { status: 400 }
      );
    }

    const pinHash = await bcrypt.hash(pin, 8);

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      if (store.events.some((e) => e.eventCode === eventCode)) {
        return NextResponse.json({ error: "EVENT_EXISTS" }, { status: 409 });
      }
      const created = {
        id: newLocalUuid(),
        name,
        eventDate,
        eventCode,
        pinHash,
        createdAt: new Date().toISOString(),
      };
      store.events.push(created);
      writeLocalDb(store);
      return NextResponse.json(
        {
          event: {
            id: created.id,
            name: created.name,
            eventDate: created.eventDate,
            eventCode: created.eventCode,
          },
        },
        { status: 201 }
      );
    }

    const db = getDb();
    const existing = await db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.eventCode, eventCode))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ error: "EVENT_EXISTS" }, { status: 409 });
    }

    const [created] = await db
      .insert(events)
      .values({
        name,
        eventDate,
        eventCode,
        pinHash,
      })
      .returning({
        id: events.id,
        name: events.name,
        eventDate: events.eventDate,
        eventCode: events.eventCode,
      });

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/events error:", err);
    return NextResponse.json(
      { error: "Failed to create event." },
      { status: 500 }
    );
  }
}
