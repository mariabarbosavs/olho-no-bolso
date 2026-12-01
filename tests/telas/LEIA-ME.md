# Testes de tela

Simulam toques nas telas (Login, Home, Gastos e Calculadora) rodando no Node, sem celular.
O React Native é trocado pelo `react-native-web` e o AsyncStorage por um armazenamento em memória (pasta `mocks/`).

```
cd tests/telas
npm install
npm test
```

Ficam numa pasta própria para não misturar estas dependências com as do Expo.
Os testes de lógica (regras, formatação, armazenamento) rodam na raiz do projeto com `npm test`.
