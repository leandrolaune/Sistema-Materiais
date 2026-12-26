(function () {
"use strict";

const CONFIG = {
    site: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC",

    catalogo: "849DD99A-3093-47B3-AC21-4B218EED62AA",
    destino: "444F587E-3463-4611-9065-2F5B8DDB0916",

    campos: {
        codigo: "Title",
        descricao: "Descri_x00e7__x00e3_o",
        aprovisionador: "Aprovisionador"
    },

    camposDestino: {
        titulo: "Title",
        solicitanteId: "SolicitanteId",
        itemLookupId: "",
        areaCusto: "Area_x0020_de_x0020_Custo",
        // Alinhado ao Field=Pre%5Fx00e7%5Fo da tela de edição exibida
        descricao: "Pre_x00e7_o",
        codigoMaterial: "C_x00f3_digodoCat_x00e1_logo",
        aprovisionadorId: "AprovisionadorId",
        quantidade: "Quantidade0"
    }
};

const $ = id => document.getElementById(id);

let produtoSelecionado = null;
let usuarioSelecionado = null;

let timerProduto = null;
let timerUsuario = null;

let versaoProduto = 0;
let versaoUsuario = 0;

function normalizar(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function mensagem(texto, erro = false) {
    const el = $("mensagem");
    el.textContent = texto;

    if (!texto) {
        el.className = "mensagem";
        return;
    }

    el.className = erro ? "mensagem erro" : "mensagem sucesso";
}

function escaparOData(valor) {
    return String(valor).replace(/'/g, "''");
}

async function consultar(url) {
    const resposta = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        headers: {
            Accept: "application/json;odata=nometadata"
        }
    });

    if (!resposta.ok) {
        let detalhe = "";
        try {
            const corpo = await resposta.json();
            detalhe = corpo.error?.message?.value ||
                      corpo.error?.message || "";
        } catch (e) {}

        throw new Error(
            "HTTP " + resposta.status +
            (detalhe ? ": " + detalhe : "")
        );
    }

    return resposta.json();
}

async function obterFormDigest() {
    const resposta = await fetch(CONFIG.site + "/_api/contextinfo", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            Accept: "application/json;odata=nometadata"
        }
    });

    if (!resposta.ok) {
        throw new Error("Não foi possível obter o token de segurança (RequestDigest).");
    }

    const dados = await resposta.json();
    return dados.FormDigestValue;
}

async function obterListItemEntityTypeFullName(listGuid) {
    const url = CONFIG.site +
        "/_api/web/lists(guid'" + listGuid + "')?$select=ListItemEntityTypeFullName";

    const dados = await consultar(url);
    return dados.ListItemEntityTypeFullName;
}

function fecharLista(id) {
    $(id).style.display = "none";
}

function criarOpcao(titulo, subtitulo, callback) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "sugestao";

    const nome = document.createElement("strong");
    nome.textContent = titulo;

    const detalhe = document.createElement("small");
    detalhe.textContent = subtitulo;

    botao.append(nome, detalhe);
    botao.addEventListener("click", callback);

    return botao;
}

function mostrarOpcoes(id, opcoes) {
    const lista = $(id);
    lista.replaceChildren();

    if (!opcoes.length) {
        fecharLista(id);
        return;
    }

    opcoes.forEach(opcao => lista.appendChild(opcao));
    lista.style.display = "block";
}

async function consultarProdutos(termo) {
    const c = CONFIG.campos;

    const base = CONFIG.site +
        "/_api/web/lists(guid'" +
        CONFIG.catalogo + "')/items";

    const filtro =
        "startswith(" + c.descricao +
        ",'" + escaparOData(termo) + "')";

    const params = new URLSearchParams({
        "$select": [
            "Id",
            c.codigo,
            c.descricao,
            c.aprovisionador + "Id",
            c.aprovisionador + "/Id",
            c.aprovisionador + "/Title"
        ].join(","),
        "$expand": c.aprovisionador,
        "$filter": filtro,
        "$top": "20"
    });

    const dados = await consultar(base + "?" + params.toString());
    return dados.value || [];
}

async function pesquisarProduto() {
    const termo = $("produto").value.trim();
    const versao = ++versaoProduto;

    if (!termo) {
        fecharLista("listaProdutos");
        $("statusProduto").textContent = "Digite o nome do material.";
        return;
    }

    $("statusProduto").textContent = "Pesquisando no catálogo...";

    try {
        const resultados = await consultarProdutos(termo);
        if (versao !== versaoProduto) return;

        const opcoes = resultados.map(produto => {
            const c = CONFIG.campos;
            return criarOpcao(
                produto[c.descricao] || "Sem descrição",
                "Código: " + (produto[c.codigo] || "Não informado"),
                () => selecionarProduto(produto)
            );
        });

        mostrarOpcoes("listaProdutos", opcoes);

        $("statusProduto").textContent = resultados.length
            ? resultados.length + " material(is) encontrado(s)."
            : "Nenhum material encontrado. Tente o início da descrição.";

    } catch (erro) {
        if (versao !== versaoProduto) return;

        fecharLista("listaProdutos");
        $("statusProduto").textContent = "Erro na pesquisa: " + erro.message;
        mensagem("Não foi possível consultar o catálogo: " + erro.message, true);
    }
}

function selecionarProduto(produto) {
    const c = CONFIG.campos;
    const pessoa = produto[c.aprovisionador];

    produtoSelecionado = {
        id: produto.Id,
        codigo: produto[c.codigo] || "",
        descricao: produto[c.descricao] || "",
        aprovisionadorId:
            produto[c.aprovisionador + "Id"] ||
            pessoa?.Id || null,
        aprovisionadorNome:
            pessoa?.Title || "Não informado"
    };

    $("produto").value = produtoSelecionado.descricao;
    $("infoCodigo").textContent = produtoSelecionado.codigo || "Não informado";
    $("infoDescricao").textContent = produtoSelecionado.descricao;
    $("infoAprovisionador").textContent = produtoSelecionado.aprovisionadorNome;

    $("painelMaterial").style.display = "block";
    fecharLista("listaProdutos");

    $("statusProduto").textContent = "Material selecionado com sucesso.";
    mensagem("");
}

async function consultarUsuarios(termo) {
    const termoNorm = normalizar(termo);
    let lista = [];

    try {
        const filtro =
            "substringof('" + escaparOData(termo) +
            "',Title) or substringof('" +
            escaparOData(termo) + "',Email)";
        const paramsFiltro = new URLSearchParams({
            "$select": "Id,Title,Email,LoginName",
            "$filter": filtro,
            "$top": "30"
        });
        const dadosFiltro = await consultar(
            CONFIG.site + "/_api/web/siteusers?" + paramsFiltro.toString()
        );
        lista = dadosFiltro.value || [];
    } catch (e) {}

    if (!lista.length) {
        const paramsBase = new URLSearchParams({
            "$select": "Id,Title,Email,LoginName",
            "$top": "250"
        });
        const dadosTodos = await consultar(
            CONFIG.site + "/_api/web/siteusers?" + paramsBase.toString()
        );
        lista = dadosTodos.value || [];
    }

    return lista
        .filter(usuario => {
            if (!usuario.Title && !usuario.Email) return false;
            const matchNome = normalizar(usuario.Title).includes(termoNorm);
            const matchEmail = normalizar(usuario.Email).includes(termoNorm);
            const matchLogin = normalizar(usuario.LoginName).includes(termoNorm);
            return matchNome || matchEmail || matchLogin;
        })
        .slice(0, 20);
}

async function pesquisarUsuario() {
    const termo = $("solicitante").value.trim();
    const versao = ++versaoUsuario;

    if (!termo) {
        fecharLista("listaUsuarios");
        $("statusUsuario").textContent = "Digite o nome ou e-mail do solicitante.";
        return;
    }

    $("statusUsuario").textContent = "Pesquisando usuários...";

    try {
        const usuarios = await consultarUsuarios(termo);
        if (versao !== versaoUsuario) return;

        const opcoes = usuarios.map(usuario =>
            criarOpcao(
                usuario.Title || usuario.Email,
                usuario.Email || usuario.LoginName || "Sem e-mail cadastrado",
                () => selecionarUsuario(usuario)
            )
        );

        mostrarOpcoes("listaUsuarios", opcoes);

        $("statusUsuario").textContent = usuarios.length
            ? usuarios.length + " usuário(s) encontrado(s)."
            : "Nenhum usuário encontrado por nome ou e-mail neste site.";

    } catch (erro) {
        if (versao !== versaoUsuario) return;

        fecharLista("listaUsuarios");
        $("statusUsuario").textContent = "Erro na pesquisa: " + erro.message;
    }
}

function selecionarUsuario(usuario) {
    const emailExtraido =
        usuario.Email ||
        (usuario.LoginName && usuario.LoginName.includes("@")
            ? usuario.LoginName.split("|").pop()
            : "");

    usuarioSelecionado = {
        id: usuario.Id,
        nome: usuario.Title || emailExtraido,
        email: emailExtraido
    };

    $("solicitante").value = usuarioSelecionado.nome;
    fecharLista("listaUsuarios");

    $("statusUsuario").textContent = usuarioSelecionado.email
        ? usuarioSelecionado.email + " salvo para envio."
        : usuarioSelecionado.nome + " selecionado (sem e-mail no perfil).";

    mensagem("");
}

async function enviarPayload(url, digest, payload) {
    const resposta = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Accept": "application/json;odata=verbose",
            "Content-Type": "application/json;odata=verbose",
            "X-RequestDigest": digest
        },
        body: JSON.stringify(payload)
    });

    if (!resposta.ok) {
        let detalhe = "";
        try {
            const corpo = await resposta.json();
            detalhe = corpo.error?.message?.value || corpo.error?.message || "";
        } catch (err) {}

        throw new Error(
            "HTTP " + resposta.status + (detalhe ? ": " + detalhe : "")
        );
    }
}

async function enviarSolicitacao(e) {
    e.preventDefault();

    const areaCusto = $("areaCusto").value.trim();
    const quantidadeTexto = $("quantidade").value;
    const quantidade = Number(quantidadeTexto);

    if (!usuarioSelecionado) {
        mensagem("Pesquise e selecione um solicitante válido.", true);
        $("solicitante").focus();
        return;
    }

    if (!produtoSelecionado) {
        mensagem("Pesquise e selecione um material do catálogo.", true);
        $("produto").focus();
        return;
    }

    if (!quantidadeTexto || !Number.isSafeInteger(quantidade) || quantidade <= 0) {
        mensagem("Informe uma quantidade inteira maior que zero.", true);
        $("quantidade").focus();
        return;
    }

    const btnSalvar = $("btnSalvar");
    btnSalvar.disabled = true;
    btnSalvar.textContent = "Enviando...";
    mensagem("");

    try {
        const [digest, entityType] = await Promise.all([
            obterFormDigest(),
            obterListItemEntityTypeFullName(CONFIG.destino)
        ]);

        const d = CONFIG.camposDestino;
        const payload = {
            "__metadata": { "type": entityType },
            [d.quantidade]: String(quantidade)
        };

        if (d.titulo && produtoSelecionado.codigo) {
            payload[d.titulo] = String(produtoSelecionado.codigo);
        }

        if (d.codigoMaterial && produtoSelecionado.codigo) {
            payload[d.codigoMaterial] = String(produtoSelecionado.codigo);
        }

        if (d.descricao && produtoSelecionado.descricao) {
            payload[d.descricao] = String(produtoSelecionado.descricao);
        }

        if (d.itemLookupId && produtoSelecionado.id) {
            payload[d.itemLookupId] = Number(produtoSelecionado.id);
        }

        if (d.aprovisionadorId && produtoSelecionado.aprovisionadorId) {
            payload[d.aprovisionadorId] = Number(produtoSelecionado.aprovisionadorId);
        }

        if (d.solicitanteId && usuarioSelecionado.id) {
            payload[d.solicitanteId] = Number(usuarioSelecionado.id);
        }

        if (d.areaCusto && areaCusto) {
            payload[d.areaCusto] = String(areaCusto);
        }

        const url = CONFIG.site +
            "/_api/web/lists(guid'" + CONFIG.destino + "')/items";

        try {
            await enviarPayload(url, digest, payload);
            limparFormulario();
            mensagem("Solicitação registrada com sucesso no SharePoint!");
        } catch (erroEnvio) {
            if (d.descricao && Object.prototype.hasOwnProperty.call(payload, d.descricao)) {
                const payloadSemDescricao = { ...payload };
                delete payloadSemDescricao[d.descricao];
                await enviarPayload(url, digest, payloadSemDescricao);
                limparFormulario();
                mensagem(
                    "Solicitação registrada, mas o campo '" + d.descricao +
                    "' foi omitido por incompatibilidade de tipo/nome."
                );
            } else {
                throw erroEnvio;
            }
        }

    } catch (erro) {
        mensagem("Erro ao enviar solicitação: " + erro.message, true);
    } finally {
        btnSalvar.disabled = false;
        btnSalvar.textContent = "Enviar solicitação";
    }
}

function limparFormulario() {
    produtoSelecionado = null;
    usuarioSelecionado = null;

    clearTimeout(timerProduto);
    clearTimeout(timerUsuario);
    versaoProduto++;
    versaoUsuario++;

    $("formCompras").reset();
    $("painelMaterial").style.display = "none";

    fecharLista("listaProdutos");
    fecharLista("listaUsuarios");

    $("statusProduto").textContent = "Pesquise e selecione um item do catálogo.";
    $("statusUsuario").textContent = "Pesquise por nome ou e-mail do usuário.";
}

function iniciar() {
    if (!$("formCompras")) {
        console.error("Formulário de compras não encontrado.");
        return;
    }

    $("produto").addEventListener("input", () => {
        produtoSelecionado = null;
        $("painelMaterial").style.display = "none";

        clearTimeout(timerProduto);
        versaoProduto++;
        timerProduto = setTimeout(pesquisarProduto, 350);
    });

    $("solicitante").addEventListener("input", () => {
        usuarioSelecionado = null;

        clearTimeout(timerUsuario);
        versaoUsuario++;
        timerUsuario = setTimeout(pesquisarUsuario, 350);
    });

    $("btnPesquisarProduto").addEventListener("click", pesquisarProduto);
    $("btnPesquisarUsuario").addEventListener("click", pesquisarUsuario);

    $("btnLimpar").addEventListener("click", () => {
        limparFormulario();
        mensagem("");
    });

    $("formCompras").addEventListener("submit", enviarSolicitacao);

    document.addEventListener("click", e => {
        if (!e.target.closest("#campoProduto")) {
            fecharLista("listaProdutos");
        }
        if (!e.target.closest("#campoUsuario")) {
            fecharLista("listaUsuarios");
        }
    });

    $("statusSistema").textContent = "Sistema pronto para envio.";
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
} else {
    iniciar();
}

})();
