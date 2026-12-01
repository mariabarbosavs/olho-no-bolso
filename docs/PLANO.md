# Olho no Bolso — Plano de 2 semanas (React Native + Expo)

Maria Claudia Barbosa e Grazielle Moura · atualizado em 16/11/2026

## Visão geral

Entrega da N2: terça, 1/12. Em 10 dias úteis (16/11 a 30/11) vocês entregam o app com login local e 3 telas (Home, Gastos, Calculadora de Tetos), dados no AsyncStorage, código no GitHub e README — tudo que a N2 pede. A semana 1 deixa o app navegável com dados reais salvos; a semana 2 é visual, alertas, testes e apresentação.

**Stack:** Expo (template blank, JavaScript), React Navigation (bottom tabs), `@react-native-async-storage/async-storage`, Expo Go no celular para testar.

**Divisão de trabalho** — cada uma é dona de uma parte, mas as duas revisam o PR da outra:

| Quem | Fica com |
| --- | --- |
| Maria | Setup do repo, navegação, camada de dados (`storage.js`, contexto global), login, Calculadora de Tetos |
| Grazielle | Tela de Gastos (formulário + lista), Home (resumo, alertas, totais por tipo), estilos/tema |
| As duas | README, testes no celular, roteiro da apresentação |

A divisão pode trocar; o importante é que as duas não editem o mesmo arquivo no mesmo dia.

## Dia 0: setup passo a passo

Façam na ordem: as duas preparam o PC, a Maria cria o projeto e o repositório, a Grazielle clona, e as duas testam o fluxo com um PR. Comandos para o terminal do VS Code (Ctrl + ') no Windows.

### 1. As duas, cada uma no seu PC

1. Criar conta em github.com.
2. Instalar **Node.js LTS** (nodejs.org), **Git** (git-scm.com) e **VS Code** — tudo com as opções padrão.
3. Fechar e abrir o VS Code e conferir: `node -v`, `npm -v` e `git --version` (os três mostram uma versão).
4. Configurar o Git com o mesmo e-mail da conta do GitHub:

   ```bash
   git config --global user.name "Seu Nome"
   git config --global user.email "email-da-conta-github@exemplo.com"
   ```
5. Instalar o **Expo Go** no celular.
6. Extensões do VS Code: ES7+ React Snippets, Prettier, ESLint, GitLens.

### 2. Só a Maria: criar o projeto

Crie o projeto **fora do OneDrive** — ele sincroniza a `node_modules` e causa erros (`EPERM`, `EBUSY`).

```bash
mkdir C:\dev
cd C:\dev
npx create-expo-app@latest olho-no-bolso --template blank
cd olho-no-bolso
code .
```

O `--template blank` cria o projeto em JavaScript, sem telas de exemplo. O comando já cria o Git e um primeiro commit — **não precisa de `git init`**. Confira o autor com `git log -1 --format="%an <%ae>"`; se estiver errado: `git commit --amend --reset-author --no-edit`.

Testar no celular: `npx expo start` e ler o QR code no Expo Go (mesma rede Wi-Fi; se não conectar, `npx expo start --tunnel`). Ctrl + C para parar.

**Se o `--tunnel` pedir login no Expo** (`Couldn't create a signed tunnel URL... run 'npx expo login'`), escolha um caminho:

1. **Conta Expo (recomendado):** crie uma conta grátis em expo.dev, rode `npx expo login` (usuário e senha da conta) e depois `npx expo start --tunnel`. Cada uma faz login com a própria conta.
2. **Sem conta:** `npx expo start --tunnel ngrok`. Se pedir para instalar o `@expo/ngrok`, aceite.
3. **Sem túnel:** ligue o PC no hotspot do celular (ou na mesma Wi-Fi) e use `npx expo start --lan`.

Se o `npx expo login` der erro ao abrir o navegador (`cmd.exe /c start ... exited with non-zero code: 1`), faça login por usuário e senha no terminal: `npx expo login --no-browser` e digite usuário e senha quando pedir. Se a conta foi criada com Google ou GitHub, defina uma senha antes em expo.dev → Account settings.

No Windows, se o QR code não abrir mesmo na mesma rede, libere o Node.js no Firewall do Windows (redes privadas) quando ele perguntar.

Instalar as bibliotecas (sempre `npx expo install`, nunca `npm install`, para libs do Expo):

```bash
npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage
git add .
git commit -m "chore: instala navegação e async-storage"
```

### 3. Só a Maria: conectar ao GitHub

1. No GitHub: **+ → New repository** → nome `olho-no-bolso`, **sem** README, .gitignore ou licença → Create repository.
2. No terminal:

   ```bash
   git branch -M main
   git remote add origin https://github.com/mariabarbosavs/olho-no-bolso.git
   git push -u origin main
   ```

   No primeiro push abre o navegador para login: entre com a conta **mariabarbosavs**.
3. Atualizar a página do repositório e conferir que os arquivos estão lá.
4. **Settings → Collaborators → Add people** → convidar a Grazielle.
5. **Settings → Branches → Add branch ruleset** na `main` → marcar **Require a pull request before merging** com 1 aprovação.
   - No repositório: **Settings** (aba no topo) → menu da esquerda **Rules → Rulesets** → **New ruleset → New branch ruleset**.
   - **Ruleset name:** `proteger-main`. **Enforcement status:** *Active*.
   - **Target branches → Add target → Include default branch** (a `main`).
   - Em **Rules**, marcar **Require a pull request before merging** e, logo abaixo, **Required approvals = 1**. Deixar marcados *Restrict deletions* e *Block force pushes*.
   - **Create** no fim da página.
   - Repositório **privado** em conta grátis: o GitHub avisa que a regra não será aplicada. Nesse caso, pule este passo — a regra vira combinado entre vocês (sempre PR, nunca push na `main`).
6. Em **Projects**, criar um quadro (To do / Doing / Done) com uma issue por tarefa do cronograma.

### 4. Só a Grazielle: entrar no projeto

1. Aceitar o convite (e-mail ou github.com/notifications).
2. Clonar fora do OneDrive e rodar:

   ```bash
   mkdir C:\dev
   cd C:\dev
   git clone https://github.com/mariabarbosavs/olho-no-bolso.git
   cd olho-no-bolso
   npm install
   npx expo start
   ```
3. Se o app abrir no Expo Go dela, está conectado.

### 5. As duas: primeiro PR de teste

A Grazielle cria a branch `docs/readme`, coloca o nome do app e das duas no `README.md` e abre o PR; a Maria revisa e faz o merge — seguindo exatamente a rotina da próxima seção. Se no fim o README novo aparecer nos dois PCs, está tudo funcionando.

**Grazielle** (na pasta `olho-no-bolso` que ela clonou):

1. Atualizar e criar a branch:

   ```bash
   git checkout main
   git pull
   git checkout -b docs/readme
   ```

   Confira: `git status` deve dizer "On branch docs/readme".
2. No VS Code, abrir o `README.md` (se não existir, criar na raiz, ao lado do `package.json`) e escrever:

   ```markdown
   # Olho no Bolso

   App de controle de gastos com a regra 50/30/20.

   Feito por Maria Claudia Barbosa e Grazielle Moura.
   ```

   Salvar (Ctrl + S).
3. Commitar e enviar:

   ```bash
   git add README.md
   git commit -m "docs: readme inicial"
   git push -u origin docs/readme
   ```
4. Abrir o repositório no GitHub: aparece a faixa amarela **"docs/readme had recent pushes" → Compare & pull request**. (Se não aparecer: aba **Pull requests → New pull request**, base `main` ← compare `docs/readme`.)
5. Título "README inicial", em **Reviewers** (lado direito) escolher a Maria → **Create pull request**.

**Maria** (revisora):

1. Abrir o PR (chega notificação, ou aba **Pull requests**).
2. Aba **Files changed** → conferir o README → **Review changes → Approve → Submit review**.
3. Aba **Conversation** → **Merge pull request → Confirm merge → Delete branch**.

**As duas** depois do merge:

```bash
git checkout main
git pull
```

Abram o `README.md`: se o texto novo aparecer nos dois PCs, o fluxo está funcionando. A Grazielle pode apagar a branch local com `git branch -d docs/readme`.

### Se der erro

| Erro | O que fazer |
| --- | --- |
| `remote origin already exists` | `git remote -v`; se a URL estiver certa, pule o passo; se não, `git remote set-url origin <url certa>` |
| `Permission denied` / 403 no push | Convite não aceito ou login com outra conta: Gerenciador de Credenciais do Windows → apagar `git:https://github.com` → push de novo |
| `rejected: non-fast-forward` | Alguém subiu antes: `git pull` e depois `git push` |
| Push direto na `main` bloqueado | É a proteção funcionando: crie uma branch e abra PR |
| Commit com nome errado | Refazer o passo 4 da parte 1 |

## Toda vez que alguém altera o código

Regra: ninguém commita direto na `main`. Cada tarefa vira uma branch curta (1 a 2 dias) e entra por Pull Request revisado pela outra. Quem altera é a **autora**, a outra é a **revisora** — os papéis trocam a cada tarefa.

### Antes de começar (as duas, todo dia)

```bash
git checkout main
git pull
npm install
```

O `npm install` só é obrigatório quando o `package.json` mudou, mas rodar sempre não faz mal. Avisem no grupo antes de mexer em arquivo compartilhado: `App.js`, `storage.js`, `FinancasContext.js`, `tetos.js`.

### A autora (quem alterou)

1. Criar a branch a partir da `main` atualizada:

   ```bash
   git checkout -b feat/tela-gastos
   ```
2. Programar, testar no Expo Go e commitar em passos pequenos:

   ```bash
   git add .
   git commit -m "feat: formulário de novo gasto"
   ```
3. Antes de enviar, trazer o que entrou na `main` enquanto trabalhava (resolve conflito do seu lado):

   ```bash
   git pull origin main
   ```
4. Enviar a branch:

   ```bash
   git push -u origin feat/tela-gastos
   ```
5. No GitHub: **Compare & pull request** → título claro, o que mudou e como testar → marcar a colega em **Reviewers** → mover o card para *Doing*/*Review*.
6. Se a revisora pedir mudança: corrigir na mesma branch, `git add .` → `git commit` → `git push` (o PR atualiza sozinho).

### A revisora

1. Baixar a branch da colega e testar no próprio celular:

   ```bash
   git fetch
   git checkout feat/tela-gastos
   npm install
   npx expo start
   ```
2. No GitHub, aba **Files changed**: ler o código e comentar nas linhas, se precisar.
3. **Review changes** → *Approve* (ou *Request changes*, explicando o quê).
4. Aprovado: **Merge pull request** → **Delete branch** → mover o card para *Done*.
5. Voltar para a `main`: `git checkout main` → `git pull`.

### Depois do merge (as duas)

```bash
git checkout main
git pull
npm install
git branch -d feat/tela-gastos
```

A última linha só para a autora (apaga a branch local). Se o `package.json` mudou e o app der erro ao abrir: `npx expo start -c` (limpa o cache).

### Quando der conflito

Aparece no passo 3 da autora ou no GitHub ("This branch has conflicts"). Na sua branch: `git pull origin main`; o VS Code marca os trechos com *Accept Current / Incoming / Both* — escolham juntas em call, salvem, e `git add .` → `git commit` → `git push`. Para evitar: PRs pequenos e `git pull` toda manhã.

### Padrões

| O quê | Padrão | Exemplo |
| --- | --- | --- |
| Branch | `feat/`, `fix/`, `style/`, `docs/` + assunto | `fix/valor-com-virgula` |
| Commit | `feat:`, `fix:`, `style:`, `docs:`, `chore:` + o que mudou | `fix: aceita vírgula no valor` |
| Tamanho do PR | 1 tarefa do cronograma, ideal < 300 linhas | — |

**Rotina diária (10 min):** o que fiz ontem, o que faço hoje, onde travei — e mover os cards no GitHub Projects.

## Estrutura do código e regras

Definam isso no dia 1, antes de abrir as telas: é o "contrato" que deixa as duas trabalharem em paralelo sem conflito.

```
olho-no-bolso/
  App.js                  ← NavigationContainer + Provider
  src/
    navigation/Rotas.js   ← mostra o Login ou as abas
    navigation/Tabs.js    ← bottom tabs: Home, Gastos, Calculadora
    screens/LoginScreen.js
    screens/HomeScreen.js
    screens/GastosScreen.js
    screens/CalculadoraScreen.js
    components/           ← BarraProgresso, BotaoOpcao
    context/FinancasContext.js  ← usuário + salário + gastos + funções
    services/storage.js   ← salvar/carregar no AsyncStorage
    utils/tetos.js        ← categorias, percentuais, cálculos
    utils/formato.js      ← formatar R$
```

**Formato de um gasto salvo:** `{ id, descricao, valor, tipo: 'fixo' | 'parcelado' | 'variavel', categoria, parcelaAtual?, totalParcelas?, data }`. Chaves no AsyncStorage: `@perfil` (nome, salário), `@gastos` (lista em JSON), `@usuario` (nome, e-mail, senha) e `@sessao` (logado ou não).

**Tetos por categoria** (faixa média, a do esboço; somam 100%):

| Área | Categoria | % do salário |
| --- | --- | --- |
| Necessidades básicas (50%) | Moradia | 25 |
| Necessidades básicas (50%) | Alimentação | 18 |
| Necessidades básicas (50%) | Transporte/Saúde | 7 |
| Estilo de vida (30%) | Lazer e restaurantes | 12 |
| Estilo de vida (30%) | Vestuário e beleza | 4 |
| Estilo de vida (30%) | Assinaturas e apps | 8 |
| Estilo de vida (30%) | Gastos livres | 6 |
| Construção de futuro (20%) | Reserva e investimentos | 15 |
| Construção de futuro (20%) | Metas de curto prazo | 5 |

**Percentuais por faixa de renda.** A faixa sai do salário: até R$ 3.000 = básica, de R$ 3.000 a R$ 7.000 = média, acima de R$ 7.000 = confortável. Em `tetos.js`, um objeto com os % de cada faixa.

| Categoria | Básica (%) | Média (%) | Confortável (%) |
| --- | --- | --- | --- |
| Moradia | 30 | 25 | 20 |
| Alimentação | 20 | 18 | 12 |
| Transporte/Saúde | 5 | 7 | 8 |
| Lazer e restaurantes | 10 | 12 | 15 |
| Vestuário e beleza | 3 | 4 | 5 |
| Assinaturas e apps | 7 | 8 | 10 |
| Gastos livres | 5 | 6 | 5 |
| Reserva e investimentos | 15 | 15 | 18 |
| Metas de curto prazo | 5 | 5 | 7 |
| **Total por área** | 55 / 25 / 20 | 50 / 30 / 20 | 40 / 35 / 25 |

Teto = salário × % ÷ 100. Uso = gasto da categoria ÷ teto. Status: até 80% **OK**, de 80% a 100% **Atenção**, acima de 100% **Acima do teto**. Comprometido na Home = soma dos gastos do mês ÷ salário.

**Decisões em aberto antes do dia 1:**

- [ ] O formulário do esboço tem descrição, valor e tipo — mas os alertas precisam saber a **categoria** de cada gasto. Sugestão: incluir um seletor de categoria (botões, como o do tipo) e confirmar com o professor se 4 campos tudo bem.
- [ ] Faixa de renda: confirmar os limites (R$ 3.000 / R$ 7.000). Se faltar tempo, usar só a faixa média e deixar as outras para depois.
- [ ] Onde o salário é cadastrado? Sugestão: card "Perfil" na Home que abre um modal com nome e salário.
- [ ] Parcelado: pedir "parcela atual / total" só quando o tipo for Parcelado.

## Cronograma (10 dias úteis)

Ao fim da semana 1 o app já salva salário e gastos e navega entre as 3 telas, mesmo feio. A semana 2 é para deixar bonito, completo e estável — e o dia 10 é folga para imprevistos. A sexta 20/11 é feriado (Consciência Negra): sem tarefa, serve de folga extra se algo atrasar. Cada linha = uma issue + uma branch.

| Dia | Maria | Grazielle | Pronto no fim do dia |
| --- | --- | --- | --- |
| 1 · seg 16/11 | Dia 0 + pastas + `Tabs.js` com 3 telas vazias | Clona, roda, desenha no papel os componentes das telas | App abre com barra inferior funcionando |
| 2 · ter 17/11 | `storage.js` + `FinancasContext` (salvar/carregar salário e gastos) | `GastosScreen`: formulário (descrição, valor, tipo, categoria) | Formulário na tela; contexto pronto |
| 3 · qua 18/11 | `tetos.js` (categorias, % e status) + `formato.js` (R$) | Liga o formulário ao contexto: "Salvar gasto" grava no AsyncStorage | Gasto salvo continua lá ao reabrir o app |
| 4 · qui 19/11 | Tela de Login (cadastro, entrar, sair) + card/modal de Perfil (salário e faixa) | Lista de gastos agrupada por tipo, com subtotal e total do mês | Login funcionando; salário e gastos reais aparecendo |
| 5 · seg 23/11 | `CalculadoraScreen`: tabela por área com teto em R$ | Excluir gasto (toque longo) + campo de parcelas | **Marco:** fluxo completo funcionando; revisão juntas |
| 6 · ter 24/11 | Calculadora: gasto x teto, % e status OK/Atenção/Acima | `HomeScreen`: salário, comprometido x disponível | Home e Calculadora com números reais |
| 7 · qua 25/11 | Componente `BarraProgresso` (cores por status) | Home: alertas acima de 80% e totais por tipo (fixos, parcelas, variáveis) | Alertas visuais funcionando |
| 8 · qui 26/11 | Botões "+ Novo gasto" e "Calculadora" na Home; Voltar na Calculadora | Tema: cores, fontes, espaçamentos iguais ao desenho | Navegação igual ao esboço |
| 9 · sex 27/11 | README (nome, como rodar, prints das telas) | Validações (valor vazio/zero, salário não cadastrado) e mensagens | **Marco:** versão final na `main` |
| 10 · seg 30/11 | Ensaio da demo (8–10 min) e correções | Ensaio da demo e correções | Tag `v1.0` no GitHub; entrega da N2 na ter 1/12 |

Se atrasar, cortem nesta ordem: tema caprichado → excluir gasto → campo de parcelas. Os 5 requisitos do professor ficam prontos até o dia 5.

## Entrega da N2 e riscos

**Checklist da entrega:**

- [ ] App rodando no Expo Go (testado nos dois celulares)
- [ ] Login local (cadastro, entrar, sair) + 3 telas com navegação: Home, Gastos, Calculadora de Tetos
- [ ] Formulário salvando no AsyncStorage; dados sobrevivem ao fechar o app
- [ ] Lista de gastos por tipo e tabela de tetos por categoria
- [ ] Alertas acima de 80%
- [ ] Repositório no GitHub com histórico de commits e PRs das duas
- [ ] README: nome do app, como rodar (`npm install` + `npx expo start`), prints das 3 telas, autoras
- [ ] Dados de exemplo cadastrados antes da demo (salário R$ 5.000 e os gastos do esboço)
- [ ] Demo de 8 a 10 minutos ensaiada, com plano B (vídeo gravado da tela)

**Riscos e como evitar:**

| Risco | Prevenção |
| --- | --- |
| Celular não conecta no Expo Go (rede da faculdade) | `npx expo start --tunnel`, ou emulador Android Studio |
| Conflito de merge grande | PRs pequenos, `git pull` toda manhã, avisar antes de mexer em arquivo compartilhado |
| Uma trava e a outra espera | Contexto e `tetos.js` prontos até o dia 3; até lá, usar dados fixos de teste na tela |
| Valor em texto ("12,50") quebra a soma | Converter vírgula para ponto e usar `Number()` ao salvar |
| Versão de pacote incompatível | Instalar sempre com `npx expo install`, nunca `npm install` direto para libs nativas |

O código de cada arquivo está em `CODIGO.md`.
