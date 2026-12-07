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
  let failWrite = false;
  const io = {
    readState: () => state,
    readConfig: () => config,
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
  check(transition(io, ["--set", "leisure", "--dry-run"]).includes("Solicitar encerramento normal"), "opt-in por aplicativo");
  failQuit = true;
  performed = [];
  check(transition(io, ["--set", "leisure"]).includes("Figma: diálogo de salvamento"), "pendência de encerramento");
  check(transition(io, ["status", "--details"]).includes("Figma: diálogo de salvamento"), "pendência persistida");
  check(performed.join() === "quitApp,focus", "Foco independente do encerramento pendente");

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
  check(snapshot.mode === "leisure" && snapshot.issues.length === 1, "estado estruturado compartilhado");
  failWrite = true;
  performed = [];
  check(rejects(() => transition(io, ["--set", "work"]), "gravação indisponível") &&
    performed.length === 0, "sem efeitos se o estado não puder ser escrito");
  return `${checks} verificações da lógica passaram.`;
}
