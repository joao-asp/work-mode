# Work Mode

**Separe trabalho e lazer no Mac com um comando.**

Abra seus apps e links de trabalho ao começar o expediente. Ao terminar, revise o que precisa ser fechado sem interromper suas sessões pessoais. Alterne pela barra de menus, pela busca do Raycast ou pelo terminal.

[Instalação](#instalação) · [Uso diário](#uso-diário) · [Configuração](#configuração) · [Histórico e privacidade](#histórico-e-privacidade)

| 💼 Trabalho | 🌙 Lazer |
| --- | --- |
| Abre os apps, links e pastas que você escolheu. | Mostra os apps pendentes de revisão. Você confirma cada encerramento. |

## Instalação

**Requisitos** · macOS e Raycast. A extensão da barra de menus também usa Node.js 22.22.2 ou superior durante a instalação.

```sh
mkdir -p ~/dev
git clone https://github.com/joao-asp/work-mode.git ~/dev/work-mode
cd ~/dev/work-mode
./work-mode --dry-run
```

> [!TIP]
> A configuração inicial abre o Figma ao entrar em Trabalho. Ajuste o [`config.json`](config.json) antes da primeira alternância. Os encerramentos vêm desativados.

### Atalhos na busca do Raycast

Abra **Settings → Script Commands → Script Folders**, clique em **+** e selecione `~/dev/work-mode/raycast`. A busca passa a mostrar **Toggle Work Mode** e **Work Mode Status**. Para alternar só pelo terminal, execute `./work-mode` na pasta do projeto.

### Indicador na barra de menus

Na pasta do projeto, execute:

```sh
cd extension
npm ci
npm run dev
```

Quando a compilação terminar, pressione **Ctrl+C** e execute **Work Mode Menu Bar** na busca do Raycast. A extensão continua instalada localmente e funciona sem o processo de desenvolvimento. Se clonou em outro caminho, selecione a raiz do projeto em **Preferências do indicador → Pasta do projeto**. [Documentação do Raycast](https://developers.raycast.com/basics/create-your-first-extension)

## Uso diário

| Onde | O que fazer |
| --- | --- |
| Barra de menus | Clique na maleta ou na lua e escolha **Iniciar expediente** ou **Encerrar expediente**. |
| Busca do Raycast | Execute **Toggle Work Mode** para alternar e **Work Mode Status** para consultar. Use **⌘K** para favoritar ou configurar um atalho global. |
| Terminal | Use `./work-mode` para alternar, `./work-mode status --details` para consultar e `./work-mode --dry-run --set leisure` para simular a saída. |

As três interfaces compartilham o mesmo estado. O indicador é atualizado ao abrir o menu e, quando fechado, segue o ciclo de atualização do Raycast, agendado a cada minuto. Em **Preferências do indicador**, desmarque **Mostrar nome do modo** para usar só o ícone.

## Configuração

Edite o [`config.json`](config.json) diretamente ou use **Configuração de aplicativos** no indicador.

| Campo por aplicativo | Quando usar |
| --- | --- |
| `openOnWork` | Para abrir o app ao entrar em Trabalho. |
| `reviewOnLeisure` | Para incluir um app aberto em **Pendências** e revisá-lo manualmente. |
| `quitOnLeisure` | Para permitir que você confirme um pedido de encerramento normal de um app com categoria `professional`. |

Deixe os três campos em `false` para preservar o app nos dois modos. Antes de confirmar um encerramento, confira se o app está ocioso e se os arquivos estão salvos. O Work Mode verifica processos filhos e informa quando um encerramento fica pendente. O projeto inclui proteções adicionais para terminais, navegadores e agentes conhecidos. No terminal, depois da revisão, a confirmação é `./work-mode quit-reviewed <bundle-id>`. [Inventário de Bundle IDs](INVENTARIO.md)

- **Sites e pastas.** Adicione endereços HTTP(S) a `urls` e caminhos absolutos ou começando em `~/` a `directories`. Trabalho abre esses destinos, inclusive ao reaplicar o modo com `--set work`.
- **Foco do macOS.** Crie dois atalhos com a ação **Definir Foco**, um para ativar o perfil Trabalho e outro para desativá-lo. Informe os nomes em `focus.workShortcut` e `focus.leisureShortcut`. Os campos vêm com `null`. [Atalhos da Apple](https://support.apple.com/guide/shortcuts-mac/-apd455c82f02/mac)
- **Personalizações.** Use `customization.workShortcut` e `customization.leisureShortcut` para executar atalhos locais, por exemplo para trocar o papel de parede ou reabrir um ambiente de trabalho. Teste o atalho separadamente e escolha ações que executem sem interação. Para separar sessões no navegador ou no terminal, use perfis dedicados. [Safari](https://support.apple.com/en-gb/105100) · [Chrome](https://support.google.com/chrome/answer/2364824) · [iTerm2](https://iterm2.com/documentation-preferences-profiles-general.html)

## Histórico e privacidade

Em **Histórico → Ver sessões**, consulte início, fim e duração de cada expediente, além dos totais do dia e da semana. Os totais incluem a sessão em andamento e usam o calendário local, com a semana começando na segunda-feira. O tempo representa o período em Modo Trabalho, inclusive durante a suspensão do Mac.

O estado e o histórico ficam em `~/Library/Application Support/Work Mode/state.json`, fora do iCloud Drive. O projeto não envia telemetria. Para consultar todas as sessões no terminal, execute `./work-mode history --all`.

## Desenvolvimento

Os scripts em [`raycast/`](raycast/) e a extensão em [`extension/`](extension/) usam o mesmo backend local em [`src/`](src/).

```sh
./tests/run.sh
npm --prefix extension run typecheck
npm --prefix extension run build
```

A suíte usa configuração e estado temporários. Consulte as [decisões técnicas](DECISIONS.md) para entender a sincronização, as proteções de encerramento e o formato do histórico.

## Desinstalação

1. Remova **Work Mode** em **Manage Extensions** no Raycast e retire a pasta `work-mode/raycast` de **Script Folders**.
2. Remova os atalhos do macOS que você criou para o Work Mode, se aplicável.
3. Mova o clone para o Lixo. Para descartar também o histórico, mova a pasta `~/Library/Application Support/Work Mode` para o Lixo.
