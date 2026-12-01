import 'global-jsdom/register';
import React from 'react';
import assert from 'node:assert/strict';
import { render, screen, fireEvent, act, cleanup, waitFor } from '@testing-library/react';
import { FinancasProvider, useFinancas } from '../../src/context/FinancasContext.js';
import LoginScreen from '../../src/screens/LoginScreen.js';
import GastosScreen from '../../src/screens/GastosScreen.js';
import { alertas } from './mocks/react-native.js';
import { banco } from './mocks/async-storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let ctx;
function Espiao() { ctx = useFinancas(); return null; }
// Igual ao Rotas.js: espera carregar e mostra Login ou o app
function App({ Tela }) {
  const { carregando } = useFinancas();
  return <><Espiao />{carregando ? null : <Tela />}</>;
}
async function abrir(Tela) {
  cleanup();
  render(<FinancasProvider><App Tela={Tela} /></FinancasProvider>);
  await waitFor(() => assert.equal(ctx.carregando, false));
}
const digitar = (ph, v) => fireEvent.change(screen.getByPlaceholderText(ph), { target: { value: v } });
const tocar = async (txt) => { const els = screen.getAllByText(txt); await act(async () => { fireEvent.click(els.at(-1)); }); };
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

// ---------- LOGIN / SENHA ----------
await abrir(LoginScreen);
screen.getByText('Criar conta');
digitar('Nome', 'Maria'); digitar('E-mail', 'maria@email.com'); digitar('Senha', '1234');
await tocar('Cadastrar e entrar');
screen.getByText(/palavra de segurança/i, { selector: 'div' });
assert.equal(ctx.usuario, null);
ok('cadastro sem palavra de segurança é recusado');

digitar('Palavra de segurança', 'Rex');
await tocar('Cadastrar e entrar');
assert.equal(ctx.logado, true); assert.equal(ctx.usuario.resposta, 'rex');
ok('cadastro com palavra de segurança');

await act(() => ctx.sair());
await abrir(LoginScreen);
assert.equal(screen.getAllByText('Entrar').length, 2); // título + botão
await tocar('Esqueci a senha');
screen.getByText('Redefinir senha');
digitar('E-mail', 'maria@email.com'); digitar('Palavra de segurança', 'bob');
digitar('Nova senha', 'nova1'); digitar('Confirmar nova senha', 'nova1');
await tocar('Salvar nova senha');
screen.getByText('E-mail ou palavra de segurança incorretos.');
ok('palavra errada não troca a senha');

digitar('Palavra de segurança', 'REX '); digitar('Confirmar nova senha', 'nova2');
await tocar('Salvar nova senha');
screen.getByText('As senhas não conferem.');
ok('confirmação diferente é recusada');

digitar('Confirmar nova senha', 'nova1');
await tocar('Salvar nova senha');
screen.getByText('Senha alterada. Entre com a nova senha.');
ok('senha redefinida e volta para o login');

digitar('E-mail', 'maria@email.com'); digitar('Senha', '1234');
await tocar('Entrar');
screen.getByText('E-mail ou senha incorretos.');
digitar('Senha', 'nova1');
await tocar('Entrar');
assert.equal(ctx.logado, true);
ok('senha antiga recusada, nova aceita');

// conta antiga (sem palavra)
await act(() => ctx.sair());
banco['@usuario'] = JSON.stringify({ nome: 'Velha', email: 'v@v.com', senha: '9999' });
await abrir(LoginScreen);
await tocar('Esqueci a senha');
digitar('E-mail', 'v@v.com'); digitar('Palavra de segurança', 'x');
digitar('Nova senha', 'abcd'); digitar('Confirmar nova senha', 'abcd');
await tocar('Salvar nova senha');
screen.getByText(/criada sem palavra de segurança/);
await tocar('Criar nova conta (os gastos salvos continuam)');
screen.getByText('Criar conta');
digitar('Nome', 'Maria'); digitar('E-mail', 'maria@email.com'); digitar('Senha', 'nova1'); digitar('Palavra de segurança', 'rex');
await tocar('Cadastrar e entrar');
assert.equal(ctx.logado, true);
ok('conta antiga sem palavra: mensagem clara e opção de criar nova conta');

// ---------- GASTOS ----------
await abrir(GastosScreen);
digitar('Descrição', 'Lazer'); digitar('Valor (R$)', '2200');
await tocar('Salvar gasto');
assert.equal(ctx.gastos.length, 1); assert.equal(ctx.gastos[0].valor, 2200);
ok('adiciona gasto (com valor errado de propósito)');

await tocar('Lazer');
screen.getByText('Editar gasto');
assert.equal(screen.getByPlaceholderText('Valor (R$)').value, '2200');
assert.equal(screen.getByPlaceholderText('Descrição').value, 'Lazer');
ok('tocar no gasto carrega o formulário para edição');

digitar('Valor (R$)', 'abc');
await tocar('Salvar alteração');
assert.equal(alertas.at(-1).msg, 'Informe um valor maior que zero.');
assert.equal(ctx.gastos[0].valor, 2200);
ok('edição com valor inválido é recusada');

digitar('Valor (R$)', '220,50');
await tocar('Salvar alteração');
assert.equal(ctx.gastos.length, 1);
assert.equal(ctx.gastos[0].valor, 220.5);
screen.getByText('Novo gasto');
assert.ok(screen.getAllByText(/220,50/).length > 0);
ok('valor corrigido sem duplicar o gasto, formulário volta a "Novo gasto"');

// parcelado: editar mantém parcelas
await tocar('Parcelado');
digitar('Descrição', 'Celular'); digitar('Valor (R$)', '250');
digitar('Parcela atual', '3'); digitar('Total de parcelas', '10');
await tocar('Salvar gasto');
await tocar('Celular 3/10');
assert.equal(screen.getByPlaceholderText('Parcela atual').value, '3');
digitar('Valor (R$)', '260');
await tocar('Salvar alteração');
const cel = ctx.gastos.find((g) => g.descricao === 'Celular');
assert.equal(cel.valor, 260); assert.equal(cel.parcelaAtual, 3); assert.equal(cel.totalParcelas, 10);
ok('editar parcelado mantém 3/10');

// cancelar edição
await tocar('Celular 3/10');
digitar('Valor (R$)', '999');
await tocar('Cancelar edição');
screen.getByText('Novo gasto');
assert.equal(screen.getByPlaceholderText('Valor (R$)').value, '');
assert.equal(ctx.gastos.find((g) => g.descricao === 'Celular').valor, 260);
ok('cancelar edição não altera o gasto');

// persistência
await abrir(GastosScreen);
const salvos = JSON.parse(banco['@gastos']);
assert.equal(salvos.find((g) => g.descricao === 'Lazer').valor, 220.5);
assert.equal(ctx.gastos.length, 2);
ok('alterações continuam após reabrir o app');
console.log(`\n${n} testes de tela passaram`);
process.exit(0);
