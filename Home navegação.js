(function () {
"use strict";

const CONFIG = {
    urls: {
        solicitacoes: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipoP%C3%A1gina.aspx",
        catalogo: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipo--P%C3%A1gina-Cat%C3%A1logo.aspx?source=https%3A%2F%2Fglobalvale.sharepoint.com%2Fsites%2FMateriaisFerroviriosVPEFC%2FSitePages%2FForms%2FByAuthor.aspx",
        monitoramento: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SitePages/Prot%C3%B3tipo---Monitoramento-de-Compras.aspx?source=https%3A%2F%2Fglobalvale.sharepoint.com%2Fsites%2FMateriaisFerroviriosVPEFC%2FSitePages%2FForms%2FByAuthor.aspx"
    },
    imagens: {
        solicitacoes: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/915e89d8bccd.jpeg",
        catalogo: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/801801598804301006.jpeg",
        monitoramento: "https://globalvale.sharepoint.com/sites/MateriaisFerroviriosVPEFC/SiteAssets/d575d5e8-a4c9-5750-8cec-90b745804cf5.jpeg"
    }
};

const $ = id => document.getElementById(id);

function aplicarImagem(imgId, midiaId, url) {
    const img = $(imgId);
    const midia = $(midiaId);
    if (!img || !midia) return;

    const limpa = String(url || "").trim();
    if (!limpa) {
        midia.classList.add("sem-imagem");
        img.removeAttribute("src");
        return;
    }

    img.addEventListener("load", () => {
        midia.classList.remove("sem-imagem");
    }, { once: true });

    img.addEventListener("error", () => {
        midia.classList.add("sem-imagem");
    }, { once: true });

    img.src = limpa;
}

function configurarCard(cardId, badgeId, url, nomeModulo) {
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
            if (aviso) {
                aviso.textContent = "A página de " + nomeModulo + " ainda não foi vinculada em CONFIG.urls.";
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
        if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        window.location.assign(destino);
    });
}

function iniciar() {
    if (!$("portalHomeVale")) return;

    aplicarImagem("imgSolicitacoes", "midiaSolicitacoes", CONFIG.imagens.solicitacoes);
    aplicarImagem("imgCatalogo", "midiaCatalogo", CONFIG.imagens.catalogo);
    aplicarImagem("imgMonitoramento", "midiaMonitoramento", CONFIG.imagens.monitoramento);

    configurarCard("cardSolicitacoes", null, CONFIG.urls.solicitacoes, "Solicitações");
    configurarCard("cardCatalogo", "badgeCatalogo", CONFIG.urls.catalogo, "Catálogo");
    configurarCard("cardMonitoramento", "badgeMonitoramento", CONFIG.urls.monitoramento, "Monitoramento de compras");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
} else {
    iniciar();
}
})();
