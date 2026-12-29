import type {
  BarcodeElement,
  BarcodeFormat,
  LabelElement,
} from "@dotforge/core";
import { code128, drawingSVG, ean13, upca } from "bwip-js/browser";

export const barcodeFormats: { id: BarcodeFormat; label: string }[] = [
  { id: "upca", label: "UPC-A" },
  { id: "ean13", label: "EAN-13" },
  { id: "code128", label: "Code 128" },
];

const encoders = { upca, ean13, code128 };

/** How long a value is with its check digit, which can be left out. */
const digits: Partial<Record<BarcodeFormat, number>> = { upca: 12, ean13: 13 };

/** bwip-js takes a height in millimetres, at 72 dots to the inch. */
const DOTS_PER_MM = 72 / 25.4;

export type Barcode =
  { svg: string; width: number; height: number } | { problem: string };

const drawn = new Map<string, Barcode>();

/**
 * Draw a barcode, or say why its text cannot be one. The size is in
 * millimetres, with the digits under the bars.
 */
export function drawBarcode(element: BarcodeElement): Barcode {
  const { format, text, barWidth, height } = element;
  const key = JSON.stringify([format, text, barWidth, height]);
  let barcode = drawn.get(key);
  if (!barcode) {
    barcode = encode(element);
    drawn.set(key, barcode);
  }
  return barcode;
}

/** Whether an element is a barcode whose text cannot be one. Blank is fine. */
export function hasBadBarcode(element: LabelElement) {
  return (
    element.type === "barcode" &&
    element.text.trim() !== "" &&
    "problem" in drawBarcode(element)
  );
}

function encode({ format, text, barWidth, height }: BarcodeElement): Barcode {
  const length = digits[format];
  if (length && !new RegExp(`^\\d{${length - 1},${length}}$`).test(text)) {
    return { problem: `Needs ${length - 1} or ${length} digits` };
  }
  try {
    const svg = encoders[format](
      {
        bcid: format,
        text,
        includetext: true,
        // Keeps the text just clear of the bars above it. The long bars of a
        // UPC or EAN run down between its digits.
        textyoffset: length ? -6 : -1,
        // One unit of the drawing is one bar of the narrowest width.
        scale: 1,
        height: height / barWidth / DOTS_PER_MM,
      },
      drawingSVG(),
    );
    const [, columns, rows] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg) ?? [];
    return {
      svg,
      width: Number(columns) * barWidth,
      height: Number(rows) * barWidth,
    };
  } catch (err) {
    // As in "bwipp.upcAbadCheckDigit#7498: Incorrect UPC check digit provided".
    const message = err instanceof Error ? err.message : String(err);
    return { problem: message.replace(/^bwipp\.\S+: /, "") };
  }
}
