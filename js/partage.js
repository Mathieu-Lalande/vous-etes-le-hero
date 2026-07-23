/*
 * VAL-CENDRE — carte de résultat partageable (story.html)
 * -----------------------------------------------------------------------
 * Dès qu'une fin est atteinte (événement "valcendre:fin" émis par
 * engine.js), ce module dessine une image "carte de résultat" dans un
 * <canvas>, puis propose de la télécharger, de la partager (Web Share
 * API si le navigateur le permet) ou d'en copier le texte. Aucune
 * dépendance externe : uniquement l'API Canvas 2D du navigateur.
 */

const LARGEUR_CARTE = 1080;
const HAUTEUR_CARTE = 1350;

/** Convertit une couleur hexadécimale ("#rrggbb") en chaîne rgba(...). */
function hexVersRgba(hex, alpha) {
  const nettoye = hex.replace("#", "").trim();
  const complet = nettoye.length === 3
    ? nettoye.split("").map((c) => c + c).join("")
    : nettoye;
  const entier = parseInt(complet, 16);
  const r = (entier >> 16) & 255;
  const g = (entier >> 8) & 255;
  const b = entier & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Lit les couleurs de la palette actuellement appliquée (voir palettes.css). */
function lireCouleursPalette() {
  const style = getComputedStyle(document.body);
  const lire = (nom, repli) => (style.getPropertyValue(nom).trim() || repli);
  return {
    cuir: lire("--cuir", "#1b1611"),
    parchemin: lire("--parchemin", "#e6d8b8"),
    parchemineFoncee: lire("--parchemin-fonce", "#d8c69e"),
    or: lire("--or", "#b8924f"),
    orClair: lire("--or-clair", "#d4b06f"),
    cramoisi: lire("--cramoisi", "#7a2230"),
  };
}

/** Découpe un texte en lignes qui tiennent dans "largeurMax", et le dessine centré. */
function dessinerTexteEnveloppe(ctx, texte, xCentre, yDepart, largeurMax, interligne) {
  const mots = texte.split(" ");
  const lignes = [];
  let ligne = "";

  mots.forEach((mot) => {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ligne && ctx.measureText(essai).width > largeurMax) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = essai;
    }
  });
  if (ligne) lignes.push(ligne);

  lignes.forEach((texteLigne, index) => {
    ctx.fillText(texteLigne, xCentre, yDepart + index * interligne);
  });

  return yDepart + lignes.length * interligne;
}

/** S'assure que les polices nécessaires sont chargées avant de dessiner. */
async function attendrePolices() {
  try {
    await Promise.all([
      document.fonts.load('700 60px "Cinzel Decorative"'),
      document.fonts.load('600 28px "Cinzel"'),
      document.fonts.load('italic 32px "EB Garamond"'),
    ]);
  } catch (erreur) {
    // Pas grave : le canevas utilisera une police de secours (serif).
    console.warn("Polices non chargées pour la carte de partage :", erreur);
  }
}

/** Dessine la carte de résultat et renvoie le <canvas> obtenu. */
async function dessinerCarteResultat(detail) {
  await attendrePolices();

  const { histoire, noeud, etat } = detail;
  const fin = noeud.fin;
  const couleurs = lireCouleursPalette();

  const canvas = document.createElement("canvas");
  canvas.width = LARGEUR_CARTE;
  canvas.height = HAUTEUR_CARTE;
  const ctx = canvas.getContext("2d");

  // --- Fond : cuir sombre avec un halo doré, comme l'ambiance du site ---
  ctx.fillStyle = couleurs.cuir;
  ctx.fillRect(0, 0, LARGEUR_CARTE, HAUTEUR_CARTE);

  const halo = ctx.createRadialGradient(
    LARGEUR_CARTE / 2, HAUTEUR_CARTE * 0.38, 60,
    LARGEUR_CARTE / 2, HAUTEUR_CARTE * 0.38, HAUTEUR_CARTE * 0.85
  );
  halo.addColorStop(0, hexVersRgba(couleurs.or, 0.16));
  halo.addColorStop(1, hexVersRgba(couleurs.cuir, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, LARGEUR_CARTE, HAUTEUR_CARTE);

  // --- Cadre orné ---
  ctx.strokeStyle = hexVersRgba(couleurs.or, 0.8);
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, LARGEUR_CARTE - 84, HAUTEUR_CARTE - 84);
  ctx.strokeStyle = hexVersRgba(couleurs.orClair, 0.4);
  ctx.lineWidth = 1;
  ctx.strokeRect(58, 58, LARGEUR_CARTE - 116, HAUTEUR_CARTE - 116);

  ctx.font = '46px "Cinzel Decorative", serif';
  ctx.fillStyle = hexVersRgba(couleurs.or, 0.7);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  [[80, 80], [LARGEUR_CARTE - 80, 80], [80, HAUTEUR_CARTE - 80], [LARGEUR_CARTE - 80, HAUTEUR_CARTE - 80]]
    .forEach(([x, y]) => ctx.fillText("⚜", x, y));

  // --- En-tête : nom du site et titre de l'histoire ---
  ctx.textAlign = "center";
  ctx.fillStyle = couleurs.or;
  ctx.font = '600 26px "Cinzel", serif';
  ctx.fillText("V A L - C E N D R E", LARGEUR_CARTE / 2, 150);

  ctx.fillStyle = couleurs.parchemineFoncee;
  ctx.font = 'italic 34px "EB Garamond", serif';
  let curseurY = dessinerTexteEnveloppe(ctx, histoire.titre, LARGEUR_CARTE / 2, 210, 760, 42);

  // --- Sceau de cire ---
  const centreSceauX = LARGEUR_CARTE / 2;
  const centreSceauY = 480;
  const rayonSceau = 140;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  const degradeSceau = ctx.createRadialGradient(
    centreSceauX - rayonSceau * 0.3, centreSceauY - rayonSceau * 0.35, 0,
    centreSceauX, centreSceauY, rayonSceau
  );
  degradeSceau.addColorStop(0, "#9c2f40");
  degradeSceau.addColorStop(0.6, couleurs.cramoisi);
  degradeSceau.addColorStop(1, "#4d151e");
  ctx.fillStyle = degradeSceau;
  ctx.beginPath();
  ctx.arc(centreSceauX, centreSceauY, rayonSceau, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = couleurs.orClair;
  ctx.font = '64px "Cinzel Decorative", serif';
  ctx.fillText(fin.symbole || "❧", centreSceauX, centreSceauY + 6);

  // --- Type et titre de la fin ---
  curseurY = Math.max(curseurY, 660);
  ctx.fillStyle = couleurs.cramoisi;
  ctx.font = '600 28px "Cinzel", serif';
  ctx.fillText((fin.type || "").toUpperCase(), LARGEUR_CARTE / 2, curseurY);

  ctx.fillStyle = couleurs.orClair;
  ctx.font = '700 64px "Cinzel Decorative", serif';
  curseurY = dessinerTexteEnveloppe(ctx, fin.titre, LARGEUR_CARTE / 2, curseurY + 70, 820, 74);

  // --- Statistiques du héros ---
  curseurY += 40;
  const stats = histoire.stats || [];
  const texteStats = stats
    .map((definition) => `${definition.icone || ""} ${definition.nom} ${etat.stats[definition.id] || 0}`)
    .join("      ");
  ctx.fillStyle = couleurs.or;
  ctx.font = '600 32px "Cinzel", serif';
  ctx.fillText(texteStats, LARGEUR_CARTE / 2, curseurY);

  // --- Pied de carte ---
  ctx.fillStyle = hexVersRgba(couleurs.parchemineFoncee, 0.85);
  ctx.font = 'italic 30px "EB Garamond", serif';
  ctx.fillText("Un récit où vous êtes le héros", LARGEUR_CARTE / 2, HAUTEUR_CARTE - 140);

  ctx.fillStyle = couleurs.or;
  ctx.font = '600 24px "Cinzel", serif';
  ctx.fillText("#ValCendre", LARGEUR_CARTE / 2, HAUTEUR_CARTE - 95);

  return canvas;
}

/** Déclenche le téléchargement du canevas sous forme d'image PNG. */
function telechargerImageCarte(canvas, nomFichier) {
  const lien = document.createElement("a");
  lien.href = canvas.toDataURL("image/png");
  lien.download = nomFichier;
  lien.click();
}

/** Tente un partage natif (Web Share API), avec repli sur le téléchargement. */
async function partagerCarteResultat(canvas, texte, nomFichier) {
  if (navigator.share) {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const fichier = new File([blob], nomFichier, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
        await navigator.share({ files: [fichier], title: "Val-Cendre", text: texte });
        return;
      }
      await navigator.share({ title: "Val-Cendre", text: texte });
      return;
    } catch (erreur) {
      if (erreur.name === "AbortError") return; // le joueur a annulé, rien à faire
      console.warn("Partage natif impossible, téléchargement en secours.", erreur);
    }
  }
  telechargerImageCarte(canvas, nomFichier);
}

/** Construit le texte d'accompagnement pour le partage / la copie. */
function construireTexteCaption(detail) {
  const { histoire, noeud } = detail;
  return `J'ai terminé « ${histoire.titre} » sur Val-Cendre avec la fin : ` +
    `« ${noeud.fin.titre} » (${noeud.fin.type}). Quelle sera votre fin ? #ValCendre`;
}

/** Construit et affiche la section de partage dans #zone-partage. */
async function afficherCartePartage(detail) {
  const zone = document.getElementById("zone-partage");
  if (!zone) return;

  zone.hidden = false;
  zone.innerHTML = `<p class="message-chargement">Préparation de votre carte de résultat…</p>`;

  const canvas = await dessinerCarteResultat(detail);
  const nomFichier = `val-cendre-${detail.idHistoire}-${detail.idNoeud}.png`;
  const texte = construireTexteCaption(detail);

  zone.innerHTML = "";

  const titre = document.createElement("h3");
  titre.textContent = "Votre carte de résultat";
  zone.appendChild(titre);

  const image = document.createElement("img");
  image.className = "apercu-carte";
  image.alt = `Carte de résultat : ${detail.noeud.fin.titre}`;
  image.src = canvas.toDataURL("image/png");
  zone.appendChild(image);

  const actions = document.createElement("div");
  actions.className = "actions-partage";

  const boutonTelecharger = document.createElement("button");
  boutonTelecharger.className = "bouton";
  boutonTelecharger.type = "button";
  boutonTelecharger.textContent = "Télécharger l'image";
  boutonTelecharger.addEventListener("click", () => telechargerImageCarte(canvas, nomFichier));
  actions.appendChild(boutonTelecharger);

  if (navigator.share) {
    const boutonPartager = document.createElement("button");
    boutonPartager.className = "bouton";
    boutonPartager.type = "button";
    boutonPartager.textContent = "Partager";
    boutonPartager.addEventListener("click", () => partagerCarteResultat(canvas, texte, nomFichier));
    actions.appendChild(boutonPartager);
  }

  const boutonCopier = document.createElement("button");
  boutonCopier.className = "bouton discret";
  boutonCopier.type = "button";
  boutonCopier.textContent = "Copier le texte";
  boutonCopier.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(texte);
      boutonCopier.textContent = "Copié !";
      setTimeout(() => { boutonCopier.textContent = "Copier le texte"; }, 1500);
    } catch (erreur) {
      console.warn("Copie dans le presse-papiers impossible :", erreur);
    }
  });
  actions.appendChild(boutonCopier);

  zone.appendChild(actions);
}

document.addEventListener("valcendre:fin", (evenement) => {
  afficherCartePartage(evenement.detail).catch((erreur) => {
    console.error("Impossible de préparer la carte de partage :", erreur);
  });
});
