/** Turn a note title into a safe-ish filename (keeps it readable, strips path/shell-hostile chars). */
export function titleToFilename(title: string): string {
	const base = title.trim() || 'Untitled';
	return base.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').slice(0, 120);
}

/** Trigger a browser download of `text` as a file named `filename`. */
export function downloadTextFile(filename: string, text: string): void {
	const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

/** Strip a trailing .md/.markdown/.txt extension for use as a note title. */
export function filenameToTitle(filename: string): string {
	return filename.replace(/\.(md|markdown|txt)$/i, '').trim() || 'Untitled';
}
