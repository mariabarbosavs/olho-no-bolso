import { textoParaNumero } from './formato.js';

export const TIPOS_VALIDOS = ['fixo', 'parcelado', 'variavel'];

// Confere os dados do formulário antes de salvar (novo gasto ou edição).
// Retorna { ok: true, gasto } ou { ok: false, erro }.
export function validarGasto({ descricao, valor, tipo, categoria, parcelaAtual, totalParcelas }) {
  const desc = String(descricao || '').trim();
  if (!desc) return { ok: false, erro: 'Preencha a descrição.' };

  const numero = typeof valor === 'number' ? valor : textoParaNumero(valor);
  if (!Number.isFinite(numero) || numero <= 0) {
    return { ok: false, erro: 'Informe um valor maior que zero.' };
  }

  if (!TIPOS_VALIDOS.includes(tipo)) return { ok: false, erro: 'Escolha o tipo do gasto.' };

  const gasto = {
    descricao: desc,
    valor: Math.round(numero * 100) / 100,
    tipo,
    categoria: categoria || null,
    parcelaAtual: null,
    totalParcelas: null,
  };

  if (tipo === 'parcelado') {
    const atual = Number(parcelaAtual) || 1;
    const total = Number(totalParcelas) || 1;
    if (atual > total) return { ok: false, erro: 'A parcela atual não pode passar do total de parcelas.' };
    gasto.parcelaAtual = atual;
    gasto.totalParcelas = total;
  }

  return { ok: true, gasto };
}

// Troca os dados de um gasto, mantendo id e data originais.
export function aplicarEdicao(lista, id, dados) {
  return lista.map((g) => (g.id === id ? { ...g, ...dados, id: g.id, data: g.data } : g));
}

// ---------- Parcelados ----------
// Quantos meses se passaram entre a data (ISO) e hoje. Ex.: out → nov = 1, dez → jan = 1.
export function mesesEntre(dataISO, hoje = new Date()) {
  const d = new Date(dataISO);
  return (hoje.getFullYear() - d.getFullYear()) * 12 + (hoje.getMonth() - d.getMonth());
}

// Número da parcela no mês de "hoje". A base é a data em que a parcela foi informada
// (referencia, gravada ao editar) ou a data de cadastro.
export function parcelaNoMes(gasto, hoje = new Date()) {
  return gasto.parcelaAtual + mesesEntre(gasto.referencia || gasto.data, hoje);
}

// Parcelado que já passou da última parcela.
export function parcelaEncerrada(gasto, hoje = new Date()) {
  return gasto.tipo === 'parcelado' && parcelaNoMes(gasto, hoje) > gasto.totalParcelas;
}

export function removerEncerrados(lista, hoje = new Date()) {
  return lista.filter((g) => !parcelaEncerrada(g, hoje));
}
