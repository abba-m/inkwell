<script lang="ts">
	import { onMount } from 'svelte';
	import { createNoteApi, deleteNoteApi, fetchNotes, updateNoteApi } from '#lib/api';
	import { getActiveSyncId } from '#lib/deviceId';
	import Editor from '#lib/components/Editor.svelte';
	import NoteList from '#lib/components/NoteList.svelte';
	import SyncModal from '#lib/components/SyncModal.svelte';
	import type { Note } from '#lib/types';

	let syncId = $state('');
	let notes: Note[] = $state([]);
	let selectedId: string | null = $state(null);
	let loading = $state(true);
	let loadError = $state('');
	let showSync = $state(false);

	let selectedNote = $derived(notes.find((n) => n.id === selectedId) ?? null);

	onMount(async () => {
		syncId = getActiveSyncId();
		await loadNotes();
	});

	async function loadNotes() {
		loading = true;
		loadError = '';
		try {
			notes = await fetchNotes(syncId);
			if (!selectedId && notes.length > 0) selectedId = notes[0].id;
			if (selectedId && !notes.some((n) => n.id === selectedId)) {
				selectedId = notes[0]?.id ?? null;
			}
		} catch (err) {
			loadError = err instanceof Error ? err.message : 'Could not load notes.';
		} finally {
			loading = false;
		}
	}

	async function handleCreate() {
		const note = await createNoteApi(syncId, 'Untitled', '');
		notes = [note, ...notes];
		selectedId = note.id;
	}

	async function handleImport(files: { title: string; content: string }[]) {
		const created = await Promise.all(
			files.map((f) => createNoteApi(syncId, f.title, f.content))
		);
		notes = [...created, ...notes];
		selectedId = created[0]?.id ?? selectedId;
	}

	async function handleSave(id: string, title: string, content: string) {
		const updated = await updateNoteApi(syncId, id, title, content);
		notes = notes
			.map((n) => (n.id === id ? updated : n))
			.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
	}

	async function handleDelete(id: string) {
		await deleteNoteApi(syncId, id);
		notes = notes.filter((n) => n.id !== id);
		selectedId = notes[0]?.id ?? null;
	}

	async function handleSync(newId: string) {
		syncId = newId;
		selectedId = null;
		showSync = false;
		await loadNotes();
	}
</script>

<svelte:head>
	<title>Inkwell</title>
</svelte:head>

<div class="app">
	<header>
		<h1 class="ink-heading">Inkwell</h1>
		<button class="ghost" onclick={() => (showSync = true)}>
			Sync <code class="id-chip">{syncId.slice(0, 8)}</code>
		</button>
	</header>

	{#if loading}
		<p class="status-line">Loading notes…</p>
	{:else if loadError}
		<p class="status-line error">{loadError}</p>
	{:else}
		<div class="layout">
			<aside>
				<NoteList
					{notes}
					{selectedId}
					onSelect={(id) => (selectedId = id)}
					onCreate={handleCreate}
					onImport={handleImport}
				/>
			</aside>
			<main>
				{#if selectedNote}
					{#key selectedNote.id}
						<Editor note={selectedNote} onSave={handleSave} onDelete={handleDelete} />
					{/key}
				{:else}
					<div class="empty-state">
						<p>Select a note, or create a new one to get started.</p>
					</div>
				{/if}
			</main>
		</div>
	{/if}
</div>

{#if showSync}
	<SyncModal activeSyncId={syncId} onClose={() => (showSync = false)} onSync={handleSync} />
{/if}

<style>
	.app {
		height: 100vh;
		display: flex;
		flex-direction: column;
		padding: 1rem 1.25rem;
		gap: 0.9rem;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	header h1 {
		font-size: 1.5rem;
	}

	.id-chip {
		background: var(--paper-dim);
		border-radius: 4px;
		padding: 0.1em 0.4em;
		margin-left: 0.3em;
	}

	.status-line {
		color: var(--ink-faint);
	}

	.status-line.error {
		color: var(--danger);
	}

	.layout {
		flex: 1;
		display: grid;
		grid-template-columns: 260px 1fr;
		gap: 1.25rem;
		min-height: 0;
	}

	aside {
		border-right: 1px solid var(--line);
		padding-right: 1rem;
		min-height: 0;
		overflow: hidden;
	}

	main {
		min-height: 0;
		min-width: 0;
	}

	.empty-state {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		color: var(--ink-faint);
	}

	@media (max-width: 720px) {
		.layout {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		aside {
			border-right: none;
			border-bottom: 1px solid var(--line);
			padding-right: 0;
			padding-bottom: 0.75rem;
			max-height: 35vh;
		}
	}
</style>
