/** A row's values under the names of their columns. */
export type SpreadsheetRow = Record<string, string>;

export interface Sheet {
  name: string;
  /** Every cell as the spreadsheet shows it, blank rows included. */
  cells: string[][];
}

export interface Spreadsheet {
  name: string;
  sheets: Sheet[];
}

const DELIMITED_TEXT = /\.(csv|tsv|txt)$/i;

/** Read a CSV or Excel file. Throws what is wrong when it is neither. */
export async function openSpreadsheet(file: File): Promise<Spreadsheet> {
  const { formatValue, parseCsv, read } = await import("hucre");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let sheets: Sheet[];

  if (DELIMITED_TEXT.test(file.name)) {
    const rows = parseCsv(decodeText(bytes));
    sheets = [
      { name: file.name, cells: rows.map((row) => row.map(displayValue)) },
    ];
  } else {
    // As serial numbers, dates go through the format their cell shows them in.
    const workbook = await read(bytes, { readStyles: true, dates: "serial" });
    sheets = workbook.sheets.map(({ name, rows, cells }) => ({
      name,
      cells: rows.map((row, r) =>
        row.map((value, c) =>
          typeof value === "number"
            ? formatValue(
                value,
                cells?.get(`${r},${c}`)?.style?.numFmt ?? "General",
              )
            : displayValue(value),
        ),
      ),
    }));
  }

  sheets = sheets.filter(({ cells }) => cells.some(hasText));
  if (sheets.length === 0) throw new Error("The file has no rows.");
  return { name: file.name, sheets };
}

/** Where the column names most likely are: the first row with anything in it. */
export function findHeaderRow(sheet: Sheet) {
  return sheet.cells.findIndex(hasText);
}

/** The columns named in a row, and every row with anything in it below. */
export function readTable(sheet: Sheet, headerRow: number) {
  const names = columnNames(sheet.cells[headerRow] ?? []);
  const rows: SpreadsheetRow[] = sheet.cells
    .slice(headerRow + 1)
    .filter(hasText)
    .map((cells) =>
      Object.fromEntries(
        names.flatMap((name, i) => (name ? [[name, cells[i] ?? ""]] : [])),
      ),
    );
  return { columns: names.filter((name) => name !== ""), rows };
}

/** How many labels a row asks for in one of its columns. */
export function copiesOf(row: SpreadsheetRow, column: string) {
  const copies = Number(row[column]?.replaceAll(",", ""));
  return copies > 0 ? Math.floor(copies) : 0;
}

/** A name that comes up again gets a number, so that each is a field. */
function columnNames(cells: string[]) {
  const used = new Set<string>();
  return cells.map((cell) => {
    // Braces mark a field, so its name cannot hold any.
    const name = cell.replace(/[\s{}]+/g, " ").trim();
    if (name === "") return "";
    let unique = name;
    for (let n = 2; used.has(unique); n++) unique = `${name} ${n}`;
    used.add(unique);
    return unique;
  });
}

function hasText(cells: string[]) {
  return cells.some((cell) => cell.trim() !== "");
}

function displayValue(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) {
    return value.toLocaleDateString(undefined, { timeZone: "UTC" });
  }
  return String(value);
}

/** Excel on Windows saves plain CSV in the computer's own encoding. */
function decodeText(bytes: Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
