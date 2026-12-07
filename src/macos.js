ObjC.import("AppKit");

const files = $.NSFileManager.defaultManager;
const workspace = $.NSWorkspace.sharedWorkspace;

function readJSON(path) {
  const content = ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null));
  assert(typeof content === "string", `Não foi possível ler ${path}.`);
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`JSON inválido em ${path}: ${error.message}`);
  }
}

function readState(path) {
  if (!files.fileExistsAtPath(path)) return null;
  const state = readJSON(path);
  assert(state && ["work", "leisure"].includes(state.mode) && Array.isArray(state.issues) &&
    state.issues.every(issue => typeof issue === "string"), `Estado inválido em ${path}.`);
  assert(state.pendingApps === undefined || (Array.isArray(state.pendingApps) &&
    state.pendingApps.every(app => app && typeof app.bundleId === "string" && typeof app.name === "string" &&
      typeof app.reason === "string" && typeof app.canQuit === "boolean")), `Pendências inválidas em ${path}.`);
  validateSessions(state, path);
  return state;
}

function writeState(path, state) {
  const content = $.NSString.stringWithString(JSON.stringify(state, null, 2) + "\n");
  assert(content.writeToFileAtomicallyEncodingError(path, true, $.NSUTF8StringEncoding, null),
    `Não foi possível gravar o estado em ${path}.`);
}

function runTool(path, args, failure, capture = false) {
  const task = $.NSTask.alloc.init;
  const destination = capture ? $.NSPipe.pipe : $.NSFileHandle.fileHandleWithNullDevice;
  task.launchPath = path;
  task.arguments = args;
  task.standardOutput = destination;
  task.standardError = $.NSFileHandle.fileHandleWithNullDevice;
  task.launch;
  const data = capture ? destination.fileHandleForReading.readDataToEndOfFile : null;
  task.waitUntilExit;
  assert(task.terminationStatus === 0, failure);
  return capture ? ObjC.unwrap($.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding)) : undefined;
}

function runningApps(bundleId) {
  assert(workspace.runningApplications.count > 0, "sessão gráfica indisponível; pedido de encerramento não enviado.");
  return $.NSRunningApplication.runningApplicationsWithBundleIdentifier(bundleId);
}

function quitApp(bundleId) {
  const matches = runningApps(bundleId);
  const pending = [];
  const failures = [];
  for (let index = 0; index < matches.count; index++) {
    const app = matches.objectAtIndex(index);
    if (app.terminated) continue;
    const pid = app.processIdentifier;
    const processes = runTool("/bin/ps", ["-axo", "ppid="], "não foi possível verificar os processos associados.", true);
    if (processes.trim().split(/\s+/).includes(String(pid))) {
      failures.push("mantido aberto porque há processos filhos ativos");
    } else if (!app.terminate) {
      failures.push("o macOS recusou o pedido de encerramento normal");
    } else {
      pending.push(app);
    }
  }
  const deadline = Date.now() + 5000;
  while (pending.some(app => !app.terminated) && Date.now() < deadline) {
    $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(0.15));
  }
  if (pending.some(app => !app.terminated)) {
    failures.push("encerramento ainda pendente; verifique se há um diálogo no app");
  }
  assert(!failures.length, failures.join(". ") + ".");
}

function perform(action) {
  switch (action.kind) {
    case "openApp":
      runTool("/usr/bin/open", ["-b", action.value], "o macOS não conseguiu abrir o app pelo Bundle ID.");
      break;
    case "openURL":
      runTool("/usr/bin/open", [action.value], "o macOS não conseguiu abrir a URL.");
      break;
    case "openDirectory": {
      const path = ObjC.unwrap($.NSString.stringWithString(action.value).stringByExpandingTildeInPath);
      const directory = Ref();
      assert(files.fileExistsAtPathIsDirectory(path, directory) && directory[0], "pasta indisponível.");
      runTool("/usr/bin/open", [path], "o macOS não conseguiu abrir a pasta.");
      break;
    }
    case "quitApp":
      quitApp(action.value);
      break;
    case "focus":
    case "customization":
      runTool("/usr/bin/shortcuts", ["run", action.value], "falha ao executar o atalho.");
      break;
  }
}

function run(argv) {
  const [configPath, statePath, legacyStatePath, ...args] = argv;
  return transition({
    now: Date.now,
    readState: () => readState(statePath) ?? (legacyStatePath ? readState(legacyStatePath) : null),
    writeState: state => writeState(statePath, state),
    readConfig: () => readJSON(configPath),
    isAppRunning: bundleId => runningApps(bundleId).count > 0,
    perform
  }, args);
}
