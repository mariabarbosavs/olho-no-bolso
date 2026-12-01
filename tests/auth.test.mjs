import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podeRedefinir, validarNovaSenha, normalizar } from '../src/utils/auth.js';

const usuario = { nome: 'Maria', email: 'maria@email.com', senha: '1234', resposta: 'rex' };

test('libera com e-mail e palavra certos, ignorando maiúsculas e espaços', () => {
  assert.equal(podeRedefinir(usuario, '  Maria@Email.com ', ' REX '), true);
});

test('bloqueia e-mail ou palavra errados', () => {
  assert.equal(podeRedefinir(usuario, 'outra@email.com', 'rex'), false);
  assert.equal(podeRedefinir(usuario, 'maria@email.com', 'bob'), false);
  assert.equal(podeRedefinir(usuario, 'maria@email.com', ''), false);
});

test('bloqueia sem usuário ou conta antiga sem palavra de segurança', () => {
  assert.equal(podeRedefinir(null, 'maria@email.com', 'rex'), false);
  const antigo = { ...usuario, resposta: undefined };
  assert.equal(podeRedefinir(antigo, 'maria@email.com', ''), false);
  assert.equal(podeRedefinir({ ...usuario, resposta: '' }, 'maria@email.com', ''), false);
});

test('valida a nova senha', () => {
  assert.match(validarNovaSenha('', ''), /4 caracteres/);
  assert.match(validarNovaSenha('123', '123'), /4 caracteres/);
  assert.match(validarNovaSenha('1234', '12345'), /não conferem/);
  assert.equal(validarNovaSenha('abcd', 'abcd'), null);
});

test('normalizar trata nulo', () => {
  assert.equal(normalizar(undefined), '');
});
