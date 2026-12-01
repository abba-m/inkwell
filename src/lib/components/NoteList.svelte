<script lang="ts">
	import { filenameToTitle } from '#lib/files';
	import type { Note } from '#lib/types';

	let {
		notes,
		selectedId,
		onSelect,
		onCreate,
		onImport
	}: {
		notes: Note[];
		selectedId: string | null;
		onSelect: (id: string) => void;
		onCreate: () => void;
		onImport: (files: { title: string; content: string }[]) => void;
	} = $props();

	let query = $state('');
	let fileInput: HTMLInputElement | undefined = $state();

	let filteredNotes = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return notes;
		return notes.filter(
			(n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
		);
	});

	function formatDate(iso: string): string {
		const d = new Date(iso);
		return d.toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}

	function excerpt(content: string): string {
		const stripped = content.replace(/[#*_`>\-[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
		return stripped.slice(0, 80);
	}

	async function handleFilesPicked(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const files = input.files;
		if (!files || files.length === 0) return;

		const imported = await Promise.all(
			Array.from(files).map(async (file) => ({
				title: filenameToTitle(file.name),
				content: await file.text()
			}))
		);
		onImport(imported);
		input.value = '';
	}
</script>

<div class="list-wrap">
	<div class="actions-row">
		<button class="primary new-btn" onclick={onCreate}>+ New note</button>
		<button class="ghost" onclick={() => fileInput?.click()} title="Import .md files">
			Import
		</button>
		<input
			bind:this={fileInput}
			type="file"
			accept=".md,.markdown,.txt,text/markdown,text/plain"
			multiple
			hidden
			onchange={handleFilesPicked}
		/>
	</div>

	{#if notes.length > 0}
		<input
			type="text"
			class="search"
			placeholder="Search notes…"
			bind:value={query}
			aria-label="Search notes"
		/>
	{/if}

	{#if notes.length === 0}
		<p class="empty">No notes yet. Create one, import a .md file, or sync to a device that has some.</p>
	{:else if filteredNotes.length === 0}
		<p class="empty">No notes match "{query}".</p>
	{/if}

	<ul>
		{#each filteredNotes as note (note.id)}
			<li>
				<button
					class="note-item"
					class:active={note.id === selectedId}
					onclick={() => onSelect(note.id)}
				>
					<span class="title">{note.title || 'Untitled'}</span>
					{#if excerpt(note.content)}
						<span class="excerpt">{excerpt(note.content)}</span>
					{/if}
					<span class="date">{formatDate(note.updatedAt)}</span>
				</button>
			</li>
		{/each}
	</ul>
</div>

<style>
	.list-wrap {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-width: 0;
	}

	.actions-row {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.6rem;
	}

	.new-btn {
		flex: 1;
	}

	.search {
		width: 100%;
		margin-bottom: 0.75rem;
		font-size: 0.85rem;
	}

	.empty {
		color: var(--ink-faint);
		font-size: 0.85rem;
		padding: 0.5rem 0.1rem;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		flex: 1;
	}

	li + li {
		margin-top: 0.4rem;
	}

	.note-item {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: 100%;
		text-align: left;
		border: 1.5px solid var(--line);
		background: #fffdf8;
		color: var(--ink);
		border-radius: 8px;
		padding: 0.55rem 0.7rem;
		font-weight: 400;
		gap: 0.15rem;
	}

	.note-item:hover {
		background: var(--paper-dim);
		color: var(--ink);
		border-color: var(--ink-faint);
	}

	.note-item.active {
		border-color: var(--accent);
		background: var(--paper-dim);
	}

	.title {
		font-weight: 700;
		font-size: 0.95rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
	}

	.excerpt {
		font-size: 0.78rem;
		color: var(--ink-soft);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
	}

	.date {
		font-size: 0.7rem;
		color: var(--ink-faint);
		margin-top: 0.1rem;
	}
</style>
