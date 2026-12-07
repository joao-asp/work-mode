# Decisões técnicas

## Ambiente e instalação

- macOS 26.6.2 (25G83) e Raycast 2.15.1.0. O projeto aproveita Bash, JXA, AppKit, `open`, `ps`, `shortcuts` e `lockf`. O Node e o SDK do Raycast são dependências da compilação da extensão.
- Os Script Commands continuam cadastrados na pasta `work-mode/raycast`. A extensão foi compilada e importada pelo CLI oficial. Foi possível encerrar `ray develop`, ativar **Work Mode Menu Bar** pela busca e consultar **Work Mode History** no Raycast. A instalação é local e funciona com a API padrão. [Raycast — Create Your First Extension](https://developers.raycast.com/basics/create-your-first-extension)
- A versão inicial criou dois atalhos no app Atalhos. A consulta `shortcuts list` feita pelo shell gerenciado encontrou erro de comunicação com o helper. Na versão 2 o Foco começa desligado na configuração. [Apple — executar atalhos](https://support.apple.com/guide/shortcuts-mac/-apd455c82f02/mac)

## Barra de menus e atualização

A API pública de `MenuBarExtra` expõe ações nos itens, enquanto o clique no ícone abre o menu. A alternância fica na primeira ação. Maleta e lua seguem a aparência do item de menu, e o texto pode ser ocultado nas preferências.

A extensão consulta `work-mode status --json` ao carregar e após uma ação. Enquanto o menu está aberto, consulta a cada cinco segundos. Fechado, a atualização é entregue ao agendamento nativo de um minuto. O Raycast mantém o indicador entre carregamentos. Deeplinks de execução externa podem exigir uma confirmação, então o terminal e os Script Commands alteram diretamente o backend e a barra observa essas mudanças por leitura. O argumento `--from` rejeita uma alternância iniciada com o estado antigo. [Raycast — MenuBarExtra](https://developers.raycast.com/api-reference/menu-bar-commands) · [Raycast — manifesto](https://developers.raycast.com/information/manifest) · [Raycast — deeplinks](https://developers.raycast.com/information/lifecycle/deeplinks)

## Segurança de aplicativos

Abrir, preservar e solicitar revisão são decisões por app. Sem um sinal de ociosidade confiável, um app habilitado para fechar fica pendente até revisão e confirmação individuais. O backend valida a seleção de novo sob o mesmo bloqueio da alternância. O adaptador continua usando `NSRunningApplication.terminate` e verifica processos filhos. Aguarda até cinco segundos e registra o que ficou pendente. Sessão gráfica indisponível ou verificação inconclusiva preservam o app. Perfis de navegador e iTerm2 estão disponíveis para separar o ambiente sem encerrar seus processos.

## Histórico e consistência

O único estado ativo fica em `~/Library/Application Support/Work Mode/state.json`, fora do projeto em Documentos. O arquivo anterior é usado apenas como ponto de partida quando ainda não existe um estado no novo local. A leitura da versão 1 preserva o modo e as pendências e deixa os horários antigos desconhecidos. A transição guarda o novo modo, horário, histórico e marcador de interrupção numa gravação atômica sob `lockf`, antes dos efeitos externos. Reaplicar o mesmo modo conserva o início e não duplica sessões. Quando o modo completo termina, a automação atualiza as pendências.

Uma sessão é um intervalo em Modo Trabalho e é contabilizada pelo fuso local do macOS. Os totais somam a interseção dos intervalos com o dia atual e a semana iniciada na segunda-feira. O modelo registra mudanças explícitas de modo, com granularidade de sessão, sem observar atividade de uso. Estado, pendências e histórico seguem a mesma gravação e o tempo consumido por cada integração fica fora dos dados.

## Personalizações

Dois campos opcionais de Atalhos dão acesso a recursos como papel de parede e abertura de destinos de trabalho. Foco e personalizações começam com `null`. As configurações do Dock ficam nas preferências do macOS. A restauração de janelas e abas é delegada aos apps e às opções do usuário.
