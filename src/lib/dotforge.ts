import type { DotforgeDocument, TextElement } from "@dotforge/core";

export const DOTFORGE_FILE_EXTENSION = ".dotforge";
export const DOTFORGE_MIME_TYPE = "application/json";

/** Largest artboard dimension (mm) accepted from uploaded files. */
export const MAX_DIMENSION_MM = 10_000;

/** How much of an element must stay reachable inside the page (mm). */
const EDGE_MARGIN_MM = 5;

/**
 * A TextElement with the stable identity the editor needs for list keys and
 * lookups. The id is editor-local; the .dotforge format tolerates it via its
 * index signature, so round-tripping through files preserves identity.
 */
export type EditorElement = TextElement & { id: string };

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

/** The document a fresh editor opens with. */
export function sampleDocument(): EditorDocument {
  return {
    width: 100,
    height: 150,
    elements: [createTextElement(5, 10, "Hello Dotforge")],
  };
}

/** Give every element an id of its own. */
function withIds(elements: TextElement[]): EditorElement[] {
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

function isValidDimension(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_DIMENSION_MM
  );
}

function isValidElement(value: unknown): value is TextElement {
  if (typeof value !== "object" || value === null) return false;
  const el = value as Record<string, unknown>;
  return (
    el.type === "text" &&
    typeof el.text === "string" &&
    typeof el.x === "number" &&
    Number.isFinite(el.x) &&
    typeof el.y === "number" &&
    Number.isFinite(el.y) &&
    typeof el.fontSize === "number" &&
    Number.isFinite(el.fontSize) &&
    el.fontSize > 0
  );
}

export function serializeDocument(doc: DotforgeDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseDocument(text: string): EditorDocument {
  const doc = JSON.parse(text) as Partial<Record<string, unknown>> | null;
  if (
    typeof doc !== "object" ||
    doc === null ||
    !isValidDimension(doc.width) ||
    !isValidDimension(doc.height) ||
    !Array.isArray(doc.elements) ||
    !doc.elements.every(isValidElement)
  ) {
    throw new Error("Not a valid .dotforge file");
  }
  const { width, height } = doc;
  const elements = withIds(doc.elements);
  return resizeDocument({ ...doc, width, height, elements }, width, height);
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
