import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface LocalDbEvent {
  id: string;
  name: string;
  eventDate: string;
  eventCode: string;
  pinHash: string;
  createdAt: string;
}

export interface LocalDbEntry {
  id: string;
  eventId: string;
  guestName: string;
  villageOrCity: string;
  side: string;
  amount: number;
  paymentMode: string;
  phone: string | null;
  note: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface LocalDbData {
  events: LocalDbEvent[];
  entries: LocalDbEntry[];
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const DATA_FILE = path.join(DATA_DIR, "chandlo.json");

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function readLocalDb(): LocalDbData {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { events: [], entries: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalDbData;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    };
  } catch {
    return { events: [], entries: [] };
  }
}

export function writeLocalDb(data: LocalDbData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

export function newLocalUuid(): string {
  return crypto.randomUUID();
}
