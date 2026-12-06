import { openDB, type IDBPDatabase } from "idb";

export interface LocalEntry {
  id: string;
  eventId: string;
  guestName: string;
  villageOrCity: string;
  side: "bride" | "groom" | "common";
  amount: number;
  paymentMode: "cash" | "upi" | "envelope";
  phone?: string | null;
  note?: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  syncStatus?: "synced" | "pending";
}

export interface SyncAction {
  id: string; // entry id
  eventId: string;
  type: "upsert" | "delete";
  payload?: LocalEntry;
  timestamp: number;
}

const DB_NAME = "chandlo-chopdo-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is only available in the browser");
  }
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("entries")) {
          const entryStore = db.createObjectStore("entries", { keyPath: "id" });
          entryStore.createIndex("by-event", "eventId");
        }
        if (!db.objectStoreNames.contains("syncQueue")) {
          db.createObjectStore("syncQueue", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function getLocalEntries(eventId: string): Promise<LocalEntry[]> {
  const db = await getDb();
  const all = (await db.getAllFromIndex("entries", "by-event", eventId)) as LocalEntry[];
  return all
    .filter((e) => !e.isDeleted)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveLocalEntry(entry: LocalEntry, queueForSync: boolean) {
  const db = await getDb();
  await db.put("entries", entry);
  if (queueForSync) {
    const action: SyncAction = {
      id: entry.id,
      eventId: entry.eventId,
      type: entry.isDeleted ? "delete" : "upsert",
      payload: entry,
      timestamp: Date.now(),
    };
    await db.put("syncQueue", action);
  }
}

export async function replaceLocalEntriesForEvent(
  eventId: string,
  serverEntries: LocalEntry[]
) {
  const db = await getDb();
  const pending = (await db.getAll("syncQueue")) as SyncAction[];
  const pendingIds = new Set(pending.filter((p) => p.eventId === eventId).map((p) => p.id));

  const tx = db.transaction("entries", "readwrite");
  const existing = (await tx.store.index("by-event").getAll(eventId)) as LocalEntry[];
  for (const item of existing) {
    if (!pendingIds.has(item.id)) {
      await tx.store.delete(item.id);
    }
  }
  for (const item of serverEntries) {
    if (!pendingIds.has(item.id)) {
      await tx.store.put({ ...item, syncStatus: "synced" });
    }
  }
  await tx.done;
}

export async function getPendingSyncActions(eventId: string): Promise<SyncAction[]> {
  const db = await getDb();
  const all = (await db.getAll("syncQueue")) as SyncAction[];
  return all.filter((a) => a.eventId === eventId).sort((a, b) => a.timestamp - b.timestamp);
}

export async function removeSyncAction(entryId: string) {
  const db = await getDb();
  await db.delete("syncQueue", entryId);
  const existing = (await db.get("entries", entryId)) as LocalEntry | undefined;
  if (existing && !existing.isDeleted) {
    await db.put("entries", { ...existing, syncStatus: "synced" });
  }
}
