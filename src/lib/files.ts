export const MAX_REPORT_TEXT_LENGTH = 250_000;
export const MAX_REPORT_FILE_BYTES = 250_000;

/** Read a small plain-text file from the browser. */
export async function readReportFile(file: File): Promise<string> {
  if (file.size > MAX_REPORT_FILE_BYTES) {
    throw new Error('That file is larger than 250 KB. Split it into smaller files and try again.');
  }

  const looksLikeText =
    file.type.startsWith('text/') || /\.(txt|md|text)$/i.test(file.name);
  if (!looksLikeText) {
    throw new Error('That does not look like a text file. Use a .txt file.');
  }

  if (typeof file.text === 'function') return file.text();

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('The browser could not read that file.'));
    reader.readAsText(file);
  });
}
