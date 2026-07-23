/*
 * VAL-CENDRE — moteur de lecture (réutilisable pour toutes les histoires)
 * -----------------------------------------------------------------------
 * Ce fichier ne contient AUCUN texte d'histoire. Il sait seulement :
 *   - afficher le nœud courant (texte, lettrine, stats, inventaire),
 *   - proposer les choix disponibles (en tenant compte des conditions),
 *   - appliquer les effets d'un choix (stats, objets),
 *   - détecter les fins et afficher l'écran de fin (sceau de cire),
 *   - sauvegarder automatiquement la progression après chaque choix.
 *
 * Le contenu d'une histoire (texte, choix, stats de départ...) vient d'un
 * fichier JSON (voir stories/*.json). C'est ce qu'on appelle "idHistoire"
 * et "histoire" ci-dessous.
 *
 * -------------------------------------------------------------------------
 * FORME ATTENDUE D'UN FICHIER JSON D'HISTOIRE (voir stories/*.json) :
 *
 * {
 *   "id": "mon-histoire",
 *   "titre": "...",
 *   "accroche": "phrase courte pour la page d'accueil",
 *   "palette": "braise-ancienne",      // voir css/palettes.css
 *   "noeudDepart": "debut",
 *   "stats": [
 *     { "id": "courage", "nom": "Courage", "icone": "⚔" }
 *   ],
 *   "valeursInitiales": { "courage": 0 },
 *   "noeuds": {
 *     "debut": {
 *       "texte": "Un ou plusieurs paragraphes...",
 *       "choix": [
 *         {
 *           "texte": "Ce que le joueur peut faire",
 *           "vers": "id_du_noeud_suivant",
 *           "effets": { "courage": 1 },        // optionnel
 *           "objetObtenu": "Nom de l'objet",    // optionnel
 *           "condition": {                       // optionnel
 *             "objetRequis": "Nom de l'objet",
 *             "statMin": { "courage": 3 }
 *           }
 *         }
 *       ],
 *       // OU, pour un nœud dont l'issue dépend des statistiques plutôt
 *       // que d'un choix explicite du joueur :
 *       "resolutionAuto": {
 *         "stat": "courage",
 *         "seuil": 4,
 *         "siReussite": "id_noeud_victoire",
 *         "siEchec": "id_noeud_defaite"
 *       }
 *     },
 *     "fin_victoire": {
 *       "texte": "...",
 *       "fin": { "type": "victoire", "titre": "Titre de la fin" }
 *     }
 *   }
 * }
 * ========================================================================= */

/**
 * Crée un moteur de lecture pour une histoire donnée.
 * @param {Object} options
 * @param {string} options.idHistoire - identifiant unique (nom du fichier sans extension)
 * @param {Object} options.histoire - contenu JSON déjà chargé de l'histoire
 * @param {Object} options.elements - références aux éléments DOM à remplir
 * @param {HTMLElement} options.elements.stats
 * @param {HTMLElement} options.elements.inventaire
 * @param {HTMLElement} options.elements.texte
 * @param {HTMLElement} options.elements.choix
 * @param {HTMLElement} options.elements.zoneFin
 */
function creerMoteur(options) {
  const { idHistoire, histoire, elements } = options;

  // État courant de la partie (rechargé depuis la sauvegarde si possible)
  let etat = null;

  /** Construit un état de départ tout neuf. */
  function nouvelEtat() {
    return {
      noeudActuel: histoire.noeudDepart,
      stats: Object.assign({}, histoire.valeursInitiales),
      objets: [],
      termine: false,
      finId: null,
    };
  }

  /** Charge la sauvegarde existante, ou démarre une nouvelle partie. */
  function initialiser() {
    const sauvegarde = chargerSauvegarde(idHistoire);
    etat = sauvegarde || nouvelEtat();
    afficherNoeudCourant();

    // Si le joueur revient sur une histoire déjà terminée, on redonne
    // aussitôt accès à sa carte de résultat (sans quoi elle ne réapparaît
    // qu'en rejouant jusqu'à la fin).
    if (etat.termine && etat.finId) {
      emettreEvenementFin(etat.finId);
    }
  }

  /** Efface la sauvegarde et recommence l'histoire depuis le début. */
  function recommencer() {
    effacerSauvegarde(idHistoire);
    etat = nouvelEtat();
    afficherNoeudCourant();
  }

  /** Sauvegarde l'état courant dans le localStorage. */
  function sauvegarder() {
    ecrireSauvegarde(idHistoire, etat);
  }

  /** Un choix est-il affichable dans l'état actuel ? */
  function conditionRemplie(condition) {
    if (!condition) return true;

    if (condition.objetRequis && !etat.objets.includes(condition.objetRequis)) {
      return false;
    }

    if (condition.statMin) {
      for (const cle of Object.keys(condition.statMin)) {
        if ((etat.stats[cle] || 0) < condition.statMin[cle]) return false;
      }
    }

    return true;
  }

  /** Applique les effets d'un choix (stats + objet obtenu) à l'état. */
  function appliquerEffets(choix) {
    if (choix.effets) {
      for (const cle of Object.keys(choix.effets)) {
        etat.stats[cle] = (etat.stats[cle] || 0) + choix.effets[cle];
      }
    }
    if (choix.objetObtenu && !etat.objets.includes(choix.objetObtenu)) {
      etat.objets.push(choix.objetObtenu);
    }
  }

  /** Le joueur sélectionne un choix : on avance dans l'histoire. */
  function choisir(choix) {
    appliquerEffets(choix);
    allerAuNoeud(choix.vers);
  }

  /** Change le nœud courant, résout les éventuelles branches automatiques. */
  function allerAuNoeud(idNoeud) {
    const noeud = histoire.noeuds[idNoeud];
    if (!noeud) {
      console.error("Nœud introuvable :", idNoeud);
      return;
    }

    // Un nœud "resolutionAuto" ne se lit pas : il redirige aussitôt vers
    // l'une de deux suites, selon la valeur d'une statistique.
    if (noeud.resolutionAuto) {
      const { stat, seuil, siReussite, siEchec } = noeud.resolutionAuto;
      const valeur = etat.stats[stat] || 0;
      allerAuNoeud(valeur >= seuil ? siReussite : siEchec);
      return;
    }

    etat.noeudActuel = idNoeud;

    if (noeud.fin) {
      etat.termine = true;
      etat.finId = idNoeud;
      enregistrerFinDecouverte(idHistoire, idNoeud);
    }

    sauvegarder();
    afficherNoeudCourant();

    if (noeud.fin) {
      emettreEvenementFin(idNoeud);
    }
  }

  /**
   * Émet un événement générique quand une fin est affichée, pour que
   * d'autres scripts (ex. la carte de partage) réagissent sans que ce
   * moteur ait à les connaître.
   */
  function emettreEvenementFin(idNoeud) {
    document.dispatchEvent(new CustomEvent("valcendre:fin", {
      detail: {
        idHistoire,
        histoire,
        idNoeud,
        noeud: histoire.noeuds[idNoeud],
        etat: JSON.parse(JSON.stringify(etat)),
      },
    }));
  }

  /** Transforme le premier caractère du texte en lettrine (drop cap). */
  function construireParagraphesAvecLettrine(texte) {
    const paragraphes = texte.split("\n").filter((p) => p.trim() !== "");
    const conteneur = document.createElement("div");

    paragraphes.forEach((paragraphe, index) => {
      const p = document.createElement("p");
      if (index === 0 && paragraphe.length > 0) {
        const lettrine = document.createElement("span");
        lettrine.className = "lettrine";
        lettrine.textContent = paragraphe.charAt(0);
        p.appendChild(lettrine);
        p.appendChild(document.createTextNode(paragraphe.slice(1)));
      } else {
        p.textContent = paragraphe;
      }
      conteneur.appendChild(p);
    });

    return conteneur;
  }

  /** Affiche la barre de statistiques (courage, honneur, etc.). */
  function afficherStats() {
    elements.stats.innerHTML = "";
    (histoire.stats || []).forEach((definition) => {
      const valeur = etat.stats[definition.id] || 0;
      const span = document.createElement("span");
      span.className = "stat";
      span.innerHTML =
        `<span>${definition.icone || ""} ${definition.nom}</span>` +
        `<span class="valeur-stat">${valeur}</span>`;
      elements.stats.appendChild(span);
    });
  }

  /** Affiche les objets obtenus au cours de l'histoire. */
  function afficherInventaire() {
    elements.inventaire.innerHTML = "";
    etat.objets.forEach((nomObjet) => {
      const puce = document.createElement("span");
      puce.className = "objet-inventaire";
      puce.textContent = nomObjet;
      elements.inventaire.appendChild(puce);
    });
  }

  /** Affiche l'écran de fin (sceau de cire animé + titre + texte). */
  function afficherFin(noeud) {
    elements.choix.innerHTML = "";
    elements.zoneFin.innerHTML = "";
    elements.zoneFin.hidden = false;

    const enveloppe = document.createElement("div");
    enveloppe.className = "ecran-fin";

    const sceau = document.createElement("div");
    sceau.className = "sceau-cire";
    sceau.textContent = noeud.fin.symbole || "❧";

    const type = document.createElement("p");
    type.className = "type-fin";
    type.textContent = noeud.fin.type;

    const titre = document.createElement("h2");
    titre.className = "titre-fin";
    titre.textContent = noeud.fin.titre;

    enveloppe.appendChild(sceau);
    enveloppe.appendChild(type);
    enveloppe.appendChild(titre);
    elements.zoneFin.appendChild(enveloppe);
  }

  /**
   * Affiche les boutons de choix du nœud courant. Un choix dont la
   * condition n'est pas remplie reste visible mais désactivé, avec un
   * indice, plutôt que de disparaître : le joueur voit ainsi qu'une voie
   * existe sans savoir encore comment l'emprunter.
   */
  function afficherChoix(noeud) {
    elements.choix.innerHTML = "";

    (noeud.choix || []).forEach((choix) => {
      const disponible = conditionRemplie(choix.condition);

      const bouton = document.createElement("button");
      bouton.className = "choix-bouton";
      bouton.type = "button";
      bouton.textContent = choix.texte;

      if (disponible) {
        bouton.addEventListener("click", () => choisir(choix));
      } else {
        bouton.disabled = true;
        const indice = document.createElement("span");
        indice.className = "choix-indice";
        indice.textContent = "Il vous manque quelque chose pour choisir cette voie…";
        bouton.appendChild(indice);
      }

      elements.choix.appendChild(bouton);
    });
  }

  /** Rendu complet du nœud courant (texte + stats + choix ou fin). */
  function afficherNoeudCourant() {
    const noeud = histoire.noeuds[etat.noeudActuel];
    if (!noeud) {
      elements.texte.innerHTML = `<p class="message-erreur">Ce passage du récit est introuvable.</p>`;
      return;
    }

    elements.zoneFin.hidden = true;
    elements.zoneFin.innerHTML = "";

    afficherStats();
    afficherInventaire();

    elements.texte.innerHTML = "";
    elements.texte.appendChild(construireParagraphesAvecLettrine(noeud.texte));

    if (noeud.fin) {
      afficherFin(noeud);
    } else {
      afficherChoix(noeud);
    }

    // Replace le lecteur en haut du feuillet à chaque nouveau passage.
    elements.texte.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return {
    initialiser,
    recommencer,
    get etat() {
      return etat;
    },
  };
}
