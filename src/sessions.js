function validTimestamp(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
}

function validateSessions(state, path) {
  assert(state.modeSince == null || validTimestamp(state.modeSince), `Data de início inválida em ${path}.`);
  assert(state.sessions === undefined || (Array.isArray(state.sessions) && state.sessions.every(session =>
    session && validTimestamp(session.start) && validTimestamp(session.end) && session.end >= session.start)),
  `Histórico inválido em ${path}.`);
}

function changeMode(state, target, now) {
  const start = state?.modeSince ?? null;
  const sessions = state?.sessions ?? [];
  if (state?.mode === target && start !== null) return {mode: target, modeSince: start, sessions};
  if (state?.mode === "work" && target === "leisure" && start !== null) {
    return {mode: target, modeSince: now, sessions: [...sessions, {start, end: Math.max(start, now)}]};
  }
  return {mode: target, modeSince: now, sessions};
}

function sessionSummary(state, now) {
  const date = new Date(now);
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const monday = new Date(midnight);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const sessions = state?.sessions ?? [];
  const since = state?.modeSince ?? null;
  const active = state?.mode === "work" && since !== null ? { start: since, end: Math.max(since, now) } : null;
  const countSince = (boundary) => {
    const overlaps = ({start, end}) => Math.max(0, Math.min(end, now) - Math.max(start, boundary));
    return sessions.reduce((total, session) => total + overlaps(session), active ? overlaps(active) : 0);
  };
  return {
    todayMs: countSince(midnight.getTime()),
    weekMs: countSince(monday.getTime())
  };
}

function historyOutput(state, now, structured, all) {
  const sessions = (all ? (state?.sessions ?? []) : (state?.sessions ?? []).slice(-20)).slice().reverse()
    .map(session => ({...session, durationMs: session.end - session.start}));
  const summary = sessionSummary(state, now);
  if (structured) return JSON.stringify({...summary, sessions});
  const format = new Intl.DateTimeFormat("pt-BR", {dateStyle: "short", timeStyle: "short"});
  const duration = (ms) => {
    const minutes = Math.floor(ms / 60000);
    return `${Math.floor(minutes / 60)}h ${minutes % 60}min`;
  };
  return [
    `Hoje: ${duration(summary.todayMs)} · Nesta semana: ${duration(summary.weekMs)}`,
    ...sessions.map(({start, end, durationMs}) => `${format.format(start)} → ${format.format(end)} · ${duration(durationMs)}`),
    ...(sessions.length ? [] : ["Nenhuma sessão de trabalho concluída."])
  ].join("\n");
}
