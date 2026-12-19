# CAPEO : règles pour Claude

Lis aussi `README.md` (architecture, fonctions, variables d'environnement). Réponds en français, de façon concise, sans emoji.

## Ce que c'est
Place de marché d'actifs, toutes catégories (immobilier d'abord), en ligne sur capeo.org. Mise en relation pure : le cœur du produit est la Business Room, entre membres vérifiés.

## Ligne rouge (à vérifier sur chaque texte et chaque fonction)
- Aucun argent lié à un actif ne transite par CAPEO. Aucune commission, aucune collecte, aucun conseil.
- Vocabulaire : « acquisition », « acquéreur », « actif ». Jamais « investissement », « investisseur », ni « actifs rares » pour décrire CAPEO.
- Interdits : barre de progression financière, total ou indice des intentions d'apport, simulation de rendement, de plus-value ou de fiscalité.
- Tout chiffre financier d'une annonce porte la mention « fourni par le vendeur, non vérifié par CAPEO ».
- Stripe reste désactivé en production tant que le modèle économique n'est pas tranché par les associés.
- Les pièces d'identité sont supprimées avant l'enregistrement de la décision. Ne jamais affaiblir ce mécanisme.

## Code
- Un CSS Module par composant ; JSX dans `X.jsx`, logique dans `x.logic.js`. Couleurs et espacements : `src/styles/variables.css` uniquement.
- 4 fonctions au maximum dans `src/app/api/` (3 utilisées).
- Le globe Three.js de l'accueil est validé : ne pas le modifier sans demande explicite.
- Toute évolution de la base passe par un fichier dans `supabase/migrations/`, avec RLS.
- Aucune clé secrète dans le code, dans une PR ou dans une conversation. Le dépôt peut être public : rien de privé dans les fichiers.

## Accès
- Supabase : projet `capeo`, référence `nuqbhaufouezojhhcdwh`. Vérifie cette référence avant chaque écriture ; n'utilise aucun autre projet.
- L'offre gratuite se met en pause après environ 7 jours sans activité : réactive le projet avant de travailler.
- Vercel : l'état d'un déploiement se lit dans le statut du commit GitHub. Si un connecteur Vercel montre d'autres sites, ce n'est pas le compte de CAPEO.
- `main` est la production : chaque fusion met le site à jour.

## Méthode
1. Branche `claude/<sujet>` depuis `main`, une PR par sujet, commits signés devcapeo.
2. `npm ci && npm run build` doit passer ; contrôle visuel en 390x844 et 1280x800.
3. Fusion dans `main`, suppression de données, changement de rôle et envoi d'e-mails : seulement avec l'accord de Laurent.
4. Accès manquant : le dire dans le premier message, sans contourner ni inventer.
