# GEO Tracker — Vercel + Supabase

Application de suivi GEO avec :
- **admin** : modification des donnees
- **visiteur** : lecture seule
- donnees partagees en ligne (Supabase)
- suivi multi-mois

## 1) Supabase

1. Creer un projet sur [supabase.com](https://supabase.com)
2. Ouvrir **SQL Editor**
3. Executer le fichier `supabase/schema.sql`
4. Recuperer dans **Project Settings > API** :
   - `Project URL` -> `SUPABASE_URL`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY` (secret, jamais cote client)

## 2) Variables d'environnement

Copier `.env.example` vers `.env.local` pour le dev local, et ajouter les memes variables dans **Vercel > Settings > Environment Variables** :

| Variable | Description |
|---|---|
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Cle service role |
| `SESSION_SECRET` | Chaine aleatoire longue (JWT) |
| `GEO_ADMIN_USER` / `GEO_ADMIN_PASS` | Compte admin |
| `GEO_VISITOR_USER` / `GEO_VISITOR_PASS` | Compte visiteur |

Comptes par defaut : `admin/admin` et `visiteur/visiteur`.

## 3) Dev local

```bash
npm install
cp .env.example .env.local
# Remplir .env.local
npm run dev
```

Ouvrir `http://localhost:3000`.

## 4) Deploy Vercel

1. Importer le repo GitHub dans [vercel.com](https://vercel.com)
2. Framework preset : **Other**
3. Ajouter toutes les variables d'environnement
4. Deploy

Routes :
- `/login` — connexion
- `/tracker` — tableau
- `/api/*` — API (login, session, donnees)

## Comportement des roles

- **admin** : peut modifier, ajouter/supprimer des mois, reinitialiser, exporter
- **visiteur** : consulte les memes donnees, sans modification

Les deux roles lisent/ecrivent (admin seulement en ecriture) la meme ligne `tracker_state` dans Supabase.

## Migration depuis l'ancienne version locale

Si tu avais des donnees dans `data/tracker-state.json` :
1. Connecte-toi en admin sur l'app deployee
2. Re-saisis les donnees, ou importe le JSON via Supabase Table Editor sur la colonne `state` de la ligne `id = shared`
