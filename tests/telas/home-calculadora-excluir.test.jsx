import 'global-jsdom/register';
import React from 'react';
import assert from 'node:assert/strict';
import { render, screen, fireEvent, act, cleanup, waitFor } from '@testing-library/react';
import { FinancasProvider, useFinancas } from '../../src/context/FinancasContext.js';
import HomeScreen from '../../src/screens/HomeScreen.js';
import GastosScreen from '../../src/screens/GastosScreen.js';
import CalculadoraScreen from '../../src/screens/CalculadoraScreen.js';
import Rotas from '../../src/navigation/Rotas.js';
import { alertas } from './mocks/react-native.js';
import { banco } from './mocks/async-storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let ctx, navegou = [];
const nav = { navigate: (t) => navegou.push(t) };
function Espiao() { ctx = useFinancas(); return null; }
function App({ Tela }) { const { carregando } = useFinancas(); return <><Espiao />{carregando ? null : <Tela navigation={nav} />}</>; }
async function abrir(Tela) { cleanup(); render(<FinancasProvider><App Tela={Tela} /></FinancasProvider>); await waitFor(() => assert.equal(ctx.carregando, false)); }
const digitar = (ph, v) => fireEvent.change(screen.getByPlaceholderText(ph), { target: { value: v } });
const tocar = async (t) => { const e = screen.getAllByText(t); await act(async () => { fireEvent.click(e.at(-1)); }); };
const tem = (re) => screen.queryAllByText(re).length > 0;
function segurar(el) { // chama o onLongPress do Pressable que contém o texto
  let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))];
  while (f && !f.memoizedProps?.onLongPress) f = f.return;
  f.memoizedProps.onLongPress();
}
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const hoje = new Date().toISOString();
const g = (id, descricao, valor, tipo, categoria, extra = {}) => ({ id, descricao, valor, tipo, categoria, parcelaAtual: null, totalParcelas: null, data: hoje, ...extra });

// ---------- Entradas do mês ----------
await abrir(HomeScreen);
assert.ok(tem('Cadastre suas entradas para começar'));
await tocar(/toque para adicionar/);
assert.equal(navegou.at(-1), 'Gastos');
ok('Home sem entradas pede o cadastro e o cartão leva para Gastos');

await abrir(GastosScreen);
await tocar('Entrada');
screen.getByText('Nova entrada');
digitar('Descrição', 'Salário'); digitar('Valor (R$)', 'abc');
await tocar('Salvar entrada');
assert.equal(alertas.at(-1).msg, 'Informe um valor maior que zero.');
assert.equal(ctx.entradas.length, 0);
ok('entrada com valor inválido é recusada');
digitar('Valor (R$)', '4.200');
await tocar('Salvar entrada');
await tocar('Renda extra'); await tocar('Só este mês');
digitar('Descrição', 'Freela'); digitar('Valor (R$)', '800');
await tocar('Salvar entrada');
assert.deepEqual(ctx.entradas.map((e) => [e.descricao, e.valor, e.tipo, e.recorrente]), [
  ['Salário', 4200, 'salario', true], ['Freela', 800, 'extra', false],
]);
assert.ok(tem(/Renda extra/));
ok('salário (todo mês) e renda extra (só este mês) salvos e listados');

// editar e excluir entrada
await act(async () => { await ctx.adicionarEntrada({ descricao: 'Bico', valor: '50', tipo: 'outro', recorrente: false }); });
await abrir(GastosScreen);
await act(async () => { fireEvent.click(screen.getAllByText(/^Bico/).at(0)); });
screen.getByText('Editar entrada');
assert.equal(screen.getByPlaceholderText('Valor (R$)').value, '50');
digitar('Valor (R$)', '70'); await tocar('Salvar alteração');
assert.equal(ctx.entradas.find((e) => e.descricao === 'Bico').valor, 70);
assert.equal(ctx.entradas.length, 3);
await act(async () => { segurar(screen.getAllByText(/^Bico/).at(0)); });
assert.equal(alertas.at(-1).titulo, 'Excluir entrada');
await act(async () => { alertas.at(-1).botoes.find((b) => b.text === 'Excluir').onPress(); });
assert.equal(ctx.entradas.length, 2);
await tocar('Gasto'); screen.getByText('Novo gasto');
ok('entrada: tocar edita, segurar exclui; a chave volta para Gasto');

await abrir(HomeScreen);
assert.ok(tem('R$ 5.000,00')); assert.ok(tem('Plano Equilibrado'));
ok('Home soma as entradas: R$ 5.000,00 no plano Equilibrado');

// ---------- Home com os gastos do planejamento ----------
await act(async () => {
  for (const x of [
    g('1', 'Aluguel', 850, 'fixo', 'moradia'), g('2', 'Energia e água', 230, 'fixo', 'moradia'),
    g('3', 'Internet', 120, 'fixo', 'assinaturas'),
    g('4', 'Celular', 250, 'parcelado', 'assinaturas', { parcelaAtual: 3, totalParcelas: 10 }),
    g('5', 'Curso', 300, 'parcelado', 'metas', { parcelaAtual: 2, totalParcelas: 6 }),
    g('6', 'Supermercado', 580, 'variavel', 'alimentacao'), g('7', 'Lazer', 220, 'variavel', 'lazer'),
    g('8', 'Roupas e beleza', 170, 'variavel', 'vestuario'),
  ]) { const { id, data, ...d } = x; await ctx.adicionarGasto(d); }
});
assert.equal(ctx.gastos.length, 8);
ok('8 gastos adicionados em sequência, sem um apagar o outro');
await abrir(HomeScreen);
assert.ok(tem('54% comprometido'));
assert.ok(tem('R$ 2.720,00')); assert.ok(tem('R$ 2.280,00'));
ok('Home: R$ 2.720 comprometido (54%) e R$ 2.280 disponível, igual ao desenho');
assert.ok(tem('R$ 1.200,00')); assert.ok(tem('R$ 550,00')); assert.ok(tem('R$ 970,00'));
ok('Home: fixos R$ 1.200, parcelas R$ 550, variáveis R$ 970');
const textos = [...document.querySelectorAll('div')].map((d) => d.textContent);
assert.ok(tem('Alertas acima de 80%'));
assert.ok(tem('Moradia') && tem('86%'), 'Moradia 1080/1250 = 86%');
assert.ok(tem('Vestuário e beleza') && tem('85%'));
assert.ok(!tem('Alimentação'), 'Alimentação 64% não entra nos alertas');
const iMor = textos.findIndex((t) => t === 'Moradia'), iVes = textos.findIndex((t) => t === 'Vestuário e beleza');
assert.ok(iMor < iVes, 'alerta maior primeiro');
ok('Home: alertas só acima de 80%, do maior para o menor');
await tocar('+ Novo gasto'); await tocar('Calculadora');
assert.deepEqual(navegou.slice(-2), ['Gastos', 'Calculadora']);
ok('Home: atalhos navegam para Gastos e Calculadora');

// ---------- Calculadora ----------
await abrir(CalculadoraScreen);
for (const t of ['R$ 1.250,00', 'R$ 900,00', 'R$ 350,00', 'R$ 600,00', 'R$ 200,00', 'R$ 400,00', 'R$ 300,00', 'R$ 750,00', 'R$ 250,00']) assert.ok(tem(t), t);
assert.ok(tem('Necessidades básicas (50%)') && tem('Estilo de vida (30%)') && tem('Construção de futuro (20%)'));
ok('Calculadora: os 9 tetos e as áreas 50/30/20 batem com o planejamento');
assert.ok(tem(/R\$ 1\.080,00 · 86% · Atenção/));
assert.ok(tem(/R\$ 580,00 · 64% · OK/));
assert.ok(tem(/R\$ 370,00 · 93% · Atenção/), 'assinaturas 120+250 de 400');
ok('Calculadora: status OK / Atenção por categoria');
await act(async () => { await ctx.adicionarGasto({ descricao: 'Show', valor: '500', tipo: 'variavel', categoria: 'lazer' }); });
assert.ok(tem(/R\$ 720,00 · 120% · Acima do teto/));
ok('Calculadora: passa do teto → "Acima do teto"');
await tocar('‹ Voltar'); assert.equal(navegou.at(-1), 'Home');
ok('Calculadora: Voltar vai para a Home');

// ---------- Planos de divisão ----------
await abrir(CalculadoraScreen);
await tocar('Orçamento apertado');
assert.equal(ctx.perfil.plano, 'apertado');
assert.ok(tem('Necessidades básicas (60%)') && tem('Estilo de vida (30%)') && tem('Construção de futuro (10%)'));
assert.ok(tem('R$ 1.500,00') && tem('R$ 1.080,00') && tem('R$ 375,00'), 'moradia, alimentação e reserva no 60/30/10');
assert.ok(tem(/Moradia \(30%\)/) && tem(/Alimentação \(21,6%\)/));
ok('Calculadora: Orçamento apertado recalcula os tetos (60/30/10)');

await tocar('Personalizado');
digitar('Necessidades básicas', '50'); digitar('Estilo de vida', '30'); digitar('Construção de futuro', '30');
await tocar('Salvar percentuais');
assert.match(alertas.at(-1).msg, /somam 110%/);
assert.equal(ctx.perfil.plano, 'apertado');
ok('Personalizado: soma diferente de 100% é recusada e o plano não muda');
digitar('Estilo de vida', '20');
await tocar('Salvar percentuais');
assert.equal(ctx.perfil.plano, 'personalizado');
assert.deepEqual(ctx.perfil.percentuais, { necessidades: 50, estilo: 20, futuro: 30 });
assert.ok(tem('Construção de futuro (30%)') && tem('R$ 1.500,00'));
assert.ok(tem(/Reserva e investimentos \(22,5%\)/));
ok('Personalizado 50/20/30: R$ 1.500 para o futuro');

await tocar('Equilibrado');
assert.equal(ctx.perfil.plano, 'equilibrado');
assert.deepEqual(ctx.perfil.percentuais, { necessidades: 50, estilo: 20, futuro: 30 }, 'guarda o último personalizado');
assert.ok(tem('Necessidades básicas (50%)'));
await tocar('Personalizado');
assert.equal(screen.getByPlaceholderText('Construção de futuro').value, '20', 'campos abrem com os % atuais');
await tocar('Equilibrado');
ok('volta para o Equilibrado e o personalizado fica guardado');

// ---------- Home com disponível negativo ----------
await act(async () => { await ctx.adicionarGasto({ descricao: 'Viagem', valor: '3.000', tipo: 'variavel', categoria: 'livres' }); });
await abrir(HomeScreen);
assert.ok(tem('-R$ 1.220,00'), 'disponível negativo');
assert.ok(tem('124% comprometido'));
ok('Home: quando os gastos passam das entradas, disponível aparece como -R$ 1.220,00');

// ---------- Toque duplo ----------
await abrir(GastosScreen);
digitar('Descrição', 'Padaria'); digitar('Valor (R$)', '15');
const qtd = ctx.gastos.length;
await act(async () => { const b = screen.getAllByText('Salvar gasto').at(-1); fireEvent.click(b); fireEvent.click(b); });
assert.equal(ctx.gastos.filter((x) => x.descricao === 'Padaria').length, 1);
assert.equal(ctx.gastos.length, qtd + 1);
ok('toque duplo em Salvar cria só um gasto');

// ---------- Excluir ----------
await abrir(GastosScreen);
const antes = ctx.gastos.length;
await act(async () => { segurar(screen.getByText('Viagem')); });
let pedido = alertas.at(-1);
assert.equal(pedido.titulo, 'Excluir gasto');
await act(async () => { pedido.botoes.find((b) => b.text === 'Cancelar')?.onPress?.(); });
assert.equal(ctx.gastos.length, antes);
await act(async () => { pedido.botoes.find((b) => b.text === 'Excluir').onPress(); });
assert.equal(ctx.gastos.length, antes - 1); assert.ok(!tem('Viagem'));
ok('Excluir: segurar pede confirmação; Cancelar mantém, Excluir remove');

await tocar('Lazer');
screen.getByText('Editar gasto');
const lazerId = ctx.gastos.find((x) => x.descricao === 'Lazer').id;
await act(async () => { segurar(screen.getAllByText('Lazer').at(0)); });
pedido = alertas.at(-1);
await act(async () => { pedido.botoes.find((b) => b.text === 'Excluir').onPress(); });
assert.ok(!ctx.gastos.some((x) => x.id === lazerId));
screen.getByText('Novo gasto');
assert.equal(screen.getByPlaceholderText('Descrição').value, '');
ok('Excluir o gasto que está em edição limpa o formulário');

// ---------- Sair e voltar ----------
await act(async () => { await ctx.cadastrar('Maria', 'maria@email.com', '1234', 'rex'); });
cleanup(); render(<FinancasProvider><Espiao /><Rotas /></FinancasProvider>);
await waitFor(() => assert.equal(ctx.carregando, false));
assert.equal(ctx.logado, true);
await act(async () => { await ctx.sair(); });
cleanup(); render(<FinancasProvider><Espiao /><Rotas /></FinancasProvider>);
await waitFor(() => assert.equal(ctx.carregando, false));
assert.equal(ctx.logado, false);
screen.getAllByText('Entrar');
assert.ok(ctx.gastos.length > 0 && ctx.entradas.length === 2);
ok('Sair: reabre no Login e mantém entradas e gastos');

// ---------- Versão antiga (só salário no perfil) ----------
for (const k of Object.keys(banco)) delete banco[k];
banco['@perfil'] = JSON.stringify({ nome: 'Ana', salario: 3000 });
await abrir(HomeScreen);
assert.deepEqual(ctx.entradas.map((e) => [e.descricao, e.valor, e.recorrente]), [['Salário', 3000, true]]);
assert.equal(ctx.perfil.plano, 'equilibrado'); assert.equal(ctx.perfil.salario, undefined);
assert.equal(JSON.parse(banco['@perfil']).salario, undefined);
assert.equal(JSON.parse(banco['@entradas']).length, 1);
assert.ok(tem('R$ 3.000,00'));
await abrir(HomeScreen);
assert.equal(ctx.entradas.length, 1, 'não duplica ao abrir de novo');
ok('quem tinha só o salário passa a ter a entrada "Salário" todo mês, sem duplicar');

console.log(`\n${n} testes de tela passaram`); process.exit(0);
