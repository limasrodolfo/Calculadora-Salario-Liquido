import { calcularFolhaPagamento } from "./tax-rules.js";

const STORAGE_ATUAL_KEY = "calc_salario_2026_atual";
const STORAGE_HISTORICO_KEY = "calc_salario_2026_historico";

const formatarMoeda = (valor) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function toggleSecao(id, visivel) {
  document.getElementById(id).classList.toggle("hidden", !visivel);
}

function criarLinhaHolerite(descricao, referencia, valor, tipoClasse) {
  const tr = document.createElement("tr");

  const tdDesc = document.createElement("td");
  tdDesc.textContent = descricao;

  const tdRef = document.createElement("td");
  tdRef.className = "ref";
  tdRef.textContent = referencia;

  const tdVal = document.createElement("td");
  tdVal.className = `val ${tipoClasse}`;
  const prefixo = tipoClasse === "provento" ? "+" : "-";
  tdVal.textContent = `${prefixo} ${formatarMoeda(valor)}`;

  tr.append(tdDesc, tdRef, tdVal);
  return tr;
}

function adicionarDesconto(tipo = "", valor = "", dispararCalculo = true) {
  const container = document.getElementById("listaDescontos");

  const div = document.createElement("div");
  div.className = "discount-item";

  const inputTipo = document.createElement("input");
  inputTipo.type = "text";
  inputTipo.placeholder = "Tipo (ex: Vale Transporte, Plano Saúde)";
  inputTipo.value = tipo;
  inputTipo.addEventListener("input", atualizarCalculo);

  const inputValor = document.createElement("input");
  inputValor.type = "number";
  inputValor.step = "0.01";
  inputValor.min = "0";
  inputValor.placeholder = "Valor (R$)";
  inputValor.value = valor;
  inputValor.addEventListener("input", atualizarCalculo);

  const btnRemover = document.createElement("button");
  btnRemover.type = "button";
  btnRemover.className = "btn-remove";
  btnRemover.title = "Remover desconto";
  btnRemover.textContent = "✕";
  btnRemover.addEventListener("click", () => {
    div.remove();
    atualizarCalculo();
  });

  div.append(inputTipo, inputValor, btnRemover);
  container.appendChild(div);

  if (dispararCalculo) {
    atualizarCalculo();
  }
}

function lerEstadoBrutoFormulario() {
  const itensDesconto = document.querySelectorAll("#listaDescontos .discount-item");
  const descontosBrutos = [];

  itensDesconto.forEach((item) => {
    const [inputNome, inputVal] = item.querySelectorAll("input");
    descontosBrutos.push({
      tipo: inputNome.value,
      valor: inputVal.value
    });
  });

  return {
    salarioBase: document.getElementById("salarioBase").value,
    divisor: document.getElementById("divisorHoras").value,
    diasUteis: document.getElementById("diasUteis").value,
    domingosFeriados: document.getElementById("domingosFeriados").value,
    temHoraExtra: document.getElementById("temHoraExtra").checked,
    he50: document.getElementById("he50").value,
    he75: document.getElementById("he75").value,
    he100: document.getElementById("he100").value,
    temCreche: document.getElementById("temCreche").checked,
    valorCreche: document.getElementById("valorCreche").value,
    temDependente: document.getElementById("temDependente").checked,
    qtdDependentes: document.getElementById("qtdDependentes").value,
    descontosBrutos
  };
}

function aplicarEstadoNoFormulario(estado) {
  document.getElementById("salarioBase").value = estado.salarioBase || "";
  document.getElementById("divisorHoras").value = estado.divisor || "200";
  document.getElementById("diasUteis").value = estado.diasUteis || "";
  document.getElementById("domingosFeriados").value = estado.domingosFeriados || "";

  document.getElementById("temHoraExtra").checked = Boolean(estado.temHoraExtra);
  toggleSecao("boxHorasExtras", Boolean(estado.temHoraExtra));
  document.getElementById("he50").value = estado.he50 || "";
  document.getElementById("he75").value = estado.he75 || "";
  document.getElementById("he100").value = estado.he100 || "";

  document.getElementById("temCreche").checked = Boolean(estado.temCreche);
  toggleSecao("campoCreche", Boolean(estado.temCreche));
  document.getElementById("valorCreche").value = estado.valorCreche || "";

  document.getElementById("temDependente").checked = Boolean(estado.temDependente);
  toggleSecao("campoDependente", Boolean(estado.temDependente));
  document.getElementById("qtdDependentes").value = estado.qtdDependentes || "";

  const container = document.getElementById("listaDescontos");
  container.innerHTML = "";
  if (Array.isArray(estado.descontosBrutos)) {
    estado.descontosBrutos.forEach((d) => adicionarDesconto(d.tipo, d.valor, false));
  }

  atualizarCalculo();
}

function converterParaDadosCalculo(estadoBruto) {
  const outrosDescontos = (estadoBruto.descontosBrutos || [])
    .map((d) => ({
      nome: d.tipo.trim() || "Outro Desconto",
      valor: parseFloat(d.valor) || 0
    }))
    .filter((d) => d.valor > 0);

  return {
    salarioBase: parseFloat(estadoBruto.salarioBase) || 0,
    divisor: parseFloat(estadoBruto.divisor) || 200,
    diasUteis: parseFloat(estadoBruto.diasUteis) || 0,
    domingosFeriados: parseFloat(estadoBruto.domingosFeriados) || 0,
    temHoraExtra: Boolean(estadoBruto.temHoraExtra),
    he50: parseFloat(estadoBruto.he50) || 0,
    he75: parseFloat(estadoBruto.he75) || 0,
    he100: parseFloat(estadoBruto.he100) || 0,
    temCreche: Boolean(estadoBruto.temCreche),
    valorCreche: parseFloat(estadoBruto.valorCreche) || 0,
    temDependente: Boolean(estadoBruto.temDependente),
    qtdDependentes: parseInt(estadoBruto.qtdDependentes, 10) || 0,
    outrosDescontos
  };
}

function salvarMemoriaAutomatica(estadoBruto) {
  try {
    localStorage.setItem(STORAGE_ATUAL_KEY, JSON.stringify(estadoBruto));
  } catch (e) {
    console.warn("Não foi possível salvar no localStorage:", e);
  }
}

function carregarMemoriaAutomatica() {
  try {
    const salvo = localStorage.getItem(STORAGE_ATUAL_KEY);
    if (salvo) {
      aplicarEstadoNoFormulario(JSON.parse(salvo));
      return;
    }
  } catch (e) {
    console.warn("Erro ao ler dados salvos:", e);
  }
  atualizarCalculo();
}

function limparTudo() {
  localStorage.removeItem(STORAGE_ATUAL_KEY);
  aplicarEstadoNoFormulario({
    salarioBase: "",
    divisor: "200",
    diasUteis: "",
    domingosFeriados: "",
    temHoraExtra: false,
    he50: "",
    he75: "",
    he100: "",
    temCreche: false,
    valorCreche: "",
    temDependente: false,
    qtdDependentes: "",
    descontosBrutos: []
  });
}

function atualizarCalculo() {
  const estadoBruto = lerEstadoBrutoFormulario();
  salvarMemoriaAutomatica(estadoBruto);

  const dados = converterParaDadosCalculo(estadoBruto);
  const resultado = calcularFolhaPagamento(dados);

  const tbody = document.getElementById("corpoHolerite");
  tbody.innerHTML = "";

  // Proventos
  tbody.appendChild(
    criarLinhaHolerite("Salário Normal", `${dados.divisor}h`, dados.salarioBase, "provento")
  );

  if (dados.temHoraExtra && dados.he50 > 0) {
    tbody.appendChild(criarLinhaHolerite("Hora Extra 50%", `${dados.he50}h`, resultado.val50, "provento"));
  }
  if (dados.temHoraExtra && dados.he75 > 0) {
    tbody.appendChild(criarLinhaHolerite("Hora Extra 75%", `${dados.he75}h`, resultado.val75, "provento"));
  }
  if (dados.temHoraExtra && dados.he100 > 0) {
    tbody.appendChild(criarLinhaHolerite("Hora Extra 100%", `${dados.he100}h`, resultado.val100, "provento"));
  }
  if (resultado.dsr > 0) {
    tbody.appendChild(
      criarLinhaHolerite(
        "Descanso Semanal Remunerado (DSR)",
        `${dados.domingosFeriados}/${dados.diasUteis}d`,
        resultado.dsr,
        "provento"
      )
    );
  }
  if (resultado.valorCreche > 0) {
    tbody.appendChild(
      criarLinhaHolerite("Auxílio Creche (Isento)", "-", resultado.valorCreche, "provento")
    );
  }

  // Descontos
  tbody.appendChild(
    criarLinhaHolerite("I.N.S.S.", resultado.inss.aliquotaRef, resultado.inss.valor, "desconto")
  );
  tbody.appendChild(
    criarLinhaHolerite("I.R.R.F.", resultado.irrf.faixa, resultado.irrf.valor, "desconto")
  );

  dados.outrosDescontos.forEach((d) => {
    tbody.appendChild(criarLinhaHolerite(d.nome, "-", d.valor, "desconto"));
  });

  // Totais e Metadados
  document.getElementById("resVencimentos").textContent = formatarMoeda(resultado.totalVencimentos);
  document.getElementById("resDescontos").textContent = formatarMoeda(resultado.totalDescontos);
  document.getElementById("resLiquido").textContent = formatarMoeda(resultado.salarioLiquido);

  document.getElementById("metaHora").textContent = formatarMoeda(resultado.valorHora);
  document.getElementById("metaBaseInss").textContent = formatarMoeda(resultado.baseTributavel);
  document.getElementById("metaBaseIr").textContent = formatarMoeda(resultado.irrf.baseUtilizada);
  document.getElementById("metaFgts").textContent = formatarMoeda(resultado.fgts);
}

/* --- HISTÓRICO MENSAL --- */

function obterHistorico() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_HISTORICO_KEY)) || [];
  } catch {
    return [];
  }
}

function salvarNoHistorico() {
  const inputNome = document.getElementById("nomeSimulacao");
  const nome = inputNome.value.trim() || new Date().toLocaleDateString("pt-BR");

  const estadoBruto = lerEstadoBrutoFormulario();
  const resultado = calcularFolhaPagamento(converterParaDadosCalculo(estadoBruto));

  const historico = obterHistorico();
  historico.unshift({
    id: Date.now(),
    nome,
    dataSalva: new Date().toLocaleDateString("pt-BR"),
    liquido: resultado.salarioLiquido,
    estado: estadoBruto
  });

  localStorage.setItem(STORAGE_HISTORICO_KEY, JSON.stringify(historico));
  inputNome.value = "";
  renderizarHistorico();
}

function renderizarHistorico() {
  const container = document.getElementById("listaHistorico");
  const historico = obterHistorico();
  container.innerHTML = "";

  if (historico.length === 0) {
    const p = document.createElement("p");
    p.className = "history-empty";
    p.textContent = "Nenhuma simulação salva no histórico ainda.";
    container.appendChild(p);
    return;
  }

  historico.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";

    const info = document.createElement("div");
    info.className = "history-info";

    const titulo = document.createElement("strong");
    titulo.textContent = item.nome;

    const sub = document.createElement("span");
    sub.textContent = `Líquido: ${formatarMoeda(item.liquido)} • Salvo em ${item.dataSalva}`;

    info.append(titulo, sub);

    const acoes = document.createElement("div");
    acoes.className = "history-actions";

    const btnCarregar = document.createElement("button");
    btnCarregar.type = "button";
    btnCarregar.className = "btn-load";
    btnCarregar.textContent = "Carregar";
    btnCarregar.addEventListener("click", () => {
      aplicarEstadoNoFormulario(item.estado);
    });

    const btnExcluir = document.createElement("button");
    btnExcluir.type = "button";
    btnExcluir.className = "btn-del-hist";
    btnExcluir.title = "Excluir simulação";
    btnExcluir.textContent = "✕";
    btnExcluir.addEventListener("click", () => {
      const atualizado = obterHistorico().filter((h) => h.id !== item.id);
      localStorage.setItem(STORAGE_HISTORICO_KEY, JSON.stringify(atualizado));
      renderizarHistorico();
    });

    acoes.append(btnCarregar, btnExcluir);
    div.append(info, acoes);
    container.appendChild(div);
  });
}

function inicializarEventos() {
  const inputsDiretos = [
    "salarioBase",
    "divisorHoras",
    "diasUteis",
    "domingosFeriados",
    "he50",
    "he75",
    "he100",
    "valorCreche",
    "qtdDependentes"
  ];

  inputsDiretos.forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener("input", atualizarCalculo);
    el.addEventListener("change", atualizarCalculo);
  });

  document.getElementById("temHoraExtra").addEventListener("change", (e) => {
    toggleSecao("boxHorasExtras", e.target.checked);
    atualizarCalculo();
  });

  document.getElementById("temCreche").addEventListener("change", (e) => {
    toggleSecao("campoCreche", e.target.checked);
    atualizarCalculo();
  });

  document.getElementById("temDependente").addEventListener("change", (e) => {
    toggleSecao("campoDependente", e.target.checked);
    atualizarCalculo();
  });

  document.getElementById("btnAdicionarDesconto").addEventListener("click", () => {
    adicionarDesconto("", "");
  });

  document.getElementById("btnLimpar").addEventListener("click", limparTudo);
  document.getElementById("btnSalvarHistorico").addEventListener("click", salvarNoHistorico);
}

document.addEventListener("DOMContentLoaded", () => {
  inicializarEventos();
  carregarMemoriaAutomatica();
  renderizarHistorico();
});
