# Olho no Bolso

App mobile de controle de gastos e planejamento financeiro, feito em **React Native + Expo (SDK 58)** e JavaScript puro (sem TypeScript). Funciona 100% offline: não há backend, todos os dados ficam no aparelho via AsyncStorage.

O usuário registra as entradas do mês, escolhe um plano de divisão (50/30/20, 60/30/10 ou personalizado) e o app calcula um teto em R$ para cada categoria. Cada gasto é comparado com o teto e a categoria muda de status a partir de 80% de uso.

**Autoras:** Maria Claudia Barbosa e Grazielle Moura

---

## Stack

| Camada | Tecnologia |
| --- | --- |
| Runtime | Expo SDK 58, React Native 0.88, React 19.3 |
| Navegação | React Navigation 7 (`@react-navigation/native` + `bottom-tabs`) |
| Estado global | React Context (`FinancasContext`) |
| Persistência | `@react-native-async-storage/async-storage` |
| Ícones | `@expo/vector-icons` (Ionicons) |
| Build | EAS Build (`eas.json`) |
| Testes | `node:test` (lógica) e Testing Library + react-native-web + jsdom (telas) |

> A navegação usa React Navigation diretamente, não Expo Router. Por isso as telas ficam em `src/screens/` e não em `src/app/`.

## Como rodar

Pré-requisitos: Node.js LTS e o app **Expo Go** no celular (ou um emulador Android/iOS).

```bash
git clone https://github.com/mariabarbosavs/olho-no-bolso.git
cd olho-no-bolso
npm install
npx expo start          # ou: npm start
```

Leia o QR code com o Expo Go (celular e computador na mesma rede). Se não conectar, use `npx expo start --tunnel`.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm start` | Sobe o Metro / dev server |
| `npm run android` / `ios` / `web` | Abre direto na plataforma |
| `npm test` | Testes de lógica (`tests/*.test.mjs`) |
| `npm run espelhar` | Espelha um Android no PC com scrcpy (só Windows, ver `scripts/espelhar-celular.ps1`) |

Para instalar dependências novas use `npx expo install <pacote>`, que escolhe a versão compatível com o SDK.

## Arquitetura

```
index.js                      registerRootComponent(App)
App.js                        SafeAreaProvider > FinancasProvider > NavigationContainer > Rotas
src/
  navigation/
    Rotas.js                  loading | LoginScreen | Tabs, conforme o contexto
    Tabs.js                   bottom tabs: Home, Gastos, Calculadora
  screens/                    uma tela por arquivo; só UI, as regras ficam em utils/
    LoginScreen.js            cadastro, login e redefinição de senha
    HomeScreen.js             resumo do mês, alertas e atalhos
    GastosScreen.js           formulário e listas de gastos e entradas
    CalculadoraScreen.js      escolha do plano e tetos por categoria
  components/                 BarraProgresso, BotaoOpcao, CampoSenha, Logo
  context/FinancasContext.js  estado global e todas as ações (CRUD, login, plano)
  services/storage.js         único módulo que acessa o AsyncStorage
  utils/                      funções puras, sem React, cobertas por testes
    tetos.js                  áreas, categorias, planos, cálculo de teto e status
    gastos.js                 validação de gasto, edição e lógica de parcelas
    entradas.js               validação de entrada, entradas do mês e migração
    auth.js                   normalização de e-mail e validação de senha
    formato.js                R$ <-> número e formatação de percentual
tests/                        testes de lógica (node:test)
  telas/                      testes de tela (projeto npm separado)
scripts/espelhar-celular.ps1  espelhamento via scrcpy para apresentações
```

### Fluxo de dados

1. Quando o app abre, o `FinancasProvider` carrega usuário, sessão, perfil, gastos e entradas do AsyncStorage. Enquanto isso, `carregando = true` e o `Rotas` mostra um `ActivityIndicator`.
2. O `Rotas` não registra uma rota de login: ele renderiza `LoginScreen` ou `Tabs` conforme `logado`.
3. As telas leem e alteram o estado só pelo hook `useFinancas()`. Toda ação valida os dados com `utils/*`, atualiza o estado e grava no storage. As ações de CRUD retornam `{ ok: true }` ou `{ ok: false, erro }`, e a tela mostra o erro.
4. Gastos e entradas mantêm uma `useRef` espelhando o estado (`gastosRef`, `entradasRef`). Assim, duas ações seguidas (como um toque duplo) partem da lista mais recente, e não do estado do render anterior.
5. A Home abre a aba Gastos já no modo certo com `navigation.navigate('Gastos', { modo, em: Date.now() })`. O `em` força a mudança de params mesmo quando o modo é igual ao anterior.

### Persistência (AsyncStorage)

Todos os valores são gravados como JSON. A leitura e a escrita passam por `src/services/storage.js`.

| Chave | Conteúdo |
| --- | --- |
| `@usuario` | `{ nome, email, senha, resposta }` (e-mail e palavra de segurança normalizados em minúsculas) |
| `@sessao` | `"true"` / `"false"` |
| `@perfil` | `{ nome, plano, percentuais? }` |
| `@gastos` | `[{ id, descricao, valor, tipo, categoria, parcelaAtual, totalParcelas, data, referencia? }]` |
| `@entradas` | `[{ id, descricao, valor, tipo, recorrente, data }]` |

**Migrações na carga:** perfis da versão antiga com `salario` viram uma entrada recorrente "Salário" (`entradaDoSalarioAntigo`). Perfis sem `plano` assumem `equilibrado`.

## Regras de negócio

### Planos e tetos (`utils/tetos.js`)

As entradas são divididas em 3 áreas, e cada categoria pertence a uma área:

| Plano | Necessidades | Estilo de vida | Futuro |
| --- | --- | --- | --- |
| Equilibrado (padrão) | 50% | 30% | 20% |
| Orçamento apertado | 60% | 30% | 10% |
| Personalizado | inteiros ≥ 1, soma = 100 | | |

O percentual de cada categoria parte de uma base definida para o plano Equilibrado (`BASE_CATEGORIA`, ex.: moradia 25%) e é escalado na mesma proporção da sua área:

```
% categoria = BASE_CATEGORIA[cat] × % área no plano / BASE_AREA[área]
teto (R$)   = entradas do mês × % categoria / 100   (arredondado em centavos)
```

Exemplo: no plano apertado, moradia = 25 × 60 / 50 = 30%.

Status de uso (`statusUso`): `ok` abaixo de 80%, `atencao` entre 80% e 100%, `acima` acima de 100%.

### O que conta no mês

- **Entradas:** as recorrentes contam todo mês; as outras só no mês/ano em que foram lançadas.
- **Gastos fixos:** contam sempre.
- **Gastos variáveis:** só no mês/ano do lançamento.
- **Gastos parcelados:** a parcela do mês é `parcelaAtual + meses desde referencia || data`. Quando passa de `totalParcelas`, o gasto é considerado encerrado e é removido do storage na próxima abertura do app (`removerEncerrados`). Ao editar um parcelado, `referencia` é regravada com a data atual, e a parcela digitada passa a valer a partir daquele mês.

### Valores

`textoParaNumero` aceita `"1.234,56"`, `"1.500"`, `"12.50"` e `"R$ 80"`. Os valores são arredondados para 2 casas antes de salvar. `formatarReais` gera `R$ 2.720,50` manualmente, sem `Intl`.

## Testes

```bash
npm test                    # lógica: utils/ e storage (com mock do AsyncStorage)

cd tests/telas              # telas: dependências próprias, fora do projeto Expo
npm install
npm test
```

Os testes de tela empacotam cada `*.test.jsx` com esbuild, trocando `react-native` por `react-native-web` e os módulos nativos pelos mocks de `tests/telas/mocks/`. Depois rodam no Node com jsdom. Eles ficam num `package.json` separado para não misturar essas dependências com as versões que o Expo controla.

## Build (EAS)

`eas.json` define três perfis:

| Perfil | Saída |
| --- | --- |
| `development` | dev client, distribuição interna |
| `preview` | APK Android para instalar direto |
| `production` | build de loja, com versão incrementada automaticamente (`appVersionSource: remote`) |

```bash
npx eas-cli@latest build --profile preview --platform android
```

As pastas `android/` e `ios/` são geradas (Continuous Native Generation) e estão no `.gitignore`. Toda configuração nativa (ícones, package `com.mariabarbosavs7.olhonobolso` etc.) fica no `app.json`.

## Limitações conhecidas

- Uma conta por aparelho. A senha é salva em texto puro no AsyncStorage, o que serve para um projeto acadêmico. Num app real a autenticação iria para um servidor, ou ao menos para o `expo-secure-store`.
- Sem sincronização nem backup: desinstalar o app apaga os dados.
- `userInterfaceStyle` está fixo em `light`. As cores são fixas e não acompanham o modo escuro do sistema.
