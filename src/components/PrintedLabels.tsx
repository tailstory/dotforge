import type { EditorDocument } from "../lib/dotforge";
import { elementStyle } from "../lib/elementStyle";
import ElementContent from "./ElementContent";

/** Labels laid out for the printer, one to a page of the label's own size. */
export default function PrintedLabels({
  labels,
}: {
  labels: EditorDocument[];
}) {
  const [first] = labels;
  if (!first) return null;
  const { width, height } = first;
  return (
    <>
      <style>{`@page { size: ${width}mm ${height}mm; margin: 0; }`}</style>
      {labels.map((label, i) => (
        <div
          key={i}
          class="df-print-page"
          style={{ width: `${width}mm`, height: `${height}mm` }}
        >
          {label.elements.map((el) => (
            <div key={el.id} class="df-element" style={elementStyle(el)}>
              <ElementContent element={el} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
