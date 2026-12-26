(function () {
"use strict";

const CONFIG = {
    site: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC",
    catalogo: "849DD99A-3093-47B3-AC21-4B218EED62AA",
    destino: "444F587E-3463-4611-9065-2F5B8DDB0916",
    urlSolicitacao: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipoP%C3%A1gina.aspx",
    camposDestino: {
        codigo: "C_x00f3_digodoCat_x00e1_logo",
        descricao: "Pre_x00e7_o",
        quantidade: "Quantidade0",
        solicitante: "Solicitante"
    }
};

const $ = id => document.getElementById(id);

function formatarData(isoString) {
    if (!isoString) return "—";
    const data = new Date(isoString);
    if (isNaN(data.getTime())) return "—";
    return data.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

function obterSaudacao() {
    const hora = new Date().getHours();
    if (hora < 12) return "Bom dia";
    if (hora < 18) return "Boa tarde";
    return "Boa noite";
}

async function consultar(url) {
    const resposta = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        headers: { Accept: "application/json;odata=nometadata" }
    });
    if (!resposta.ok) throw new Error("HTTP " + resposta.status);
    return resposta.json();
}

async function carregarUsuarioAtual() {
    try {
        const dados = await consultar(CONFIG.site + "/_api/web/currentuser?$select=Title");
        const primeiroNome = (dados.Title || "").trim().split(/\s+/)[0];
        if (primeiroNome) {
            $("saudacaoHome").textContent = obterSaudacao() + ", " + primeiroNome;
        }
    } catch (e) {}
}

async function carregarIndicadores() {
    const seteDiasAtras = new Date();
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);
    const filtroData = "Created ge datetime'" + seteDiasAtras.toISOString() + "'";

    const [resDest, resCat, res7] = await Promise.allSettled([
        consultar(CONFIG.site + "/_api/web/lists(guid'" + CONFIG.destino + "')/ItemCount"),
        consultar(CONFIG.site + "/_api/web/lists(guid'" + CONFIG.catalogo + "')/ItemCount"),
        consultar(
            CONFIG.site + "/_api/web/lists(guid'" + CONFIG.destino + "')/items?$select=Id&$filter=" +
            encodeURIComponent(filtroData) + "&$top=500"
        )
    ]);

    if (resDest.status === "fulfilled") $("kpiTotalSolicitacoes").textContent = String(resDest.value.value ?? 0);
    if (resCat.status === "fulfilled") $("kpiTotalCatalogo").textContent = String(resCat.value.value ?? 0);
    if (res7.status === "fulfilled") $("kpiUltimos7Dias").textContent = String((res7.value.value || []).length);
}

function criarCelula(texto) {
    const td = document.createElement("td");
    td.textContent = texto;
    return td;
}

async function carregarRecentes() {
    const corpo = $("tabelaRecentes");
    const c = CONFIG.camposDestino;

    const params = new URLSearchParams({
        "$select": ["Id", "Title", "Created", c.codigo, c.descricao, c.quantidade, c.solicitante + "/Title"].join(","),
        "$expand": c.solicitante,
        "$orderby": "Created desc",
        "$top": "5"
    });

    try {
        const url = CONFIG.site + "/_api/web/lists(guid'" + CONFIG.destino + "')/items?" + params.toString();
        const dados = await consultar(url);
        const itens = dados.value || [];

        corpo.replaceChildren();

        if (!itens.length) {
            const tr = document.createElement("tr");
            const td = criarCelula("Nenhuma solicitação registrada ainda.");
            td.colSpan = 5;
            td.className = "estado-vazio";
            tr.appendChild(td);
            corpo.appendChild(tr);
            return;
        }

        itens.forEach(item => {
            const tr = document.createElement("tr");
            tr.appendChild(criarCelula(item[c.codigo] || item.Title || "—"));
            tr.appendChild(criarCelula(item[c.descricao] || "Sem descrição"));
            tr.appendChild(criarCelula(item[c.solicitante]?.Title || "Não informado"));

            const tdQtd = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = "badge-qtd";
            badge.textContent = item[c.quantidade] || "—";
            tdQtd.appendChild(badge);
            tr.appendChild(tdQtd);

            tr.appendChild(criarCelula(formatarData(item.Created)));
            corpo.appendChild(tr);
        });

        $("statusHome").textContent = "Dados atualizados do SharePoint.";
    } catch (erro) {
        corpo.replaceChildren();
        const tr = document.createElement("tr");
        const td = criarCelula("Não foi possível carregar os registros (" + erro.message + ").");
        td.colSpan = 5;
        td.className = "estado-vazio";
        tr.appendChild(td);
        corpo.appendChild(tr);
        $("statusHome").textContent = "Erro ao sincronizar com a lista.";
    }
}

function iniciar() {
    if (!$("homeApp")) return;
    $("ctaNovaSolicitacao").href = CONFIG.urlSolicitacao;
    $("dataAtualHome").textContent = new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    carregarUsuarioAtual();
    carregarIndicadores();
    carregarRecentes();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
} else {
    iniciar();
}
})();
