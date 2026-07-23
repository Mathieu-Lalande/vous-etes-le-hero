/*
 * VAL-CENDRE — page bibliothèque (index.html)
 * -----------------------------------------------------------------------
 * Charge la liste des histoires disponibles (stories/manifest.json), puis
 * le JSON de chacune, pour afficher une "couverture de livre" par histoire
 * avec son statut de progression (non commencé / en cours / terminé).
 *
 * Pour ajouter une nouvelle histoire au site : déposer son fichier JSON
 * dans stories/ et ajouter son nom dans stories/manifest.json. Rien
 * d'autre à modifier ici.
 */

const LIBELLES_STATUT = {
  "non-commence": "À découvrir",
  "en-cours": "En cours",
  "termine": "Terminé",
};

async function chargerHistoires() {
  const reponseManifeste = await fetch("stories/manifest.json");
  const fichiers = await reponseManifeste.json();

  const histoires = await Promise.all(
    fichiers.map(async (nomFichier) => {
      const reponse = await fetch(`stories/${nomFichier}`);
      return reponse.json();
    })
  );

  return histoires;
}

/** Nombre total de fins que compte une histoire (nœuds avec un champ "fin"). */
function nombreFinsHistoire(histoire) {
  return Object.values(histoire.noeuds).filter((noeud) => noeud.fin).length;
}

function creerCarteLivre(histoire) {
  const statut = statutHistoire(histoire.id);
  const totalFins = nombreFinsHistoire(histoire);
  const finsTrouvees = finsDecouvertes(histoire.id).length;

  const lien = document.createElement("a");
  lien.className = "livre";
  // On utilise un fragment (#) plutôt qu'un paramètre (?id=...) : certains
  // serveurs locaux (ex. "npx serve") redirigent les URL en .html et
  // suppriment au passage les paramètres de requête, mais préservent
  // toujours le fragment.
  lien.href = `story.html#${encodeURIComponent(histoire.id)}`;
  lien.setAttribute("data-palette", histoire.palette || "");

  lien.innerHTML = `
    <span class="fermoir"></span>
    <span class="titre-livre">${histoire.titre}</span>
    <span class="accroche">${histoire.accroche}</span>
    <span class="ligne-carte">
      <span class="statut ${statut}">${LIBELLES_STATUT[statut]}</span>
      ${finsTrouvees > 0 ? `<span class="badge-fins">🕮 ${finsTrouvees}/${totalFins} fins</span>` : ""}
    </span>
  `;

  return lien;
}

async function initialiserBibliotheque() {
  const conteneur = document.getElementById("bibliotheque");

  try {
    const histoires = await chargerHistoires();
    conteneur.innerHTML = "";
    histoires.forEach((histoire) => {
      conteneur.appendChild(creerCarteLivre(histoire));
    });
  } catch (erreur) {
    console.error(erreur);
    conteneur.innerHTML =
      `<p class="message-erreur">Impossible de charger la bibliothèque. ` +
      `Si vous avez ouvert ce fichier directement dans le navigateur, ` +
      `lancez plutôt un petit serveur local (ex. "python -m http.server") ` +
      `puis ouvrez http://localhost:8000/.</p>`;
  }
}

document.addEventListener("DOMContentLoaded", initialiserBibliotheque);
