(function () {
"use strict";

const CONFIG = {
    urls: {
        solicitacoes: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipoP%C3%A1gina.aspx",
        monitoramento: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipo---Monitoramento-de-Compras.aspx?source=https%3A%2F%2Fglobalvale.sharepoint.com%2Fsites%2FMateriaisFerroviriosVPEFC%2FSitePages%2FForms%2FByAuthor.aspx",
        catalogo: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipo--P%C3%A1gina-Cat%C3%A1logo.aspx?source=https%3A%2F%2Fglobalvale.sharepoint.com%2Fsites%2FMateriaisFerroviriosVPEFC%2FSitePages%2FForms%2FByAuthor.aspx",
        // Preencha quando as páginas/links estiverem prontos:
        powerBI: "",
        tutorial: "",
        basesExcel: ""
    },
    imagens: {
        banner: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/banner-sistema-efc-v2.jpeg?v=1",
        solicitacoes: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/915e89d8bccd.jpeg?v=1",
        monitoramento: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/d575d5e8-a4c9-5750-8cec-90b745804cf5.jpeg?v=1",
        catalogo: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/801801598804301006.jpeg?v=1",
        gestaoEstoque: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/dashboards-cma-vale.jpeg?v=1"
    }
};

const $ = id => document.getElementById(id);

function sincronizarImagem(imgId, url) {
    const img = $(imgId);
    if (!img) return;
    const limpa = String(url || "").trim();
    if (!limpa) return;
    if (img.getAttribute("src") !== limpa) {
        img.src = limpa;
    }
}

function configurarCard(cardId, badgeId, url, nomeModulo, estadoArraste) {
    const card = $(cardId);
    const badge = $(badgeId);
    const aviso = $("avisoNavegacao");
    const destino = String(url || "").trim();

    if (!card) return;

    if (!destino) {
        card.href = "#";
        card.setAttribute("aria-disabled", "true");
        card.addEventListener("click", evento => {
            evento.preventDefault();
            if (estadoArraste && estadoArraste.moveu) return;
            if (aviso) {
                aviso.textContent = "O link de " + nomeModulo + " ainda não foi vinculado em CONFIG.urls.";
            }
        });
        return;
    }

    card.href = destino;
    card.removeAttribute("aria-disabled");
    if (badge) {
        badge.textContent = "Ativo";
        badge.classList.remove("pendente");
    }

    card.addEventListener("click", evento => {
        if (estadoArraste && estadoArraste.moveu) {
            evento.preventDefault();
            return;
        }
        if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        window.location.assign(destino);
    });
}

function configurarCarrossel() {
    const trilho = $("gradeModulos");
    const btnEsq = $("btnScrollEsq");
    const btnDir = $("btnScrollDir");
    const estadoArraste = { ativo: false, inicioX: 0, scrollInicial: 0, moveu: false };

    if (!trilho) return estadoArraste;

    const atualizarBotoes = () => {
        if (!btnEsq || !btnDir) return;
        const maxScroll = Math.max(0, trilho.scrollWidth - trilho.clientWidth - 2);
        btnEsq.disabled = trilho.scrollLeft <= 2;
        btnDir.disabled = trilho.scrollLeft >= maxScroll;
    };

    const passoScroll = () => {
        const card = trilho.querySelector(".modulo-card");
        return card ? card.getBoundingClientRect().width + 22 : 360;
    };

    if (btnEsq) {
        btnEsq.addEventListener("click", () => {
            trilho.scrollBy({ left: -passoScroll(), behavior: "smooth" });
        });
    }

    if (btnDir) {
        btnDir.addEventListener("click", () => {
            trilho.scrollBy({ left: passoScroll(), behavior: "smooth" });
        });
    }

    trilho.addEventListener("mousedown", evento => {
        estadoArraste.ativo = true;
        estadoArraste.moveu = false;
        estadoArraste.inicioX = evento.pageX - trilho.offsetLeft;
        estadoArraste.scrollInicial = trilho.scrollLeft;
    });

    window.addEventListener("mouseup", () => {
        estadoArraste.ativo = false;
        setTimeout(() => { estadoArraste.moveu = false; }, 0);
    });

    trilho.addEventListener("mousemove", evento => {
        if (!estadoArraste.ativo) return;
        const x = evento.pageX - trilho.offsetLeft;
        const delta = x - estadoArraste.inicioX;
        if (Math.abs(delta) > 6) {
            estadoArraste.moveu = true;
            evento.preventDefault();
            trilho.scrollLeft = estadoArraste.scrollInicial - delta;
        }
    });

    trilho.addEventListener("scroll", atualizarBotoes, { passive: true });
    window.addEventListener("resize", atualizarBotoes);
    atualizarBotoes();

    return estadoArraste;
}

function iniciar() {
    if (!$("portalHomeVale")) return;

    sincronizarImagem("bannerTopo", CONFIG.imagens.banner);
    sincronizarImagem("imgSolicitacoes", CONFIG.imagens.solicitacoes);
    sincronizarImagem("imgMonitoramento", CONFIG.imagens.monitoramento);
    sincronizarImagem("imgCatalogo", CONFIG.imagens.catalogo);
    sincronizarImagem("imgGestaoEstoque", CONFIG.imagens.gestaoEstoque);

    const estadoArraste = configurarCarrossel();

    configurarCard("cardSolicitacoes", null, CONFIG.urls.solicitacoes, "Solicitações", estadoArraste);
    configurarCard("cardMonitoramento", "badgeMonitoramento", CONFIG.urls.monitoramento, "Monitoramento de compras", estadoArraste);
    configurarCard("cardCatalogo", "badgeCatalogo", CONFIG.urls.catalogo, "Catálogo", estadoArraste);
    // cardGestaoEstoque permanece estático (apenas visualização)

    configurarCard("cardPowerBI", "badgePowerBI", CONFIG.urls.powerBI, "Dashboards Power BI", null);
    configurarCard("cardTutorial", "badgeTutorial", CONFIG.urls.tutorial, "PROs e Tutorial do sistema", null);
    configurarCard("cardBasesExcel", "badgeBasesExcel", CONFIG.urls.basesExcel, "Bases Excel", null);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
} else {
    iniciar();
}
})();
