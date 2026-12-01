import { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as storage from '../services/storage';
import { validarGasto, aplicarEdicao, removerEncerrados } from '../utils/gastos';
import { validarEntrada, entradaDoSalarioAntigo } from '../utils/entradas';
import { PLANOS, validarPercentuais } from '../utils/tetos';
import { normalizar, podeRedefinir, validarNovaSenha } from '../utils/auth';

const FinancasContext = createContext(null); // central de dados do app

export function FinancasProvider({ children }) { // children = o app inteiro (ver App.js)
  const [usuario, setUsuario] = useState(null); // { nome, email, senha, resposta }
  const [logado, setLogado] = useState(false);
  const [perfil, setPerfil] = useState({ nome: '', plano: 'equilibrado' }); // plano = divisão das entradas
  const [gastos, setGastos] = useState([]);
  // lista mais recente: o estado só atualiza no próximo render, a ref muda na hora
  const gastosRef = useRef([]); // evita o toque duplo usar a lista velha
  const [entradas, setEntradas] = useState([]); // salário, renda extra, benefícios...
  const entradasRef = useRef([]); // mesma ideia da gastosRef
  const [carregando, setCarregando] = useState(true); // enquanto for true o Rotas mostra o loading

  // roda uma vez só, quando o app abre (por causa do [] no final)
  useEffect(() => {
    async function carregar() { // o useEffect não aceita async direto
      const usuarioSalvo = await storage.carregarUsuario();
      const sessao = await storage.carregarSessao();
      const perfilSalvo = await storage.carregarPerfil();
      const gastosSalvos = await storage.carregarGastos();
      let entradasSalvas = await storage.carregarEntradas();
      setUsuario(usuarioSalvo);
      setLogado(Boolean(usuarioSalvo) && sessao); // precisa ter conta E sessão aberta
      // versão antiga guardava só o salário no perfil: vira uma entrada "Salário" que repete todo mês
      const migrada = entradaDoSalarioAntigo(perfilSalvo, entradasSalvas);
      if (migrada) {
        entradasSalvas = [migrada];
        await storage.salvarEntradas(entradasSalvas);
      }
      if (perfilSalvo) {
        const { salario, ...semSalario } = perfilSalvo; // o salário agora mora nas entradas
        setPerfil({ plano: 'equilibrado', ...semSalario }); // perfil antigo sem plano = Equilibrado
        if (salario !== undefined) await storage.salvarPerfil({ plano: 'equilibrado', ...semSalario });
      }
      entradasRef.current = entradasSalvas;
      setEntradas(entradasSalvas);
      // tira os parcelados que já passaram da última parcela
      const ativos = removerEncerrados(gastosSalvos);
      if (ativos.length !== gastosSalvos.length) await storage.salvarGastos(ativos); // só regrava se tirou algum
      gastosRef.current = ativos;
      setGastos(ativos);
      setCarregando(false); // libera as telas
    }
    carregar();
  }, []);

  async function cadastrar(nome, email, senha, resposta) {
    const novo = { nome, email: normalizar(email), senha, resposta: normalizar(resposta) }; // e-mail e palavra sempre em minúsculo e sem espaço
    setUsuario(novo);
    await storage.salvarUsuario(novo);
    await salvarPerfil({ ...perfil, nome }); // já coloca o nome na Home
    setLogado(true); // cadastrou = já entra
    await storage.salvarSessao(true);
  }

  async function entrar(email, senha) {
    const emailOk = usuario && usuario.email === normalizar(email);
    if (!emailOk || usuario.senha !== senha) return false; // a tela mostra o erro
    setLogado(true);
    await storage.salvarSessao(true);
    return true;
  }

  // devolve { ok: true } ou { ok: false, erro } pra tela mostrar
  async function redefinirSenha(email, resposta, novaSenha, confirmacao) {
    if (usuario && !usuario.resposta) { // conta criada antes da palavra de segurança
      return { ok: false, erro: 'Esta conta foi criada sem palavra de segurança. Use "Criar nova conta" no login.' };
    }
    if (!podeRedefinir(usuario, email, resposta)) {
      return { ok: false, erro: 'E-mail ou palavra de segurança incorretos.' };
    }
    const erro = validarNovaSenha(novaSenha, confirmacao); // mínimo 4 caracteres e confirmação igual
    if (erro) return { ok: false, erro };
    const atualizado = { ...usuario, senha: novaSenha }; // cópia do usuário com a senha nova
    setUsuario(atualizado);
    await storage.salvarUsuario(atualizado);
    return { ok: true };
  }

  async function sair() {
    setLogado(false); // só fecha a sessão, conta e gastos continuam
    await storage.salvarSessao(false);
  }

  async function salvarPerfil(novoPerfil) {
    setPerfil(novoPerfil);
    await storage.salvarPerfil(novoPerfil);
  }

  async function gravarGastos(lista) { // tudo que mexe nos gastos passa por aqui
    gastosRef.current = lista; // ref
    setGastos(lista); // tela
    await storage.salvarGastos(lista); // celular
  }

  async function adicionarGasto(dados) {
    const resultado = validarGasto(dados); // regra fica em utils/gastos.js
    if (!resultado.ok) return resultado; // volta com o erro
    const novo = {
      ...resultado.gasto,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, // único mesmo no mesmo milissegundo
      data: new Date().toISOString(), // data do lançamento, usada pra saber o mês
    };
    await gravarGastos([...gastosRef.current, novo]); // lista nova com o gasto no fim
    return { ok: true };
  }

  async function editarGasto(id, dados) {
    if (!gastosRef.current.some((g) => g.id === id)) return { ok: false, erro: 'Gasto não encontrado.' }; // id que não existe mais
    const resultado = validarGasto(dados);
    if (!resultado.ok) return resultado;
    // a parcela digitada vale a partir deste mês
    const referencia = resultado.gasto.tipo === 'parcelado' ? new Date().toISOString() : null;
    await gravarGastos(aplicarEdicao(gastosRef.current, id, { ...resultado.gasto, referencia })); // troca só o gasto com esse id
    return { ok: true };
  }

  async function removerGasto(id) {
    await gravarGastos(gastosRef.current.filter((g) => g.id !== id)); // lista nova sem ele
  }

  // ---------- Entradas (mesmo jeito dos gastos) ----------
  async function gravarEntradas(lista) {
    entradasRef.current = lista;
    setEntradas(lista);
    await storage.salvarEntradas(lista);
  }

  async function adicionarEntrada(dados) {
    const resultado = validarEntrada(dados); // regra fica em utils/entradas.js
    if (!resultado.ok) return resultado;
    const nova = {
      ...resultado.entrada,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      data: new Date().toISOString(), // mês do lançamento (importa pras que não repetem)
    };
    await gravarEntradas([...entradasRef.current, nova]);
    return { ok: true };
  }

  async function editarEntrada(id, dados) {
    if (!entradasRef.current.some((e) => e.id === id)) return { ok: false, erro: 'Entrada não encontrada.' };
    const resultado = validarEntrada(dados);
    if (!resultado.ok) return resultado;
    await gravarEntradas(aplicarEdicao(entradasRef.current, id, resultado.entrada)); // mantém id e data
    return { ok: true };
  }

  async function removerEntrada(id) {
    await gravarEntradas(entradasRef.current.filter((e) => e.id !== id));
  }

  // ---------- Plano de divisão ----------
  // plano: 'equilibrado' | 'apertado' | 'personalizado' (esse último com os % digitados)
  async function salvarPlano(plano, percentuais) {
    if (!PLANOS[plano]) return { ok: false, erro: 'Escolha um plano.' };
    let novos = perfil.percentuais; // guarda o último personalizado pra quando voltar pra ele
    if (plano === 'personalizado') {
      const r = validarPercentuais(percentuais);
      if (!r.ok) return r;
      novos = r.percentuais;
    }
    await salvarPerfil({ ...perfil, plano, percentuais: novos });
    return { ok: true };
  }

  return (
    <FinancasContext.Provider
      value={{
        usuario, logado, cadastrar, entrar, sair, redefinirSenha,
        perfil, gastos, carregando, salvarPerfil, adicionarGasto, editarGasto, removerGasto,
        entradas, adicionarEntrada, editarEntrada, removerEntrada, salvarPlano,
      }}
    >
      {children}
    </FinancasContext.Provider>
  );
}

export function useFinancas() { // atalho que as telas usam
  return useContext(FinancasContext);
}
