const FORMULA_PREFIX_PATTERN = /^[\t\r ]*[=+\-@\t\r]/;
const RFC4180_NEEDS_QUOTING = /[",\r\n]/;

/**
 * Neutralizes spreadsheet formula-injection prefixes and escapes cells per RFC-4180.
 */
export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return '';
  }

  const raw = String(value);
  const safe = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;

  if (RFC4180_NEEDS_QUOTING.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Serializes headers and data rows into an RFC-4180 CRLF-delimited safe CSV string.
 */
export function rowsToSafeCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): string {
  const lines = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')),
  ];
  return lines.join('\r\n');
}
