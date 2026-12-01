import { browser } from '$app/env';

const OWN_DEVICE_KEY = 'inkwell.ownDeviceId';
const ACTIVE_SYNC_KEY = 'inkwell.activeSyncId';

// Short, hand-typeable IDs: 6 chars from a 32-symbol alphabet with
// look-alike characters removed (0/O, 1/I/L), giving ~1 in a billion chance
// of a collision — plenty for a personal, non-sensitive sync code.
const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const ID_LENGTH = 6;

function createId(): string {
	const bytes = new Uint8Array(ID_LENGTH);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
}

export function normalizeId(id: string): string {
	return id.trim().toUpperCase();
}

/** This browser/device's own permanent identity. Generated once, never changes. */
export function getOwnDeviceId(): string {
	if (!browser) return '';

	let id = localStorage.getItem(OWN_DEVICE_KEY);
	if (!id) {
		id = createId();
		localStorage.setItem(OWN_DEVICE_KEY, id);
	}
	return id;
}

/** The sync id notes are currently read/written under. Defaults to this device's own id. */
export function getActiveSyncId(): string {
	if (!browser) return '';

	let id = localStorage.getItem(ACTIVE_SYNC_KEY);
	if (!id) {
		id = getOwnDeviceId();
		localStorage.setItem(ACTIVE_SYNC_KEY, id);
	}
	return id;
}

export function setActiveSyncId(id: string): string {
	const normalized = normalizeId(id);
	if (browser) localStorage.setItem(ACTIVE_SYNC_KEY, normalized);
	return normalized;
}

export function resetActiveSyncIdToOwnDevice(): string {
	const ownId = getOwnDeviceId();
	setActiveSyncId(ownId);
	return ownId;
}
