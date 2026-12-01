export function normalizar(texto) {
  return String(texto || '').trim().toLowerCase(); // "REX " vira "rex"
}

export function validarNovaSenha(senha, confirmacao) {
  if (!senha || senha.length < 4) return 'A senha precisa ter pelo menos 4 caracteres.'; // devolve o texto do erro
  if (senha !== confirmacao) return 'As senhas não conferem.';
  return null; // null = tudo certo
}

// confere e-mail + palavra de segurança pra liberar a troca de senha
export function podeRedefinir(usuario, email, resposta) {
  if (!usuario || !usuario.resposta) return false; // conta antiga, sem palavra de segurança
  return usuario.email === normalizar(email) && usuario.resposta === normalizar(resposta);
}
