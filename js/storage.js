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
