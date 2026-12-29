import {
  type DotforgeDocument,
  type LabelElement,
  parseDocument,
  serializeDocument,
} from "@dotforge/core";

export const DOTFORGE_FILE_EXTENSION = ".dotforge";
export const DOTFORGE_MIME_TYPE = "application/json";

/** How much of an element must stay reachable inside the page (mm). */
const EDGE_MARGIN_MM = 5;

/**
 * An element with the stable identity the editor needs for list keys and
 * lookups. The id is editor-local; the .dotforge format tolerates it via its
 * index signature, so round-tripping through files preserves identity.
 */
export type EditorElement = LabelElement & { id: string };

export interface EditorDocument extends DotforgeDocument {
  elements: EditorElement[];
}

export function createTextElement(
  x: number,
  y: number,
  text = "Text",
): EditorElement {
  return { id: crypto.randomUUID(), type: "text", x, y, text, fontSize: 3 };
}

/** A barcode at a size that prints and scans well at 203 dots per inch. */
export function createBarcodeElement(
  x: number,
  y: number,
  text = "012345678905",
): EditorElement {
  return {
    id: crypto.randomUUID(),
    type: "barcode",
    x,
    y,
    text,
    format: "upca",
    barWidth: 0.375,
    height: 12,
  };
}

/** Where an element goes on the label, on screen and in print. */
export function elementStyle(el: EditorElement) {
  return {
    left: `${el.x}mm`,
    top: `${el.y}mm`,
    ...(el.type === "text" && { fontSize: `${el.fontSize}mm` }),
  };
}

/** The document a fresh editor opens with. */
export function sampleDocument(): EditorDocument {
  return {
    width: 100,
    height: 150,
    elements: [createTextElement(5, 10, "Hello Dotforge")],
  };
}

/** Give every element an id of its own. */
function withIds(elements: LabelElement[]): EditorElement[] {
  const used = new Set<string>();
  return elements.map((el) => {
    const id =
      typeof el.id === "string" && el.id !== "" && !used.has(el.id)
        ? el.id
        : crypto.randomUUID();
    used.add(id);
    return { ...el, id };
  });
}

/** Resize a page and bring anything left outside it back within reach. */
export function resizeDocument(
  doc: EditorDocument,
  width: number,
  height: number,
): EditorDocument {
  return {
    ...doc,
    width,
    height,
    elements: doc.elements.map((el) => ({
      ...el,
      x: Math.max(0, Math.min(el.x, width - EDGE_MARGIN_MM)),
      y: Math.max(0, Math.min(el.y, height - EDGE_MARGIN_MM)),
    })),
  };
}

/** Read a file for editing. Throws what is wrong when it is not a label. */
export function openDocument(text: string): EditorDocument {
  const doc = parseDocument(text);
  const elements = withIds(doc.elements);
  return resizeDocument({ ...doc, elements }, doc.width, doc.height);
}

/** The name to save a label under, given the file it was opened from. */
export function downloadName(opened: string) {
  return opened.replace(/(\.dotforge|\.json)?$/i, DOTFORGE_FILE_EXTENSION);
}

export function downloadDocument(doc: DotforgeDocument, filename: string) {
  const blob = new Blob([serializeDocument(doc)], {
    type: DOTFORGE_MIME_TYPE,
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
