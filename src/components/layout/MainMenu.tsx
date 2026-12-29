import { Download, FolderOpen, Menu, Printer, Sheet } from "lucide-preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyTheme,
  matchBrowserColor,
  readTheme,
  saveTheme,
  type ThemeId,
  themes,
} from "../../lib/theme";
import ToolbarIcon from "../ToolbarIcon";

const MENU_ID = "df-menu";

export default function MainMenu({
  onDownload,
  onUploadFile,
  onOpenSpreadsheet,
  onPrint,
}: {
  onDownload: () => void;
  onUploadFile: (file: File) => void;
  onOpenSpreadsheet: (file: File) => void;
  onPrint: () => void;
}) {
  const [theme, setTheme] = useState<ThemeId>("system");
  const fileRef = useRef<HTMLInputElement>(null);
  const spreadsheetRef = useRef<HTMLInputElement>(null);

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
    <div class="df-float-left">
      <div class="df-panel df-menu-trigger">
        <ToolbarIcon label="Menu" icon={Menu} popovertarget={MENU_ID} />
      </div>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys pressed in the menu stay in it, away from the editor's shortcuts. */}
      <div
        id={MENU_ID}
        popover="auto"
        class="df-panel df-menu"
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          autofocus
          class="df-menu-item"
          popovertarget={MENU_ID}
          popovertargetaction="hide"
          onClick={() => fileRef.current?.click()}
        >
          <FolderOpen size={16} strokeWidth={1.5} aria-hidden="true" />
          Open…
        </button>
        <button
          type="button"
          class="df-menu-item"
          popovertarget={MENU_ID}
          popovertargetaction="hide"
          onClick={() => spreadsheetRef.current?.click()}
        >
          <Sheet size={16} strokeWidth={1.5} aria-hidden="true" />
          Open spreadsheet…
        </button>
        <button
          type="button"
          class="df-menu-item"
          popovertarget={MENU_ID}
          popovertargetaction="hide"
          onClick={onDownload}
        >
          <Download size={16} strokeWidth={1.5} aria-hidden="true" />
          Download .dotforge
        </button>
        <button
          type="button"
          class="df-menu-item"
          popovertarget={MENU_ID}
          popovertargetaction="hide"
          onClick={onPrint}
        >
          <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
          Print…
        </button>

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

      <input
        ref={fileRef}
        type="file"
        accept=".dotforge,application/json"
        style={{ display: "none" }}
        onChange={(e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (file) onUploadFile(file);
          input.value = "";
        }}
      />
      <input
        ref={spreadsheetRef}
        type="file"
        accept=".csv,.tsv,.txt,.xlsx,.xlsm,.xlsb,.xls,.ods"
        style={{ display: "none" }}
        onChange={(e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (file) onOpenSpreadsheet(file);
          input.value = "";
        }}
      />
    </div>
  );
}
