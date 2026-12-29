import { Trash2 } from "lucide-preact";
import { barcodeFormats } from "../../lib/barcode";
import type { EditorElement } from "../../lib/dotforge";
import NumberField from "../NumberField";

export default function PropertiesPanel({
  element,
  onChange,
  onDelete,
}: {
  element: EditorElement;
  onChange: (element: EditorElement) => void;
  onDelete: () => void;
}) {
  return (
    <fieldset
      aria-label={
        element.type === "text" ? "Text properties" : "Barcode properties"
      }
      class="df-panel df-props-panel"
    >
      <label class="df-field df-field-text">
        Text
        <input
          type="text"
          class="df-input"
          value={element.text}
          onInput={(e) => onChange({ ...element, text: e.currentTarget.value })}
        />
      </label>

      {element.type === "text" ? (
        <SizeField
          id="df-font-size"
          label="Font size"
          value={element.fontSize}
          step={0.1}
          onCommit={(fontSize) => onChange({ ...element, fontSize })}
        />
      ) : (
        <>
          <label class="df-field df-field-size">
            Type
            <select
              class="df-input"
              value={element.format}
              onChange={(e) => {
                const chosen = e.currentTarget.value;
                const format = barcodeFormats.find(({ id }) => id === chosen);
                if (format) onChange({ ...element, format: format.id });
              }}
            >
              {barcodeFormats.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <SizeField
            id="df-bar-width"
            label="Narrowest bar"
            value={element.barWidth}
            step={0.125}
            onCommit={(barWidth) => onChange({ ...element, barWidth })}
          />
          <SizeField
            id="df-bar-height"
            label="Height"
            value={element.height}
            step={1}
            onCommit={(height) => onChange({ ...element, height })}
          />
        </>
      )}

      <hr />

      <button
        type="button"
        class="df-danger-btn"
        aria-label="Delete"
        aria-keyshortcuts="Delete Backspace"
        onClick={onDelete}
      >
        <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
        <span class="df-danger-label">Delete</span>
        <kbd class="df-kbd">Del</kbd>
      </button>
    </fieldset>
  );
}

function SizeField({
  id,
  label,
  value,
  step,
  onCommit,
}: {
  id: string;
  label: string;
  value: number;
  step: number;
  onCommit: (value: number) => void;
}) {
  return (
    <label class="df-field df-field-size" htmlFor={id}>
      {label}
      <span class="df-input df-input-affix">
        <NumberField
          id={id}
          value={value}
          min={Math.min(step, 0.1)}
          step={step}
          live
          onCommit={onCommit}
        />
        mm
      </span>
    </label>
  );
}
