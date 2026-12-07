# Work Mode

**Toggle Work Mode** alterna entre Lazer e Trabalho com um aviso discreto do Raycast. **Work Mode Status** mostra o último modo selecionado e sinaliza pendências. Os detalhes ficam disponíveis no iTerm2.

## Uso no Raycast

A pasta `raycast/` já foi cadastrada neste Mac. Em outra instalação, abra **Raycast → Settings → Script Commands**, clique no **+** em **Script Folders** e selecione a pasta `raycast/` do projeto.

1. Busque **Toggle Work Mode** e pressione Enter.
2. Use **Work Mode Status** para consultar o estado.
3. Para favoritar, selecione **Toggle Work Mode**, pressione ⌘K e escolha **Add to Favorites**.
4. Para criar um atalho global, use ⌘K → **Configure Command** → **Record Hotkey**.

## Classificação inicial para revisão

| Categoria proposta | Aplicativos |
| --- | --- |
| Exclusivamente profissionais | Figma, Design Katas e WPP Business. Os dois últimos são web apps separados do Safari. |
| Exclusivamente pessoais | Spotify, Steam e Stremio. |
| Uso misto | ChatGPT/Codex, Qoder, QoderWake, Antigravity, VS Code, iTerm2, Terminal, Warp, Core Shell, Obsidian, WhatsApp, Safari, Chrome, Firefox, Zen, Tor Browser, Docker, Free Download Manager, qBittorrent, Gemini, DeepSeek Harness e Qwen. |

As categorias refletem uma proposta de uso. Revise-as conforme sua rotina. O Figma é a única abertura inicial. Se também o usa para projetos pessoais, classifique-o como `mixed` e mantenha `openOnWork` conforme sua preferência. Trello não apareceu como app independente. Consulte o [inventário de Bundle IDs](INVENTARIO.md).

## Configuração

Edite [config.json](config.json). Para cada app, informe `name`, `bundleId` e `category` (`professional`, `mixed` ou `personal`).

- `openOnWork` abre o app no Modo Trabalho. Disponível para apps profissionais e mistos.
- `quitOnLeisure` começa em `false` para todos. Depois da sua revisão, use `true` somente para apps exclusivamente profissionais que você sabe que podem receber ⌘Q sem interromper tarefas. Terminais, navegadores inteiros, agentes, IDEs e outros apps de processos ou downloads conhecidos têm proteção adicional por Bundle ID. O macOS também pode deixar um app aberto enquanto aguarda um diálogo de salvamento. O script registra a pendência em vez de interagir com o diálogo.
- `urls` recebe endereços HTTP(S) abertos no navegador padrão no Modo Trabalho. `directories` recebe pastas absolutas ou com prefixo `~/`. As duas listas começam vazias.
- O app decide se restaura janelas na abertura normal. Para retomar um diretório ou site específico, cadastre-o nas listas acima.

O macOS oferece uma visão parcial da atividade interna dos apps. Mantenha com `quitOnLeisure: false` qualquer app com downloads, servidores, agentes, tarefas em segundo plano ou sessões que precisam sobreviver ao fim do expediente. A proteção por processos filhos é conservadora e também pode preservar um app que só tenha auxiliares.

### Foco do macOS

Os atalhos **Work Mode - Trabalho** e **Work Mode - Lazer** já foram criados neste Mac e estão em `config.json`. O primeiro ativa o perfil Trabalho até desativação. O segundo usa a ação **Definir Foco → Trabalho → Desativar**. Para refazer a instalação em outro Mac, confira o perfil **Trabalho** em **Ajustes do Sistema → Foco** e crie os dois atalhos:

1. Crie **Work Mode - Trabalho**. Adicione **Definir Foco** (ou **Set Focus**) com **Trabalho → Ativar → Até ser desativado**.
2. Crie **Work Mode - Lazer**. Use **Definir Foco → Trabalho → Desativar**. Se quiser que Lazer também ative **Pessoal**, acrescente **Definir Foco → Pessoal → Ativar**.
3. Teste os atalhos separadamente no app Atalhos. Use exatamente os nomes que escolheu em `focus.workShortcut` e `focus.leisureShortcut`, respectivamente.

O script chama os atalhos por nome com `shortcuts run`. Use ações que executam sem pedir entrada. Para usar a automação sem Foco, defina os dois campos como `null`. Em caso de erro, consulte o estado e verifique o atalho no app Atalhos.

## iTerm2 e testes

No iTerm2, entre na pasta do projeto e execute:

```sh
./work-mode --dry-run
./work-mode --dry-run --set leisure
./work-mode status --details
./tests/run.sh
```

A simulação lista as ações planejadas sem chamar apps ou atalhos e sem gravar estado. A suíte também usa uma configuração e um estado temporários para testar a alternância real sem mexer nos aplicativos. Se houver pendências, depois de resolvê-las use `./work-mode --set leisure` ou `./work-mode --set work` para reaplicar o modo escolhido. Ao reaplicar Trabalho, as URLs e pastas cadastradas são abertas novamente.

## Desinstalação

1. Em **Raycast → Settings → Script Commands → Script Folders**, remova somente a entrada `work-mode/raycast`.
2. Remova os atalhos **Work Mode - Trabalho** e **Work Mode - Lazer** pelo app Atalhos. Ajuste o Foco pelo Centro de Controle se necessário.
3. Mova `work-mode/` para o Lixo pelo Finder. Configuração, estado e histórico Git da automação ficam nessa pasta.
