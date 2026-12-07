#!/bin/bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$root"
tmp="$(/usr/bin/mktemp -d)"
trap '/bin/rm -rf -- "$tmp"' EXIT

/bin/bash -n work-mode
for script in raycast/*.sh; do /bin/bash -n "$script"; done
/usr/bin/osascript -l JavaScript -e "$(/bin/cat src/core.js src/sessions.js tests/core.js)"

export WORK_MODE_STATE_DIR="$tmp/state"
export WORK_MODE_CONFIG="$tmp/config.json"
cat > "$WORK_MODE_CONFIG" <<'JSON'
{"apps":[{"name":"App de teste","bundleId":"local.test.fixture","category":"professional","openOnWork":true,"quitOnLeisure":false}],"urls":[],"directories":[],"focus":{"workShortcut":null,"leisureShortcut":null}}
JSON
./work-mode --dry-run | /usr/bin/grep -q 'App de teste'
./work-mode --dry-run --set leisure | /usr/bin/grep -q 'Encerramentos desativados'
./raycast/work-mode-status.sh | /usr/bin/grep -q 'Lazer (inicial)'
./work-mode history | /usr/bin/grep -q 'Nenhuma sessão'
[[ ! -e "$WORK_MODE_STATE_DIR" ]]

cat > "$WORK_MODE_CONFIG" <<'JSON'
{"apps":[],"urls":[],"directories":[],"focus":{"workShortcut":null,"leisureShortcut":null}}
JSON
cp "$WORK_MODE_CONFIG" "$tmp/no-effects.json"
./raycast/toggle-work-mode.sh | /usr/bin/grep -q 'Trabalho ativado'
./raycast/work-mode-status.sh | /usr/bin/grep -q 'Modo Trabalho'
./raycast/toggle-work-mode.sh | /usr/bin/grep -q 'Expediente encerrado'
./raycast/work-mode-status.sh | /usr/bin/grep -q 'Modo Lazer'
./work-mode history --json | /usr/bin/grep -q '"durationMs"'

# Hold the same lock while calling the normal entry point. The inner call must fail.
if /usr/bin/lockf -k -t 0 "$WORK_MODE_STATE_DIR/transition.lock" ./work-mode --set work > "$tmp/lock.out" 2>&1; then
  printf '%s\n' 'Falha: a transição concorrente foi aceita.' >&2
  exit 1
fi
/usr/bin/grep -q 'bloqueio local' "$tmp/lock.out"
./work-mode status | /usr/bin/grep -q 'Modo Lazer'

# Verify that an OS adapter failure is persisted, without invoking an app.
printf '%s\n' '{"apps":[],"urls":[],"directories":["~/__work-mode-directory-does-not-exist__"],"focus":{"workShortcut":null,"leisureShortcut":null}}' > "$tmp/config.json"
./work-mode --set work | /usr/bin/grep -q 'pasta indisponível'
./work-mode status --details | /usr/bin/grep -q 'pasta indisponível'

# Exercise the default path and one-way adoption of a v1 state using an isolated project and home.
fixture="$tmp/project"
mkdir -p "$fixture/.local" "$tmp/home"
cp -R src "$fixture/"
cp work-mode "$fixture/"
cp "$tmp/no-effects.json" "$fixture/config.json"
printf '%s\n' '{"mode":"work","issues":[]}' > "$fixture/.local/state.json"
(
  unset WORK_MODE_STATE_DIR WORK_MODE_CONFIG
  export HOME="$tmp/home"
  "$fixture/work-mode" status | /usr/bin/grep -q 'Modo Trabalho'
  [[ ! -e "$HOME/Library/Application Support/Work Mode" ]]
  "$fixture/work-mode" --set leisure | /usr/bin/grep -q 'Expediente encerrado'
  "$fixture/work-mode" status | /usr/bin/grep -q 'Modo Lazer'
  "$fixture/work-mode" history | /usr/bin/grep -q 'Nenhuma sessão'
  [[ -f "$HOME/Library/Application Support/Work Mode/state.json" ]]
  /usr/bin/grep -q '"mode":"work"' "$fixture/.local/state.json"
)

printf '%s\n' 'Verificações de linha de comando e wrappers do Raycast passaram.'
