import { Color, getPreferenceValues, Icon, MenuBarExtra, open, openExtensionPreferences } from "@raycast/api";
import { join } from "node:path";
import { useEffect, useRef, useState } from "react";
import { type Mode, type Preferences, projectDirectory, readStatus, type Status, toggle } from "./backend";

const workIcon = { source: "work-mode.png", tintColor: Color.PrimaryText };

export default function WorkModeMenu() {
  const { showTitle = true } = getPreferenceValues<Preferences>();
  const [status, setStatus] = useState<Status>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const revision = useRef(0);

  async function refresh() {
    const request = ++revision.current;
    try {
      const value = await readStatus();
      if (request === revision.current) {
        setStatus(value);
        setFailed(false);
      }
    } catch {
      if (request === revision.current) setFailed(true);
    }
  }

  useEffect(() => {
    void refresh();
    // Raycast keeps this command mounted only while its menu is open or loading.
    const interval = setInterval(() => void refresh(), 5000);
    return () => {
      clearInterval(interval);
      revision.current++;
    };
  }, []);

  async function switchMode(current: Mode) {
    setBusy(true);
    setActionError(undefined);
    try {
      await toggle(current);
    } catch (error) {
      const stderr = (error as { stderr?: string }).stderr;
      setActionError(stderr?.trim().split("\n").at(-1) || "Não foi possível alternar o modo.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  const label = status?.label ?? "Work Mode";
  const title = failed ? "Estado indisponível" : label;
  return (
    <MenuBarExtra
      icon={status ? (status.mode === "work" ? workIcon : Icon.Moon) : Icon.QuestionMark}
      title={showTitle ? label : undefined}
      tooltip={title}
      isLoading={!status && !failed}
    >
      {status && !failed && (
        <MenuBarExtra.Item
          title={busy ? "Alternando…" : status.mode === "work" ? "Encerrar expediente" : "Iniciar expediente"}
          icon={status.mode === "work" ? Icon.Stop : Icon.Play}
          onAction={busy ? undefined : () => switchMode(status.mode)}
        />
      )}
      <MenuBarExtra.Item title={title} />
      {actionError && <MenuBarExtra.Item title={actionError} icon={Icon.ExclamationMark} />}
      {status?.issues.length ? (
        <MenuBarExtra.Submenu title="Pendências" icon={Icon.ExclamationMark}>
          {status.issues.map((issue, index) => <MenuBarExtra.Item key={index} title={issue} />)}
        </MenuBarExtra.Submenu>
      ) : undefined}
      <MenuBarExtra.Separator />
      <MenuBarExtra.Item title="Configuração de aplicativos" icon={Icon.Document} onAction={() => open(join(projectDirectory(), "config.json"))} />
      <MenuBarExtra.Item title="Preferências do indicador" icon={Icon.Gear} onAction={openExtensionPreferences} />
    </MenuBarExtra>
  );
}
