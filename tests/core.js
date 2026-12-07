function run() {
  let checks = 0;
  function check(condition, label) {
    assert(condition, label);
    checks++;
  }

  const professional = {name: "Figma", bundleId: "com.figma.Desktop", category: "professional",
    openOnWork: true, quitOnLeisure: false};
  const config = {apps: [professional], urls: ["https://example.org/work"], directories: ["~/Work"],
    focus: {workShortcut: "Work On", leisureShortcut: "Work Off"}};
  let state = null;
  let performed = [];
  let writes = 0;
  let failQuit = false;
  let appRunning = true;
  let failInspection = false;
  let failWrite = false;
  let now = new Date(2026, 11, 7, 9).getTime();
  const io = {
    now: () => now,
    readState: () => state,
    readConfig: () => config,
    isAppRunning: () => {
      if (failInspection) throw new Error("atividade desconhecida");
      return appRunning;
    },
    writeState: value => {
      if (failWrite) throw new Error("gravação indisponível");
      state = value;
      writes++;
    },
    perform: action => {
      performed.push(action.kind);
      if (failQuit && action.kind === "quitApp") throw new Error("diálogo de salvamento");
    }
  };
  function rejects(callback, expected) {
    try {
      callback();
    } catch (error) {
      return error.message.includes(expected);
    }
    return false;
  }

  check(transition(io, ["status"]).includes("Lazer (inicial)"), "estado inicial");
  check(transition(io, ["--dry-run"]).includes("Abrir app: Figma"), "simulação de trabalho");
  check(transition(io, ["--dry-run", "--set", "leisure"]).includes("Encerramentos desativados"), "revisão pendente");
  check(state === null && performed.length === 0 && writes === 0, "simulação sem efeitos");
  check(transition(io, []).includes("Trabalho ativado") && state.mode === "work", "transição de trabalho");
  check(performed.join() === "openApp,openURL,openDirectory,focus", "abertura e foco na ordem planejada");
  performed = [];
  check(transition(io, []).includes("Lazer ativado") && state.mode === "leisure", "transição de lazer");
  check(performed.join() === "focus", "lazer sem encerramento antes da revisão");
  professional.quitOnLeisure = true;
  check(transition(io, ["--set", "leisure", "--dry-run"]).includes("Verificar app para revisão"), "opt-in por aplicativo");
  failQuit = true;
  performed = [];
  check(transition(io, ["--set", "leisure"]).includes("confirme que está ocioso") &&
    performed.join() === "focus", "app aberto preservado até revisão");
  professional.quitOnLeisure = false;
  check(rejects(() => transition(io, ["quit-reviewed", professional.bundleId]), "desabilitado"), "revogação da aprovação");
  professional.quitOnLeisure = true;
  check(transition(io, ["quit-reviewed", professional.bundleId]).includes("diálogo de salvamento"), "pendência de encerramento");
  check(transition(io, ["status", "--details"]).includes("Figma: diálogo de salvamento"), "pendência persistida");
  check(performed.join() === "focus,quitApp", "pedido de encerramento exige revisão");
  failInspection = true;
  check(transition(io, ["--set", "leisure"]).includes("atividade desconhecida"), "inspeção inconclusiva preserva o app");
  failInspection = false;
  appRunning = false;
  check(!transition(io, ["--set", "leisure"]).includes("pendências"), "app fechado fica fora da lista");
  appRunning = true;
  professional.quitOnLeisure = false;
  professional.reviewOnLeisure = true;
  check(transition(io, ["--set", "leisure"]).includes("revise este app"), "revisão sem pedir encerramento");
  check(rejects(() => transition(io, ["quit-reviewed", professional.bundleId]), "Nenhum encerramento"), "revisão manual preserva o app");

  const base = {...professional, category: "professional", quitOnLeisure: true};
  for (const bundleId of ["com.googlecode.iterm2", "com.apple.Safari", "com.microsoft.VSCode",
    "com.openai.codex", "com.qoder.app", "com.google.antigravity", "com.docker.docker"]) {
    check(rejects(() => validateConfig({...config, apps: [{...base, bundleId}]}), "Encerramento bloqueado"), bundleId);
  }
  for (const category of ["personal", "mixed"]) {
    check(rejects(() => validateConfig({...config, apps: [{...base, category}]}), "Encerramento bloqueado"), category);
  }
  check(rejects(() => validateConfig({...config, apps: [{...base, category: "personal", quitOnLeisure: false}]}),
    "Abertura bloqueada"), "app pessoal");
  check(rejects(() => parseArgs(["--set", "unknown"]), "Use --set"), "validação de argumentos");
  const beforeStale = writes;
  check(rejects(() => transition(io, ["--from", "work"]), "O modo mudou") && writes === beforeStale,
    "menu desatualizado não reaplica uma transição");
  const snapshot = JSON.parse(transition(io, ["status", "--json"]));
  check(snapshot.mode === "leisure" && snapshot.pendingApps.length === 1, "estado estruturado compartilhado");
  professional.quitOnLeisure = true;
  professional.reviewOnLeisure = false;
  failQuit = false;
  transition(io, ["--set", "leisure"]);
  check(transition(io, ["quit-reviewed", professional.bundleId]).includes("nenhum encerramento pendente") &&
    state.pendingApps.length === 0, "encerramento revisado resolve a pendência");
  failWrite = true;
  performed = [];
  check(rejects(() => transition(io, ["--set", "work"]), "gravação indisponível") &&
    performed.length === 0, "sem efeitos se o estado não puder ser escrito");
  config.customization = {workShortcut: "Layout Trabalho", leisureShortcut: null};
  check(transition(io, ["--dry-run", "--set", "work"]).includes("Executar atalho opcional: Layout Trabalho"),
    "personalização optativa entra no plano");
  check(!transition(io, ["--dry-run", "--set", "leisure"]).includes("Layout Trabalho"),
    "personalização respeita o modo escolhido");
  const sunday = new Date(2026, 11, 6, 23, 30).getTime();
  const midnight = new Date(2026, 11, 7).getTime();
  const running = changeMode(null, "work", sunday);
  check(changeMode(running, "work", midnight).modeSince === sunday, "reaplicação não reinicia relógio");
  const end = midnight + 30 * 60000;
  check(sessionSummary(running, end).todayMs === 30 * 60000, "sessão em andamento cruza a meia-noite");
  const closed = changeMode(running, "leisure", end);
  check(closed.sessions[0].end - closed.sessions[0].start === 60 * 60000, "sessão completa com duração");
  const totals = sessionSummary(closed, end);
  check(totals.todayMs === 30 * 60000 && totals.weekMs === 30 * 60000, "totais no calendário local com semana na segunda");
  check(changeMode(closed, "leisure", end + 60000).sessions.length === 1, "repetir lazer não duplica sessões");
  check(changeMode({mode: "work", issues: []}, "leisure", end).sessions.length === 0, "estado V1 não inventa data");
  check(changeMode(running, "leisure", sunday - 60000).sessions[0].end === sunday, "relógio atrasado não gera duração negativa");
  const history = JSON.parse(historyOutput(closed, end, true, false));
  check(history.sessions[0].durationMs === 60 * 60000, "histórico estruturado inclui duração");
  return `${checks} verificações da lógica passaram.`;
}
