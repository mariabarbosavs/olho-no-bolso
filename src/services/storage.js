import AsyncStorage from '@react-native-async-storage/async-storage'; // só esse arquivo mexe no AsyncStorage

const CHAVE_PERFIL = '@perfil'; // nome + plano de divisão
const CHAVE_GASTOS = '@gastos'; // lista de gastos
const CHAVE_ENTRADAS = '@entradas'; // salário, renda extra, benefícios...

export async function carregarPerfil() {
  const json = await AsyncStorage.getItem(CHAVE_PERFIL); // vem como texto
  return json ? JSON.parse(json) : null; // null no primeiro uso
}

export async function salvarPerfil(perfil) {
  await AsyncStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil)); // AsyncStorage só guarda string
}

export async function carregarGastos() {
  const json = await AsyncStorage.getItem(CHAVE_GASTOS);
  return json ? JSON.parse(json) : []; // sem gastos ainda = lista vazia
}

export async function salvarGastos(gastos) {
  await AsyncStorage.setItem(CHAVE_GASTOS, JSON.stringify(gastos));
}

export async function carregarEntradas() {
  const json = await AsyncStorage.getItem(CHAVE_ENTRADAS);
  return json ? JSON.parse(json) : []; // sem entradas ainda = lista vazia
}

export async function salvarEntradas(entradas) {
  await AsyncStorage.setItem(CHAVE_ENTRADAS, JSON.stringify(entradas));
}

const CHAVE_USUARIO = '@usuario'; // nome, e-mail, senha e palavra de segurança
const CHAVE_SESSAO = '@sessao'; // "true" ou "false"

export async function carregarUsuario() {
  const json = await AsyncStorage.getItem(CHAVE_USUARIO);
  return json ? JSON.parse(json) : null;
}

export async function salvarUsuario(usuario) {
  await AsyncStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export async function carregarSessao() {
  const valor = await AsyncStorage.getItem(CHAVE_SESSAO);
  return valor === 'true'; // volta a ser boolean
}

export async function salvarSessao(logado) {
  await AsyncStorage.setItem(CHAVE_SESSAO, String(logado)); // true -> "true"
}
