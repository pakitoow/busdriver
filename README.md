# BusDriver

L'application mobile des chauffeurs de bus (Expo SDK 57 · React Native · Expo Router · TypeScript).

Maquettes et guide de style : [`docs/design/busdriver-maquettes.pdf`](docs/design/busdriver-maquettes.pdf)

## Démarrer

Deux terminaux : l'API (dossier `server/`, Node ≥ 22.18) puis l'app.

```bash
# 1. API
cd server && npm install && npm run dev    # http://localhost:3000/api

# 2. App (autre terminal, à la racine)
npm install
npm start          # puis "a" (Android), "i" (iOS), "w" (web) ou QR code avec Expo Go
```

**Comptes de démo** : `CH-1042` (Youssef Benali) ou `CH-2077` (Karim Alaoui), mot de passe `busdriver`.

La base SQLite (`server/data/busdriver.db`) est créée au premier lancement avec des données de démo :
planning de J-14 à J+14 (généré autour de la date du jour), historique, signalements, messages.
`npm run db:reset` (dans `server/`) repart de zéro.

**Adresse de l'API** : en dev, l'app utilise automatiquement la machine du serveur Expo, port 3000
(ça marche avec Expo Go sur le même Wi-Fi). Sinon, définir `EXPO_PUBLIC_API_URL=http://<ip>:3000/api`
dans `.env.local` (obligatoire pour un build EAS).

## Scripts

| Commande | Rôle |
|---|---|
| `npm start` | serveur de dev |
| `npm run server` | lance l'API (`server/`) |
| `npm run check` | typecheck + lint + tests Jest — **doit passer avant chaque PR** |
| `npm test` | tests Jest de l'app (`jest-expo`) |
| `npm run test:server` | tests d'intégration de l'API (`node:test`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint + Prettier |
| `npm run format` | reformate `src/` |
| `npm run doctor` | diagnostique les dépendances Expo |

Ajouter une dépendance : **toujours** `npx expo install <paquet>` (jamais `npm install <paquet>`), pour avoir la version compatible SDK 57.

## Structure

```
src/
  app/                    ← ROUTES UNIQUEMENT (chaque fichier = un écran)
    _layout.tsx           polices, splash, garde d'authentification
    login.tsx             p.1
    location-permission.tsx p.2
    vehicle-check.tsx     p.6   (sans barre d'onglets)
    service-summary.tsx   p.9   (sans barre d'onglets)
    incident-report.tsx   p.10  (modale)
    service/[id].tsx      détail d'un service planifié (arrêts, horaires)
    (tabs)/
      _layout.tsx         barre d'onglets personnalisée
      index.tsx           p.4   Accueil
      planning.tsx        p.5   Planning
      trajet/index.tsx    p.7   Trajet (carte)
      trajet/itineraire.tsx p.8 Itinéraire
      messages.tsx        p.12  Messages
      profil/index.tsx    p.3   Profil
      profil/signalements.tsx p.11 Mes signalements
  components/
    ui/                   composants partagés du guide de style (Button, TextField, Card, Pill, LineBadge,
                          Text, Screen, ScreenHeader, Icon, Avatar, ProgressBar, SegmentedControl, états vides/erreur)
    navigation/           barre d'onglets
    services/ trip/ vehicle/ profile/   composants par fonctionnalité
  constants/theme.ts      couleurs, typo, espacements, mesures (p.13)
  hooks/                  useApi (chargement au focus), useNow, useBusLocation (GPS), useStartService
  providers/              SessionProvider (jeton sécurisé, restauré au démarrage), UnreadProvider (badge Messages)
  services/
    api.ts                une fonction par appel d'API — les écrans ne font jamais de fetch
    http.ts               fetch + jeton + délai + erreurs en français (401 → déconnexion)
    config.ts             URL de l'API
    storage.ts            expo-secure-store (storage.web.ts : localStorage)
  types/models.ts         modèles métier = JSON renvoyé par l'API
  utils/                  format (FR), trip (progression, retard, distance), dialog, phone

server/                   API Node 24 + Hono + SQLite (node:sqlite) + zod
  src/app.ts              routes HTTP
  src/domain/             règles métier (services, signalements, messages, chauffeurs)
  src/seed.ts             données de démo (lignes 7 et 3, planning autour du jour courant)
  test/                   tests d'intégration
```

## API

Toutes les routes sauf `/auth/login` demandent `Authorization: Bearer <jeton>`. Erreurs : `{ "error": { "code", "message" } }` (message en français, affichable tel quel).

| Route | Rôle |
|---|---|
| `POST /api/auth/login` · `POST /api/auth/logout` | connexion (5 échecs → blocage 15 min) / déconnexion |
| `GET /api/me` · `PATCH /api/me/settings` · `GET /api/me/history` | profil, notifications, historique |
| `GET /api/services?from=AAAA-MM-JJ&to=…` · `GET /api/services/current` · `GET /api/services/:id` | planning, service en cours |
| `GET /api/services/:id/stops` | arrêts (desservi / prochain / à venir) |
| `POST /api/services/:id/vehicle-check` | 6 points + kilométrage (≥ dernier relevé du bus) + carburant |
| `POST /api/services/:id/start` | départ (vérification faite, service du jour, un seul en cours) |
| `POST /api/services/:id/stops/:position/serve` | arrêt desservi (refusé si ce n'est pas le prochain) |
| `POST /api/services/:id/position` | position GPS partagée au dépôt |
| `GET /api/services/:id/report` · `POST /api/services/:id/finish` | rapport, fin de service (km de fin ≥ km de départ) |
| `GET/POST /api/incidents` | signalements (le signalement est aussi posté dans la conversation) |
| `GET/POST /api/messages` · `GET /api/messages/unread-count` · `POST /api/messages/read` | messagerie avec le dépôt |


Les écrans pas encore faits contiennent un bloc jaune `TodoPlaceholder` qui liste ce qu'il reste à faire d'après la maquette. Supprimez-le quand vous implémentez l'écran.

## Règles d'équipe

1. **Une branche par écran ou fonctionnalité** : `feat/planning`, `feat/incident-report`, `fix/tab-bar-badge`… Jamais de commit direct sur `main`.
2. **PR vers `main`**, relue par au moins une autre personne. `npm run check` doit passer.
3. **Pas de valeurs en dur** : couleurs, tailles et polices viennent de `@/constants/theme`. Utilisez `<Text variant="…">` de `@/components/ui` (le lint bloque `Text` de `react-native`).
4. **Données uniquement via `@/services/api`** : jamais de `fetch` dans un écran. Pour charger des données dans un écran : `useApi(clé, () => api.xxx())`. Un nouvel endpoint = route + test dans `server/`, fonction dans `api.ts`, type dans `models.ts`.
5. **Dialogues** : `showMessage` / `confirmAction` de `@/utils/dialog` (l'`Alert` de React Native ne fait rien sur web).
6. **Composant réutilisé par 2 écrans ou plus → `src/components/`**, jamais dans `src/app/`.
7. **Ne touchez pas aux fichiers partagés** (`theme.ts`, `components/ui/*`, `types/models.ts`, `_layout.tsx`) sans prévenir l'équipe : faites une petite PR séparée.
8. Ne créez/modifiez jamais `ios/` ou `android/` à la main : tout passe par `app.json` et les config plugins.

## À savoir

- **Carte (écran Trajet)** : `react-native-maps`, inclus dans Expo Go (aucune clé en dev). Sur web, la carte est dessinée de façon schématique (`trip-map.web.tsx`). Pour un build Android de production, il faudra une clé Google Maps (plugin `react-native-maps` dans `app.config.js`).
- **Localisation** : `expo-location`. Le GPS est suivi uniquement pendant un service (premier plan) et envoyé au dépôt toutes les 30 s.
- **Session** : jeton conservé dans `expo-secure-store` (Keychain / Keystore), restauré au démarrage.
- **Icônes** : [Feather](https://icons.expo.fyi) via `<Icon name="…" />`.
- **Icône et splash de l'app** : encore celles d'Expo, à remplacer par le logo BusDriver.
