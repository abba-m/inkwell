import { error, json } from '@sveltejs/kit';
import { createNote, listNotes } from '#lib/server/db';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const deviceId = url.searchParams.get('deviceId');
	if (!deviceId) throw error(400, 'deviceId is required');

	return json(await listNotes(deviceId));
};

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const deviceId = typeof body.deviceId === 'string' ? body.deviceId : '';
	if (!deviceId) throw error(400, 'deviceId is required');

	const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled';
	const content = typeof body.content === 'string' ? body.content : '';

	return json(await createNote(deviceId, title, content), { status: 201 });
};
