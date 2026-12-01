import { error, json } from '@sveltejs/kit';
import { deleteNote, getNote, updateNote } from '#lib/server/db';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, params }) => {
	const deviceId = url.searchParams.get('deviceId');
	if (!deviceId) throw error(400, 'deviceId is required');

	const note = await getNote(deviceId, params.id);
	if (!note) throw error(404, 'Note not found');

	return json(note);
};

export const PUT: RequestHandler = async ({ request, params }) => {
	const body = await request.json();
	const deviceId = typeof body.deviceId === 'string' ? body.deviceId : '';
	if (!deviceId) throw error(400, 'deviceId is required');

	const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled';
	const content = typeof body.content === 'string' ? body.content : '';

	const note = await updateNote(deviceId, params.id, title, content);
	if (!note) throw error(404, 'Note not found');

	return json(note);
};

export const DELETE: RequestHandler = async ({ url, params }) => {
	const deviceId = url.searchParams.get('deviceId');
	if (!deviceId) throw error(400, 'deviceId is required');

	const ok = await deleteNote(deviceId, params.id);
	if (!ok) throw error(404, 'Note not found');

	return json({ success: true });
};
