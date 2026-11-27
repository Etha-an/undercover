# Undercover 🎩

Jeu Undercover entre amis, sur **un seul téléphone** qu'on se passe. Web app installable, fonctionne hors ligne, toutes les données restent sur le téléphone.

## Mettre l'app en ligne (GitHub Pages, gratuit)

1. Sur [github.com/new](https://github.com/new), crée un dépôt **public** nommé par exemple `undercover` (sans README).
2. Dans ce dossier, depuis PowerShell :
   ```powershell
   git remote add origin https://github.com/<ton-pseudo>/undercover.git
   git branch -M main
   git push -u origin main
   ```
   *(Sans git : sur la page du dépôt, « uploading an existing file », puis glisse tout le contenu du dossier.)*
3. Sur GitHub : **Settings → Pages → Branch : `main` / `(root)` → Save**. Après une minute, l'adresse `https://<ton-pseudo>.github.io/undercover/` s'affiche.

## Installer sur l'iPhone

1. Ouvre l'adresse dans **Safari**.
2. Bouton **Partager** → **Sur l'écran d'accueil**.
3. Lance l'app depuis l'icône : elle s'ouvre en plein écran et marche hors ligne.

## Publier une mise à jour

1. Modifie les fichiers.
2. Dans `sw.js`, incrémente `VERSION` (ex. `'v1'` → `'v2'`), sinon les téléphones gardent l'ancienne version en cache.
3. Pousse sur GitHub (`git add -A`, `git commit -m "..."`, `git push`). Sur l'iPhone, ferme puis rouvre l'app (deux fois si besoin).

## Ajouter des mots

- **Dans l'app** : écran « Mes mots ». Ces mots restent sur le téléphone. ⚠️ Ils sont perdus si tu supprimes l'app de l'écran d'accueil ou les données de Safari.
- **Pour tout le monde, définitivement** : ajoute des lignes `Mot A / Mot B` dans `js/words.js`, puis publie une mise à jour.

## Tester sur le PC

```powershell
python -m http.server 8765
```
Puis ouvre http://localhost:8765.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `css/style.css` | page et style |
| `js/app.js` | écrans et interactions |
| `js/game.js` | règles du jeu (rôles, ordre, victoire, vérification du mot de Mr. White) |
| `js/words.js` | les ~500 paires de mots fournies |
| `js/storage.js`, `js/sound.js` | sauvegarde locale, sons |
| `sw.js`, `manifest.webmanifest`, `icons/` | installation et hors ligne |
| `tools/make-icons.ps1` | régénère les icônes |

> Note : Safari sur iPhone ne permet pas la vibration, seuls les sons fonctionnent (désactivables avec 🔊).
