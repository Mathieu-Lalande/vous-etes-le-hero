/*
 * VAL-CENDRE — gestion de la sauvegarde (localStorage)
 * -----------------------------------------------------------------------
 * Chaque histoire a sa propre clé de sauvegarde, complètement indépendante
 * des autres. Ce module ne connaît rien du contenu des histoires : il se
 * contente de lire/écrire un petit objet JSON par histoire.
 *
 * Forme d'une sauvegarde :
 * {
 *   noeudActuel: "id_du_noeud",
 *   stats: { courage: 2, honneur: 1 },
 *   objets: ["Bénédiction de l'ermite"],
 *   termine: false,
 *   finId: null,           // renseigné une fois l'histoire terminée
 *   derniereMaj: 1737590000000
 * }
 */

const PREFIXE_CLE = "valcendre::";

function cleSauvegarde(idHistoire) {
  return PREFIXE_CLE + idHistoire;
}

/** Renvoie la sauvegarde de l'histoire, ou null si elle n'existe pas. */
function chargerSauvegarde(idHistoire) {
  try {
    const brut = window.localStorage.getItem(cleSauvegarde(idHistoire));
    return brut ? JSON.parse(brut) : null;
  } catch (erreur) {
    console.warn("Sauvegarde illisible pour", idHistoire, erreur);
    return null;
  }
}

/** Écrase la sauvegarde de l'histoire avec les données fournies. */
function ecrireSauvegarde(idHistoire, donnees) {
  const aEnregistrer = Object.assign({}, donnees, { derniereMaj: Date.now() });
  window.localStorage.setItem(cleSauvegarde(idHistoire), JSON.stringify(aEnregistrer));
}

/** Supprime la sauvegarde d'une seule histoire (recommencer). */
function effacerSauvegarde(idHistoire) {
  window.localStorage.removeItem(cleSauvegarde(idHistoire));
}

/** Donne un statut simple pour l'affichage sur la page bibliothèque. */
function statutHistoire(idHistoire) {
  const sauvegarde = chargerSauvegarde(idHistoire);
  if (!sauvegarde) return "non-commence";
  return sauvegarde.termine ? "termine" : "en-cours";
}

/*
 * -------------------------------------------------------------------------
 * Historique des fins découvertes
 * -------------------------------------------------------------------------
 * Contrairement à la sauvegarde de progression, cet historique n'est
 * JAMAIS effacé par "recommencer" : il garde la trace, pour toujours, de
 * toutes les fins qu'un joueur a un jour atteintes dans une histoire.
 * C'est ce qui permet d'afficher un codex ("3 fins sur 5 découvertes").
 */

const PREFIXE_FINS = "valcendre::fins::";

/** Liste des identifiants de fins déjà découvertes pour une histoire. */
function finsDecouvertes(idHistoire) {
  try {
    const brut = window.localStorage.getItem(PREFIXE_FINS + idHistoire);
    return brut ? JSON.parse(brut) : [];
  } catch (erreur) {
    console.warn("Historique des fins illisible pour", idHistoire, erreur);
    return [];
  }
}

/** Ajoute une fin à l'historique si elle n'y est pas déjà. */
function enregistrerFinDecouverte(idHistoire, finId) {
  const fins = new Set(finsDecouvertes(idHistoire));
  fins.add(finId);
  window.localStorage.setItem(PREFIXE_FINS + idHistoire, JSON.stringify(Array.from(fins)));
}
