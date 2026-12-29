import { ChevronLeft, ChevronRight, Printer, X } from "lucide-preact";
import type { Spreadsheet } from "../../lib/spreadsheet";
import NumberField from "../NumberField";
import ToolbarIcon from "../ToolbarIcon";

export default function SpreadsheetPanel({
  spreadsheet,
  sheetIndex,
  headerRow,
  columns,
  missing,
  badRows,
  rowIndex,
  rowCount,
  onSelectSheet,
  onChangeHeaderRow,
  onSelectRow,
  copiesColumn,
  labelCount,
  onSelectCopiesColumn,
  onPrint,
  onInsertField,
  onClose,
}: {
  spreadsheet: Spreadsheet;
  sheetIndex: number;
  headerRow: number;
  columns: string[];
  /** Fields on the label that no column fills. */
  missing: string[];
  /** Rows whose value cannot be made into a barcode. */
  badRows: number[];
  rowIndex: number;
  rowCount: number;
  onSelectSheet: (index: number) => void;
  onChangeHeaderRow: (index: number) => void;
  onSelectRow: (index: number) => void;
  copiesColumn: string | null;
  labelCount: number;
  onSelectCopiesColumn: (name: string | null) => void;
  onPrint: () => void;
  onInsertField: (name: string) => void;
  onClose: () => void;
}) {
  return (
    <section aria-label="Spreadsheet" class="df-panel df-sheet-panel">
      <div class="df-sheet-title">
        <span title={spreadsheet.name}>{spreadsheet.name}</span>
        <ToolbarIcon label="Close spreadsheet" icon={X} onClick={onClose} />
      </div>

      <div class="df-sheet-pager">
        <ToolbarIcon
          label="Previous row"
          icon={ChevronLeft}
          disabled={rowIndex <= 0}
          onClick={() => onSelectRow(rowIndex - 1)}
        />
        {rowCount > 0 ? (
          <label htmlFor="df-sheet-row">
            Row
            <NumberField
              id="df-sheet-row"
              class="df-input"
              value={rowIndex + 1}
              min={1}
              max={rowCount}
              step={1}
              onCommit={(row) => onSelectRow(Math.floor(row) - 1)}
            />
            of {rowCount}
          </label>
        ) : (
          <span>No rows</span>
        )}
        <ToolbarIcon
          label="Next row"
          icon={ChevronRight}
          disabled={rowIndex >= rowCount - 1}
          onClick={() => onSelectRow(rowIndex + 1)}
        />
      </div>

      {/* Always rendered so screen readers announce it as it changes. */}
      <div class="df-sheet-problems" aria-live="polite">
        {missing.length > 0 && <p>No column for {missing.join(", ")}</p>}
        {badRows[0] !== undefined && (
          <p>
            {badRows.length === 1
              ? "1 row has a barcode that can't be made. "
              : `${badRows.length} rows have a barcode that can't be made. `}
            <button
              type="button"
              class="df-link-btn"
              onClick={() =>
                onSelectRow(
                  badRows.find((row) => row > rowIndex) ?? badRows[0] ?? 0,
                )
              }
            >
              Show {badRows.length === 1 ? "it" : "next"}
            </button>
          </p>
        )}
      </div>

      <label class="df-field">
        Copies
        <select
          class="df-input"
          value={copiesColumn ?? ""}
          onChange={(e) => onSelectCopiesColumn(e.currentTarget.value || null)}
        >
          <option value="">One of each</option>
          {columns.map((name) => (
            <option key={name} value={name}>
              From {name}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        class="df-primary-btn"
        disabled={labelCount === 0}
        onClick={onPrint}
      >
        <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
        Print {labelCount.toLocaleString()}{" "}
        {labelCount === 1 ? "label" : "labels"}
      </button>

      <hr />

      {spreadsheet.sheets.length > 1 && (
        <label class="df-field">
          Sheet
          <select
            class="df-input"
            value={sheetIndex}
            onChange={(e) => onSelectSheet(Number(e.currentTarget.value))}
          >
            {spreadsheet.sheets.map(({ name }, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}

      <label class="df-field" htmlFor="df-header-row">
        Row with the column names
        <NumberField
          id="df-header-row"
          class="df-input"
          value={headerRow + 1}
          min={1}
          max={spreadsheet.sheets[sheetIndex]?.cells.length ?? 1}
          step={1}
          onCommit={(row) => onChangeHeaderRow(Math.floor(row) - 1)}
        />
      </label>

      <fieldset aria-label="Add a field" class="df-sheet-columns">
        <span class="df-field" aria-hidden="true">
          Add a field
        </span>
        {columns.map((name) => (
          <button
            key={name}
            type="button"
            class="df-column-btn"
            onClick={() => onInsertField(name)}
          >
            {name}
          </button>
        ))}
      </fieldset>
    </section>
  );
}
