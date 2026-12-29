import { useContext } from "preact/hooks";
import { fromMm, toMm, UnitContext, type UnitId } from "../lib/units";
import NumberField from "./NumberField";

/** A number field for a length in millimetres, in the unit the person chose. */
export default function LengthField({
  id,
  class: className = "",
  value,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  step,
  live = false,
  onCommit,
}: {
  id: string;
  class?: string;
  value: number;
  /** In millimetres, like `max` and the value. */
  min?: number;
  max?: number;
  /** What an arrow key adds, in each unit. */
  step: Record<UnitId, number>;
  live?: boolean;
  onCommit: (value: number) => void;
}) {
  const unit = useContext(UnitContext);
  // Steps count from the minimum, so it has to be one of them.
  const firstStep = Math.ceil(fromMm(min, unit) / step[unit]) * step[unit];
  return (
    <NumberField
      id={id}
      class={className}
      value={fromMm(value, unit)}
      min={firstStep}
      max={fromMm(max, unit)}
      step={step[unit]}
      live={live}
      onCommit={(next) => {
        const mm = toMm(next, unit);
        if (mm > 0) onCommit(mm);
      }}
    />
  );
}
