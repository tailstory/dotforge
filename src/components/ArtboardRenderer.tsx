import { MAX_DIMENSION_MM } from "@dotforge/core";
import type {
  TargetedKeyboardEvent,
  TargetedMouseEvent,
  TargetedPointerEvent,
} from "preact";
import { useContext, useLayoutEffect, useRef } from "preact/hooks";
import type { EditorDocument, EditorElement } from "../lib/dotforge";
import { elementStyle } from "../lib/elementStyle";
import { UnitContext } from "../lib/units";
import ElementContent from "./ElementContent";
import LengthField from "./LengthField";
import type { Tool } from "./layout/ShapesToolbar";

const DRAG_THRESHOLD_PX = 3;
const PAGE_STEP = { mm: 1, in: 0.05 };
const NUDGE_MM = 1;
const NUDGE_LARGE_MM = 5;
const NUDGE_DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export default function ArtboardRenderer({
  doc,
  filled,
  selectedId,
  onSelect,
  onResize,
  onMoveElement,
  onAddElement,
  activeTool,
}: {
  doc: EditorDocument;
  /** The same label with its fields filled in, which is what shows. */
  filled: EditorDocument;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onResize: (width: number, height: number) => void;
  onMoveElement: (id: string, x: number, y: number) => void;
  onAddElement: (x: number, y: number) => void;
  activeTool: Tool;
}) {
  const unit = useContext(UnitContext);
  const paperRef = useRef<HTMLDivElement | null>(null);
  /** Where the pointer and the element were when the drag began. */
  const dragRef = useRef<{
    clientX: number;
    clientY: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  // Enter places something while a tool for it is on, but on a button it presses
  // that button. Leave the toolbar for the paper so Enter means the label. A
  // layout effect, so focus has moved before the next key.
  useLayoutEffect(() => {
    if (activeTool !== "select")
      paperRef.current?.focus({ preventScroll: true });
  }, [activeTool]);

  /** Millimetres per CSS pixel at the paper's rendered size. */
  function mmPerPx() {
    const width = paperRef.current?.getBoundingClientRect().width;
    return width ? doc.width / width : 1;
  }

  function clientToMm(clientX: number, clientY: number) {
    const rect = paperRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const scale = mmPerPx();
    return {
      x: (clientX - rect.left) * scale,
      y: (clientY - rect.top) * scale,
    };
  }

  /** Clamp an element's top-left so the element stays inside the paper. */
  function clampPosition(x: number, y: number, node: HTMLElement) {
    const rect = node.getBoundingClientRect();
    const scale = mmPerPx();
    return {
      x: Math.max(0, Math.min(doc.width - rect.width * scale, x)),
      y: Math.max(0, Math.min(doc.height - rect.height * scale, y)),
    };
  }

  function handleElementPointerDown(
    e: TargetedPointerEvent<HTMLDivElement>,
    el: EditorElement,
  ) {
    if (e.button !== 0) return;
    if (activeTool !== "select") return;
    onSelect(el.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      x: el.x,
      y: el.y,
      moved: false,
    };
  }

  function handleElementPointerMove(
    e: TargetedPointerEvent<HTMLDivElement>,
    el: EditorElement,
  ) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.clientX;
    const dy = e.clientY - drag.clientY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const scale = mmPerPx();
    const { x, y } = clampPosition(
      drag.x + dx * scale,
      drag.y + dy * scale,
      e.currentTarget,
    );
    onMoveElement(el.id, x, y);
  }

  function handleElementPointerCancel(el: EditorElement) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.moved) onMoveElement(el.id, drag.x, drag.y);
  }

  function handleElementKeyDown(
    e: TargetedKeyboardEvent<HTMLDivElement>,
    el: EditorElement,
  ) {
    if (activeTool !== "select") return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      onSelect(el.id);
      return;
    }
    const direction = NUDGE_DIRECTIONS[e.key];
    if (!direction) return;
    e.preventDefault();
    onSelect(el.id);
    const step = e.shiftKey ? NUDGE_LARGE_MM : NUDGE_MM;
    const next = clampPosition(
      el.x + direction[0] * step,
      el.y + direction[1] * step,
      e.currentTarget,
    );
    onMoveElement(el.id, next.x, next.y);
  }

  function handleCanvasClick(e: TargetedMouseEvent<HTMLDivElement>) {
    const target = e.target as Element;
    if (activeTool !== "select" && paperRef.current?.contains(target)) {
      // On an element too, so text can go on top of existing text.
      const { x, y } = clientToMm(e.clientX, e.clientY);
      onAddElement(x, y);
    } else if (!target.closest(".df-element, .df-page-size")) {
      onSelect(null);
    }
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter and Escape do the same from the keyboard (DocumentEditor).
    // biome-ignore lint/a11y/noStaticElementInteractions: Enter and Escape do the same from the keyboard (DocumentEditor).
    <div class="df-canvas" onClick={handleCanvasClick}>
      <div class="df-stage">
        <div class="df-page-size">
          <label htmlFor="df-artboard-width">
            W
            <LengthField
              id="df-artboard-width"
              class="df-input"
              value={doc.width}
              min={1}
              step={PAGE_STEP}
              max={MAX_DIMENSION_MM}
              onCommit={(v) => onResize(v, doc.height)}
            />
            <span class="df-sr-only">{unit}</span>
          </label>
          <label htmlFor="df-artboard-height">
            H
            <LengthField
              id="df-artboard-height"
              class="df-input"
              value={doc.height}
              min={1}
              step={PAGE_STEP}
              max={MAX_DIMENSION_MM}
              onCommit={(v) => onResize(doc.width, v)}
            />
            {unit}
          </label>
        </div>
        <div
          ref={paperRef}
          data-testid="artboard-paper"
          tabIndex={-1}
          class="df-paper"
          style={{
            width: `${doc.width}mm`,
            height: `${doc.height}mm`,
            cursor: activeTool !== "select" ? "crosshair" : undefined,
          }}
        >
          {filled.elements.map((el, i) => (
            // biome-ignore lint/a11y/useSemanticElements: A native button cannot host mm-positioned, draggable artboard content; role="button" + tabIndex + key handlers provide the equivalent semantics.
            <div
              key={el.id}
              role="button"
              tabIndex={0}
              aria-label={`${el.type === "text" ? "Text element" : "Barcode"}: ${el.text || doc.elements[i]?.text}`}
              class={`df-element${selectedId === el.id ? " is-selected" : ""}`}
              onPointerDown={(e) => handleElementPointerDown(e, el)}
              onKeyDown={(e) => handleElementKeyDown(e, el)}
              onPointerMove={(e) => handleElementPointerMove(e, el)}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onPointerCancel={() => handleElementPointerCancel(el)}
              style={{
                ...elementStyle(el),
                cursor: activeTool === "select" ? "move" : undefined,
              }}
            >
              <ElementContent element={el} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
