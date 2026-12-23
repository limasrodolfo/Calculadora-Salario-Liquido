export const CONSTANTES_2026 = {
  TETO_INSS: 8475.55,
  DEDUCAO_DEPENDENTE_IR: 189.59,
  DESCONTO_SIMPLIFICADO_IR: 607.20,
  LIMITE_ISENCAO_IR_2026: 5000.00,
  LIMITE_REDUTOR_IR_2026: 7350.00,
  ALIQUOTA_FGTS: 0.08
};

export function arredondarMoeda(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function calcularINSS2026(base) {
  if (base <= 0) return { valor: 0, aliquotaRef: "0,00%" };

  const b = Math.min(base, CONSTANTES_2026.TETO_INSS);
  let inss = 0;

  if (b <= 1621.00) {
    inss = b * 0.075;
  } else if (b <= 2902.84) {
    inss = b * 0.09 - 24.32;
  } else if (b <= 4354.27) {
    inss = b * 0.12 - 111.40;
  } else {
    inss = b * 0.14 - 198.49;
  }

  const valorFinal = Math.max(0, arredondarMoeda(inss));
  const aliqEfetiva = ((valorFinal / base) * 100).toFixed(2).replace(".", ",") + "%";

  return { valor: valorFinal, aliquotaRef: aliqEfetiva };
}

function aplicarTabelaProgressivaIR(baseIR) {
  if (baseIR <= 2428.80) return { imposto: 0, faixa: "Isento" };
  if (baseIR <= 2826.65) return { imposto: baseIR * 0.075 - 182.16, faixa: "7,50%" };
  if (baseIR <= 3751.05) return { imposto: baseIR * 0.15 - 394.16, faixa: "15,00%" };
  if (baseIR <= 4664.68) return { imposto: baseIR * 0.225 - 675.49, faixa: "22,50%" };
  return { imposto: baseIR * 0.275 - 908.73, faixa: "27,50%" };
}

export function calcularIRRF2026(rendimentoTributavel, inss, qtdDependentes) {
  if (rendimentoTributavel <= 0) {
    return { valor: 0, baseUtilizada: 0, faixa: "Isento" };
  }

  const deducaoDependentes = qtdDependentes * CONSTANTES_2026.DEDUCAO_DEPENDENTE_IR;
  const deducoesLegais = inss + deducaoDependentes;

  const baseLegal = Math.max(0, rendimentoTributavel - deducoesLegais);
  const baseSimplificada = Math.max(0, rendimentoTributavel - CONSTANTES_2026.DESCONTO_SIMPLIFICADO_IR);

  const calcLegal = aplicarTabelaProgressivaIR(baseLegal);
  const calcSimplificado = aplicarTabelaProgressivaIR(baseSimplificada);

  let impostoBruto = calcLegal.imposto;
  let baseFinal = baseLegal;
  let faixaFinal = calcLegal.faixa;

  if (calcSimplificado.imposto < calcLegal.imposto) {
    impostoBruto = calcSimplificado.imposto;
    baseFinal = baseSimplificada;
    faixaFinal = `${calcSimplificado.faixa} (Simpl.)`;
  }

  // Redutor da Lei 15.270/2025
  let redutor = 0;
  if (rendimentoTributavel <= CONSTANTES_2026.LIMITE_ISENCAO_IR_2026) {
    redutor = 312.89;
  } else if (rendimentoTributavel <= CONSTANTES_2026.LIMITE_REDUTOR_IR_2026) {
    redutor = Math.max(0, 978.62 - 0.133145 * rendimentoTributavel);
  }

  const impostoFinal = Math.max(0, arredondarMoeda(impostoBruto - redutor));

  return {
    valor: impostoFinal,
    baseUtilizada: arredondarMoeda(baseFinal),
    faixa: impostoFinal === 0 ? "Isento" : faixaFinal
  };
}

export function calcularFolhaPagamento(dados) {
  const valorHora = dados.divisor > 0 ? dados.salarioBase / dados.divisor : 0;

  const val50 = dados.temHoraExtra ? arredondarMoeda(dados.he50 * valorHora * 1.50) : 0;
  const val75 = dados.temHoraExtra ? arredondarMoeda(dados.he75 * valorHora * 1.75) : 0;
  const val100 = dados.temHoraExtra ? arredondarMoeda(dados.he100 * valorHora * 2.00) : 0;
  const totalHE = arredondarMoeda(val50 + val75 + val100);

  const dsr = dados.diasUteis > 0
    ? arredondarMoeda((totalHE / dados.diasUteis) * dados.domingosFeriados)
    : 0;

  const valorCreche = dados.temCreche ? arredondarMoeda(dados.valorCreche) : 0;
  const qtdDep = dados.temDependente ? dados.qtdDependentes : 0;

  const baseTributavel = arredondarMoeda(dados.salarioBase + totalHE + dsr);
  const inss = calcularINSS2026(baseTributavel);
  const irrf = calcularIRRF2026(baseTributavel, inss.valor, qtdDep);
  const fgts = arredondarMoeda(baseTributavel * CONSTANTES_2026.ALIQUOTA_FGTS);

  const somaOutrosDescontos = dados.outrosDescontos.reduce((acc, item) => acc + item.valor, 0);

  const totalVencimentos = arredondarMoeda(baseTributavel + valorCreche);
  const totalDescontos = arredondarMoeda(inss.valor + irrf.valor + somaOutrosDescontos);
  const salarioLiquido = arredondarMoeda(totalVencimentos - totalDescontos);

  return {
    valorHora,
    val50,
    val75,
    val100,
    dsr,
    valorCreche,
    baseTributavel,
    inss,
    irrf,
    fgts,
    totalVencimentos,
    totalDescontos,
    salarioLiquido
  };
}
