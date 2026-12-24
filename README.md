# Caça-Vagas

**Seu headhunter com IA para Windows.** Envie o currículo e o Caça-Vagas, usando o Claude Code
instalado no seu computador, faz o trabalho de um recrutador especializado em recolocação:

1. **Analisa o currículo**: senioridade real, anos de experiência e competências mais fortes.
2. **Sugere os 5 cargos com maior aderência** ao seu perfil. Você revisa e edita antes de buscar.
3. **Pesquisa na internet vagas abertas e recentes** para esses cargos (LinkedIn, Gupy, Indeed,
   Greenhouse, sites de carreira e outros) e descarta as de senioridade incompatível.
4. **Continua procurando** em novas rodadas até atingir a meta (30 vagas, por padrão) sem repetir vagas.
5. **Monta uma tabela** ordenada por compatibilidade. Para cada vaga traz empresa, cargo, local ou
   remoto, link direto, data de publicação, compatibilidade de 0 a 100%, **3 motivos** pelos quais o
   perfil combina e os **gaps** que podem eliminar o candidato.
6. **Prepara cada candidatura**: carta de apresentação, mensagem ao recrutador e respostas para o
   formulário, feitas sob medida para a vaga, mais um **alerta de golpe**. Você revisa e envia; o app
   marca a data e passa para a próxima vaga.

Todo o processo aparece ao vivo no painel **Processo**: cada busca feita, cada página aberta, as
vagas registradas, as repetidas descartadas, o tempo e o custo. A tabela tem filtros, status por vaga
(nova, interesse, candidatei, descartada) e exportação para Excel (CSV).

---

## Requisitos

| Requisito | Detalhes |
|---|---|
| **Windows 10 ou 11, 64 bits** | Não há versão para macOS ou Linux do aplicativo (veja [Para desenvolvedores](#para-desenvolvedores)). |
| **Microsoft Edge WebView2 Runtime** | Desenha a janela do app. Já vem no Windows 11 e na maioria dos Windows 10 atualizados. Se o app não abrir, [baixe aqui](https://developer.microsoft.com/microsoft-edge/webview2/) (opção *Evergreen Bootstrapper*). |
| **Uma conta Claude (gratuita ou paga)** | Qualquer plano do claude.ai serve, inclusive o **gratuito**. Veja abaixo como cada um funciona. Contas cobradas por uso (chave de API, Claude Console, Bedrock, Vertex) são **bloqueadas** de propósito: veja [Sem gasto adicional](#sem-gasto-adicional). |
| **Claude Code instalado** *(recomendado)* | Para o modo **automático**. O app **não traz o Claude Code junto**: usa o que está instalado no seu computador. Veja o [passo 1](#1-instale-o-claude-code-e-entre-na-sua-conta). Sem ele, use o [modo pelo chat](#modo-pelo-chat-do-claudeai-sem-claude-code). |
| **Internet** | A pesquisa de vagas é feita na web, em tempo real. |

### Qual modo eu vou usar?

| Seu caso | Como o app funciona |
|---|---|
| **Plano pago (Pro, Max, Ultra, Team, Enterprise) + Claude Code** | **Automático**: você envia o currículo e acompanha a pesquisa ao vivo no painel Processo. |
| **Plano gratuito + Claude Code** | O app **tenta o modo automático**. O plano gratuito normalmente não inclui o Claude Code; se ele recusar, o app oferece na hora o modo pelo chat. |
| **Sem Claude Code** (ou qualquer plano, se preferir) | **[Modo pelo chat do claude.ai](#modo-pelo-chat-do-claudeai-sem-claude-code)**: o app prepara o pedido, você cola no chat do claude.ai e traz a resposta de volta. A tabela é a mesma. |

Em **todos** os casos o custo é zero além do que você já paga (ou nada, no plano gratuito).

> **Uso do plano:** cada análise e cada busca consomem o limite do seu plano Claude, sem custo extra.
> O app mostra quanto aquilo custaria pela API, só como referência de consumo. Como referência de
> tempo, 3 vagas levaram cerca de 3,5 minutos; uma busca de 30 vagas leva algo entre 15 e 30 minutos.
> O botão **Parar** interrompe na hora.

### Sem gasto adicional

O Caça-Vagas foi feito para **nunca gerar cobrança além do seu plano Claude, qualquer que seja ele**
(inclusive o gratuito):

- **Só usa login de conta Claude** (claude.ai, gratuita ou paga). Antes de cada análise e de cada busca,
  o app confere o tipo de conta (`claude auth status`). Se for uma conta cobrada por uso (chave de API,
  Claude Console, Bedrock, Vertex), ele não executa nada e explica como trocar de conta.
- **O modo pelo chat** usa o seu chat normal do claude.ai: não tem custo nenhum além do seu plano.
- **Ignora chaves de API do sistema.** Variáveis como `ANTHROPIC_API_KEY` são removidas antes de
  iniciar o Claude Code, para ele não usá-las no lugar do seu plano.
- **Para ao bater o limite do plano.** Se o limite acabar no meio de uma busca, o app para na hora,
  mantém as vagas já encontradas e não tenta novas rodadas.
- **O valor em US$ na tela não é cobrado.** É só a referência de quanto aquilo custaria pela API, para
  você ter noção do consumo do plano.

> **Confira também na sua conta:** alguns planos permitem ativar um **"uso extra"** pago que continua
> funcionando depois do limite. O app não consegue ver nem mudar essa opção. Para garantir que nunca
> haja cobrança, deixe-a **desativada** em claude.ai → Configurações → Uso/Cobrança.

---

## Instalação

### 1. Instale o Claude Code e entre na sua conta

Se você já usa o Claude Code (no terminal ou pela extensão do VS Code) e está logado, pule para o
passo 2. Senão, escolha **uma** das opções:

- **Instalador oficial (recomendado).** Abra o **PowerShell** e rode:
  ```powershell
  irm https://claude.ai/install.ps1 | iex
  ```
- **Extensão do VS Code.** No VS Code, abra Extensões (`Ctrl+Shift+X`), procure **Claude Code**
  (publicada pela Anthropic) e instale.
- **npm** (se você já tem Node.js 18 ou mais novo):
  ```powershell
  npm install -g @anthropic-ai/claude-code
  ```

Depois **entre na sua conta**. Abra um terminal novo e rode o comando abaixo, que abre o navegador
para você fazer login:

```powershell
claude auth login
```

Não tem `claude` no terminal porque instalou só a extensão do VS Code? Abra o painel do Claude Code
no VS Code e faça login por lá. O Caça-Vagas encontra a extensão sozinho e usa o mesmo login.

> Não se preocupe se errar algo aqui: ao abrir, o Caça-Vagas confere tudo e mostra o que falta,
> com botões para instalar e para entrar na conta.

### 2. Baixe o Caça-Vagas

Na página de **[Releases](https://github.com/marcelo-jtr/caca-vagas/releases/latest)**, escolha **uma**
das versões. As duas são o mesmo programa:

| | **Portátil (ZIP), recomendada** | **Instalador** |
|---|---|---|
| Arquivo | `CacaVagas-Portatil-<versão>.zip` | `CacaVagas-Instalador-<versão>.exe` |
| Como funciona | Descompacte e abra. Não instala nada | Instala como um programa comum |
| Atalho | Você cria, se quiser | Menu Iniciar (e Área de Trabalho, se marcar) |
| Remover | Apagar a pasta | Configurações → Aplicativos → Desinstalar |
| Bom para | Testar, usar sem instalar, levar num pendrive | Quem prefere encontrar o app no Menu Iniciar |

### 3. Abra (portátil) ou instale (instalador)

**Versão portátil (ZIP):**

1. Clique com o botão direito no ZIP → **Extrair Tudo...** e escolha uma pasta sua (por exemplo,
   Documentos). **Não abra o programa de dentro do ZIP sem extrair**: ele precisa da pasta
   `_internal` ao lado do `.exe`.
2. Abra a pasta `Caca-Vagas` e dê dois cliques em **`CacaVagas.exe`**.
3. Para ter um atalho: botão direito em `CacaVagas.exe` → **Enviar para → Área de trabalho (criar
   atalho)**.

**Instalador:**

- Ele **não pede senha de administrador**: instala só para o seu usuário, em
  `%LOCALAPPDATA%\Programs\Caca-Vagas`.
- Se quiser, marque **"Criar atalho na Área de Trabalho"**.

Nas duas versões pode aparecer o aviso azul **"O Windows protegeu o computador"**. Ele aparece porque o
programa não tem assinatura digital paga, não porque haja algo errado. Clique em **Mais informações →
Executar assim mesmo**. O aviso só aparece na primeira vez.

### 4. Abra o Caça-Vagas

Abra pelo `CacaVagas.exe`, pelo atalho ou pelo **Menu Iniciar**. Na primeira tela, a **verificação do ambiente** confere:

1. ✔ **Claude Code instalado**: mostra a versão e onde foi encontrado.
2. ✔ **Conta Claude conectada**: mostra a conta e o plano, e confirma que é uma assinatura (sem
   cobrança por uso).
3. ✔ **Pronto para buscar vagas**: a tela se fecha sozinha.

Se algum item ficar vermelho, a própria tela explica o que fazer: tem botões **Instalar agora**
e **Entrar na conta** e um campo para informar o caminho do `claude.exe`. Ela confere de novo a cada
5 segundos, então basta resolver e voltar.

---

## Como usar

1. **Currículo:** arraste o PDF (ou TXT) ou cole o texto. Para `.docx`, salve antes como PDF.
   Opcionalmente informe a localização desejada e a modalidade (remoto, híbrido, presencial).
2. **Analisar currículo:** em cerca de 1 minuto aparecem o resumo do perfil e os 5 cargos sugeridos,
   com a aderência de cada um. Desmarque ou edite os cargos se quiser.
3. **Buscar vagas:** defina a meta (padrão 30) e acompanhe no painel **Processo**. As vagas entram
   na tabela à medida que são encontradas. Em **Atividade ao vivo** aparecem as buscas, as páginas
   abertas, os comentários do Claude e o raciocínio dele (clique em **ver mais** para ler inteiro, ou
   desmarque **raciocínio** para escondê-lo).
4. **Organize:** filtre por texto, compatibilidade mínima, modalidade e status. Clique no cargo para
   abrir o anúncio no seu navegador. Use **Exportar CSV** para levar ao Excel.
5. **Continuar buscando** procura mais vagas depois, sem repetir as que você já tem.
6. **Candidate-se:** clique em **Fila de candidaturas** (ou em **Candidatar** numa vaga). Veja a seção
   abaixo.

### Candidatura assistida

O Caça-Vagas **prepara** cada candidatura; **quem envia é você**. Ele não preenche nem envia
formulários sozinho, de propósito: LinkedIn, Indeed e Gupy proíbem robôs (e banem contas), cada
formulário tem perguntas próprias, e uma candidatura enviada não tem volta.

1. Abra a **Fila de candidaturas**: ela passa pelas vagas com status *Nova* ou *Interesse*, da maior
   para a menor compatibilidade.
2. Clique em **Preparar com o Claude** (ou **Preparar pelo chat do claude.ai**, em qualquer plano). O
   Claude lê o seu currículo e o anúncio e entrega:
   - **alertas** de golpe ou problema (pede taxa ou documentos antes da entrevista, contato só por
     WhatsApp, salário irreal, página não oficial, vaga encerrada);
   - **carta de apresentação** e **mensagem curta ao recrutador**;
   - **respostas para o formulário** (fale sobre você, por que esta empresa, pretensão salarial,
     perguntas técnicas);
   - **pontos do currículo a destacar** e **como lidar com cada gap**.
3. Revise e edite à vontade (fica salvo). Complete os trechos **`[preencha: …]`**: são dados que o
   Claude não sabe e nunca inventa, como pretensão salarial e disponibilidade.
4. Clique em **Abrir a vaga**, cole o material no site e envie.
5. Clique em **Marquei: candidatei**: o status vira *Candidatei*, a data fica registrada e a fila passa
   para a próxima vaga.

Cada preparação leva cerca de 1 minuto e usa o seu plano Claude, sem custo adicional, como o resto do app.

### Modo pelo chat do claude.ai (sem Claude Code)

Para quem tem o plano gratuito, não tem o Claude Code ou prefere não instalá-lo. Funciona em qualquer
plano e não gera custo. Abra pelo link **"ou usar pelo chat do claude.ai"** no passo 1, pela tela de
verificação, ou pelo aviso que aparece se o Claude Code falhar.

1. No passo 1, escolha o currículo ou cole o texto (TXT e texto colado vão dentro do pedido; PDF você
   anexa no chat).
2. Clique em **Copiar pedido inicial**, abra o claude.ai, cole numa conversa nova (anexe o PDF, se for
   o caso) e envie. O pedido é o mesmo do modo automático e pede a resposta num bloco JSON.
3. Copie a resposta inteira do Claude, cole no campo **Cole aqui a resposta** e clique em
   **Importar vagas**. O perfil, os 5 cargos e as vagas entram no app; vagas sem link válido e
   repetidas são descartadas.
4. Para mais vagas, clique em **Copiar "continue procurando"** e cole **na mesma conversa** do
   claude.ai. Ele já leva a lista das vagas que você tem, para não repetir. Repita até a meta.

Se a resposta vier cortada (respostas longas no plano gratuito podem ser interrompidas), peça no chat
"Envie de novo só o bloco JSON, completo" e importe de novo.

Tudo fica salvo: ao reabrir o app, seu perfil, suas vagas e os status continuam lá.

---

## Privacidade e dados

- **O que sai do seu computador:** o currículo é lido pelo Claude Code e enviado aos servidores
  da Anthropic (como em qualquer uso do Claude), e as pesquisas são feitas na web. O Caça-Vagas não
  tem servidor próprio e não envia seus dados a mais ninguém.
- **O que fica no seu computador**, em `%LOCALAPPDATA%\CacaVagas`:
  - `estado.json`: perfil, vagas encontradas e status;
  - `dados\`: cópia dos currículos enviados e dos perfis gerados;
  - `config.json`: caminho do Claude Code, se você informou um manualmente;
  - `caca-vagas.log`: registro técnico para diagnóstico.
- O servidor interno do app só aceita conexões do próprio computador (`127.0.0.1`) e da própria
  janela do app.
- Os dados ficam no mesmo lugar nas duas versões: dá para trocar da portátil para a instalada (ou o
  contrário) sem perder nada.
- **Remover a versão portátil:** apague a pasta `Caca-Vagas`. Para apagar também seus dados, apague
  `%LOCALAPPDATA%\CacaVagas`.
- **Desinstalar a versão instalada:** Configurações → Aplicativos → **Caça-Vagas** → Desinstalar. O
  desinstalador pergunta se deve apagar também seus dados.

---

## Solução de problemas

| Problema | O que fazer |
|---|---|
| **"Claude Code não encontrado"** | Instale pelo [passo 1](#1-instale-o-claude-code-e-entre-na-sua-conta) ou informe o caminho do `claude.exe` na tela de verificação. O app procura em: variável `CACA_VAGAS_CLAUDE_CLI`, caminho salvo, `claude` no PATH, `%USERPROFILE%\.local\bin`, npm e extensão Claude Code do VS Code, VS Code Insiders, Cursor ou Windsurf. |
| **"Sem login" / "não há conta conectada"** | Clique em **Entrar na conta** na tela de verificação, ou rode `claude auth login` num terminal. |
| **"O Claude Code não está disponível no plano desta conta"** | Comum no plano gratuito. Use o **modo pelo chat** (o app oferece na hora), sem custo. Se assinar um plano pago depois, rode `claude auth logout` e `claude auth login` para o Claude Code reconhecer o plano novo. |
| **Modo pelo chat: "A resposta parece cortada"** | Peça no chat do claude.ai: "Envie de novo só o bloco JSON, completo", e importe de novo. |
| **"Esta conta é cobrada por uso"** | O Claude Code está logado numa chave de API ou na Claude Console. Rode `claude auth logout` e depois `claude auth login`, escolhendo a conta Claude com assinatura. |
| **"O limite de uso do seu plano Claude foi atingido"** | A busca parou para não gerar gasto. As vagas encontradas ficam salvas. Espere o limite renovar e use **Continuar buscando**, ou reduza a meta. |
| **Versão portátil: erro ao abrir, "Failed to load Python DLL" ou similar** | Você abriu o programa de dentro do ZIP. Extraia o ZIP inteiro antes (botão direito → Extrair Tudo...). |
| **O app não abre (nenhuma janela)** | Instale o [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Veja também o log em `%LOCALAPPDATA%\CacaVagas\caca-vagas.log`. |
| **Aviso "O Windows protegeu o computador"** | É esperado (instalador sem assinatura digital paga): **Mais informações → Executar assim mesmo**. |
| **Poucas vagas encontradas** | Amplie a localização, aceite outras modalidades, edite os cargos para títulos mais comuns ou use **Continuar buscando**. |
| **Uma vaga já foi encerrada** | Os anúncios mudam rápido. O app prioriza vagas recentes, mas confirme sempre no link. |

---

## Para desenvolvedores

### Requisitos

- Windows 10/11 64 bits (para rodar só o servidor no navegador, macOS e Linux também servem)
- Python 3.11 ou mais novo (desenvolvido e testado com 3.14)
- Claude Code instalado e logado (em desenvolvimento, se nenhum for encontrado, é usado o que vem
  com o pacote `claude-agent-sdk`)
- Para gerar o instalador (o ZIP não precisa): [Inno Setup 6](https://jrsoftware.org/isinfo.php)
  (`winget install JRSoftware.InnoSetup`)

### Rodar a partir do código

```powershell
git clone https://github.com/marcelo-jtr/caca-vagas.git
cd caca-vagas
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python desktop.py              # abre o app em janela
```

Só o servidor, usando o navegador: `.venv\Scripts\python -m uvicorn app:app` e abra
http://127.0.0.1:8000.

### Gerar o aplicativo e o instalador

```powershell
.venv\Scripts\python build.py
```

Gera `dist\CacaVagas\CacaVagas.exe` (aplicativo em pasta), `dist\CacaVagas-Portatil-<versão>.zip`
(essa pasta compactada com um `LEIA-ME.txt`) e `dist\CacaVagas-Instalador-<versão>.exe`. Sem o Inno
Setup, gera só os dois primeiros. O Claude Code embutido no SDK (~320 MB) é removido do
pacote de propósito. Para lançar uma versão nova, altere `VERSAO` em `desktop.py` e em
`CacaVagas.spec`, gere de novo e publique o ZIP e o instalador numa Release.

### Estrutura

| Arquivo | Função |
|---|---|
| `app.py` | Servidor (FastAPI + Claude Agent SDK): análise do currículo e busca de vagas transmitidas ao vivo (SSE), deduplicação, verificação do Claude Code, estado salvo. |
| `desktop.py` | O aplicativo: janela nativa (pywebview/WebView2), instância única, servidor numa porta livre, sem janelas de console, log em arquivo, "Salvar como" e links externos. |
| `static/` | Interface (HTML/CSS/JS puro): passos, painel Processo, tabela, tela de verificação. |
| `CacaVagas.spec` | Configuração do PyInstaller. |
| `instalador.iss` | Script do Inno Setup. |
| `build.py` | Gera o aplicativo, o ZIP portátil e o instalador. |
| `build_tools/gerar_icone.py` | Desenha `assets/icone.ico`. |

### Como funciona

- O Agent SDK roda o Claude Code em segundo plano só com as ferramentas `Read`, `WebSearch`,
  `WebFetch` e `registrar_vagas`. Ele não tem acesso a terminal nem a edição de arquivos e não carrega
  suas configurações pessoais do Claude Code (CLAUDE.md, hooks, plugins).
- **Análise** (`POST /api/analisar`): o Claude lê o currículo e devolve um perfil estruturado
  (JSON Schema) com os 5 cargos.
- **Busca** (`POST /api/buscar`): o Claude pesquisa e registra vagas em lotes pela ferramenta
  `registrar_vagas`. O servidor recusa repetições (mesmo link ou mesma empresa + cargo) e, se a meta
  não foi atingida, manda *"Agora continue procurando até encontrar pelo menos N vagas aderentes, sem
  repetir oportunidades"* na mesma conversa (até `MAX_CONTINUACOES` rodadas).
- **Verificação** (`GET /api/verificar`): roda `claude --version` e `claude auth status`.

### Configuração opcional (variáveis de ambiente)

| Variável | Efeito |
|---|---|
| `CACA_VAGAS_MODELO` | Modelo a usar (ex.: `opus`, `sonnet`). Padrão: o do seu Claude Code. |
| `CACA_VAGAS_CLAUDE_CLI` | Caminho de um `claude.exe` específico. |
| `CACA_VAGAS_PERMITIR_COBRANCA_POR_USO` | `1` desliga a proteção de [Sem gasto adicional](#sem-gasto-adicional) e aceita chave de API ou Claude Console (cobradas por uso). Desligada por padrão. |

Limites em `app.py`: `MAX_CONTINUACOES` (rodadas de "continue procurando", padrão 5) e `MAX_TURNOS`
(passos do agente por rodada, padrão 80).

---

## Licença

[MIT](LICENSE).

O Caça-Vagas é um projeto independente, sem afiliação com a Anthropic. "Claude" e "Claude Code" são
marcas da Anthropic.
