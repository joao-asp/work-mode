# Work Mode

Alterne entre Trabalho e Lazer pela barra de menus do macOS, pela busca do Raycast ou pelo iTerm2. As três interfaces compartilham o mesmo estado e histórico.

## Uso no Raycast

**Work Mode Menu Bar** já foi ativado neste Mac. A maleta indica Trabalho e a lua indica Lazer. Clique no indicador e escolha **Iniciar expediente** ou **Encerrar expediente**. O menu também mostra o tempo no modo atual, as pendências e um submenu de histórico com os totais e a opção **Ver sessões**.

- Abra **Preferências do indicador** e desmarque **Mostrar nome do modo** para usar só o ícone.
- Use **Configuração de aplicativos** para abrir o arquivo `config.json` no editor padrão.
- **Toggle Work Mode** e **Work Mode Status** continuam na busca. A partir do resultado de **Toggle Work Mode**, use ⌘K para **Record Hotkey** ou **Add to Favorites**.
- O menu relê o estado quando aberto. Com o menu fechado, o Raycast agenda a atualização em segundo plano a cada minuto. O tempo exato depende do agendamento do Raycast. **Work Mode Menu Bar** também pode ser acionado pela busca para atualizar imediatamente.

### Instalação em outro Mac ou atualização da extensão

1. Cadastre `raycast/` em **Raycast → Settings → Script Commands → Script Folders** se os dois Script Commands ainda estiverem ausentes.
2. Com uma versão do Node compatível com o SDK (22.22.2 ou superior), entre em `extension/` e execute `npm ci` e `npm run dev`. Espere a compilação terminar. A importação usa o CLI oficial do Raycast.
3. Encerre o processo com Ctrl+C e execute **Work Mode Menu Bar** pela busca do Raycast para ativar o indicador. O CLI é usado para importar ou atualizar a extensão, e o Raycast executa a versão local instalada no dia a dia. [Raycast — Create Your First Extension](https://developers.raycast.com/basics/create-your-first-extension)
4. O caminho padrão é `~/dev/work-mode`. Se usar outra pasta, escolha o diretório que contém `work-mode` e `config.json` na preferência **Pasta do projeto**.

## Aplicativos

A proposta de classificação está no [inventário](INVENTARIO.md). Edite [config.json](config.json) para ajustar cada app:

| Campo | Efeito |
| --- | --- |
| `openOnWork` | Abre aquele app em Trabalho. Só o Figma vem com essa opção ativa. |
| `quitOnLeisure` | Habilita uma solicitação de encerramento normal depois da revisão. Requer categoria `professional`. Todos começam em `false`. |
| `reviewOnLeisure` | Mostra o app na lista de pendências se estiver aberto. Com `quitOnLeisure: false`, a revisão é manual e o app fica preservado. |

Com os três campos em `false`, o app é preservado nos dois modos. O macOS oferece visibilidade parcial de tarefas internas. Apps com ociosidade incerta ficam abertos. Após sua aprovação da classificação, marque `quitOnLeisure` apenas para apps profissionais adequados. Na entrada em Lazer, eles entram em **Pendências**. Inspecione os arquivos, processos e transferências do app. Se estiver ocioso, selecione-o em **Pendências** e confirme para solicitar o encerramento normal. Pelo iTerm2, o equivalente após conferência é `./work-mode quit-reviewed <bundle-id>`.

O adaptador verifica processos filhos antes de solicitar o encerramento. Diálogos de salvamento ficam a cargo do aplicativo e são sinalizados se o encerramento continuar pendente. Terminais, principais navegadores, agentes e outras ferramentas conhecidas de processos ou transferências têm proteção adicional por Bundle ID.

As listas `urls` e `directories` abrem sites HTTP(S) e pastas em Trabalho. Use pastas absolutas ou com prefixo `~/`. Reaplicar Trabalho abre novamente os destinos cadastrados.

### Sessões separadas e personalizações

- **Safari e Chrome.** Use perfis Trabalho e Pessoal para separar contas e dados de navegação. No Safari, também é possível associar um Grupo de Abas ao Foco Trabalho. Para destinos dedicados, os web apps do Safari têm Bundle IDs próprios. [Apple — perfis no Safari](https://support.apple.com/en-gb/105100) · [Apple — Grupos de Abas e Foco](https://support.apple.com/en-lb/guide/safari/ibrw36c4d917/mac) · [Google — perfis do Chrome](https://support.google.com/chrome/answer/2364824)
- **iTerm2.** Crie perfis Trabalho e Pessoal, com pasta inicial e identificação visual próprias. Salve um arranjo de janelas do trabalho sem conteúdo sensível e restaure-o sob demanda. Arranjos servem para janelas, abas e painéis. Processos em execução ficam nas suas sessões originais. [iTerm2 — perfis](https://iterm2.com/documentation-preferences-profiles-general.html) · [iTerm2 — arranjos](https://iterm2.com/documentation-menu-items.html)
- **Foco.** A versão 2 usa `null` como padrão. Se quiser ativar a integração, use `Work Mode - Trabalho` em `focus.workShortcut` e `Work Mode - Lazer` em `focus.leisureShortcut`. Esses atalhos já existem neste Mac e apontam para ativar e desativar especificamente o perfil Trabalho. Em outro Mac, recrie-os no app Atalhos com a ação **Definir Foco**. [Apple — executar atalhos pela linha de comando](https://support.apple.com/guide/shortcuts-mac/-apd455c82f02/mac)
- **Papéis de parede e retomada.** `customization.workShortcut` e `customization.leisureShortcut` aceitam atalhos locais, com `null` como padrão. É possível usar um atalho para papel de parede ou para reabrir destinos profissionais. O próprio app decide como restaurar sessões na abertura normal. Teste cada atalho isoladamente antes de cadastrá-lo e use ações que executem sem pedir entrada. O macOS expõe uma API pública de papel de parede por tela. [Apple — NSWorkspace](https://developer.apple.com/documentation/appkit/nsworkspace/setdesktopimageurl%28_%3Afor%3Aoptions%3A%29)
- **Dock.** O ajuste fica manual em **Ajustes do Sistema → Mesa e Dock**. Perfis automáticos de Dock ficaram fora do projeto diante da ausência de uma interface pública identificada para alternar listas por modo. [Apple — Mesa e Dock](https://support.apple.com/guide/mac-help/mchlp1119/mac)

## Histórico e testes

No iTerm2, entre na pasta do projeto e execute:

```sh
./work-mode --dry-run
./work-mode --dry-run --set leisure
./work-mode status --details
./work-mode history --all
./tests/run.sh
```

Cada sessão guarda início e fim das transições, com duração calculada a partir desses horários. Os totais incluem a sessão em andamento e dividem sessões que cruzam a meia-noite ou a segunda-feira conforme o fuso local. O tempo representa o modo escolhido, inclusive durante suspensão do Mac. O histórico começa na primeira transição registrada pela versão 2.

Estado e histórico ficam em `~/Library/Application Support/Work Mode/state.json`. Os dados ficam fora de Documentos e do iCloud Drive. A extensão usa o executável local e o projeto não envia dados de uso. A versão 1, quando presente, é lida como ponto de partida até a primeira gravação no local novo.

A simulação lista as ações sem executá-las. A suíte usa configurações e estados isolados. Depois de resolver uma pendência, use `--set work` ou `--set leisure` para reaplicar o modo caso necessário. Isso preserva o horário inicial já registrado.

## Desinstalação

1. No Raycast, use **Manage Extensions** para remover **Work Mode**. Em **Settings → Script Commands → Script Folders**, remova somente `work-mode/raycast`.
2. Remova os atalhos **Work Mode - Trabalho** e **Work Mode - Lazer** pelo app Atalhos, se foram criados para este projeto.
3. Mova a pasta do projeto para o Lixo pelo Finder. Para descartar também o histórico local, mova `~/Library/Application Support/Work Mode` para o Lixo. Guarde essa pasta separadamente se quiser manter o histórico.
