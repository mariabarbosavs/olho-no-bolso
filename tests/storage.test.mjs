import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// AsyncStorage simulado em memória
const banco = new Map();
mock.module('@react-native-async-storage/async-storage', {
  defaultExport: {
    getItem: async (k) => (banco.has(k) ? banco.get(k) : null),
    setItem: async (k, v) => { assert.equal(typeof v, 'string'); banco.set(k, v); },
  },
});
const storage = await import('../src/services/storage.js');
beforeEach(() => banco.clear());

test('primeiro uso: valores padrão', async () => {
  assert.equal(await storage.carregarUsuario(), null);
  assert.equal(await storage.carregarPerfil(), null);
  assert.deepEqual(await storage.carregarGastos(), []);
  assert.deepEqual(await storage.carregarEntradas(), []);
  assert.equal(await storage.carregarSessao(), false);
});

test('gastos vão e voltam iguais (JSON)', async () => {
  const gastos = [{ id: '1', descricao: 'Aluguel', valor: 850.5, tipo: 'fixo', categoria: 'moradia', parcelaAtual: null }];
  await storage.salvarGastos(gastos);
  assert.equal(banco.get('@gastos'), JSON.stringify(gastos));
  assert.deepEqual(await storage.carregarGastos(), gastos);
});

test('entradas vão e voltam iguais (JSON)', async () => {
  const entradas = [{ id: '1', descricao: 'Salário', valor: 4200, tipo: 'salario', recorrente: true, data: '2026-12-01T12:00:00.000Z' }];
  await storage.salvarEntradas(entradas);
  assert.equal(banco.get('@entradas'), JSON.stringify(entradas));
  assert.deepEqual(await storage.carregarEntradas(), entradas);
});

test('usuário e perfil em chaves separadas', async () => {
  await storage.salvarUsuario({ nome: 'Maria', email: 'm@m.com', senha: '1234', resposta: 'rex' });
  await storage.salvarPerfil({ nome: 'Maria', plano: 'apertado' });
  assert.deepEqual([...banco.keys()].sort(), ['@perfil', '@usuario']);
  assert.equal((await storage.carregarPerfil()).plano, 'apertado');
  assert.equal((await storage.carregarUsuario()).resposta, 'rex');
});

test('sessão guarda true/false como texto', async () => {
  await storage.salvarSessao(true);
  assert.equal(banco.get('@sessao'), 'true');
  assert.equal(await storage.carregarSessao(), true);
  await storage.salvarSessao(false);
  assert.equal(await storage.carregarSessao(), false);
});
