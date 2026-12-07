#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Work Mode Status
# @raycast.mode inline

# Optional parameters:
# @raycast.icon 🔄
# @raycast.packageName Work Mode
# @raycast.refreshTime 1m
# @raycast.description Mostra o modo atual e indica pendências.

exec "$(dirname "$0")/../work-mode" status
