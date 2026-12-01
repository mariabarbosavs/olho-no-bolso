import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarGasto, aplicarEdicao } from '../src/utils/gastos.js';

const lista = [
  { id: '1', descricao: 'Aluguel', valor: 850, tipo: 'fixo', categoria: 'moradia', parcelaAtual: null, totalParcelas: null, data: '2026-10-01T00:00:00.000Z' },
  { id: '2', descricao: 'Lazer', valor: 2200, tipo: 'variavel', categoria: 'lazer', parcelaAtual: null, totalParcelas: null, data: '2026-10-05T00:00:00.000Z' },
];

test('corrige o valor de um gasto lançado errado', () => {
  const r = validarGasto({ descricao: 'Lazer', valor: '220', tipo: 'variavel', categoria: 'lazer' });
  assert.equal(r.ok, true);
  const nova = aplicarEdicao(lista, '2', r.gasto);
  assert.equal(nova[1].valor, 220);
  assert.equal(nova[1].id, '2');
  assert.equal(nova[1].data, lista[1].data);
  assert.deepEqual(nova[0], lista[0]);
  assert.equal(lista[1].valor, 2200);
});

test('aceita valor com vírgula e milhar', () => {
  assert.equal(validarGasto({ descricao: 'x', valor: '1.234,56', tipo: 'fixo' }).gasto.valor, 1234.56);
  assert.equal(validarGasto({ descricao: 'x', valor: '12,5', tipo: 'fixo' }).gasto.valor, 12.5);
  assert.equal(validarGasto({ descricao: 'x', valor: 80, tipo: 'fixo' }).gasto.valor, 80);
});

test('recusa valor vazio, zero, negativo ou texto', () => {
  for (const valor of ['', '0', '-10', 'abc', '0,00', undefined]) {
    assert.equal(validarGasto({ descricao: 'x', valor, tipo: 'fixo' }).ok, false, `valor ${valor}`);
  }
});

test('recusa descrição vazia e tipo inválido', () => {
  assert.equal(validarGasto({ descricao: '   ', valor: '10', tipo: 'fixo' }).ok, false);
  assert.equal(validarGasto({ descricao: 'x', valor: '10', tipo: 'outro' }).ok, false);
});

test('parcelado guarda parcela atual e total; padrão 1/1', () => {
  const r = validarGasto({ descricao: 'Celular', valor: '250', tipo: 'parcelado', parcelaAtual: '3', totalParcelas: '10' });
  assert.equal(r.gasto.parcelaAtual, 3);
  assert.equal(r.gasto.totalParcelas, 10);
  const vazio = validarGasto({ descricao: 'Celular', valor: '250', tipo: 'parcelado', parcelaAtual: '', totalParcelas: '' });
  assert.equal(vazio.gasto.parcelaAtual, 1);
  assert.equal(vazio.gasto.totalParcelas, 1);
});

test('recusa parcela atual maior que o total', () => {
  assert.equal(validarGasto({ descricao: 'x', valor: '10', tipo: 'parcelado', parcelaAtual: '11', totalParcelas: '10' }).ok, false);
});

test('mudar de parcelado para fixo limpa as parcelas', () => {
  const r = validarGasto({ descricao: 'x', valor: '10', tipo: 'fixo', parcelaAtual: '3', totalParcelas: '10' });
  assert.equal(r.gasto.parcelaAtual, null);
  assert.equal(r.gasto.totalParcelas, null);
});

test('id inexistente não muda a lista', () => {
  assert.deepEqual(aplicarEdicao(lista, '999', { valor: 1 }), lista);
});

test('edição não deixa trocar id nem data', () => {
  const nova = aplicarEdicao(lista, '1', { valor: 900, id: 'x', data: 'y' });
  assert.equal(nova[0].id, '1');
  assert.equal(nova[0].data, lista[0].data);
});

test('valor "1.500" (milhar) vira 1500, não 1,50', () => {
  assert.equal(validarGasto({ descricao: 'Notebook', valor: '1.500', tipo: 'parcelado' }).gasto.valor, 1500);
});
