<script lang="ts">
	import type { Note } from '#lib/types';

	let {
		notes,
		selectedId,
		onSelect,
		onCreate
	}: {
		notes: Note[];
		selectedId: string | null;
		onSelect: (id: string) => void;
		onCreate: () => void;
	} = $props();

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
</script>

<div class="list-wrap">
	<button class="primary new-btn" onclick={onCreate}>+ New note</button>

	{#if notes.length === 0}
		<p class="empty">No notes yet. Create one, or sync to a device that has some.</p>
	{/if}

	<ul>
		{#each notes as note (note.id)}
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

	.new-btn {
		margin-bottom: 0.75rem;
		width: 100%;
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
