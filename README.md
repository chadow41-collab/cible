# CIBLE — Arcade 3D

Un jeu d'adresse en 3D dans lequel on lance des projectiles lumineux sur des cibles mobiles. Le jeu est en français, jouable à la souris ou au tactile et fonctionne directement dans un navigateur moderne.

## Jouer

- Ouvre **https://chadow41-collab.github.io/cible/** une fois GitHub Pages activé.
- Ou lance un petit serveur local depuis le dossier du projet :

```bash
python -m http.server 8000
```

Puis ouvre http://localhost:8000.

> Il faut servir les fichiers en HTTP (et non ouvrir `index.html` directement), car Three.js est chargé comme module ES depuis un CDN.

## Commandes

| Action | Commande |
| --- | --- |
| Viser et tirer | Clic sur une cible |
| Tir au centre de l'écran | Bouton **TIRER** ou barre d'espace |
| Recharger | Bouton **RECHARGER** ou touche R |
| Pause / reprise | Échap ou bouton pause |
| Activer / couper le son | Bouton en bas du panneau |

## Difficultés

- **Débutant** : grandes cibles, déplacement lent, chargeur généreux.
- **Confirmé** : cibles plus petites et plus rapides.
- **Expert** : cibles réduites, déplacement plus vif et moins de munitions.

Chaque difficulté propose cinq niveaux. La cible devient progressivement plus petite et plus rapide. Le centre jaune rapporte 100 points.

## Technologie

- Three.js pour le rendu 3D temps réel.
- JavaScript natif, HTML et CSS ; aucune compilation nécessaire.
- Les cibles, leur support, le lanceur virtuel, les projectiles et les effets d'impact sont construits en géométrie 3D directement dans `src/main.js`.
- `assets/target.svg` et `assets/target.png` sont les visuels de référence du stand.

Une conversion du visuel PNG avec le service to3D a été lancée/validée côté image ; l'API de génération a ensuite renvoyé une erreur serveur. Le jeu n'en dépend pas : son modèle 3D procédural est intégré et jouable sans fichier 3D externe.

## Publication GitHub Pages

Le workflow `.github/workflows/pages.yml` publie automatiquement le site à chaque push sur `main`.

**Première activation (à faire une seule fois dans GitHub) :**
1. Ouvre l'onglet **Settings** du dépôt.
2. Va dans **Pages → Build and deployment**.
3. Choisis **GitHub Actions** comme source.
4. Ouvre l'onglet **Actions**, sélectionne **Deploy CIBLE to GitHub Pages**, puis clique sur **Run workflow** pour lancer la première publication.

Une fois cette activation faite, les prochains changements poussés sur `main` seront publiés automatiquement à l'adresse **https://chadow41-collab.github.io/cible/**.

## Licence

Le code de ce projet est fourni pour être modifié et réutilisé.