// ===== Utilitários =====
const formatarMoeda = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const $ = (id) => document.getElementById(id);

// Lê um campo numérico; retorna NaN se vazio ou inválido
function lerNumero(campo) {
  return campo.value.trim() === "" ? NaN : Number(campo.value);
}

function mostrarErro(form, mensagem, campos = []) {
  form.querySelector(".erro").textContent = mensagem;
  form.querySelectorAll("input").forEach((i) => i.classList.remove("invalido"));
  campos.forEach((c) => c.classList.add("invalido"));
}

function linha(rotulo, valor, destaque = false) {
  return `<div class="linha${destaque ? " destaque" : ""}"><span>${rotulo}</span><span>${valor}</span></div>`;
}

// ===== Navegação entre as ferramentas (switch) =====
function abrirFerramenta(id) {
  $("home").hidden = true;
  document.querySelectorAll(".ferramenta").forEach((s) => (s.hidden = true));
  switch (id) {
    case "descontos":
    case "parcelas":
    case "investimentos":
    case "despesas":
      $(id).hidden = false;
      window.scrollTo(0, 0);
      break;
    default:
      voltarParaInicio();
  }
}

function voltarParaInicio() {
  document.querySelectorAll(".ferramenta").forEach((s) => (s.hidden = true));
  $("home").hidden = false;
}

document.querySelectorAll("[data-abrir]").forEach((b) =>
  b.addEventListener("click", () => abrirFerramenta(b.dataset.abrir))
);
document.querySelectorAll("[data-voltar]").forEach((el) =>
  el.addEventListener("click", voltarParaInicio)
);

// ===== a) Desconto =====
function calcularDesconto(preco, percentual) {
  const economia = preco * (percentual / 100);
  return { economia, final: preco - economia };
}

$("form-descontos").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const campoPreco = $("d-preco"), campoPerc = $("d-perc");
  const preco = lerNumero(campoPreco), perc = lerNumero(campoPerc);
  const saida = form.parentElement.querySelector(".resultado");

  if (isNaN(preco) || preco <= 0) return mostrarErro(form, "Informe um preço original maior que zero.", [campoPreco]);
  if (isNaN(perc) || perc < 0 || perc > 100) return mostrarErro(form, "Informe um desconto entre 0 e 100.", [campoPerc]);
  mostrarErro(form, "");

  const r = calcularDesconto(preco, perc);
  saida.innerHTML =
    "<h3>Resultado</h3>" +
    linha("Preço original:", formatarMoeda(preco)) +
    linha(`Desconto (${perc}%):`, formatarMoeda(r.economia)) +
    linha("Valor economizado:", formatarMoeda(r.economia)) +
    linha("Preço final:", formatarMoeda(r.final), true);
});

// ===== b) Parcelas =====
function calcularParcela(total, quantidade) {
  return total / quantidade;
}

$("form-parcelas").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const campoTotal = $("p-total"), campoQtd = $("p-qtd");
  const total = lerNumero(campoTotal), qtd = lerNumero(campoQtd);
  const saida = form.parentElement.querySelector(".resultado");

  if (isNaN(total) || total <= 0) return mostrarErro(form, "Informe um valor total maior que zero.", [campoTotal]);
  if (isNaN(qtd) || !Number.isInteger(qtd) || qtd < 1) return mostrarErro(form, "A quantidade de parcelas deve ser um número inteiro maior ou igual a 1.", [campoQtd]);
  mostrarErro(form, "");

  saida.innerHTML =
    "<h3>Resultado</h3>" +
    linha("Valor total:", formatarMoeda(total)) +
    linha("Quantidade de parcelas:", qtd) +
    linha("Valor de cada parcela:", formatarMoeda(calcularParcela(total, qtd)), true);
});

// ===== c) Investimentos =====
function simularInvestimento(inicial, aporte, taxaPercentual, meses) {
  let saldo = inicial;
  for (let mes = 1; mes <= meses; mes++) {
    saldo = saldo * (1 + taxaPercentual / 100); // rendimento primeiro
    saldo += aporte;                            // aporte no fim do mês
  }
  const totalInvestido = inicial + aporte * meses;
  return { saldo, totalInvestido, rendimento: saldo - totalInvestido };
}

$("form-investimentos").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const cInicial = $("i-inicial"), cAporte = $("i-aporte"), cTaxa = $("i-taxa"), cMeses = $("i-meses");
  const inicial = lerNumero(cInicial), aporte = lerNumero(cAporte), taxa = lerNumero(cTaxa), meses = lerNumero(cMeses);
  const saida = form.parentElement.querySelector(".resultado");

  if (isNaN(inicial) || inicial < 0) return mostrarErro(form, "O investimento inicial não pode ser negativo.", [cInicial]);
  if (isNaN(aporte) || aporte < 0) return mostrarErro(form, "O aporte mensal não pode ser negativo.", [cAporte]);
  if (isNaN(taxa) || taxa < 0) return mostrarErro(form, "A taxa de rendimento não pode ser negativa.", [cTaxa]);
  if (isNaN(meses) || !Number.isInteger(meses) || meses < 1) return mostrarErro(form, "O período deve ser um número inteiro de meses (mínimo 1).", [cMeses]);
  if (inicial === 0 && aporte === 0) return mostrarErro(form, "Informe um investimento inicial ou um aporte mensal.", [cInicial, cAporte]);
  mostrarErro(form, "");

  const r = simularInvestimento(inicial, aporte, taxa, meses);
  saida.innerHTML =
    "<h3>Resultado da Simulação</h3>" +
    linha("Saldo final:", formatarMoeda(r.saldo), true) +
    linha("Total investido:", formatarMoeda(r.totalInvestido)) +
    linha("Rendimento obtido:", formatarMoeda(r.rendimento)) +
    `<ul class="detalhes">
       <li>Investimento inicial: ${formatarMoeda(inicial)}</li>
       <li>Aportes (${meses} meses): ${formatarMoeda(aporte * meses)}</li>
       <li>Taxa de rendimento: ${taxa.toLocaleString("pt-BR")}% ao mês</li>
     </ul>`;
});

// ===== d) Divisor de despesas (array de objetos) =====
const despesas = []; // cada item: { id, descricao, valor }
let proximoId = 1;

function totalDespesas(lista) {
  let total = 0;
  for (const d of lista) total += d.valor;
  return total;
}

function renderizarLista() {
  const ul = $("lista-despesas");
  ul.innerHTML = "";
  if (despesas.length === 0) {
    ul.innerHTML = '<li class="vazio">Nenhuma despesa adicionada.</li>';
  }
  despesas.forEach((d) => {
    const li = document.createElement("li");
    const nome = document.createElement("span");
    nome.textContent = `${d.descricao} — ${formatarMoeda(d.valor)}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Remover";
    btn.setAttribute("aria-label", `Remover ${d.descricao}`);
    btn.addEventListener("click", () => removerDespesa(d.id));
    li.append(nome, btn);
    ul.appendChild(li);
  });
}

function atualizarResultado() {
  const saida = $("res-despesas");
  const erro = $("erro-divisao");
  const campo = $("e-pessoas");
  const pessoas = lerNumero(campo);
  erro.textContent = "";
  campo.classList.remove("invalido");

  if (despesas.length === 0) {
    saida.innerHTML = '<p class="vazio">Adicione despesas para ver o resultado.</p>';
    return;
  }
  if (isNaN(pessoas) || !Number.isInteger(pessoas) || pessoas < 1) {
    erro.textContent = "A quantidade de pessoas deve ser um número inteiro maior que zero.";
    campo.classList.add("invalido");
    saida.innerHTML = '<p class="vazio">Informe a quantidade de pessoas.</p>';
    return;
  }
  const total = totalDespesas(despesas);
  saida.innerHTML =
    "<h3>Resultado</h3>" +
    linha("Total das despesas:", formatarMoeda(total)) +
    linha("Quantidade de pessoas:", pessoas) +
    linha("Valor por pessoa:", formatarMoeda(total / pessoas), true) +
    '<ul class="detalhes">' +
    despesas.map((d) => `<li>${d.descricao.replace(/</g, "&lt;")}: ${formatarMoeda(d.valor)}</li>`).join("") +
    "</ul>";
}

function adicionarDespesa(descricao, valor) {
  despesas.push({ id: proximoId++, descricao, valor });
  renderizarLista();
  atualizarResultado();
}

function removerDespesa(id) {
  const indice = despesas.findIndex((d) => d.id === id);
  if (indice !== -1) despesas.splice(indice, 1);
  renderizarLista();
  atualizarResultado();
}

$("form-despesa").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const cDesc = $("e-desc"), cValor = $("e-valor");
  const descricao = cDesc.value.trim(), valor = lerNumero(cValor);

  if (descricao === "") return mostrarErro(form, "Informe uma descrição para a despesa.", [cDesc]);
  if (isNaN(valor) || valor <= 0) return mostrarErro(form, "Informe um valor maior que zero.", [cValor]);
  mostrarErro(form, "");

  adicionarDespesa(descricao, valor);
  form.reset();
  cDesc.focus();
});

$("form-divisao").addEventListener("submit", (e) => e.preventDefault());
$("e-pessoas").addEventListener("input", atualizarResultado);

renderizarLista();
atualizarResultado();
