// 2720.5 -> "R$ 2.720,50"  ·  -80 -> "-R$ 80,00"
export function formatarReais(valor) {
  const numero = Number(valor || 0);
  const [inteiro, centavos] = Math.abs(numero).toFixed(2).split('.'); // "2720.50" -> ["2720", "50"]
  const comPontos = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // ponto a cada 3 dígitos: 2.720
  const sinal = numero < 0 && `${inteiro}${centavos}` !== '000' ? '-' : ''; // não mostra "-R$ 0,00"
  return `${sinal}R$ ${comPontos},${centavos}`;
}

// "1.234,56", "1.500", "12.50", "R$ 80" ou "80" -> número
export function textoParaNumero(texto) {
  const limpo = String(texto).replace(/R\$/i, '').replace(/\s/g, ''); // tira "R$" e espaços
  if (limpo.includes(',')) { // formato brasileiro: 1.234,56
    return Number(limpo.replace(/\./g, '').replace(',', '.'));
  }
  // Sem vírgula, ponto seguido de grupos de 3 dígitos é milhar: "1.500" = 1500
  if (/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) {
    return Number(limpo.replace(/\./g, ''));
  }
  return Number(limpo); // "80" ou "12.50"
}

// 12 -> "12%"  ·  21.6 -> "21,6%"  ·  4.9333 -> "4,9%"
export function formatarPercentual(valor) {
  const arredondado = Math.round(Number(valor || 0) * 10) / 10; // 1 casa decimal
  return `${String(arredondado).replace('.', ',')}%`;
}
