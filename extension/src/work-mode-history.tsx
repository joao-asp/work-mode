import { Detail } from "@raycast/api";
import { useEffect, useState } from "react";
import { type History, readHistory } from "./backend";
import { duration } from "./format";

const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default function WorkModeHistory() {
  const [history, setHistory] = useState<History>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void readHistory().then(setHistory, () => setFailed(true));
  }, []);

  const rows = history?.sessions.map(({ start, end, durationMs }) =>
    `| ${date.format(start)} | ${date.format(end)} | ${duration(durationMs)} |`,
  );
  const markdown = !history
    ? failed ? "Não foi possível consultar o histórico local." : ""
    : [
        `**Hoje** · ${duration(history.todayMs)}    **Nesta semana** · ${duration(history.weekMs)}`,
        "",
        ...(rows?.length ? ["| Início | Encerramento | Duração |", "| --- | --- | ---: |", ...rows] : ["Nenhuma sessão concluída."]),
      ].join("\n");
  return <Detail isLoading={!history && !failed} markdown={markdown} />;
}
