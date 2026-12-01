import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarReais, textoParaNumero } from '../src/utils/formato.js';

test('formatarReais: centavos e milhar', () => {
  assert.equal(formatarReais(2720.5), 'R$ 2.720,50');
  assert.equal(formatarReais(0), 'R$ 0,00');
  assert.equal(formatarReais(5), 'R$ 5,00');
  assert.equal(formatarReais(999.999), 'R$ 1.000,00');
  assert.equal(formatarReais(1234567.89), 'R$ 1.234.567,89');
  assert.equal(formatarReais(0.1 + 0.2), 'R$ 0,30');
});

test('formatarReais: vazio vira zero', () => {
  assert.equal(formatarReais(undefined), 'R$ 0,00');
  assert.equal(formatarReais(null), 'R$ 0,00');
});

test('formatarReais: negativo (disponível estourado na Home)', () => {
  assert.equal(formatarReais(-1234.5), '-R$ 1.234,50');
  assert.equal(formatarReais(-80), '-R$ 80,00');
  assert.equal(formatarReais(-0.001), 'R$ 0,00');
});

test('textoParaNumero: jeitos comuns de digitar', () => {
  assert.equal(textoParaNumero('80'), 80);
  assert.equal(textoParaNumero('12,5'), 12.5);
  assert.equal(textoParaNumero('12.50'), 12.5);
  assert.equal(textoParaNumero('1.234,56'), 1234.56);
  assert.equal(textoParaNumero(' 220,00 '), 220);
});

test('textoParaNumero: ponto de milhar sem vírgula', () => {
  assert.equal(textoParaNumero('1.500'), 1500);
  assert.equal(textoParaNumero('12.000'), 12000);
  assert.equal(textoParaNumero('1.234.567'), 1234567);
  assert.equal(textoParaNumero('1.50'), 1.5); // 2 casas depois do ponto = decimal
  assert.equal(textoParaNumero('1.5'), 1.5);
});

test('textoParaNumero: aceita "R$" na frente', () => {
  assert.equal(textoParaNumero('R$ 50'), 50);
  assert.equal(textoParaNumero('R$1.234,56'), 1234.56);
});

test('textoParaNumero: texto inválido não vira número', () => {
  assert.ok(Number.isNaN(textoParaNumero('abc')));
  assert.ok(Number.isNaN(textoParaNumero('12,5,0')));
});
