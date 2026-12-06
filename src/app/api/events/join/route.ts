import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { isPostgresConfigured, readLocalDb } from "@/lib/local-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const eventCode = String(body.eventCode || "")
      .trim()
      .toUpperCase();
    const pin = String(body.pin || "").trim();

    if (!eventCode || !pin) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 400 });
    }

    if (!isPostgresConfigured()) {
      const store = readLocalDb();
      const found = store.events.find((e) => e.eventCode === eventCode);
      if (!found) {
        return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
      }
      const valid = await bcrypt.compare(pin, found.pinHash);
      if (!valid) {
        return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
      }
      return NextResponse.json({
        event: {
          id: found.id,
          name: found.name,
          eventDate: found.eventDate,
          eventCode: found.eventCode,
        },
      });
    }

    const db = getDb();
    const [found] = await db
      .select()
      .from(events)
      .where(eq(events.eventCode, eventCode))
      .limit(1);

    if (!found) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    const valid = await bcrypt.compare(pin, found.pinHash);
    if (!valid) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    return NextResponse.json({
      event: {
        id: found.id,
        name: found.name,
        eventDate: found.eventDate,
        eventCode: found.eventCode,
      },
    });
  } catch (err) {
    console.error("POST /api/events/join error:", err);
    return NextResponse.json(
      { error: "Failed to join event." },
      { status: 500 }
    );
  }
}
