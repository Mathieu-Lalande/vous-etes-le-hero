/*
 * VAL-CENDRE — page de lecture (story.html)
 * -----------------------------------------------------------------------
 * Récupère l'identifiant de l'histoire dans l'URL (?id=...), charge le
 * JSON correspondant depuis stories/, puis lance le moteur de lecture
 * (voir engine.js) avec les éléments DOM de cette page.
 */

function idHistoireDepuisUrl() {
  const parametres = new URLSearchParams(window.location.search);
  return parametres.get("id");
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

  document.getElementById("bouton-recommencer").addEventListener("click", () => {
    const confirmation = window.confirm(
      "Recommencer effacera votre progression dans cette histoire uniquement. Continuer ?"
    );
    if (confirmation) moteur.recommencer();
  });
}

document.addEventListener("DOMContentLoaded", initialiserLecture);
