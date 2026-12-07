#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Toggle Work Mode
# @raycast.mode compact

# Optional parameters:
# @raycast.icon 💼
# @raycast.packageName Work Mode
# @raycast.description Alterna entre os modos Trabalho e Lazer.

exec "$(dirname "$0")/../work-mode" "$@"
