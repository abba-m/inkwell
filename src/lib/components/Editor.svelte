<script lang="ts">
	import { renderMarkdown } from '#lib/markdown';
	import { downloadTextFile, titleToFilename } from '#lib/files';
	import type { Note } from '#lib/types';

	let {
		note,
		onSave,
		onDelete
	}: {
		note: Note;
		onSave: (id: string, title: string, content: string) => Promise<void>;
		onDelete: (id: string) => Promise<void>;
	} = $props();

	// svelte-ignore state_referenced_locally -- intentionally seeding local draft state once
	let title = $state(note.title);
	// svelte-ignore state_referenced_locally
	let content = $state(note.content);
	let view: 'edit' | 'preview' | 'split' = $state('split');
	let status: 'idle' | 'saving' | 'saved' = $state('idle');
	let confirmingDelete = $state(false);

	let saveTimer: ReturnType<typeof setTimeout> | undefined;
	// svelte-ignore state_referenced_locally
	let currentNoteId = note.id;
	// Plain (non-reactive) on purpose: it's read and written inside the same
	// effect, and making it $state would re-trigger that effect on its own write.
	let skipNextSave = true;
	// svelte-ignore state_referenced_locally
	let lastSyncedAt = note.updatedAt;
	let editorFocused = $state(false);

	// Reset local editor state whenever a different note is selected.
	$effect(() => {
		if (note.id !== currentNoteId) {
			currentNoteId = note.id;
			lastSyncedAt = note.updatedAt;
			title = note.title;
			content = note.content;
			status = 'idle';
			confirmingDelete = false;
			skipNextSave = true;
		}
	});

	// Pick up a change saved from another device for the note we're already
	// viewing (the list polls and refreshes this same note's props). Only
	// while nothing local is in flight — never overwrite a keystroke, or an
	// unfinished sentence, with a stale copy.
	$effect(() => {
		if (note.id !== currentNoteId || note.updatedAt === lastSyncedAt) return;
		if (editorFocused || status === 'saving') return;
		lastSyncedAt = note.updatedAt;
		skipNextSave = true;
		title = note.title;
		content = note.content;
		status = 'idle';
	});

	$effect(() => {
		// Track title/content; schedule a debounced save. Skip the run that
		// merely reflects a freshly loaded/switched note, so opening a note
		// doesn't immediately re-save it.
		const t = title;
		const c = content;
		if (skipNextSave) {
			skipNextSave = false;
			return;
		}
		clearTimeout(saveTimer);
		status = 'saving';
		saveTimer = setTimeout(async () => {
			await onSave(currentNoteId, t, c);
			status = 'saved';
		}, 500);
		return () => clearTimeout(saveTimer);
	});

	let rendered = $derived(renderMarkdown(content));

	let copyLabel: 'Copy' | 'Copied!' | 'Copy failed' = $state('Copy');
	let copyResetTimer: ReturnType<typeof setTimeout> | undefined;

	async function handleCopy() {
		const text = title.trim() ? `# ${title}\n\n${content}` : content;
		try {
			await navigator.clipboard.writeText(text);
			copyLabel = 'Copied!';
		} catch {
			copyLabel = 'Copy failed';
		}
		clearTimeout(copyResetTimer);
		copyResetTimer = setTimeout(() => (copyLabel = 'Copy'), 1500);
	}

	function handleExport() {
		downloadTextFile(`${titleToFilename(title)}.md`, content);
	}

	async function handleDelete() {
		if (!confirmingDelete) {
			confirmingDelete = true;
			return;
		}
		await onDelete(currentNoteId);
	}
</script>

<div
	class="editor"
	onfocusin={() => (editorFocused = true)}
	onfocusout={() => (editorFocused = false)}
>
	<div class="toolbar">
		<input
			type="text"
			class="title-input"
			bind:value={title}
			placeholder="Untitled"
			aria-label="Note title"
		/>
		<div class="toolbar-actions">
			<div class="view-toggle">
				<button class:active={view === 'edit'} onclick={() => (view = 'edit')}>Write</button>
				<button class:active={view === 'split'} onclick={() => (view = 'split')}>Split</button>
				<button class:active={view === 'preview'} onclick={() => (view = 'preview')}
					>Preview</button
				>
			</div>
			<span class="status">{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : ''}</span>
			<button class="ghost" onclick={handleCopy}>{copyLabel}</button>
			<button class="ghost" onclick={handleExport}>Export .md</button>
			<button class="danger" onclick={handleDelete}>
				{confirmingDelete ? 'Confirm delete?' : 'Delete'}
			</button>
		</div>
	</div>

	<div class="panes" class:single={view !== 'split'}>
		{#if view !== 'preview'}
			<textarea
				bind:value={content}
				placeholder="Write in Markdown…"
				spellcheck="true"
				class="source"
			></textarea>
		{/if}
		{#if view !== 'edit'}
			<div class="markdown-body preview">
				{@html rendered}
			</div>
		{/if}
	</div>
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-width: 0;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.75rem;
	}

	.title-input {
		flex: 1;
		min-width: 160px;
		font-size: 1.3rem;
		font-weight: 800;
		font-family: var(--font-ui);
		border: none;
		background: transparent;
		padding: 0.2rem 0.1rem;
	}

	.title-input:focus {
		outline: none;
		border-bottom: 2px solid var(--accent);
	}

	.toolbar-actions {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.view-toggle {
		display: flex;
		border: 1.5px solid var(--ink);
		border-radius: 6px;
		overflow: hidden;
	}

	.view-toggle button {
		border: none;
		border-radius: 0;
		font-size: 0.75rem;
		padding: 0.4rem 0.6rem;
	}

	.view-toggle button + button {
		border-left: 1.5px solid var(--ink);
	}

	.view-toggle button.active {
		background: var(--ink);
		color: var(--paper);
	}

	.status {
		font-size: 0.75rem;
		color: var(--ink-faint);
		min-width: 3.5rem;
	}

	.panes {
		flex: 1;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		min-height: 0;
	}

	.panes.single {
		grid-template-columns: 1fr;
	}

	.source {
		resize: none;
		height: 100%;
		font-family: 'SF Mono', 'Menlo', monospace;
		font-size: 0.92rem;
		line-height: 1.55;
	}

	.preview {
		overflow-y: auto;
		padding: 0.2rem 0.6rem;
		border-left: 1px dashed var(--line);
	}

	.panes.single .preview {
		border-left: none;
		padding: 0;
	}
</style>
