import 'global-jsdom/register';
import React from 'react';
import assert from 'node:assert/strict';
import { render, screen, fireEvent, act, cleanup, waitFor } from '@testing-library/react';
import { FinancasProvider, useFinancas } from '../../src/context/FinancasContext.js';
import GastosScreen from '../../src/screens/GastosScreen.js';
import HomeScreen from '../../src/screens/HomeScreen.js';
import { banco } from './mocks/async-storage.js';

// Relógio controlado: muda o "hoje" do app
const RealDate = Date; let agora = new RealDate(2026, 9, 15, 12).getTime();
globalThis.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(agora); }
  static now() { return agora; }
};
const irPara = (a, m) => { agora = new RealDate(a, m - 1, 15, 12).getTime(); };

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let ctx;
function Espiao() { ctx = useFinancas(); return null; }
function App({ Tela }) { const { carregando } = useFinancas(); return <><Espiao />{carregando ? null : <Tela navigation={{ navigate() {} }} />}</>; }
async function abrir(Tela) { cleanup(); render(<FinancasProvider><App Tela={Tela} /></FinancasProvider>); await waitFor(() => assert.equal(ctx.carregando, false)); }
const digitar = (ph, v) => fireEvent.change(screen.getByPlaceholderText(ph), { target: { value: v } });
const tocar = async (t) => { const e = screen.getAllByText(t); await act(async () => { fireEvent.click(e.at(-1)); }); };
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

banco['@perfil'] = JSON.stringify({ nome: 'Maria', salario: 5000 });
// outubro/2026: lança Celular 3/10 e Aluguel fixo
await abrir(GastosScreen);
await tocar('Parcelado');
digitar('Descrição', 'Celular'); digitar('Valor (R$)', '250'); digitar('Parcela atual', '3'); digitar('Total de parcelas', '10');
await tocar('Salvar gasto');
await tocar('Fixo');
digitar('Descrição', 'Aluguel'); digitar('Valor (R$)', '850');
await tocar('Salvar gasto');
screen.getByText('Celular 3/10');
ok('outubro: Celular aparece como 3/10');

irPara(2027, 3); await abrir(GastosScreen);
screen.getByText('Celular 8/10');
ok('março/2027: a parcela avançou sozinha para 8/10');

// corrige: na verdade está na 9ª
await tocar('Celular 8/10');
assert.equal(screen.getByPlaceholderText('Parcela atual').value, '8');
digitar('Parcela atual', '9');
await tocar('Salvar alteração');
assert.equal(ctx.gastos.length, 2); assert.equal(new Set(ctx.gastos.map(g => g.id)).size, 2); screen.getByText('Celular 9/10'); screen.getByText('Aluguel');
ok('editar a parcela no mês atual vale a partir desse mês');

irPara(2027, 4); await abrir(HomeScreen);
assert.ok(screen.getAllByText(/250,00/).length > 0, 'parcela de abril aparece na Home');
ok('abril/2027: 10/10 ainda soma na Home');

irPara(2027, 5); await abrir(GastosScreen);
assert.equal(screen.queryByText(/Celular/), null);
assert.equal(ctx.gastos.length, 1);
const salvos = JSON.parse(banco['@gastos']);
assert.deepEqual(salvos.map((g) => g.descricao), ['Aluguel']);
ok('maio/2027: Celular foi excluído do app e do armazenamento; Aluguel continua');

await abrir(HomeScreen);
assert.equal(screen.getAllByText('R$ 850,00').length >= 1, true);
ok('Home soma só o aluguel');
console.log(`\n${n} testes de tela passaram`); process.exit(0);
