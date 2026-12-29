import type { TextElement } from "@dotforge/core";
import type { CSSProperties } from "preact";
import type { EditorElement } from "./dotforge";

/** The space `.df-element` leaves on both sides together: 4px, in mm. */
const PADDING_MM = (4 * 25.4) / 96;

/** Where an element goes and how its text is set, on screen and in print. */
export function elementStyle(el: EditorElement): CSSProperties {
  const place = { left: `${el.x}mm`, top: `${el.y}mm` };
  if (el.type !== "text") return place;
  return {
    ...place,
    fontSize: `${fittedFontSize(el)}mm`,
    ...(el.bold && { fontWeight: "bold" }),
    ...(el.width && {
      width: `${el.width}mm`,
      textAlign: el.align ?? "left",
      whiteSpace: "nowrap",
    }),
  };
}

/** The element's font size, or the largest that its width has room for. */
function fittedFontSize({ text, fontSize, bold, width }: TextElement) {
  if (!width) return fontSize;
  const needed = textWidth(text, bold) * fontSize;
  const room = Math.max(width - PADDING_MM, 0);
  return needed > room ? (fontSize * room) / needed : fontSize;
}

let canvas: CanvasRenderingContext2D | null = null;

/** How wide text is, as a multiple of its font size. */
function textWidth(text: string, bold = false) {
  canvas ??= document.createElement("canvas").getContext("2d");
  if (!canvas) return 0;
  // Large, because glyphs at small sizes are rounded to whole pixels.
  canvas.font = `${bold ? "bold " : ""}1000px sans-serif`;
  return canvas.measureText(text).width / 1000;
}
