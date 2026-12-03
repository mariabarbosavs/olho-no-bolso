import { parcelaEncerrada } from './gastos.js';

export const AREAS = [ // as 3 partes em que as entradas são divididas
  { id: 'necessidades', nome: 'Necessidades básicas' },
  { id: 'estilo', nome: 'Estilo de vida' },
  { id: 'futuro', nome: 'Construção de futuro' },
];

export const CATEGORIAS = [ // cada categoria pertence a uma área
  { id: 'moradia', nome: 'Moradia', area: 'necessidades' },
  { id: 'alimentacao', nome: 'Alimentação', area: 'necessidades' },
  { id: 'transporte', nome: 'Transporte/Saúde', area: 'necessidades' },
  { id: 'lazer', nome: 'Lazer e restaurantes', area: 'estilo' },
  { id: 'vestuario', nome: 'Vestuário e beleza', area: 'estilo' },
  { id: 'assinaturas', nome: 'Assinaturas e apps', area: 'estilo' },
  { id: 'livres', nome: 'Gastos livres', area: 'estilo' },
  { id: 'reserva', nome: 'Reserva e investimentos', area: 'futuro' },
  { id: 'metas', nome: 'Metas de curto prazo', area: 'futuro' },
];

// Planos de divisão das entradas entre as 3 áreas (cada plano soma 100)
export const PLANOS = {
  equilibrado: { nome: 'Equilibrado', necessidades: 50, estilo: 30, futuro: 20 }, // a regra 50/30/20
  apertado: { nome: 'Orçamento apertado', necessidades: 60, estilo: 30, futuro: 10 }, // mais espaço pro básico
  personalizado: { nome: 'Personalizado' }, // os % ficam no perfil (perfil.percentuais)
};
export const PLANO_PADRAO = 'equilibrado';

// Divisão de referência (plano Equilibrado): % das entradas pra cada categoria.
// Nos outros planos cada categoria cresce ou diminui junto com a sua área.
const BASE_CATEGORIA = { moradia: 25, alimentacao: 18, transporte: 7, lazer: 12, vestuario: 4, assinaturas: 8, livres: 6, reserva: 15, metas: 5 };
const BASE_AREA = { necessidades: 50, estilo: 30, futuro: 20 };

// Confere os % do plano Personalizado: inteiros, cada área com pelo menos 1% e soma 100.
// Retorna { ok: true, percentuais } ou { ok: false, erro }.
export function validarPercentuais(dados = {}) {
  const percentuais = {};
  for (const area of AREAS) {
    const texto = String(dados[area.id] ?? '').replace('%', '').trim(); // aceita "30" ou "30%"
    const numero = Number(texto);
    if (texto === '' || !Number.isInteger(numero) || numero < 1) {
      return { ok: false, erro: `Informe um número inteiro de pelo menos 1% em ${area.nome}.` };
    }
    percentuais[area.id] = numero;
  }
  const soma = percentuais.necessidades + percentuais.estilo + percentuais.futuro;
  if (soma !== 100) return { ok: false, erro: `Os percentuais precisam somar 100% (agora somam ${soma}%).` };
  return { ok: true, percentuais };
}

// % de cada área para o plano salvo no perfil, ex.: { necessidades: 50, estilo: 30, futuro: 20 }
export function percentuaisDoPlano(perfil = {}) {
  if (perfil.plano === 'personalizado') {
    const r = validarPercentuais(perfil.percentuais || {});
    if (r.ok) return r.percentuais;
  }
  const id = PLANOS[perfil.plano] && perfil.plano !== 'personalizado' ? perfil.plano : PLANO_PADRAO; // perfil antigo sem plano = Equilibrado
  const { necessidades, estilo, futuro } = PLANOS[id];
  return { necessidades, estilo, futuro };
}

export function percentualCategoria(percentuais, categoriaId) {
  const { area } = CATEGORIAS.find((c) => c.id === categoriaId);
  return (BASE_CATEGORIA[categoriaId] * percentuais[area]) / BASE_AREA[area]; // ex.: moradia no apertado = 25 * 60 / 50 = 30
}

export function tetoCategoria(renda, percentuais, categoriaId) {
  const teto = (renda * percentualCategoria(percentuais, categoriaId)) / 100; // 5000 * 25 / 100 = 1250
  return Math.round(teto * 100) / 100; // em centavos, sem sobra de ponto flutuante
}

// fixos contam sempre, parcelados até a última parcela e variáveis só no mês em que foram lançados
export function gastosDoMes(gastos, hoje = new Date()) { // hoje como parâmetro facilita testar
  return gastos.filter((g) => {
    if (g.tipo === 'parcelado') return !parcelaEncerrada(g, hoje);
    if (g.tipo !== 'variavel') return true;
    const data = new Date(g.data);
    return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear(); // mesmo mês e mesmo ano
  });
}

export function somar(gastos) {
  return gastos.reduce((soma, g) => soma + g.valor, 0); // 0 = valor inicial
}

// gastos de uma categoria, do maior pro menor (lista que abre ao tocar na categoria)
export function gastosDaCategoria(gastos, categoriaId) {
  return gastos.filter((g) => g.categoria === categoriaId).sort((a, b) => b.valor - a.valor);
}

export function gastoPorCategoria(gastos, categoriaId) {
  return somar(gastosDaCategoria(gastos, categoriaId));
}

export function statusUso(percentual) {
  if (percentual > 100) return 'acima'; // testa o maior primeiro
  if (percentual >= 80) return 'atencao';
  return 'ok';
}

export const CORES_STATUS = { ok: '#a5d6a7', atencao: '#ffe082', acima: '#ef9a9a' }; // tons pastel pras barras: verde / amarelo / vermelho
export const CORES_TEXTO_STATUS = { ok: '#4e7d55', atencao: '#8d6e1f', acima: '#a65552' }; // mesmos tons, mais escuros pra dar leitura no fundo branco
export const NOME_STATUS = { ok: 'OK', atencao: 'Atenção', acima: 'Acima do teto' };
