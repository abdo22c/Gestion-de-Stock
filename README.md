# Gestion de Stock

Application universitaire en français. React affiche les pages, Express traite les requêtes et Node.js accède au fichier SQLite avec le module intégré `node:sqlite`.

## Installation et lancement

Installer Node.js 24 avec npm. Ouvrir PowerShell dans le dossier du projet. Pour la copie installée sous Windows, exécuter les commandes suivantes.

```powershell
cd C:\Users\Ghost\Videos\SM
npm.cmd ci
npm.cmd start
```

Depuis une archive extraite, ouvrir le dossier contenant `package.json` et exécuter les deux commandes npm. Sur macOS ou Linux, utiliser `npm` à la place de `npm.cmd`.

Ouvrir [Gestion de Stock](http://127.0.0.1:3000). La commande de démarrage compile React avec Vite puis lance Express. Pour arrêter le serveur dans le terminal, utiliser Ctrl+C. Après une modification du code, relancer `npm.cmd start`. L’installation des dépendances est nécessaire uniquement au premier lancement ou après une modification des dépendances.

## Comptes de démonstration

| Rôle | Identifiant | Mot de passe initial | Code de récupération initial |
| --- | --- | --- | --- |
| Administrateur | admin | Admin123! | Demo-Admin-2026 |
| Employé | lucas | Stock123! | Demo-Lucas-2026 |

Les deux rôles ont accès au catalogue, aux catégories, aux fournisseurs, aux mouvements et aux alertes. Seul l’administrateur peut créer, modifier et supprimer les comptes employés. Le serveur vérifie aussi cette autorisation.

Pour réinitialiser un mot de passe, choisir **Mot de passe oublié ?** sur la page de connexion. Saisir l’identifiant, le code et un nouveau mot de passe de huit caractères minimum. Conserver le nouveau code affiché une seule fois. L’ancien code devient inutilisable. L’administrateur reçoit aussi un code à transmettre à l’employé lors de la création du compte ou du remplacement de son mot de passe. Le projet fonctionne sans service de messagerie.

## Démonstration du stock

1. Dans **Produits**, ajouter un produit avec un stock initial de 5 et un seuil de 5. Choisir une catégorie et, si nécessaire, un fournisseur.
2. Dans **Alertes de stock**, retrouver le produit. Une alerte apparaît quand le stock est inférieur ou égal au seuil.
3. Cliquer sur les deux flèches de la ligne pour enregistrer une entrée de 8 unités. Le stock passe à 13 et l’alerte disparaît.
4. Dans **Mouvements**, essayer une sortie de 14 unités. Le serveur refuse cette sortie. Une sortie de 13 unités ramène le stock à zéro et réactive l’alerte.
5. Rechercher la référence dans l’historique. Le stock initial positif compte comme une entrée. L’historique conserve le nom, la référence et l’auteur au moment de l’opération.

La modification d’une fiche produit laisse les quantités intactes. Une catégorie ou un fournisseur encore lié à un produit ne peut pas être supprimé. Les alertes sont visibles dans l’application et actualisées après enregistrement ainsi que toutes les 30 secondes. Le graphique cumule les quantités entrées et sorties chaque jour.

## Organisation et données

- `index.html` charge `src/main.jsx`. Les composants React utilisent `src/style.css` et les appels HTTP de `src/shared.jsx`.
- `server.js` regroupe les routes de l’API, la validation et les sessions. Les transactions garantissent que le mouvement et la nouvelle quantité sont enregistrés ensemble.
- `database.js` crée `stock.sqlite` au premier lancement avec 16 produits, 4 catégories, 3 fournisseurs, 14 mouvements et 2 comptes. Les quantités de départ des produits de démonstration incluent un stock antérieur à la semaine affichée.
- Les données restent sur disque après arrêt. Pour les sauvegarder, arrêter le serveur et copier `stock.sqlite`. Les sessions restent en mémoire et une nouvelle connexion est nécessaire après redémarrage.
- Cette configuration est destinée à une démonstration locale sur 127.0.0.1. Les accès initiaux sont publics dans ce document. Les mots de passe et codes sont hachés avec scrypt et un sel individuel.

## Correspondance des User Stories

Les commentaires GST dans le code indiquent les activités techniques. Les chemins sont relatifs à la racine du projet.

| Sprint | Jira | Fonction | Fichiers principaux |
| --- | --- | --- | --- |
| 1 | GST-2 | Se connecter et ouvrir son espace | src/forms.jsx, src/main.jsx, src/shared.jsx, server.js, database.js |
| 1 | GST-3 | Ajouter un produit | src/forms.jsx, server.js, database.js |
| 1 | GST-4 | Modifier un produit | src/main.jsx, src/forms.jsx, server.js |
| 1 | GST-5 | Supprimer un produit | src/main.jsx, src/forms.jsx, server.js |
| 1 | GST-6 | Consulter les produits | src/main.jsx, server.js |
| 1 | GST-7 | Rechercher un produit | src/main.jsx |
| 1 | GST-14 | Gérer les catégories | src/main.jsx, src/forms.jsx, server.js, database.js |
| 1 | GST-16 | Gérer les comptes employés | src/main.jsx, src/forms.jsx, server.js, database.js |
| 2 | GST-8 | Enregistrer une entrée | src/forms.jsx, server.js, database.js |
| 2 | GST-9 | Enregistrer une sortie | src/forms.jsx, server.js, database.js |
| 2 | GST-10 | Consulter les mouvements | src/main.jsx, server.js, database.js |
| 2 | GST-11 | Gérer les fournisseurs | src/main.jsx, src/forms.jsx, server.js, database.js |
| 2 | GST-12 | Recevoir les alertes de stock faible | src/main.jsx, src/forms.jsx |
| 2 | GST-13 | Consulter le tableau de bord | src/main.jsx, src/Chart.jsx, server.js |
| 2 | GST-15 | Réinitialiser le mot de passe | src/forms.jsx, server.js, database.js |

## Tests

Installer Google Chrome, puis lancer `npm.cmd test`. Sur un poste équipé uniquement de Microsoft Edge, exécuter d’abord `$env:BROWSER_CHANNEL="msedge"` dans PowerShell.

Playwright compile le projet et démarre un serveur de test sur le port 3198 avec SQLite en mémoire. La base habituelle reste intacte. Les sept scénarios de `tests/stock.spec.js` couvrent les quinze stories. La configuration se trouve dans `playwright.config.js`. Les captures d’écran sont dans `test-results` après exécution.

Pour GST-2, le composant Login affiche le formulaire, la route de connexion vérifie l’identifiant et le mot de passe, puis crée une session. React affiche le refus ou charge le tableau de bord. Le premier scénario vérifie le refus, la réussite, le rechargement de page et la déconnexion. Le dernier vérifie une connexion avec le compte employé.

