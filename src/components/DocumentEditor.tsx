import { documentFields, fillDocument } from "@dotforge/core";
import { render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { hasBadBarcode } from "../lib/barcode";
import {
  createBarcodeElement,
  createTextElement,
  downloadDocument,
  downloadName,
  type EditorDocument,
  type EditorElement,
  openDocument,
  resizeDocument,
} from "../lib/dotforge";
import {
  copiesOf,
  findHeaderRow,
  openSpreadsheet,
  readTable,
  type Sheet,
  type Spreadsheet,
} from "../lib/spreadsheet";
import { readUnit, saveUnit, UnitContext, type UnitId } from "../lib/units";
import ArtboardRenderer from "./ArtboardRenderer";
import MainMenu from "./layout/MainMenu";
import PropertiesPanel from "./layout/PropertiesPanel";
import ShapesToolbar, { type Tool } from "./layout/ShapesToolbar";
import SpreadsheetPanel from "./layout/SpreadsheetPanel";
import PrintedLabels from "./PrintedLabels";

/** The open spreadsheet, and the part of it on the label. */
interface OpenSpreadsheet {
  file: Spreadsheet;
  sheetIndex: number;
  headerRow: number;
  rowIndex: number;
  /** The column that says how many of each to print. Without one, it is 1. */
  copiesColumn: string | null;
}

export default function DocumentEditor({
  doc: initialDoc,
}: {
  doc: EditorDocument;
}) {
  const [doc, setDoc] = useState<EditorDocument>(initialDoc);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [dirty, setDirty] = useState(false);
  const [fileName, setFileName] = useState(downloadName("untitled"));

  const [unit, setUnit] = useState<UnitId>("mm");

  // The page is built without knowing the saved unit.
  useEffect(() => setUnit(readUnit()), []);

  const [spreadsheet, setSpreadsheet] = useState<OpenSpreadsheet | null>(null);

  const sheet = spreadsheet?.file.sheets[spreadsheet.sheetIndex];
  const headerRow = spreadsheet?.headerRow ?? 0;
  const table = useMemo(
    () => (sheet ? readTable(sheet, headerRow) : null),
    [sheet, headerRow],
  );
  const row = table?.rows[spreadsheet?.rowIndex ?? 0];
  const filled = row ? fillDocument(doc, row) : doc;

  const copiesColumn = spreadsheet?.copiesColumn ?? null;
  const copies = table?.rows.map((values) =>
    copiesColumn === null ? 1 : copiesOf(values, copiesColumn),
  ) ?? [1];
  const labelCount = copies.reduce((sum, count) => sum + count, 0);

  /** Every label to print, in the order of the rows. */
  function labelsToPrint(): EditorDocument[] {
    if (!table) return [doc];
    return table.rows.flatMap((values, i) =>
      Array(copies[i]).fill(fillDocument(doc, values)),
    );
  }

  // A bad value has no barcode, so look at every row before any is printed.
  const badRows = useMemo(
    () =>
      (table?.rows ?? []).flatMap((values, i) =>
        fillDocument(doc, values).elements.some(hasBadBarcode) ? [i] : [],
      ),
    [doc, table],
  );

  const selected = doc.elements.find((el) => el.id === selectedId) ?? null;

  function updateDoc(updater: (prev: EditorDocument) => EditorDocument) {
    setDoc(updater);
    setDirty(true);
  }

  function handleChangeElement(changed: EditorElement) {
    updateDoc((prev) => ({
      ...prev,
      elements: prev.elements.map((el) =>
        el.id === changed.id ? changed : el,
      ),
    }));
  }

  function handleMoveElement(id: string, x: number, y: number) {
    updateDoc((prev) => ({
      ...prev,
      elements: prev.elements.map((el) =>
        el.id === id ? { ...el, x, y } : el,
      ),
    }));
  }

  function handleDeleteElement(id: string) {
    updateDoc((prev) => ({
      ...prev,
      elements: prev.elements.filter((el) => el.id !== id),
    }));
    setSelectedId((current) => (current === id ? null : current));
  }

  function handleAddElement(x: number, y: number, text?: string) {
    const create =
      activeTool === "barcode" ? createBarcodeElement : createTextElement;
    const newEl = create(x, y, text);
    updateDoc((prev) => ({ ...prev, elements: [...prev.elements, newEl] }));
    setSelectedId(newEl.id);
    setActiveTool("select");
  }

  function handleInsertField(name: string) {
    const field = `{{${name}}}`;
    if (selected) {
      // Text can hold several, but a barcode is one value.
      const joins = selected.type === "text" && selected.text !== "";
      const text = joins ? `${selected.text} ${field}` : field;
      handleChangeElement({ ...selected, text });
    } else {
      handleAddElement(doc.width / 2, doc.height / 2, field);
    }
  }

  function handleResize(width: number, height: number) {
    updateDoc((prev) => resizeDocument(prev, width, height));
  }

  function handleSelectUnit(id: UnitId) {
    setUnit(id);
    saveUnit(id);
  }

  function handleDownload() {
    downloadDocument(doc, fileName);
    setDirty(false);
  }

  async function handleUploadFile(file: File) {
    try {
      const text = await file.text();
      const loaded = openDocument(text);
      if (
        dirty &&
        !window.confirm(`Open ${file.name} and lose your unsaved changes?`)
      ) {
        return;
      }
      setDoc(loaded);
      setFileName(downloadName(file.name));
      setDirty(false);
      setSelectedId(null);
      setActiveTool("select");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      window.alert(`Failed to load .dotforge file: ${message}`);
    }
  }

  function showSheet(file: Spreadsheet, sheetIndex: number) {
    setSpreadsheet({
      file,
      sheetIndex,
      headerRow: findHeaderRow(file.sheets[sheetIndex] as Sheet),
      rowIndex: 0,
      copiesColumn: null,
    });
  }

  async function handleOpenSpreadsheet(file: File) {
    try {
      showSheet(await openSpreadsheet(file), 0);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      window.alert(`Failed to open ${file.name}: ${message}`);
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }
    if (e.key === "Escape") {
      if (activeTool === "select") setSelectedId(null);
      else setActiveTool("select");
      return;
    }
    if (
      e.key === "Enter" &&
      activeTool !== "select" &&
      !target?.closest("button, a")
    ) {
      // Keyboard route for placing: drop it at the paper center.
      e.preventDefault();
      handleAddElement(doc.width / 2, doc.height / 2);
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
      e.preventDefault();
      handleDeleteElement(selectedId);
    }
  }

  // Subscribe once and dispatch through a ref that each render repoints at
  // its own handler. Re-subscribing in an effect instead would leave a
  // window after every selection change where a key press hits the
  // previous render's handler and its stale selection.
  const keyDownRef = useRef(handleKeyDown);
  keyDownRef.current = handleKeyDown;
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyDownRef.current(e);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The browser asks for the pages itself, so its own print command prints
  // the labels too.
  const labelsToPrintRef = useRef(labelsToPrint);
  labelsToPrintRef.current = labelsToPrint;
  useEffect(() => {
    const pages = document.createElement("div");
    pages.className = "df-print";
    document.body.appendChild(pages);
    const fill = () =>
      render(<PrintedLabels labels={labelsToPrintRef.current()} />, pages);
    const empty = () => render(null, pages);
    window.addEventListener("beforeprint", fill);
    window.addEventListener("afterprint", empty);
    return () => {
      window.removeEventListener("beforeprint", fill);
      window.removeEventListener("afterprint", empty);
      pages.remove();
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return (
    <UnitContext.Provider value={unit}>
      <div class="df-editor">
        <ArtboardRenderer
          doc={doc}
          filled={filled}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onResize={handleResize}
          onMoveElement={handleMoveElement}
          onAddElement={handleAddElement}
          activeTool={activeTool}
        />

        <MainMenu
          onDownload={handleDownload}
          onUploadFile={handleUploadFile}
          onOpenSpreadsheet={handleOpenSpreadsheet}
          onPrint={() => window.print()}
          onSelectUnit={handleSelectUnit}
        />

        <div class="df-float-top-center">
          <ShapesToolbar activeTool={activeTool} onSelectTool={setActiveTool} />
          {/* Always rendered so screen readers announce the hint as it changes. */}
          <div class="df-hint" aria-live="polite">
            {activeTool !== "select" &&
              `Click the page to place ${activeTool === "text" ? "text" : "a barcode"}, or press Enter to drop it in the center`}
          </div>
        </div>

        {spreadsheet && table && (
          <SpreadsheetPanel
            spreadsheet={spreadsheet.file}
            sheetIndex={spreadsheet.sheetIndex}
            headerRow={spreadsheet.headerRow}
            columns={table.columns}
            missing={documentFields(doc).filter(
              (name) => !table.columns.includes(name),
            )}
            badRows={badRows}
            rowIndex={spreadsheet.rowIndex}
            rowCount={table.rows.length}
            onSelectSheet={(index) => showSheet(spreadsheet.file, index)}
            onChangeHeaderRow={(index) =>
              setSpreadsheet({
                ...spreadsheet,
                headerRow: index,
                rowIndex: 0,
                copiesColumn: null,
              })
            }
            onSelectRow={(index) =>
              setSpreadsheet({ ...spreadsheet, rowIndex: index })
            }
            copiesColumn={copiesColumn}
            labelCount={labelCount}
            onSelectCopiesColumn={(name) =>
              setSpreadsheet({ ...spreadsheet, copiesColumn: name })
            }
            onPrint={() => window.print()}
            onInsertField={handleInsertField}
            onClose={() => setSpreadsheet(null)}
          />
        )}

        {selected && (
          <PropertiesPanel
            key={selected.id}
            element={selected}
            pageWidth={doc.width}
            onChange={handleChangeElement}
            onDelete={() => handleDeleteElement(selected.id)}
          />
        )}
      </div>
    </UnitContext.Provider>
  );
}
