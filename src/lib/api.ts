import type { Note } from '#lib/types';

async function handle<T>(res: Response): Promise<T> {
	if (!res.ok) {
		const body = await res.json().catch(() => ({ message: res.statusText }));
		throw new Error(body.message ?? `Request failed with ${res.status}`);
	}
	return res.json();
}

export function fetchNotes(deviceId: string): Promise<Note[]> {
	return fetch(`/api/notes?deviceId=${encodeURIComponent(deviceId)}`).then((r) => handle<Note[]>(r));
}

export function createNoteApi(deviceId: string, title: string, content: string): Promise<Note> {
	return fetch('/api/notes', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ deviceId, title, content })
	}).then((r) => handle<Note>(r));
}

export function updateNoteApi(
	deviceId: string,
	id: string,
	title: string,
	content: string
): Promise<Note> {
	return fetch(`/api/notes/${encodeURIComponent(id)}`, {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ deviceId, title, content })
	}).then((r) => handle<Note>(r));
}

export function deleteNoteApi(deviceId: string, id: string): Promise<{ success: true }> {
	return fetch(`/api/notes/${encodeURIComponent(id)}?deviceId=${encodeURIComponent(deviceId)}`, {
		method: 'DELETE'
	}).then((r) => handle<{ success: true }>(r));
}
