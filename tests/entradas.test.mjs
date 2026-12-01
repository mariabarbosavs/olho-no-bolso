import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIPOS_ENTRADA, nomeTipoEntrada, validarEntrada, entradasDoMes, entradaDoSalarioAntigo,
} from '../src/utils/entradas.js';
import { formatarPercentual } from '../src/utils/formato.js';

test('validarEntrada aceita os 4 tipos e converte o valor', () => {
  assert.deepEqual(TIPOS_ENTRADA.map((t) => t.id), ['salario', 'extra', 'beneficio', 'outro']);
  assert.deepEqual(validarEntrada({ descricao: ' Freela ', valor: '1.234,5', tipo: 'extra', recorrente: false }), {
    ok: true, entrada: { descricao: 'Freela', valor: 1234.5, tipo: 'extra', recorrente: false },
  });
  assert.equal(validarEntrada({ descricao: 'Salário', valor: 5000, tipo: 'salario', recorrente: true }).entrada.recorrente, true);
});

test('validarEntrada recusa descrição vazia, valor inválido e tipo desconhecido', () => {
  assert.equal(validarEntrada({ descricao: ' ', valor: '10', tipo: 'extra' }).erro, 'Preencha a descrição.');
  assert.equal(validarEntrada({ descricao: 'X', valor: '0', tipo: 'extra' }).erro, 'Informe um valor maior que zero.');
  assert.equal(validarEntrada({ descricao: 'X', valor: 'abc', tipo: 'extra' }).erro, 'Informe um valor maior que zero.');
  assert.equal(validarEntrada({ descricao: 'X', valor: '10', tipo: 'loteria' }).erro, 'Escolha o tipo da entrada.');
});

test('entradasDoMes: recorrentes sempre, as outras só no mês do lançamento', () => {
  const hoje = new Date(2026, 11, 10);
  const lista = [
    { id: '1', valor: 4200, recorrente: true, data: new Date(2026, 5, 1).toISOString() },
    { id: '2', valor: 600, recorrente: false, data: new Date(2026, 11, 3).toISOString() },
    { id: '3', valor: 300, recorrente: false, data: new Date(2026, 10, 20).toISOString() }, // mês passado
    { id: '4', valor: 100, recorrente: false, data: new Date(2025, 11, 3).toISOString() }, // dezembro do ano passado
  ];
  assert.deepEqual(entradasDoMes(lista, hoje).map((e) => e.id), ['1', '2']);
});

test('salário da versão antiga vira entrada recorrente (só uma vez)', () => {
  const e = entradaDoSalarioAntigo({ nome: 'Maria', salario: 5000 }, []);
  assert.equal(e.descricao, 'Salário'); assert.equal(e.valor, 5000);
  assert.equal(e.tipo, 'salario'); assert.equal(e.recorrente, true);
  assert.equal(entradaDoSalarioAntigo({ salario: 5000 }, [e]), null, 'já tem entradas');
  assert.equal(entradaDoSalarioAntigo({ salario: 0 }, []), null);
  assert.equal(entradaDoSalarioAntigo(null, []), null);
});

test('nomeTipoEntrada e formatarPercentual', () => {
  assert.equal(nomeTipoEntrada('beneficio'), 'Benefício');
  assert.equal(nomeTipoEntrada('???'), 'Outro');
  assert.equal(formatarPercentual(12), '12%');
  assert.equal(formatarPercentual(21.6), '21,6%');
  assert.equal(formatarPercentual(4.93333), '4,9%');
});
