import type { RefObject } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";
import {
  applyTheme,
  matchBrowserColor,
  readTheme,
  saveTheme,
  type ThemeId,
  themes,
} from "../../lib/theme";
import { UnitContext, type UnitId, units } from "../../lib/units";

export default function SettingsMenu({
  menuRef,
  onSelectUnit,
}: {
  menuRef: RefObject<HTMLDivElement | null>;
  onSelectUnit: (unit: UnitId) => void;
}) {
  const unit = useContext(UnitContext);
  const [theme, setTheme] = useState<ThemeId>("system");

  // The page is built without knowing the saved theme.
  useEffect(() => {
    setTheme(readTheme());
    matchBrowserColor();
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", matchBrowserColor);
    return () => system.removeEventListener("change", matchBrowserColor);
  }, []);

  function handleSelectTheme(id: ThemeId) {
    setTheme(id);
    saveTheme(id);
    applyTheme(id);
  }

  return (
    <div
      ref={menuRef}
      popover="auto"
      role="dialog"
      aria-label="Settings"
      tabIndex={-1}
      autofocus
      class="df-panel df-menu"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div class="df-menu-label" aria-hidden="true">
        Units
      </div>
      <fieldset aria-label="Units" class="df-segments">
        {units.map(({ id, label }) => (
          <label key={id} class="df-segment">
            <input
              type="radio"
              name="unit"
              class="df-sr-only"
              checked={unit === id}
              onChange={() => onSelectUnit(id)}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <hr />

      <div class="df-menu-label" aria-hidden="true">
        <span>Theme</span>
        <span class="df-menu-label-value">
          {themes.find(({ id }) => id === theme)?.label}
        </span>
      </div>
      <fieldset aria-label="Theme" class="df-swatches">
        {themes.map(({ id, label }) => (
          <label key={id} title={label} class="df-swatch-btn">
            <input
              type="radio"
              name="theme"
              class="df-sr-only"
              aria-label={label}
              checked={theme === id}
              onChange={() => handleSelectTheme(id)}
            />
            {/* A swatch wears its theme's class, so it paints with that
                theme's own --bg and --accent. */}
            {id === "system" ? (
              <span class="df-swatch df-swatch-system">
                <span class="df-swatch-half theme-light" />
                <span class="df-swatch-half theme-dark" />
              </span>
            ) : (
              <span class={`df-swatch theme-${id}`}>
                <span class="df-swatch-dot" />
              </span>
            )}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
