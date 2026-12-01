import { createClient, type Client } from '@libsql/client';
import { randomUUID } from 'node:crypto';
import { TURSO_AUTH_TOKEN, TURSO_DATABASE_URL } from '$app/env/private';
import type { Note } from '#lib/types';

// Turso (hosted libSQL) in production via TURSO_DATABASE_URL/TURSO_AUTH_TOKEN;
// falls back to a local SQLite file for development when they're unset.
// Created and migrated lazily (on first real query) rather than at module
// load time, since build/route-analysis steps also import this module.
let client: Client | undefined;
let ready: Promise<void> | undefined;

function getClient(): Client {
	client ??= createClient(
		TURSO_DATABASE_URL
			? { url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN }
			: { url: 'file:data/inkwell.db' }
	);
	return client;
}

function getDb(): Promise<Client> {
	ready ??= (async () => {
		const db = getClient();
		await db.execute(`
			CREATE TABLE IF NOT EXISTS notes (
				id TEXT PRIMARY KEY,
				device_id TEXT NOT NULL,
				title TEXT NOT NULL,
				content TEXT NOT NULL DEFAULT '',
				created_at TEXT NOT NULL,
				updated_at TEXT NOT NULL
			)
		`);
		await db.execute(`CREATE INDEX IF NOT EXISTS idx_notes_device_id ON notes(device_id)`);
	})();
	return ready.then(() => client!);
}

interface NoteRow {
	id: string;
	device_id: string;
	title: string;
	content: string;
	created_at: string;
	updated_at: string;
}

function toNote(row: NoteRow): Note {
	return {
		id: row.id,
		deviceId: row.device_id,
		title: row.title,
		content: row.content,
		createdAt: row.created_at,
		updatedAt: row.updated_at
	};
}

export async function listNotes(deviceId: string): Promise<Note[]> {
	const db = await getDb();
	const result = await db.execute({
		sql: 'SELECT * FROM notes WHERE device_id = ? ORDER BY updated_at DESC',
		args: [deviceId]
	});
	return (result.rows as unknown as NoteRow[]).map(toNote);
}

export async function getNote(deviceId: string, id: string): Promise<Note | undefined> {
	const db = await getDb();
	const result = await db.execute({
		sql: 'SELECT * FROM notes WHERE device_id = ? AND id = ?',
		args: [deviceId, id]
	});
	const row = result.rows[0] as unknown as NoteRow | undefined;
	return row ? toNote(row) : undefined;
}

export async function createNote(deviceId: string, title: string, content: string): Promise<Note> {
	const db = await getDb();
	const now = new Date().toISOString();
	const id = randomUUID();
	await db.execute({
		sql: 'INSERT INTO notes (id, device_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
		args: [id, deviceId, title, content, now, now]
	});
	return (await getNote(deviceId, id))!;
}

export async function updateNote(
	deviceId: string,
	id: string,
	title: string,
	content: string
): Promise<Note | undefined> {
	const db = await getDb();
	const now = new Date().toISOString();
	const result = await db.execute({
		sql: 'UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE device_id = ? AND id = ?',
		args: [title, content, now, deviceId, id]
	});
	if (result.rowsAffected === 0) return undefined;
	return getNote(deviceId, id);
}

export async function deleteNote(deviceId: string, id: string): Promise<boolean> {
	const db = await getDb();
	const result = await db.execute({
		sql: 'DELETE FROM notes WHERE device_id = ? AND id = ?',
		args: [deviceId, id]
	});
	return result.rowsAffected > 0;
}
