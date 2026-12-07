# Work Mode

Automação local de Trabalho e Lazer no macOS. Preserve o JSON editável, a execução cotidiana com ferramentas nativas e a compatibilidade com **Toggle Work Mode** e **Work Mode Status**.

- `work-mode` é a entrada comum. Usa Bash e `lockf`. As consultas e a simulação são somente leitura.
- `src/core.js` valida, planeja e coordena transições. `src/sessions.js` calcula intervalos e totais. `src/macos.js` implementa o adaptador JXA.
- `config.json` define apps, atalhos opcionais e destinos. `INVENTARIO.md` registra os Bundle IDs e a proposta de classificação.
- `raycast/` contém os Script Commands. `extension/` contém a extensão Raycast e o lockfile de desenvolvimento. A extensão executa o backend pessoal configurado e lê `status --json` e `history --json`. Mantenha o estado canônico no backend.
- `~/Library/Application Support/Work Mode/` guarda o estado, o histórico e o bloqueio. A pasta `.local/` da versão 1 fica ignorada pelo Git. `WORK_MODE_CONFIG` e `WORK_MODE_STATE_DIR` isolam testes.
- Execute `./tests/run.sh` ao alterar comportamento. Para a extensão, use também `npm run typecheck` e `npm run build` a partir de `extension/`.

Envie somente pedidos normais de encerramento após aprovação do app na configuração e revisão individual de ociosidade. Preserve apps mistos, terminais, navegadores, agentes, processos e dados pessoais. Use configurações temporárias e dry-run para a verificação.
