import type { BarcodeElement } from "@dotforge/core";
import { drawBarcode } from "../lib/barcode";
import type { EditorElement } from "../lib/dotforge";

/** What an element looks like, on screen and in print. */
export default function ElementContent({
  element,
}: {
  element: EditorElement;
}) {
  if (element.type === "text") return <>{element.text}</>;
  if (element.text.trim() === "") return null;
  return <BarcodeContent element={element} />;
}

function BarcodeContent({ element }: { element: BarcodeElement }) {
  const barcode = drawBarcode(element);
  if ("problem" in barcode) {
    return (
      <div class="df-barcode-problem">
        <strong>{element.text}</strong>
        {barcode.problem}
      </div>
    );
  }
  return (
    <div
      // bwip-js draws the text as shapes, so none of it is markup.
      class="df-barcode"
      style={{ width: `${barcode.width}mm`, height: `${barcode.height}mm` }}
      dangerouslySetInnerHTML={{ __html: barcode.svg }}
    />
  );
}
