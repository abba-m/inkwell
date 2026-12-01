import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Note } from '#lib/types';

const dataDir = path.resolve('data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'inkwell.db'));
db.pragma('journal_mode = WAL');

db.exec(`
	CREATE TABLE IF NOT EXISTS notes (
		id TEXT PRIMARY KEY,
		device_id TEXT NOT NULL,
		title TEXT NOT NULL,
		content TEXT NOT NULL DEFAULT '',
		created_at TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);
	CREATE INDEX IF NOT EXISTS idx_notes_device_id ON notes(device_id);
`);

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

const statements = {
	list: db.prepare('SELECT * FROM notes WHERE device_id = ? ORDER BY updated_at DESC'),
	get: db.prepare('SELECT * FROM notes WHERE device_id = ? AND id = ?'),
	insert: db.prepare(
		'INSERT INTO notes (id, device_id, title, content, created_at, updated_at) VALUES (@id, @device_id, @title, @content, @created_at, @updated_at)'
	),
	update: db.prepare(
		'UPDATE notes SET title = @title, content = @content, updated_at = @updated_at WHERE device_id = @device_id AND id = @id'
	),
	delete: db.prepare('DELETE FROM notes WHERE device_id = ? AND id = ?')
};

export function listNotes(deviceId: string): Note[] {
	return (statements.list.all(deviceId) as NoteRow[]).map(toNote);
}

export function getNote(deviceId: string, id: string): Note | undefined {
	const row = statements.get.get(deviceId, id) as NoteRow | undefined;
	return row ? toNote(row) : undefined;
}

export function createNote(deviceId: string, title: string, content: string): Note {
	const now = new Date().toISOString();
	const id = randomUUID();
	statements.insert.run({
		id,
		device_id: deviceId,
		title,
		content,
		created_at: now,
		updated_at: now
	});
	return getNote(deviceId, id)!;
}

export function updateNote(
	deviceId: string,
	id: string,
	title: string,
	content: string
): Note | undefined {
	const now = new Date().toISOString();
	const result = statements.update.run({
		id,
		device_id: deviceId,
		title,
		content,
		updated_at: now
	});
	if (result.changes === 0) return undefined;
	return getNote(deviceId, id);
}

export function deleteNote(deviceId: string, id: string): boolean {
	const result = statements.delete.run(deviceId, id);
	return result.changes > 0;
}
