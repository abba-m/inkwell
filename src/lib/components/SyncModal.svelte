<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import QRCode from 'qrcode';
	import { ID_LENGTH, getOwnDeviceId, resetActiveSyncIdToOwnDevice, setActiveSyncId } from '#lib/deviceId';

	let {
		activeSyncId,
		onClose,
		onSync
	}: {
		activeSyncId: string;
		onClose: () => void;
		onSync: (id: string) => void;
	} = $props();

	let ownDeviceId = $state('');
	let qrDataUrl = $state('');
	let inputValue = $state('');
	let mode: 'show' | 'scan' = $state('show');
	let scanError = $state('');
	let scanning = $state(false);

	// html5-qrcode instance, created lazily only when scanning
	let qrScanner: import('html5-qrcode').Html5Qrcode | null = null;
	const SCANNER_ELEMENT_ID = 'inkwell-qr-scanner';

	onMount(() => {
		ownDeviceId = getOwnDeviceId();
		inputValue = activeSyncId;
		generateQr(activeSyncId);
	});

	async function generateQr(id: string) {
		if (!id) return;
		qrDataUrl = await QRCode.toDataURL(id, {
			margin: 1,
			width: 220,
			color: { dark: '#1c1a16', light: '#f4efe4' }
		});
	}

	function applySync(id: string) {
		if (!id.trim()) return;
		const normalized = setActiveSyncId(id);
		onSync(normalized);
	}

	function useOwnDevice() {
		const id = resetActiveSyncIdToOwnDevice();
		inputValue = id;
		generateQr(id);
		onSync(id);
	}

	async function startScan() {
		mode = 'scan';
		scanError = '';
		await new Promise((r) => setTimeout(r, 0)); // let the DOM render the scanner div
		try {
			const { Html5Qrcode } = await import('html5-qrcode');
			qrScanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
			scanning = true;
			await qrScanner.start(
				{ facingMode: 'environment' },
				{ fps: 10, qrbox: 220 },
				(decodedText) => {
					inputValue = decodedText;
					applySync(decodedText);
					stopScan();
					mode = 'show';
				},
				() => {
					/* ignore per-frame scan failures */
				}
			);
		} catch (err) {
			scanError =
				err instanceof Error ? err.message : 'Could not access the camera for scanning.';
			scanning = false;
		}
	}

	async function stopScan() {
		if (qrScanner && scanning) {
			try {
				await qrScanner.stop();
				qrScanner.clear();
			} catch {
				/* already stopped */
			}
		}
		scanning = false;
		qrScanner = null;
	}

	function backToShow() {
		stopScan();
		mode = 'show';
	}

	onDestroy(() => {
		stopScan();
	});
</script>

<div
	class="overlay"
	role="presentation"
	onclick={onClose}
	onkeydown={(e) => e.key === 'Escape' && onClose()}
>
	<div
		class="modal"
		role="dialog"
		aria-modal="true"
		aria-label="Sync notes"
		tabindex="-1"
		onclick={(e) => e.stopPropagation()}
		onkeydown={(e) => e.stopPropagation()}
	>
		<div class="modal-head">
			<h2 class="ink-heading">Sync</h2>
			<button class="ghost" onclick={onClose} aria-label="Close">✕</button>
		</div>

		<p class="hint">
			Notes are grouped by a sync ID, not an account. Enter another device's ID (or scan its QR
			code) to see its notes here, or share yours so another device can see this one's notes.
		</p>

		{#if mode === 'show'}
			<section class="block">
				<h3>Currently syncing as</h3>
				<code class="id code-style">{activeSyncId}</code>
				{#if qrDataUrl}
					<img src={qrDataUrl} alt="QR code for this sync ID" class="qr" />
				{/if}
				{#if activeSyncId !== ownDeviceId}
					<button class="ghost" onclick={useOwnDevice}>Use this device's own ID instead</button>
				{/if}
			</section>

			<section class="block">
				<h3>Switch to a different sync ID</h3>
				<div class="row">
					<input
						type="text"
						class="code-style"
						bind:value={inputValue}
						placeholder={'-'.repeat(ID_LENGTH)}
						maxlength={ID_LENGTH}
						spellcheck="false"
						autocapitalize="characters"
						onkeydown={(e) => e.key === 'Enter' && applySync(inputValue)}
					/>
					<button class="primary" onclick={() => applySync(inputValue)}>Sync</button>
				</div>
				<button class="ghost" onclick={startScan}>Scan a QR code instead</button>
			</section>

			<p class="own-id">This device's own permanent ID: <code>{ownDeviceId}</code></p>
		{:else}
			<section class="block">
				<h3>Scan a sync QR code</h3>
				<div id={SCANNER_ELEMENT_ID} class="scanner"></div>
				{#if scanError}
					<p class="error">{scanError}</p>
				{/if}
				<button class="ghost" onclick={backToShow}>Cancel</button>
			</section>
		{/if}
	</div>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(28, 26, 22, 0.55);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		z-index: 100;
	}

	.modal {
		background: var(--paper);
		border: 2px solid var(--ink);
		border-radius: 12px;
		max-width: 420px;
		width: 100%;
		max-height: 90vh;
		overflow-y: auto;
		padding: 1.25rem 1.5rem 1.5rem;
		box-shadow: 6px 6px 0 var(--ink);
	}

	.modal-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.hint {
		color: var(--ink-soft);
		font-size: 0.88rem;
		line-height: 1.4;
	}

	.block {
		margin-top: 1.1rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}

	.block h3 {
		margin: 0;
		font-size: 0.78rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--ink-faint);
		font-weight: 700;
	}

	.id {
		background: var(--paper-dim);
		padding: 0.5rem 0.6rem;
		border-radius: 6px;
		text-align: center;
	}

	.code-style {
		font-family: 'SF Mono', 'Menlo', monospace;
		font-size: 1.4rem;
		font-weight: 700;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	input.code-style {
		text-align: center;
	}

	.qr {
		align-self: center;
		border-radius: 8px;
		border: 1px solid var(--line);
	}

	.row {
		display: flex;
		gap: 0.5rem;
	}

	.row input {
		flex: 1;
		min-width: 0;
	}

	.own-id {
		margin-top: 1rem;
		font-size: 0.78rem;
		color: var(--ink-faint);
		word-break: break-all;
	}

	.scanner {
		width: 100%;
		border-radius: 8px;
		overflow: hidden;
	}

	.error {
		color: var(--danger);
		font-size: 0.85rem;
	}
</style>
