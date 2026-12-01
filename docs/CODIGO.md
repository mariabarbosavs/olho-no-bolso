# Olho no Bolso — Código para reescrever

Digitem cada bloco à mão, no arquivo indicado, na ordem do cronograma — copiar e colar ensina pouco. Cada arquivo entra pela branch da tarefa e por Pull Request. JavaScript puro, sem TypeScript. Este código foi compilado e testado (cadastro, login, gastos, tetos e alertas).

## 1. App.js e navegação (dia 1, Maria)

O `App.js` só "liga" tudo: o contexto com os dados por fora, a navegação por dentro. No dia 1, antes do login existir, usem `<Tabs />` no lugar de `<Rotas />` (importando `Tabs` de `./src/navigation/Tabs`); no dia 4 troquem para `Rotas`. Até as telas existirem, crie cada uma com um `<Text>` simples.

**App.js**

```javascript
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FinancasProvider } from './src/context/FinancasContext';
import Rotas from './src/navigation/Rotas';

export default function App() {
  return (
    <SafeAreaProvider>
      <FinancasProvider>
        <NavigationContainer>
          <Rotas />
          <StatusBar style="dark" />
        </NavigationContainer>
      </FinancasProvider>
    </SafeAreaProvider>
  );
}
```

**src/navigation/Tabs.js**

```javascript
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import GastosScreen from '../screens/GastosScreen';
import CalculadoraScreen from '../screens/CalculadoraScreen';

const Tab = createBottomTabNavigator();

const ICONES = {
  Home: 'home',
  Gastos: 'list',
  Calculadora: 'calculator',
};

export default function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#1b5e20',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={ICONES[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Gastos" component={GastosScreen} />
      <Tab.Screen name="Calculadora" component={CalculadoraScreen} />
    </Tab.Navigator>
  );
}
```

O nome em `name="..."` é o que as telas usam em `navigation.navigate('Gastos')`. O `@expo/vector-icons` já vem com o Expo.

## 2. Armazenamento e contexto (dia 2, Maria)

O `storage.js` é o único arquivo que fala com o AsyncStorage. O contexto guarda usuário, perfil e gastos na memória, carrega ao abrir o app e salva a cada mudança — as telas só chamam `useFinancas()`. No dia 2 digitem só a parte de perfil e gastos; `usuario`, `logado`, `cadastrar`, `entrar` e `sair` entram no dia 4, junto com o login.

**src/services/storage.js**

```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE_PERFIL = '@perfil';
const CHAVE_GASTOS = '@gastos';

export async function carregarPerfil() {
  const json = await AsyncStorage.getItem(CHAVE_PERFIL);
  return json ? JSON.parse(json) : null;
}

export async function salvarPerfil(perfil) {
  await AsyncStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil));
}

export async function carregarGastos() {
  const json = await AsyncStorage.getItem(CHAVE_GASTOS);
  return json ? JSON.parse(json) : [];
}

export async function salvarGastos(gastos) {
  await AsyncStorage.setItem(CHAVE_GASTOS, JSON.stringify(gastos));
}

const CHAVE_USUARIO = '@usuario';
const CHAVE_SESSAO = '@sessao';

export async function carregarUsuario() {
  const json = await AsyncStorage.getItem(CHAVE_USUARIO);
  return json ? JSON.parse(json) : null;
}

export async function salvarUsuario(usuario) {
  await AsyncStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export async function carregarSessao() {
  const valor = await AsyncStorage.getItem(CHAVE_SESSAO);
  return valor === 'true';
}

export async function salvarSessao(logado) {
  await AsyncStorage.setItem(CHAVE_SESSAO, String(logado));
}
```

**src/context/FinancasContext.js**

```javascript
import { createContext, useContext, useEffect, useState } from 'react';
import * as storage from '../services/storage';

const FinancasContext = createContext(null);

export function FinancasProvider({ children }) {
  const [usuario, setUsuario] = useState(null); // { nome, email, senha }
  const [logado, setLogado] = useState(false);
  const [perfil, setPerfil] = useState({ nome: '', salario: 0 });
  const [gastos, setGastos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  // Carrega os dados salvos uma vez, quando o app abre
  useEffect(() => {
    async function carregar() {
      const usuarioSalvo = await storage.carregarUsuario();
      const sessao = await storage.carregarSessao();
      const perfilSalvo = await storage.carregarPerfil();
      const gastosSalvos = await storage.carregarGastos();
      setUsuario(usuarioSalvo);
      setLogado(Boolean(usuarioSalvo) && sessao);
      if (perfilSalvo) setPerfil(perfilSalvo);
      setGastos(gastosSalvos);
      setCarregando(false);
    }
    carregar();
  }, []);

  async function cadastrar(nome, email, senha) {
    const novo = { nome, email: email.trim().toLowerCase(), senha };
    setUsuario(novo);
    await storage.salvarUsuario(novo);
    await salvarPerfil({ ...perfil, nome });
    setLogado(true);
    await storage.salvarSessao(true);
  }

  async function entrar(email, senha) {
    const emailOk = usuario && usuario.email === email.trim().toLowerCase();
    if (!emailOk || usuario.senha !== senha) return false;
    setLogado(true);
    await storage.salvarSessao(true);
    return true;
  }

  async function sair() {
    setLogado(false);
    await storage.salvarSessao(false);
  }

  async function salvarPerfil(novoPerfil) {
    setPerfil(novoPerfil);
    await storage.salvarPerfil(novoPerfil);
  }

  async function adicionarGasto(gasto) {
    const novo = {
      ...gasto,
      id: Date.now().toString(),
      data: new Date().toISOString(),
    };
    const lista = [...gastos, novo];
    setGastos(lista);
    await storage.salvarGastos(lista);
  }

  async function removerGasto(id) {
    const lista = gastos.filter((g) => g.id !== id);
    setGastos(lista);
    await storage.salvarGastos(lista);
  }

  return (
    <FinancasContext.Provider
      value={{
        usuario, logado, cadastrar, entrar, sair,
        perfil, gastos, carregando, salvarPerfil, adicionarGasto, removerGasto,
      }}
    >
      {children}
    </FinancasContext.Provider>
  );
}

export function useFinancas() {
  return useContext(FinancasContext);
}
```

## 3. Regras e formatação (dia 3, Maria)

Toda a matemática do app mora aqui, separada das telas. Se o professor perguntar "onde está a regra 50/30/20?", é este arquivo.

**src/utils/tetos.js**

```javascript
export const AREAS = [
  { id: 'necessidades', nome: 'Necessidades básicas' },
  { id: 'estilo', nome: 'Estilo de vida' },
  { id: 'futuro', nome: 'Construção de futuro' },
];

export const CATEGORIAS = [
  { id: 'moradia', nome: 'Moradia', area: 'necessidades' },
  { id: 'alimentacao', nome: 'Alimentação', area: 'necessidades' },
  { id: 'transporte', nome: 'Transporte/Saúde', area: 'necessidades' },
  { id: 'lazer', nome: 'Lazer e restaurantes', area: 'estilo' },
  { id: 'vestuario', nome: 'Vestuário e beleza', area: 'estilo' },
  { id: 'assinaturas', nome: 'Assinaturas e apps', area: 'estilo' },
  { id: 'livres', nome: 'Gastos livres', area: 'estilo' },
  { id: 'reserva', nome: 'Reserva e investimentos', area: 'futuro' },
  { id: 'metas', nome: 'Metas de curto prazo', area: 'futuro' },
];

// % do salário para cada categoria, por faixa de renda
export const PERCENTUAIS = {
  basica: { moradia: 30, alimentacao: 20, transporte: 5, lazer: 10, vestuario: 3, assinaturas: 7, livres: 5, reserva: 15, metas: 5 },
  media: { moradia: 25, alimentacao: 18, transporte: 7, lazer: 12, vestuario: 4, assinaturas: 8, livres: 6, reserva: 15, metas: 5 },
  confortavel: { moradia: 20, alimentacao: 12, transporte: 8, lazer: 15, vestuario: 5, assinaturas: 10, livres: 5, reserva: 18, metas: 7 },
};

export const NOME_FAIXA = {
  basica: 'Faixa básica',
  media: 'Faixa média',
  confortavel: 'Faixa confortável',
};

export function faixaDoSalario(salario) {
  if (salario <= 3000) return 'basica';
  if (salario <= 7000) return 'media';
  return 'confortavel';
}

export function percentualCategoria(salario, categoriaId) {
  return PERCENTUAIS[faixaDoSalario(salario)][categoriaId];
}

export function tetoCategoria(salario, categoriaId) {
  return (salario * percentualCategoria(salario, categoriaId)) / 100;
}

export function percentualArea(salario, areaId) {
  return CATEGORIAS.filter((c) => c.area === areaId)
    .reduce((soma, c) => soma + percentualCategoria(salario, c.id), 0);
}

// Fixos e parcelados contam todo mês; variáveis só no mês em que foram lançados
export function gastosDoMes(gastos, hoje = new Date()) {
  return gastos.filter((g) => {
    if (g.tipo !== 'variavel') return true;
    const data = new Date(g.data);
    return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
  });
}

export function somar(gastos) {
  return gastos.reduce((soma, g) => soma + g.valor, 0);
}

export function gastoPorCategoria(gastos, categoriaId) {
  return somar(gastos.filter((g) => g.categoria === categoriaId));
}

export function statusUso(percentual) {
  if (percentual > 100) return 'acima';
  if (percentual >= 80) return 'atencao';
  return 'ok';
}

export const CORES_STATUS = { ok: '#2e7d32', atencao: '#f9a825', acima: '#c62828' };
export const NOME_STATUS = { ok: 'OK', atencao: 'Atenção', acima: 'Acima do teto' };
```

**src/utils/formato.js**

```javascript
// 2720.5 -> "R$ 2.720,50"
export function formatarReais(valor) {
  const [inteiro, centavos] = Number(valor || 0).toFixed(2).split('.');
  const comPontos = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${comPontos},${centavos}`;
}

// "1.234,56" ou "12.50" ou "80" -> número
export function textoParaNumero(texto) {
  const limpo = String(texto).trim();
  if (limpo.includes(',')) {
    return Number(limpo.replace(/\./g, '').replace(',', '.'));
  }
  return Number(limpo);
}
```

Limitação conhecida: um parcelado continua contando depois da última parcela. Para a N2 basta excluir o gasto quando ele acabar.

## 4. Tela de Gastos (dias 2–5, Grazielle)

Dividam em 3 PRs: (a) formulário na tela, (b) ligar o "Salvar gasto" ao contexto, (c) lista por tipo + excluir com toque longo. O `BotaoOpcao` é reaproveitado para tipo e categoria.

**src/components/BotaoOpcao.js**

```javascript
import { Pressable, Text, StyleSheet } from 'react-native';

export default function BotaoOpcao({ texto, ativo, onPress }) {
  return (
    <Pressable onPress={onPress} style={[estilos.opcao, ativo && estilos.ativa]}>
      <Text style={ativo ? estilos.textoAtivo : estilos.texto}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  opcao: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bdbdbd',
    marginRight: 8,
    marginBottom: 8,
  },
  ativa: { backgroundColor: '#1b5e20', borderColor: '#1b5e20' },
  texto: { color: '#333' },
  textoAtivo: { color: '#fff', fontWeight: '600' },
});
```

**src/screens/GastosScreen.js**

```javascript
import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import { CATEGORIAS, gastosDoMes, somar } from '../utils/tetos';
import { formatarReais, textoParaNumero } from '../utils/formato';
import BotaoOpcao from '../components/BotaoOpcao';

const TIPOS = [
  { id: 'fixo', nome: 'Fixo', titulo: 'Fixos' },
  { id: 'parcelado', nome: 'Parcelado', titulo: 'Parcelados' },
  { id: 'variavel', nome: 'Variável', titulo: 'Variáveis' },
];

export default function GastosScreen() {
  const { gastos, adicionarGasto, removerGasto } = useFinancas();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [tipo, setTipo] = useState('variavel');
  const [categoria, setCategoria] = useState('alimentacao');
  const [parcelaAtual, setParcelaAtual] = useState('');
  const [totalParcelas, setTotalParcelas] = useState('');

  const doMes = gastosDoMes(gastos);

  async function salvar() {
    const numero = textoParaNumero(valor);
    if (!descricao.trim()) {
      Alert.alert('Atenção', 'Preencha a descrição.');
      return;
    }
    if (!numero || numero <= 0) {
      Alert.alert('Atenção', 'Informe um valor maior que zero.');
      return;
    }
    await adicionarGasto({
      descricao: descricao.trim(),
      valor: numero,
      tipo,
      categoria,
      parcelaAtual: tipo === 'parcelado' ? Number(parcelaAtual) || 1 : null,
      totalParcelas: tipo === 'parcelado' ? Number(totalParcelas) || 1 : null,
    });
    setDescricao('');
    setValor('');
    setParcelaAtual('');
    setTotalParcelas('');
  }

  function confirmarExclusao(gasto) {
    Alert.alert('Excluir gasto', `Excluir "${gasto.descricao}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => removerGasto(gasto.id) },
    ]);
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo}>Gastos</Text>
        <Text style={estilos.total}>Total do mês: {formatarReais(somar(doMes))}</Text>

        {TIPOS.map((t) => {
          const lista = doMes.filter((g) => g.tipo === t.id);
          return (
            <View key={t.id} style={estilos.cartao}>
              <View style={estilos.linha}>
                <Text style={estilos.subtitulo}>{t.titulo}</Text>
                <Text style={estilos.subtitulo}>{formatarReais(somar(lista))}</Text>
              </View>
              {lista.length === 0 && <Text style={estilos.vazio}>Nenhum gasto</Text>}
              {lista.map((g) => (
                <Pressable key={g.id} onLongPress={() => confirmarExclusao(g)} style={estilos.linha}>
                  <Text>
                    {g.descricao}
                    {g.tipo === 'parcelado' ? ` ${g.parcelaAtual}/${g.totalParcelas}` : ''}
                  </Text>
                  <Text>{formatarReais(g.valor)}</Text>
                </Pressable>
              ))}
            </View>
          );
        })}

        <View style={estilos.cartao}>
          <Text style={estilos.subtitulo}>Novo gasto</Text>
          <TextInput
            style={estilos.input}
            placeholder="Descrição"
            value={descricao}
            onChangeText={setDescricao}
          />
          <TextInput
            style={estilos.input}
            placeholder="Valor (R$)"
            keyboardType="decimal-pad"
            value={valor}
            onChangeText={setValor}
          />

          <Text style={estilos.rotulo}>Tipo</Text>
          <View style={estilos.opcoes}>
            {TIPOS.map((t) => (
              <BotaoOpcao key={t.id} texto={t.nome} ativo={tipo === t.id} onPress={() => setTipo(t.id)} />
            ))}
          </View>

          {tipo === 'parcelado' && (
            <View style={estilos.linha}>
              <TextInput
                style={[estilos.input, estilos.metade]}
                placeholder="Parcela atual"
                keyboardType="number-pad"
                value={parcelaAtual}
                onChangeText={setParcelaAtual}
              />
              <TextInput
                style={[estilos.input, estilos.metade]}
                placeholder="Total de parcelas"
                keyboardType="number-pad"
                value={totalParcelas}
                onChangeText={setTotalParcelas}
              />
            </View>
          )}

          <Text style={estilos.rotulo}>Categoria</Text>
          <View style={estilos.opcoes}>
            {CATEGORIAS.map((c) => (
              <BotaoOpcao key={c.id} texto={c.nome} ativo={categoria === c.id} onPress={() => setCategoria(c.id)} />
            ))}
          </View>

          <Pressable style={estilos.botao} onPress={salvar}>
            <Text style={estilos.botaoTexto}>Salvar gasto</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  conteudo: { padding: 16, paddingBottom: 40 },
  titulo: { fontSize: 24, fontWeight: '700' },
  total: { fontSize: 16, marginTop: 4, marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  subtitulo: { fontSize: 16, fontWeight: '600' },
  vazio: { color: '#9e9e9e' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, marginTop: 8 },
  metade: { width: '48%' },
  rotulo: { marginTop: 12, marginBottom: 6, fontWeight: '600' },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap' },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  botaoTexto: { color: '#fff', fontWeight: '700' },
});
```

## 5. Calculadora de Tetos (dias 5–7, Maria)

A tela percorre áreas → categorias e, para cada uma, calcula teto, gasto, % e status com as funções do `tetos.js`. A barra só aparece quando já há gasto na categoria.

**src/components/BarraProgresso.js**

```javascript
import { View, StyleSheet } from 'react-native';

export default function BarraProgresso({ percentual, cor }) {
  const largura = Math.min(percentual, 100); // nunca passa de 100% da largura
  return (
    <View style={estilos.fundo}>
      <View style={[estilos.preenchido, { width: `${largura}%`, backgroundColor: cor }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  fundo: { height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, overflow: 'hidden', marginTop: 6 },
  preenchido: { height: '100%' },
});
```

**src/screens/CalculadoraScreen.js**

```javascript
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import {
  AREAS, CATEGORIAS, NOME_FAIXA, CORES_STATUS, NOME_STATUS,
  faixaDoSalario, percentualCategoria, percentualArea, tetoCategoria,
  gastosDoMes, gastoPorCategoria, statusUso,
} from '../utils/tetos';
import { formatarReais } from '../utils/formato';
import BarraProgresso from '../components/BarraProgresso';

export default function CalculadoraScreen({ navigation }) {
  const { perfil, gastos } = useFinancas();
  const salario = perfil.salario;
  const doMes = gastosDoMes(gastos);

  if (!salario) {
    return (
      <SafeAreaView style={[estilos.tela, estilos.centro]}>
        <Text>Cadastre seu salário na Home para ver os tetos.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Pressable onPress={() => navigation.navigate('Home')}>
          <Text style={estilos.voltar}>‹ Voltar</Text>
        </Pressable>
        <Text style={estilos.titulo}>Calculadora de Tetos</Text>

        <View style={estilos.cartao}>
          <Text>Salário base</Text>
          <Text style={estilos.salario}>{formatarReais(salario)}</Text>
          <Text>{NOME_FAIXA[faixaDoSalario(salario)]}</Text>
        </View>

        {AREAS.map((area) => {
          const pctArea = percentualArea(salario, area.id);
          const categorias = CATEGORIAS.filter((c) => c.area === area.id);
          return (
            <View key={area.id} style={estilos.cartao}>
              <View style={estilos.linha}>
                <Text style={estilos.subtitulo}>{area.nome} ({pctArea}%)</Text>
                <Text style={estilos.subtitulo}>{formatarReais((salario * pctArea) / 100)}</Text>
              </View>

              {categorias.map((c) => {
                const teto = tetoCategoria(salario, c.id);
                const gasto = gastoPorCategoria(doMes, c.id);
                const pct = teto > 0 ? Math.round((gasto / teto) * 100) : 0;
                const status = statusUso(pct);
                return (
                  <View key={c.id} style={estilos.categoria}>
                    <View style={estilos.linha}>
                      <Text>{c.nome} ({percentualCategoria(salario, c.id)}%)</Text>
                      <Text>{formatarReais(teto)}</Text>
                    </View>
                    {gasto > 0 && (
                      <>
                        <BarraProgresso percentual={pct} cor={CORES_STATUS[status]} />
                        <Text style={[estilos.detalhe, { color: CORES_STATUS[status] }]}>
                          Gasto: {formatarReais(gasto)} · {pct}% · {NOME_STATUS[status]}
                        </Text>
                      </>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}

        <Text style={estilos.legenda}>OK até 80% · Atenção de 80% a 100% · Acima do teto</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  centro: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  conteudo: { padding: 16, paddingBottom: 40 },
  voltar: { color: '#1b5e20', fontSize: 16, marginBottom: 8 },
  titulo: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  salario: { fontSize: 22, fontWeight: '700', marginVertical: 4 },
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  subtitulo: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  categoria: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#eee' },
  detalhe: { fontSize: 12, marginTop: 4 },
  legenda: { fontSize: 12, color: '#757575', textAlign: 'center' },
});
```

## 6. Home (dias 6–8, Grazielle; perfil no dia 4, Maria)

A Home só lê e soma: salário, comprometido x disponível, alertas acima de 80% e totais por tipo. O cartão de perfil abre um modal para cadastrar nome e salário. O botão Sair entra no dia 4, com o login.

**src/screens/HomeScreen.js**

```javascript
import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Modal, ActivityIndicator, StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import {
  CATEGORIAS, NOME_FAIXA, CORES_STATUS, faixaDoSalario, tetoCategoria,
  gastosDoMes, gastoPorCategoria, somar, statusUso,
} from '../utils/tetos';
import { formatarReais, textoParaNumero } from '../utils/formato';
import BarraProgresso from '../components/BarraProgresso';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function HomeScreen({ navigation }) {
  const { perfil, gastos, carregando, salvarPerfil, sair } = useFinancas();
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState('');
  const [salarioTexto, setSalarioTexto] = useState('');

  if (carregando) {
    return (
      <SafeAreaView style={[estilos.tela, estilos.centro]}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  const salario = perfil.salario;
  const doMes = gastosDoMes(gastos);
  const comprometido = somar(doMes);
  const disponivel = salario - comprometido;
  const pctComprometido = salario > 0 ? Math.round((comprometido / salario) * 100) : 0;

  const porTipo = {
    fixo: somar(doMes.filter((g) => g.tipo === 'fixo')),
    parcelado: somar(doMes.filter((g) => g.tipo === 'parcelado')),
    variavel: somar(doMes.filter((g) => g.tipo === 'variavel')),
  };

  const alertas = salario > 0
    ? CATEGORIAS.map((c) => {
        const teto = tetoCategoria(salario, c.id);
        const gasto = gastoPorCategoria(doMes, c.id);
        return { ...c, teto, gasto, pct: Math.round((gasto / teto) * 100) };
      })
        .filter((c) => c.pct >= 80)
        .sort((a, b) => b.pct - a.pct)
    : [];

  function abrirPerfil() {
    setNome(perfil.nome);
    setSalarioTexto(salario ? String(salario).replace('.', ',') : '');
    setEditando(true);
  }

  async function salvar() {
    const numero = textoParaNumero(salarioTexto);
    if (!numero || numero <= 0) {
      Alert.alert('Atenção', 'Informe um salário válido.');
      return;
    }
    await salvarPerfil({ nome: nome.trim(), salario: numero });
    setEditando(false);
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <View style={estilos.linha}>
          <Text style={estilos.ola}>Olá{perfil.nome ? `, ${perfil.nome}` : ''}</Text>
          <Pressable onPress={sair}>
            <Text style={estilos.sair}>Sair</Text>
          </Pressable>
        </View>
        <Text style={estilos.titulo}>Olho no Bolso</Text>

        <Pressable style={estilos.cartao} onPress={abrirPerfil}>
          <Text style={estilos.rotulo}>Salário líquido · toque para editar</Text>
          {salario > 0 ? (
            <View style={estilos.linha}>
              <Text style={estilos.valorGrande}>{formatarReais(salario)}</Text>
              <Text>{NOME_FAIXA[faixaDoSalario(salario)]}</Text>
            </View>
          ) : (
            <Text style={estilos.aviso}>Cadastre seu salário para começar</Text>
          )}
        </Pressable>

        <View style={estilos.cartao}>
          <Text style={estilos.rotulo}>Seu mês atual · {MESES[new Date().getMonth()]}</Text>
          <Text style={estilos.valorGrande}>{pctComprometido}% comprometido</Text>
          <BarraProgresso
            percentual={pctComprometido}
            cor={CORES_STATUS[statusUso(pctComprometido)]}
          />
          <View style={[estilos.linha, estilos.espaco]}>
            <View>
              <Text style={estilos.pequeno}>Comprometido</Text>
              <Text style={estilos.negrito}>{formatarReais(comprometido)}</Text>
            </View>
            <View style={estilos.direita}>
              <Text style={estilos.pequeno}>Disponível</Text>
              <Text style={estilos.negrito}>{formatarReais(disponivel)}</Text>
            </View>
          </View>
        </View>

        {alertas.length > 0 && (
          <View style={estilos.cartao}>
            <Text style={estilos.rotulo}>Alertas acima de 80%</Text>
            {alertas.map((a) => (
              <View key={a.id} style={estilos.espaco}>
                <View style={estilos.linha}>
                  <Text style={estilos.negrito}>{a.nome}</Text>
                  <Text style={{ color: CORES_STATUS[statusUso(a.pct)] }}>{a.pct}%</Text>
                </View>
                <BarraProgresso percentual={a.pct} cor={CORES_STATUS[statusUso(a.pct)]} />
                <Text style={estilos.pequeno}>{formatarReais(a.gasto)} de {formatarReais(a.teto)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[estilos.linha, estilos.tipos]}>
          <CardTipo titulo="Fixos" valor={porTipo.fixo} />
          <CardTipo titulo="Parcelas" valor={porTipo.parcelado} />
          <CardTipo titulo="Variáveis" valor={porTipo.variavel} />
        </View>

        <View style={estilos.linha}>
          <Pressable style={[estilos.botao, estilos.metade]} onPress={() => navigation.navigate('Gastos')}>
            <Text style={estilos.botaoTexto}>+ Novo gasto</Text>
          </Pressable>
          <Pressable
            style={[estilos.botao, estilos.botaoSecundario, estilos.metade]}
            onPress={() => navigation.navigate('Calculadora')}
          >
            <Text style={estilos.botaoTextoSecundario}>Calculadora</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={editando} transparent animationType="slide" onRequestClose={() => setEditando(false)}>
        <View style={estilos.fundoModal}>
          <View style={estilos.modal}>
            <Text style={estilos.subtitulo}>Seu perfil</Text>
            <TextInput style={estilos.input} placeholder="Nome" value={nome} onChangeText={setNome} />
            <TextInput
              style={estilos.input}
              placeholder="Salário líquido (R$)"
              keyboardType="decimal-pad"
              value={salarioTexto}
              onChangeText={setSalarioTexto}
            />
            <Pressable style={estilos.botao} onPress={salvar}>
              <Text style={estilos.botaoTexto}>Salvar</Text>
            </Pressable>
            <Pressable onPress={() => setEditando(false)}>
              <Text style={estilos.cancelar}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function CardTipo({ titulo, valor }) {
  return (
    <View style={estilos.cardTipo}>
      <Text style={estilos.pequeno}>{titulo}</Text>
      <Text style={estilos.negrito}>{formatarReais(valor)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  centro: { justifyContent: 'center', alignItems: 'center' },
  conteudo: { padding: 16, paddingBottom: 40 },
  ola: { color: '#757575' },
  titulo: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  rotulo: { color: '#757575', marginBottom: 6 },
  valorGrande: { fontSize: 20, fontWeight: '700' },
  aviso: { color: '#1b5e20', fontWeight: '600' },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  espaco: { marginTop: 10 },
  direita: { alignItems: 'flex-end' },
  negrito: { fontWeight: '600' },
  pequeno: { fontSize: 12, color: '#757575' },
  tipos: { marginBottom: 12 },
  cardTipo: { backgroundColor: '#fff', borderRadius: 12, padding: 12, width: '31%' },
  metade: { width: '48%' },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  botaoSecundario: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#1b5e20' },
  botaoTexto: { color: '#fff', fontWeight: '700' },
  botaoTextoSecundario: { color: '#1b5e20', fontWeight: '700' },
  fundoModal: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modal: { backgroundColor: '#fff', padding: 24, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  subtitulo: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, marginTop: 10 },
  cancelar: { textAlign: 'center', marginTop: 14, color: '#757575' },
  sair: { color: '#c62828', fontWeight: '600' },
});
```

Os hooks (`useState`) ficam antes do `if (carregando)` de propósito: o React exige que eles rodem sempre na mesma ordem.

## 7. Login local (dia 4, Maria)

No primeiro acesso a tela pede nome, e-mail e senha e cria a conta; depois pede só e-mail e senha. O app lembra que a pessoa está logada até ela tocar em "Sair" na Home. Tudo fica no AsyncStorage e funciona no Expo Go.

**src/navigation/Rotas.js**

```javascript
import { View, ActivityIndicator } from 'react-native';
import { useFinancas } from '../context/FinancasContext';
import LoginScreen from '../screens/LoginScreen';
import Tabs from './Tabs';

// Decide o que mostrar: carregando, login ou o app
export default function Rotas() {
  const { carregando, logado } = useFinancas();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return logado ? <Tabs /> : <LoginScreen />;
}
```

**src/screens/LoginScreen.js**

```javascript
import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';

export default function LoginScreen() {
  const { usuario, cadastrar, entrar } = useFinancas();
  const primeiroAcesso = !usuario; // sem conta salva -> tela de cadastro

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');

  async function enviar() {
    setErro('');
    if (!email.trim() || !senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }
    if (primeiroAcesso) {
      if (!nome.trim()) {
        setErro('Preencha seu nome.');
        return;
      }
      if (senha.length < 4) {
        setErro('A senha precisa ter pelo menos 4 caracteres.');
        return;
      }
      await cadastrar(nome.trim(), email, senha);
    } else {
      const ok = await entrar(email, senha);
      if (!ok) setErro('E-mail ou senha incorretos.');
    }
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView
        style={estilos.centro}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={estilos.logo}>Olho no Bolso</Text>
        <Text style={estilos.slogan}>Seu salário, sob controle.</Text>

        <View style={estilos.cartao}>
          <Text style={estilos.titulo}>{primeiroAcesso ? 'Criar conta' : 'Entrar'}</Text>
          {!primeiroAcesso && <Text style={estilos.ola}>Olá de novo, {usuario.nome}!</Text>}

          {primeiroAcesso && (
            <TextInput style={estilos.input} placeholder="Nome" value={nome} onChangeText={setNome} />
          )}
          <TextInput
            style={estilos.input}
            placeholder="E-mail"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={estilos.input}
            placeholder="Senha"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
          />

          {erro ? <Text style={estilos.erro}>{erro}</Text> : null}

          <Pressable style={estilos.botao} onPress={enviar}>
            <Text style={estilos.botaoTexto}>{primeiroAcesso ? 'Cadastrar e entrar' : 'Entrar'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  centro: { flex: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 32, fontWeight: '800', color: '#1b5e20', textAlign: 'center' },
  slogan: { textAlign: 'center', color: '#757575', marginBottom: 24 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700' },
  ola: { color: '#757575', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, marginTop: 12 },
  erro: { color: '#c62828', marginTop: 10 },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  botaoTexto: { color: '#fff', fontWeight: '700' },
});
```

Limitação para contar na apresentação: é uma conta por aparelho e a senha fica salva sem criptografia. Serve para a matéria; num app real o login iria para um servidor (Firebase, por exemplo).

## Correções pós-N1: editar gasto e redefinir senha

- **Editar gasto** — na tela de Gastos, tocar num gasto carrega os dados no formulário ("Editar gasto"); "Salvar alteração" chama `editarGasto(id, dados)` no contexto, que mantém id e data. Segurar continua excluindo. A validação (descrição, valor > 0, tipo, parcela atual ≤ total) fica em `src/utils/gastos.js` e vale para novo gasto e edição.
- **Esqueci a senha** — o cadastro pede uma palavra de segurança. No login, "Esqueci a senha" pede e-mail, palavra e nova senha e chama `redefinirSenha(email, palavra, novaSenha, confirmacao)`. Contas criadas antes disso não têm palavra: o app avisa e oferece "Criar nova conta" (os gastos salvos continuam).
- **Testes** — `npm test` roda os testes de `tests/` (Node, sem dependências extras).
- **Parcelados encerram sozinhos** — a parcela do mês é calculada por `parcelaNoMes` (parcela informada + meses desde o cadastro ou desde a última edição, guardada em `referencia`). Depois da última parcela o gasto sai das somas (`gastosDoMes`) e é excluído do AsyncStorage na próxima abertura do app (`removerEncerrados`). Ex.: Celular 3/10 lançado em outubro conta até maio (10/10) e some em junho.
- **Id do gasto** — `Date.now()` + sufixo aleatório, para dois gastos salvos no mesmo milissegundo nunca terem o mesmo id.
- **Valores com ponto de milhar** — `textoParaNumero` entende "1.500" como 1500 (antes virava 1,50) e aceita "R$ 80". `formatarReais` mostra negativo como "-R$ 80,00".
- **Lista sempre atual** — o contexto guarda a lista também num `useRef` (`gastosRef`) e grava tudo por `gravarGastos`. Assim duas ações seguidas não usam uma lista velha, e a tela de Gastos trava toque duplo em Salvar.
- **Testes** — na raiz, `npm test` roda 41 testes de lógica (regras, formatação, parcelas, login e armazenamento com AsyncStorage simulado). Em `tests/telas`, `npm install` e `npm test` rodam 36 testes de tela que simulam toques (veja `tests/telas/LEIA-ME.md`).

## Mudança: entradas do mês e planos de divisão

Os blocos das seções 2, 3, 5 e 6 mostram a versão com salário único e faixa de renda. A versão atual está nos arquivos de `src/`; o resumo do que mudou:

- **Entradas no lugar do salário** — novo `src/utils/entradas.js`: `TIPOS_ENTRADA` (salário, renda extra, benefício, outro), `validarEntrada` (mesmas regras do gasto: descrição, valor > 0, tipo), `entradasDoMes` (as que repetem todo mês contam sempre; as outras só no mês em que foram lançadas). Ficam no AsyncStorage em `@entradas` (`carregarEntradas` / `salvarEntradas` em `storage.js`). Formato: `{ id, descricao, valor, tipo, recorrente, data }`.
- **Contexto** — `entradas` + `entradasRef`, com `adicionarEntrada`, `editarEntrada` e `removerEntrada` (mesmo jeito dos gastos). O perfil passou a ser `{ nome, plano, percentuais }`. Quem já tinha salário salvo no perfil ganha, ao abrir o app, uma entrada "Salário" que repete todo mês (`entradaDoSalarioAntigo`), e o salário sai do perfil.
- **Planos** — em `tetos.js` saíram as faixas de renda (`PERCENTUAIS`, `faixaDoSalario`, `NOME_FAIXA`) e entraram `PLANOS` (Equilibrado 50/30/20, Orçamento apertado 60/30/10, Personalizado), `percentuaisDoPlano(perfil)` e `validarPercentuais` (inteiros, pelo menos 1% por área, soma 100). Cada categoria mantém o peso que tinha no 50/30/20 e cresce ou diminui junto com a sua área: Moradia é 25% no Equilibrado e 25 × 60 ÷ 50 = 30% no Orçamento apertado. Agora `tetoCategoria(renda, percentuais, categoria)` recebe os percentuais do plano. `salvarPlano(plano, percentuais)` no contexto valida e grava; ao voltar para um plano pronto, o último personalizado fica guardado.
- **Telas** — Home: cartão "Entradas do mês" (toque abre Gastos já em Entrada) e "Olá · editar" para o nome. Gastos: chave Gasto / Entrada no formulário e lista de entradas no topo. Calculadora: botões de plano; em Personalizado aparecem os 3 campos e "Salvar percentuais". `formatarPercentual` mostra % com uma casa (ex.: 21,6%).
- **Testes** — `tests/entradas.test.mjs` novo e `tests/tetos.test.mjs` reescrito para os planos; nos testes de tela entraram cadastro, edição e exclusão de entradas, troca de plano, personalizado inválido e a migração do salário antigo.
