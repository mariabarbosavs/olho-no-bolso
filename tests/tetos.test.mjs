import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AREAS, CATEGORIAS, PLANOS, PLANO_PADRAO, percentuaisDoPlano, validarPercentuais,
  percentualCategoria, tetoCategoria, somar, gastoPorCategoria, gastosDaCategoria, statusUso, CORES_STATUS, CORES_TEXTO_STATUS, NOME_STATUS,
} from '../src/utils/tetos.js';

const EQUILIBRADO = { necessidades: 50, estilo: 30, futuro: 20 };
const APERTADO = { necessidades: 60, estilo: 30, futuro: 10 };

test('planos prontos somam 100% e o padrão é o Equilibrado', () => {
  for (const [id, p] of Object.entries(PLANOS)) {
    if (id === 'personalizado') continue;
    assert.equal(p.necessidades + p.estilo + p.futuro, 100, id);
  }
  assert.equal(PLANO_PADRAO, 'equilibrado');
  assert.deepEqual(percentuaisDoPlano({}), EQUILIBRADO, 'perfil sem plano (versão antiga)');
  assert.deepEqual(percentuaisDoPlano({ plano: 'apertado' }), APERTADO);
  assert.deepEqual(percentuaisDoPlano({ plano: 'nao-existe' }), EQUILIBRADO);
});

test('plano personalizado usa os % do perfil; inválido cai no Equilibrado', () => {
  const p = { plano: 'personalizado', percentuais: { necessidades: 50, estilo: 20, futuro: 30 } };
  assert.deepEqual(percentuaisDoPlano(p), { necessidades: 50, estilo: 20, futuro: 30 });
  assert.deepEqual(percentuaisDoPlano({ plano: 'personalizado' }), EQUILIBRADO);
  assert.deepEqual(percentuaisDoPlano({ plano: 'personalizado', percentuais: { necessidades: 90, estilo: 30, futuro: 20 } }), EQUILIBRADO);
});

test('validarPercentuais: inteiros, mínimo 1% e soma 100', () => {
  assert.deepEqual(validarPercentuais({ necessidades: '50', estilo: '20%', futuro: ' 30 ' }), { ok: true, percentuais: { necessidades: 50, estilo: 20, futuro: 30 } });
  assert.match(validarPercentuais({ necessidades: '50', estilo: '30', futuro: '30' }).erro, /somam 110%/);
  assert.match(validarPercentuais({ necessidades: '70', estilo: '30', futuro: '0' }).erro, /Construção de futuro/);
  assert.match(validarPercentuais({ necessidades: '', estilo: '50', futuro: '50' }).erro, /Necessidades básicas/);
  assert.match(validarPercentuais({ necessidades: '49.5', estilo: '30.5', futuro: '20' }).erro, /inteiro/);
  assert.equal(validarPercentuais({ necessidades: 'abc', estilo: 30, futuro: 20 }).ok, false);
});

test('toda categoria pertence a uma área válida', () => {
  const areas = AREAS.map((a) => a.id);
  for (const c of CATEGORIAS) assert.ok(areas.includes(c.area), c.id);
});

test('no Equilibrado as categorias de cada área somam o % da área', () => {
  for (const area of AREAS) {
    const soma = CATEGORIAS.filter((c) => c.area === area.id).reduce((s, c) => s + percentualCategoria(EQUILIBRADO, c.id), 0);
    assert.equal(Math.round(soma * 1000) / 1000, EQUILIBRADO[area.id], area.id);
  }
});

test('tetos do exemplo do planejamento (R$ 5.000, Equilibrado)', () => {
  assert.equal(tetoCategoria(5000, EQUILIBRADO, 'moradia'), 1250);
  assert.equal(tetoCategoria(5000, EQUILIBRADO, 'alimentacao'), 900);
  assert.equal(tetoCategoria(5000, EQUILIBRADO, 'vestuario'), 200);
  assert.equal(tetoCategoria(5000, EQUILIBRADO, 'reserva'), 750);
  assert.equal(percentualCategoria(EQUILIBRADO, 'lazer'), 12);
});

test('Orçamento apertado: categorias crescem ou diminuem junto com a área', () => {
  assert.equal(tetoCategoria(5000, APERTADO, 'moradia'), 1500); // 25% vira 30%
  assert.equal(tetoCategoria(5000, APERTADO, 'alimentacao'), 1080); // 18% vira 21,6%
  assert.equal(tetoCategoria(5000, APERTADO, 'lazer'), 600); // estilo continua 30%
  assert.equal(tetoCategoria(5000, APERTADO, 'reserva'), 375); // 15% vira 7,5%
});

test('soma dos tetos é igual às entradas, em qualquer plano', () => {
  const planos = [EQUILIBRADO, APERTADO, { necessidades: 50, estilo: 20, futuro: 30 }, { necessidades: 34, estilo: 33, futuro: 33 }];
  for (const p of planos) {
    for (const renda of [2000, 5000, 12345.67]) {
      const soma = CATEGORIAS.reduce((s, c) => s + tetoCategoria(renda, p, c.id), 0);
      assert.ok(Math.abs(soma - renda) < 0.05, `${JSON.stringify(p)} ${renda}: ${soma}`); // até alguns centavos de arredondamento
    }
  }
});

test('somar e gastoPorCategoria', () => {
  const g = [
    { valor: 850, categoria: 'moradia' }, { valor: 230, categoria: 'moradia' },
    { valor: 580, categoria: 'alimentacao' }, { valor: 50, categoria: null },
  ];
  assert.equal(somar(g), 1710);
  assert.equal(somar([]), 0);
  assert.equal(gastoPorCategoria(g, 'moradia'), 1080);
  assert.equal(gastoPorCategoria(g, 'lazer'), 0);
});

test('gastosDaCategoria lista só a categoria, do maior pro menor', () => {
  const g = [
    { id: 'a', valor: 230, categoria: 'moradia' }, { id: 'b', valor: 580, categoria: 'alimentacao' },
    { id: 'c', valor: 850, categoria: 'moradia' },
  ];
  assert.deepEqual(gastosDaCategoria(g, 'moradia').map((x) => x.id), ['c', 'a']);
  assert.deepEqual(gastosDaCategoria(g, 'lazer'), []);
  assert.deepEqual(g.map((x) => x.id), ['a', 'b', 'c']); // não mexe na lista original
});

test('status nos limites de 80% e 100%', () => {
  assert.equal(statusUso(0), 'ok');
  assert.equal(statusUso(79), 'ok');
  assert.equal(statusUso(80), 'atencao');
  assert.equal(statusUso(100), 'atencao');
  assert.equal(statusUso(101), 'acima');
  for (const s of ['ok', 'atencao', 'acima']) { assert.ok(CORES_STATUS[s]); assert.ok(CORES_TEXTO_STATUS[s]); assert.ok(NOME_STATUS[s]); }
});
