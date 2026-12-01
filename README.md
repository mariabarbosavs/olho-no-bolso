# Olho no Bolso

**Seu salário, sob controle.** App de controle de gastos e planejamento financeiro feito em React Native com Expo.

O usuário registra tudo o que entra no mês (salário, renda extra, benefícios), escolhe um plano de divisão e o app mostra quanto ele pode gastar em cada área da vida: necessidades básicas, estilo de vida e construção de futuro. Cada gasto registrado é comparado com o teto da categoria, e o app avisa quando uma categoria passa de 80% do limite.

**Autoras:** Maria Claudia Barbosa e Grazielle Moura

## Telas

| Login | Home | Gastos | Calculadora de Tetos |
| --- | --- | --- | --- |
| ![Login](docs/prints/1-login.png) | ![Home](docs/prints/2-home.png) | ![Gastos](docs/prints/3-gastos.png) | ![Calculadora](docs/prints/4-calculadora.png) |

- **Login:** no primeiro acesso cria a conta (nome, e-mail e senha); depois pede só e-mail e senha. O botão Sair fica na Home.
- **Home:** entradas do mês e plano escolhido, quanto do mês já está comprometido, alertas das categorias acima de 80% e totais de gastos fixos, parcelas e variáveis.
- **Gastos e entradas:** a chave Gasto / Entrada troca o formulário. Gasto: descrição, valor, tipo e categoria. Entrada: descrição, valor, tipo (salário, renda extra, benefício ou outro) e se repete todo mês. Listas de entradas e de gastos por tipo, com subtotais. Toque para editar, toque longo para excluir.
- **Calculadora de Tetos:** escolha do plano (Equilibrado 50/30/20, Orçamento apertado 60/30/10 ou Personalizado) e teto em R$ de cada área e categoria sobre as entradas do mês, com o gasto real, a porcentagem e o status (OK, Atenção ou Acima do teto).

## Funcionalidades

1. Entradas do mês (salário, renda extra, benefício ou outro; todo mês ou só este mês), salvas no aparelho (AsyncStorage)
2. Gestão de gastos: fixos, parcelados (com parcela atual, ex.: 3/10) e variáveis
3. Calculadora de tetos com plano de divisão: Equilibrado (50/30/20), Orçamento apertado (60/30/10) ou Personalizado (a pessoa define os 3 percentuais, somando 100%)
4. Alertas visuais quando uma categoria passa de 80% do teto
5. Resumo do mês na Home
6. Login local com cadastro, entrada e saída

> Os prints acima são da versão anterior (com salário único e faixa de renda).

## Tecnologias

- React Native + Expo
- React Navigation (bottom tabs)
- AsyncStorage (dados salvos no aparelho)

## Como rodar

Pré-requisitos: Node.js LTS e o app **Expo Go** no celular.

```bash
git clone https://github.com/mariabarbosavs/olho-no-bolso.git
cd olho-no-bolso
npm install
npx expo start
```

Leia o QR code com o Expo Go (o celular e o computador precisam estar na mesma rede Wi-Fi). Se não conectar, use `npx expo start --tunnel`.

## Estrutura

```
App.js                       ← provider + navegação
src/
  navigation/Rotas.js        ← mostra o Login ou as abas
  navigation/Tabs.js         ← Home, Gastos, Calculadora
  screens/                   ← LoginScreen, HomeScreen, GastosScreen, CalculadoraScreen
  components/                ← BarraProgresso, BotaoOpcao
  context/FinancasContext.js ← estado global (usuário, perfil/plano, entradas, gastos)
  services/storage.js        ← leitura e gravação no AsyncStorage
  utils/tetos.js             ← planos de divisão, tetos e status
  utils/entradas.js          ← validação e soma das entradas do mês
  utils/formato.js           ← formatação em R$
```

## Limitações conhecidas

- Uma conta por aparelho, com a senha salva sem criptografia (adequado para o trabalho; num app real o login iria para um servidor).
- Um gasto parcelado continua contando depois da última parcela até ser excluído.
