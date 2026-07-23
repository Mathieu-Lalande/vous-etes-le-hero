/*
 * VAL-CENDRE — page de lecture (story.html)
 * -----------------------------------------------------------------------
 * Récupère l'identifiant de l'histoire dans l'URL (via le fragment #...),
 * charge le JSON correspondant depuis stories/, puis lance le moteur de
 * lecture (voir engine.js) avec les éléments DOM de cette page.
 *
 * On utilise le fragment (#) plutôt qu'un paramètre (?id=...) car certains
 * serveurs locaux (ex. "npx serve") redirigent les URL en .html vers une
 * version sans extension et suppriment au passage les paramètres de
 * requête ; le fragment, lui, n'est jamais envoyé au serveur et survit
 * toujours à ce genre de redirection.
 */

function idHistoireDepuisUrl() {
  const fragment = window.location.hash.slice(1); // enlève le "#"
  return fragment ? decodeURIComponent(fragment) : null;
}

async function chargerHistoire(idHistoire) {
  const reponseManifeste = await fetch("stories/manifest.json");
  const fichiers = await reponseManifeste.json();

  for (const nomFichier of fichiers) {
    const reponse = await fetch(`stories/${nomFichier}`);
    const histoire = await reponse.json();
    if (histoire.id === idHistoire) return histoire;
  }

  return null;
}

async function initialiserLecture() {
  const idHistoire = idHistoireDepuisUrl();
  const conteneurErreur = document.getElementById("erreur-chargement");
  const feuillet = document.getElementById("feuillet");

  if (!idHistoire) {
    conteneurErreur.hidden = false;
    conteneurErreur.textContent = "Aucune histoire indiquée. Retournez à la bibliothèque.";
    feuillet.hidden = true;
    return;
  }

  let histoire;
  try {
    histoire = await chargerHistoire(idHistoire);
  } catch (erreur) {
    console.error(erreur);
    conteneurErreur.hidden = false;
    conteneurErreur.innerHTML =
      `Impossible de charger cette histoire. Si vous avez ouvert ce fichier ` +
      `directement dans le navigateur, lancez plutôt un petit serveur local ` +
      `(ex. "python -m http.server") puis ouvrez http://localhost:8000/.`;
    feuillet.hidden = true;
    return;
  }

  if (!histoire) {
    conteneurErreur.hidden = false;
    conteneurErreur.textContent = "Cette histoire est introuvable.";
    feuillet.hidden = true;
    return;
  }

  // Applique la variante de palette propre à cette histoire.
  document.body.setAttribute("data-palette", histoire.palette || "");
  document.title = `${histoire.titre} — Val-Cendre`;
  document.getElementById("titre-histoire").textContent = histoire.titre;

  const moteur = creerMoteur({
    idHistoire,
    histoire,
    elements: {
      stats: document.getElementById("stats"),
      inventaire: document.getElementById("inventaire"),
      texte: document.getElementById("texte-recit"),
      choix: document.getElementById("choix-liste"),
      zoneFin: document.getElementById("zone-fin"),
    },
  });

  moteur.initialiser();
  initialiserCodex(histoire, idHistoire);

  const zonePartage = document.getElementById("zone-partage");

  document.getElementById("bouton-recommencer").addEventListener("click", () => {
    const confirmation = window.confirm(
      "Recommencer effacera votre progression dans cette histoire uniquement. Continuer ?"
    );
    if (confirmation) {
      moteur.recommencer();
      zonePartage.hidden = true;
      zonePartage.innerHTML = "";
    }
  });
}

document.addEventListener("DOMContentLoaded", initialiserLecture);
