/*
 * VAL-CENDRE — codex des fins (story.html)
 * -----------------------------------------------------------------------
 * Affiche, à la demande, la liste des fins d'une histoire : titre et
 * symbole pour celles déjà découvertes, "???" pour les autres. Ce module
 * ne modifie jamais l'état du jeu : il ne fait que lire l'historique des
 * fins déjà atteintes (voir storage.js).
 */

/** Renvoie la liste des nœuds de fin d'une histoire, dans l'ordre du JSON. */
function listeFinsHistoire(histoire) {
  return Object.keys(histoire.noeuds)
    .filter((id) => histoire.noeuds[id].fin)
    .map((id) => ({ id, fin: histoire.noeuds[id].fin }));
}

/** Construit le contenu (liste + compteur) du codex à un instant donné. */
function construireCodex(histoire, idHistoire) {
  const fins = listeFinsHistoire(histoire);
  const decouvertes = new Set(finsDecouvertes(idHistoire));

  const liste = document.createElement("ul");
  liste.className = "codex-liste";

  fins.forEach(({ id, fin }) => {
    const trouvee = decouvertes.has(id);
    const item = document.createElement("li");
    item.className = "codex-item" + (trouvee ? "" : " codex-item--verrouille");

    const symbole = document.createElement("span");
    symbole.className = "codex-symbole";
    symbole.textContent = trouvee ? (fin.symbole || "❧") : "?";

    const texte = document.createElement("span");
    texte.className = "codex-texte";
    if (trouvee) {
      texte.innerHTML = `<strong>${fin.titre}</strong><br><em>${fin.type}</em>`;
    } else {
      texte.classList.add("codex-texte--mystere");
      texte.textContent = "Fin non découverte";
    }

    item.appendChild(symbole);
    item.appendChild(texte);
    liste.appendChild(item);
  });

  return { liste, total: fins.length, trouvees: decouvertes.size };
}

/**
 * Met en place le bouton et la fenêtre modale du codex pour la page de
 * lecture courante. À appeler une fois, après le chargement de l'histoire.
 */
function initialiserCodex(histoire, idHistoire) {
  const bouton = document.getElementById("bouton-codex");
  const fenetre = document.getElementById("codex-fenetre");
  const contenu = document.getElementById("codex-contenu");
  const fermer = document.getElementById("codex-fermer");

  function rafraichir() {
    const { liste, total, trouvees } = construireCodex(histoire, idHistoire);
    contenu.innerHTML = "";
    contenu.appendChild(liste);
    bouton.textContent = `Codex des fins (${trouvees}/${total})`;
  }

  bouton.addEventListener("click", () => {
    rafraichir();
    fenetre.hidden = false;
  });

  fermer.addEventListener("click", () => {
    fenetre.hidden = true;
  });

  // Cliquer sur le fond assombri (en dehors du parchemin) ferme la fenêtre.
  fenetre.addEventListener("click", (evenement) => {
    if (evenement.target === fenetre) fenetre.hidden = true;
  });

  document.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Escape" && !fenetre.hidden) fenetre.hidden = true;
  });

  // Une nouvelle fin vient d'être atteinte : le compteur doit suivre.
  document.addEventListener("valcendre:fin", rafraichir);

  rafraichir();
}
