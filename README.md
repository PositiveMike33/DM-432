# DM-432 — Streaming audio 432 Hz PWA

Lecteur musical **Progressive Web App (PWA)** dédié à la *Colección Instrumental 432 Hz — Daniel Marroquin*, conçu pour le streaming MP3 fluide sur mobile (y compris iOS Safari via gestion `NetworkOnly` des requêtes `Range`) avec synchronisation optionnelle **Supabase Storage** et mode local hors-ligne.

## Fonctionnalités

- **Lecteur audio 432 Hz** : lecture en continu, gestion des favoris, minuteur de sommeil (*Sleep Timer*) et installation PWA autonome.
- **Backend Supabase optionnel** : synchronisation des pistes MP3 et authentification de l'espace d'administration via `@supabase/supabase-js`, avec repli automatique en stockage local navigateur si Supabase n'est pas configuré.
- **PWA & Service Worker (Workbox)** : pré-cache des assets applicatifs via `vite-plugin-pwa`, mise à jour automatique et exclusion explicite des flux `.mp3` / requêtes `Range` / appels `supabase.co`.

## Pile technique

- **Runtime & Package Manager** : Bun
- **Frontend** : React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide React
- **PWA** : `vite-plugin-pwa` (Workbox)
- **Stockage & Auth** : Supabase (`@supabase/supabase-js`)

## Installation et démarrage

```bash
bun install
cp .env.example .env
# Optionnel : renseigner VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env
```

### Développement

```bash
bun run dev
```

Application disponible sur `http://localhost:3000`.

### Build PWA & prévisualisation

```bash
bun run build
bun run preview
```

## Scripts disponibles

| Script | Description |
| :--- | :--- |
| `bun run dev` | Démarre le serveur Vite sur `0.0.0.0:3000` |
| `bun run build` | Compile l'application et génère le manifeste + Service Worker PWA dans `dist/` |
| `bun run preview` | Prévisualise le build de production |
| `bun run lint` | Vérifie le typage TypeScript (`tsc --noEmit`) |
| `bun run clean` | Supprime le dossier `dist/` |

## Variables d'environnement

Voir [`.env.example`](.env.example) :

- `VITE_SUPABASE_URL` *(optionnel)* : URL publique du projet Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY` *(optionnel)* : clé publique *Publishable / Anon* (ne jamais exposer la clé secrète `service_role`).
- `VITE_SUPABASE_BUCKET` *(optionnel, défaut `mp3-tracks`)* : nom du bucket Supabase Storage contenant les pistes audio.
