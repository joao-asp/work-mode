const modes = {work: "Modo Trabalho", leisure: "Modo Lazer"};
const categories = new Set(["professional", "personal", "mixed"]);

// These tools can host active jobs or personal sessions even without visible windows.
const protectedBundles = /^(com\.apple\.(terminal|safari$|finder)|com\.googlecode\.iterm2|com\.openai\.|com\.qoder\.|com\.google\.(chrome|antigravity|android\.studio)|com\.microsoft\.vscode|com\.apple\.dt\.xcode|dev\.warp\.|org\.mozilla\.|org\.torproject\.|app\.zen-browser\.|com\.microsoft\.edgemac|com\.brave\.browser|com\.opera\.|com\.vivaldi\.|company\.thebrowser\.|com\.docker\.|com\.canonical\.multipass|org\.virtualbox\.|org\.qbittorrent\.|org\.freedownloadmanager\.|com\.raycast\.|com\.apple\.shortcuts|net\.whatsapp\.|com\.deepseek\.|com\.qwen\.|com\.google\.geminimacos|io\.coressh\.)/i;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function parseArgs(args) {
  if (args[0] === "status") {
    assert(args.length === 1 || (args.length === 2 && ["--details", "--json"].includes(args[1])),
      "Uso: work-mode status [--details|--json]");
    return {status: true, details: args[1] === "--details", json: args[1] === "--json"};
  }
  if (args[0] === "history") {
    const flags = new Set(args.slice(1));
    assert(flags.size === args.length - 1 && [...flags].every(flag => ["--json", "--all"].includes(flag)),
      "Uso: work-mode history [--json] [--all]");
    return {history: true, json: flags.has("--json"), all: flags.has("--all")};
  }
  if (args[0] === "quit-reviewed") {
    assert(args.length === 2, "Uso: work-mode quit-reviewed <bundle-id>");
    return {reviewedBundle: args[1]};
  }
  let dry = false;
  let target;
  let expected;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === "--dry-run" && !dry) {
      dry = true;
    } else if (arg === "--set" && !target) {
      target = args[++index];
      assert(target === "work" || target === "leisure", "Use --set work ou --set leisure.");
    } else if (arg === "--from" && !expected) {
      expected = args[++index];
      assert(expected === "work" || expected === "leisure", "Use --from work ou --from leisure.");
    } else {
      throw new Error(`Argumento inválido: ${arg}. Consulte --help.`);
    }
  }
  return {dry, target, expected};
}

function validateConfig(config) {
  assert(config && Array.isArray(config.apps), "A configuração precisa de uma lista apps.");
  const seen = new Set();
  for (const app of config.apps) {
    assert(app && typeof app.name === "string" && app.name.trim() &&
      typeof app.bundleId === "string" && /^[a-z0-9][a-z0-9.-]*\.[a-z0-9.-]+$/i.test(app.bundleId) &&
      categories.has(app.category) && typeof app.openOnWork === "boolean" &&
      typeof app.quitOnLeisure === "boolean" &&
      (app.reviewOnLeisure === undefined || typeof app.reviewOnLeisure === "boolean"), "Entrada inválida em apps.");
    const id = app.bundleId.toLowerCase();
    assert(!seen.has(id), `Bundle ID duplicado: ${app.bundleId}.`);
    seen.add(id);
    if (app.quitOnLeisure) {
      assert(app.category === "professional" && !protectedBundles.test(id),
        `Encerramento bloqueado para ${app.name} (${app.bundleId}).`);
    }
    assert(app.category !== "personal" || !app.openOnWork, `Abertura bloqueada para app pessoal: ${app.name}.`);
  }
  assert(Array.isArray(config.urls) && config.urls.every(url =>
    typeof url === "string" && /^https?:\/\/[^\s/]+[^\s]*$/i.test(url)), "Use URLs HTTP(S) em urls.");
  assert(Array.isArray(config.directories) && config.directories.every(path =>
    typeof path === "string" && /^(\/|~\/)/.test(path)), "Use caminhos absolutos ou ~/ em directories.");
  const validShortcuts = group => group && [group.workShortcut, group.leisureShortcut].every(name =>
    name === null || (typeof name === "string" && name.trim()));
  assert(validShortcuts(config.focus), "Use nomes de atalhos ou null em focus.");
  assert(config.customization === undefined || validShortcuts(config.customization),
    "Use nomes de atalhos ou null em customization.");
  return config;
}

function planTransition(config, target) {
  const actions = target === "work"
    ? [
      ...config.apps.filter(app => app.openOnWork).map(app => ({kind: "openApp", label: app.name, value: app.bundleId})),
      ...config.urls.map(url => ({kind: "openURL", label: url, value: url})),
      ...config.directories.map(path => ({kind: "openDirectory", label: path, value: path}))
    ]
    : config.apps.filter(app => app.quitOnLeisure || app.reviewOnLeisure).map(app => ({
      kind: "reviewApp", label: app.name, value: app.bundleId, canQuit: app.quitOnLeisure
    }));
  const shortcut = target === "work" ? config.focus.workShortcut : config.focus.leisureShortcut;
  if (shortcut) actions.push({kind: "focus", label: shortcut, value: shortcut});
  const customization = config.customization?.[target === "work" ? "workShortcut" : "leisureShortcut"];
  if (customization) actions.push({kind: "customization", label: customization, value: customization});
  return actions;
}

function finishReviewedQuit(io, state, bundleId) {
  const pending = state?.pendingApps ?? [];
  const entry = pending.find(app => app.bundleId === bundleId && app.canQuit);
  assert(state?.mode === "leisure" && entry, "Nenhum encerramento aguardando revisão para esse aplicativo no Modo Lazer.");
  const app = validateConfig(io.readConfig()).apps.find(app => app.bundleId === bundleId && app.quitOnLeisure);
  assert(app, "Encerramento desabilitado na configuração atual.");
  try {
    io.perform({kind: "quitApp", value: app.bundleId});
  } catch (error) {
    io.writeState({...state, pendingApps: pending.map(item =>
      item === entry ? {...entry, reason: error.message} : item)});
    return `${app.name}: ${error.message}`;
  }
  io.writeState({...state, pendingApps: pending.filter(item => item !== entry)});
  return `${app.name}: nenhum encerramento pendente.`;
}

function transition(io, args) {
  const options = parseArgs(args);
  const state = io.readState();
  if (options.reviewedBundle) return finishReviewedQuit(io, state, options.reviewedBundle);
  if (options.history) return historyOutput(state, io.now(), options.json, options.all);
  const current = state ? state.mode : "leisure";
  const pendingApps = state?.pendingApps ?? [];
  const issuesText = state?.issues ?? [];
  const lastIssues = [...issuesText, ...pendingApps.map(app => `${app.name}: ${app.reason}`)];
  const status = modes[current] + (!state ? " (inicial)" : "") +
    (lastIssues.length ? ` · ${lastIssues.length} pendência(s)` : "");
  if (options.status) {
    if (options.json) {
      const now = io.now();
      const since = state?.modeSince ?? null;
      return JSON.stringify({
        mode: current, label: modes[current], issues: issuesText, pendingApps,
        elapsedMs: since === null ? null : Math.max(0, now - since),
        ...sessionSummary(state, now)
      });
    }
    return options.details ? [status, ...lastIssues].join("\n") : status;
  }

  assert(!options.expected || options.expected === current, "O modo mudou. Consulte o estado atual e tente novamente.");
  const target = options.target || (current === "work" ? "leisure" : "work");
  const config = validateConfig(io.readConfig());
  const actions = planTransition(config, target);
  if (options.dry) {
    const verbs = {openApp: "Abrir app", reviewApp: "Verificar app para revisão", openURL: "Abrir URL",
      openDirectory: "Abrir pasta", focus: "Executar atalho de Foco", customization: "Executar atalho opcional"};
    const lines = actions.map(action => `- ${verbs[action.kind]}: ${action.label}`);
    if (target === "leisure" && !actions.some(action => action.canQuit)) {
      lines.push("- Encerramentos desativados na configuração.");
    }
    if (!actions.some(action => action.kind === "focus")) lines.push("- Foco sem atalho configurado.");
    return [`Simulação · ${modes[current]} → ${modes[target]}`, ...lines].join("\n");
  }

  const next = changeMode(state, target, io.now());
  // Record the logical transition and the session together before invoking external apps.
  io.writeState({...next, issues: ["Transição interrompida. Consulte o estado dos apps e repita o modo desejado com --set."]});
  const issues = [];
  const reviews = [];
  for (const action of actions) {
    if (action.kind === "reviewApp") {
      let reason = action.canQuit
        ? "confirme que está ocioso antes de solicitar o encerramento"
        : "revise este app antes de encerrar manualmente";
      try {
        if (!io.isAppRunning(action.value)) continue;
      } catch (error) {
        reason = error.message;
      }
      reviews.push({name: action.label, bundleId: action.value, reason, canQuit: action.canQuit});
      continue;
    }
    try {
      io.perform(action);
    } catch (error) {
      issues.push(`${action.label}: ${error.message}`);
    }
  }
  io.writeState({...next, issues, pendingApps: reviews});
  const messages = [...issues, ...reviews.map(app => `${app.name}: ${app.reason}`)];
  const message = target === "work" ? "Modo Trabalho ativado." : "Modo Lazer ativado. Expediente encerrado.";
  if (!messages.length) return message;
  const extra = messages.length > 1 ? ` (+${messages.length - 1}; consulte work-mode status --details)` : "";
  return `${modes[target]} com pendências · ${messages[0]}${extra}`;
}
