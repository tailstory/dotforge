import {
  Download,
  FolderOpen,
  Menu,
  Printer,
  Settings,
  Sheet,
} from "lucide-preact";
import { useRef } from "preact/hooks";
import type { UnitId } from "../../lib/units";
import ToolbarIcon from "../ToolbarIcon";
import SettingsMenu from "./SettingsMenu";

const MENU_ID = "df-menu";

export default function MainMenu({
  onDownload,
  onUploadFile,
  onOpenSpreadsheet,
  onPrint,
  onSelectUnit,
}: {
  onDownload: () => void;
  onUploadFile: (file: File) => void;
  onOpenSpreadsheet: (file: File) => void;
  onPrint: () => void;
  onSelectUnit: (unit: UnitId) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const spreadsheetRef = useRef<HTMLInputElement>(null);

  return (
    <div class="df-float-left">
      <div class="df-panel df-menu-trigger">
        <ToolbarIcon label="Menu" icon={Menu} popovertarget={MENU_ID} />
      </div>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys pressed in the menu stay in it, away from the editor's shortcuts. */}
      <div
        ref={menuRef}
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

        <button
          type="button"
          class="df-menu-item"
          onClick={() => {
            // Closed first, so focus goes back to the menu button after.
            menuRef.current?.hidePopover();
            settingsRef.current?.showPopover();
          }}
        >
          <Settings size={16} strokeWidth={1.5} aria-hidden="true" />
          Settings…
        </button>
      </div>

      <SettingsMenu menuRef={settingsRef} onSelectUnit={onSelectUnit} />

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
