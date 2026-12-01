import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesesEntre, parcelaNoMes, parcelaEncerrada, removerEncerrados } from '../src/utils/gastos.js';
import { gastosDoMes } from '../src/utils/tetos.js';

const em = (a, m, d = 15) => new Date(a, m - 1, d, 12); // data local
const iso = (a, m, d = 15) => em(a, m, d).toISOString();

// Celular 3/10 lançado em outubro/2026 → última parcela (10) em maio/2027
const celular = { id: 'c', descricao: 'Celular', valor: 250, tipo: 'parcelado', parcelaAtual: 3, totalParcelas: 10, data: iso(2026, 10) };
const aluguel = { id: 'a', descricao: 'Aluguel', valor: 850, tipo: 'fixo', data: iso(2026, 10) };
const lazer = { id: 'l', descricao: 'Lazer', valor: 220, tipo: 'variavel', data: iso(2026, 10) };

test('conta meses, inclusive na virada do ano', () => {
  assert.equal(mesesEntre(iso(2026, 10), em(2026, 10)), 0);
  assert.equal(mesesEntre(iso(2026, 10), em(2026, 11)), 1);
  assert.equal(mesesEntre(iso(2026, 12), em(2027, 1)), 1);
  assert.equal(mesesEntre(iso(2026, 10, 31), em(2026, 11, 1)), 1);
});

test('a parcela avança um número por mês', () => {
  assert.equal(parcelaNoMes(celular, em(2026, 10)), 3);
  assert.equal(parcelaNoMes(celular, em(2026, 11)), 4);
  assert.equal(parcelaNoMes(celular, em(2027, 5)), 10);
});

test('encerra só depois da última parcela', () => {
  assert.equal(parcelaEncerrada(celular, em(2027, 5)), false); // 10/10 ainda conta
  assert.equal(parcelaEncerrada(celular, em(2027, 6)), true);  // 11/10 acabou
  assert.equal(parcelaEncerrada(aluguel, em(2030, 1)), false); // fixo nunca encerra
});

test('parcela única (1/1) conta no mês e sai no seguinte', () => {
  const unica = { ...celular, parcelaAtual: 1, totalParcelas: 1 };
  assert.equal(parcelaEncerrada(unica, em(2026, 10)), false);
  assert.equal(parcelaEncerrada(unica, em(2026, 11)), true);
});

test('usa a data de referência quando o parcelado foi editado', () => {
  const editado = { ...celular, parcelaAtual: 9, referencia: iso(2027, 3) }; // corrigido em março para 9/10
  assert.equal(parcelaNoMes(editado, em(2027, 3)), 9);
  assert.equal(parcelaEncerrada(editado, em(2027, 4)), false); // 10/10
  assert.equal(parcelaEncerrada(editado, em(2027, 5)), true);
});

test('removerEncerrados apaga só parcelados encerrados', () => {
  const lista = [aluguel, celular, lazer];
  assert.deepEqual(removerEncerrados(lista, em(2027, 5)), lista);
  assert.deepEqual(removerEncerrados(lista, em(2027, 6)).map((g) => g.id), ['a', 'l']);
});

test('gastosDoMes deixa de somar o parcelado encerrado', () => {
  assert.deepEqual(gastosDoMes([aluguel, celular, lazer], em(2026, 10)).map((g) => g.id), ['a', 'c', 'l']);
  assert.deepEqual(gastosDoMes([aluguel, celular, lazer], em(2027, 5)).map((g) => g.id), ['a', 'c']);
  assert.deepEqual(gastosDoMes([aluguel, celular, lazer], em(2027, 6)).map((g) => g.id), ['a']);
});
