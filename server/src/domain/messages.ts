import { randomUUID } from 'node:crypto';

import type { Db } from '../db.ts';

type MessageRow = {
  id: string;
  author: 'driver' | 'depot';
  text: string | null;
  incident_id: string | null;
  sent_at: string;
  read_at: string | null;
};

export type MessageDto = {
  id: string;
  author: 'driver' | 'depot';
  sentAt: string;
  text?: string;
  incidentId?: string;
};

function toDto(row: MessageRow): MessageDto {
  return {
    id: row.id,
    author: row.author,
    sentAt: row.sent_at,
    ...(row.text && { text: row.text }),
    ...(row.incident_id && { incidentId: row.incident_id }),
  };
}

export function listMessages(db: Db, driverId: string): MessageDto[] {
  const rows = db
    .prepare('SELECT * FROM messages WHERE driver_id = ? ORDER BY sent_at, rowid')
    .all(driverId) as MessageRow[];
  return rows.map(toDto);
}

export function sendMessage(db: Db, driverId: string, text: string, now: Date): MessageDto {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO messages (id, driver_id, author, text, sent_at) VALUES (?, ?, 'driver', ?, ?)`
  ).run(id, driverId, text.trim(), now.toISOString());
  return toDto(db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as MessageRow);
}

/** Depot messages the driver hasn't read yet (badge on the Messages tab). */
export function unreadCount(db: Db, driverId: string): number {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM messages WHERE driver_id = ? AND author = 'depot' AND read_at IS NULL`
    )
    .get(driverId) as { n: number };
  return row.n;
}

export function markAllRead(db: Db, driverId: string, now: Date): void {
  db.prepare(
    `UPDATE messages SET read_at = ? WHERE driver_id = ? AND author = 'depot' AND read_at IS NULL`
  ).run(now.toISOString(), driverId);
}
