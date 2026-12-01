import { textoParaNumero } from './formato.js';

export const TIPOS_ENTRADA = [ // de onde vem o dinheiro
  { id: 'salario', nome: 'Salário' },
  { id: 'extra', nome: 'Renda extra' },
  { id: 'beneficio', nome: 'Benefício' },
  { id: 'outro', nome: 'Outro' },
];

export function nomeTipoEntrada(id) {
  return TIPOS_ENTRADA.find((t) => t.id === id)?.nome || 'Outro';
}

// Confere o formulário de entrada (nova ou edição).
// Retorna { ok: true, entrada } ou { ok: false, erro }.
export function validarEntrada({ descricao, valor, tipo, recorrente }) {
  const desc = String(descricao || '').trim();
  if (!desc) return { ok: false, erro: 'Preencha a descrição.' };

  const numero = typeof valor === 'number' ? valor : textoParaNumero(valor);
  if (!Number.isFinite(numero) || numero <= 0) {
    return { ok: false, erro: 'Informe um valor maior que zero.' };
  }

  if (!TIPOS_ENTRADA.some((t) => t.id === tipo)) return { ok: false, erro: 'Escolha o tipo da entrada.' };

  return {
    ok: true,
    entrada: { descricao: desc, valor: Math.round(numero * 100) / 100, tipo, recorrente: Boolean(recorrente) },
  };
}

// recorrentes (ex.: salário) contam todo mês; as outras só no mês em que foram lançadas
export function entradasDoMes(entradas, hoje = new Date()) {
  return entradas.filter((e) => {
    if (e.recorrente) return true;
    const data = new Date(e.data);
    return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
  });
}

// Quem usava a versão antiga tinha só o salário no perfil: ele vira uma entrada recorrente.
// Retorna a entrada criada, ou null quando não há nada pra migrar.
export function entradaDoSalarioAntigo(perfil, entradas) {
  if (entradas.length > 0 || !(perfil?.salario > 0)) return null;
  return {
    id: 'salario-antigo',
    descricao: 'Salário',
    valor: perfil.salario,
    tipo: 'salario',
    recorrente: true,
    data: new Date().toISOString(),
  };
}
