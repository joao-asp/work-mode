# Decisões técnicas

## Ambiente verificado em 7 de dezembro de 2026

- macOS 26.6.2 (25G83) e Raycast 2.15.1.0.
- A interface do Raycast mostrou `~/dev/_ai-hub/scripts` como pasta anterior. O projeto foi adicionado pela interface em uma entrada própria.
- AppleScript e JavaScript for Automation (JXA) executaram por `/usr/bin/osascript`. O Swift selecionado pelo Xcode exigiu aceitação da licença. As Command Line Tools executaram Swift 6.3.3 quando selecionadas apenas para a consulta. A execução cotidiana usa Bash, JXA, AppKit, `open`, `ps` e `lockf`.
- `/usr/bin/shortcuts` estava disponível. A consulta pelo shell gerenciado recebeu um erro de comunicação com o helper. Os perfis Trabalho e Pessoal estavam disponíveis na interface do app Atalhos. Foram criados e referenciados na configuração os dois atalhos para Trabalho. A execução real de cada atalho ficou para a sessão gráfica. [Apple — execução de atalhos pela linha de comando](https://support.apple.com/guide/shortcuts-mac/-apd455c82f02/mac)

## Raycast e barra de menus

Dois Script Commands resolvem alternância e leitura de estado. O modo `compact` apresenta o resultado breve da alternância e `inline` mostra o estado na busca, com atualização periódica. O terminal apresenta os detalhes sob demanda. Atalhos globais e favoritos são fornecidos pelo Raycast. [Raycast — Script Commands](https://manual.raycast.com/script-commands)

O indicador permanente tem suporte via `MenuBarExtra` de uma extensão Raycast e pode atualizar periodicamente, com intervalo mínimo de um minuto. O projeto ficou com consulta no lançador para usar apenas ferramentas nativas e evitar uma segunda instalação, uma cadeia de build e atualização periódica. O item existente do Raycast na barra de menus continua independente do modo. [Raycast — Menu Bar Commands](https://developers.raycast.com/api-reference/menu-bar-commands) · [Raycast — Manifest](https://developers.raycast.com/information/manifest)

## Encerramento e sessões

O adaptador usa `NSRunningApplication.terminate` nas instâncias em execução de apps explicitamente habilitados. Mantém o app aberto se houver processos filhos ou se a verificação falhar. Aguarda até cinco segundos pelo encerramento solicitado e registra os casos pendentes. Diálogos e restauração ficam sob controle do aplicativo. Aplicativos que realizam trabalho dentro do próprio processo exigem avaliação de uso antes de habilitar encerramento.

## Estado e recuperação

A alternância parte de Lazer quando ainda não há estado. O arquivo registra o modo solicitado mais recente e eventuais pendências. A transição grava um marcador de progresso antes de causar efeitos externos e o substitui atomicamente ao terminar. Se houver interrupção, consulte o estado dos apps e repita o modo desejado com `--set`. Uma consulta simultânea lê sempre um arquivo completo, e duas transições concorrentes são bloqueadas.
