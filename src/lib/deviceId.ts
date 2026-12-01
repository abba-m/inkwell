import { browser } from '$app/env';

const OWN_DEVICE_KEY = 'inkwell.ownDeviceId';
const ACTIVE_SYNC_KEY = 'inkwell.activeSyncId';

function createId(): string {
	return crypto.randomUUID();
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

export function setActiveSyncId(id: string): void {
	if (!browser) return;
	localStorage.setItem(ACTIVE_SYNC_KEY, id.trim());
}

export function resetActiveSyncIdToOwnDevice(): string {
	const ownId = getOwnDeviceId();
	setActiveSyncId(ownId);
	return ownId;
}
