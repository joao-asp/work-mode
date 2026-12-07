import { Color, getPreferenceValues, Icon, MenuBarExtra, openExtensionPreferences } from "@raycast/api";
import { useEffect, useState } from "react";
import { type Preferences, readStatus, type Status } from "./backend";

export default function WorkModeMenu() {
  const { showTitle = true } = getPreferenceValues<Preferences>();
  const [status, setStatus] = useState<Status>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void readStatus().then(
      (value) => { if (active) setStatus(value); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, []);

  const label = status?.label ?? "Work Mode";
  return (
    <MenuBarExtra
      icon={status ? (status.mode === "work" ? { source: "work-mode.png", tintColor: Color.PrimaryText } : Icon.Moon) : Icon.QuestionMark}
      title={showTitle ? label : undefined}
      tooltip={label}
      isLoading={!status && !failed}
    >
      <MenuBarExtra.Item title={failed ? "Estado indisponível" : label} />
      <MenuBarExtra.Item title="Preferências do indicador" icon={Icon.Gear} onAction={openExtensionPreferences} />
    </MenuBarExtra>
  );
}
