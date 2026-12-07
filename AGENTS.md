# Work Mode

Automação local para alternar Trabalho e Lazer no macOS com Raycast. Preserve a configuração em JSON e a execução com ferramentas nativas.

- `work-mode` é o ponto de entrada. Usa Bash e `lockf` para serializar mutações. A consulta e a simulação leem o estado sem adquirir o bloqueio.
- `src/core.js` valida, planeja e coordena transições sem depender de AppKit. `src/macos.js` implementa o adaptador JXA em `osascript`.
- `config.json` contém a classificação inicial e as ações optativas. `INVENTARIO.md` registra os IDs encontrados no Mac.
- `raycast/` contém os dois Script Commands cadastrados pelos ajustes do Raycast.
- `.local/` guarda bloqueio e estado excluídos do Git. As variáveis `WORK_MODE_CONFIG` e `WORK_MODE_STATE_DIR` permitem isolar testes.
- Execute `./tests/run.sh` ao alterar comportamento. Use a configuração temporária ou `--dry-run` antes de testar comandos que usam a configuração real.

Apenas apps exclusivamente profissionais e marcados individualmente podem receber o pedido de encerramento normal. Preserve apps mistos, terminais, navegadores, agentes e processos. Qualquer encerramento real depende da revisão do usuário.
