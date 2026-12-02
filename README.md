# LabaPilot Mobile

![LabaPilot logo](assets/brand/laundly-icon.webp)

Expo and React Native app for laundry businesses, their teams, and their customers. It runs on iOS, Android, and the web (react-native-web) from one codebase.

This is a preview. Data is stored on the device (or in the browser on web). There is no backend, authentication service, or payment integration yet.

## Requirements

- Node.js LTS and npm
- Expo Go for quick testing, or a development build for native modules (see below)

## Getting started

```sh
npm ci
npm start
```

`npm start` opens the Expo dev server. Pick a target with:

| Command | Target |
| --- | --- |
| `npm run android` | Android device or emulator |
| `npm run ios` | iOS simulator or device (macOS) |
| `npm run web` | Browser |

The camera (QR scanning, photos) and the system print flow need a real device or a compatible native build.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run lint` | Run `expo lint` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npx expo export --platform all` | Export Android, iOS, and web bundles to `dist/` |

Before you finish a change, run `npm run lint`, `npm run typecheck`, and `npx expo export --platform all`.

## Try the preview workflow

1. Choose **Owner**, then **Explore the demo**. Create a business and branch, then add a customer, a service, a machine, and a rider.
2. In the branch settings, open the customer invitation. In **Staff**, open the rider's personal invitation. In **Profile**, switch roles and redeem the matching invitations.
3. Make a customer booking. As Owner, accept it, assign the rider, and review the resulting order. As Rider, accept the task, submit delivery confirmation, and record cash collected. In Owner **Finance**, confirm the handover.
4. For a walk-in, create an order from **New load**. Update its laundry status, record a payment, and open the printable claim stub from **Orders**.

**Get started** opens the login and sign-up preview. Use demo code `123456` for email verification or password reset. Forms and role switching work on data stored on the device or in the browser profile.

### Team setup and regional settings

The first successful login for a preview role opens a team setup modal. Enter `LABAPILOT-DEMO` for a sample shop, enter a local invitation, or continue without a code. An owner demo with no branches opens the first-branch modal on Home.

The Owner **More** tab holds Profile, business settings, support, and About. About shows the app version and links to Terms, Privacy, and Cookies.

Regional preferences start from the device locale and can be changed in Profile. A new workspace uses the selected currency. Existing records keep their original currency. There is no currency conversion.

## Roles and tabs

| Role | Main tabs |
| --- | --- |
| Owner | Home, Orders, Machines, Reports, More |
| Customer | Home, Orders, Book, Inbox, Profile |
| Rider | Home, Tasks, Map, Cash, Profile |
| Staff | Home, Orders, Scan, Machines, More |
| Laundry attendant | Tasks, Machines, Scan, History, Profile |

## Project layout

```
src/
  app/                  Expo Router routes (every file is a screen; _layout.tsx defines navigators)
  entities/owner/       Domain model, validation, storage adapter, integration interfaces
  features/
    auth/               Login, sign-up, password recovery preview
    owner/              Owner workflows
    workspace/          Role navigation and shared workspace screens
    profile/            Profile, preferences, and invitations
  shared/
    brand/              Logo and brand assets
    i18n/               Translation catalogs (en.json, fil.json)
    legal/              Terms, Privacy, and Cookies links
    ui/                 Shared components
  theme.ts              Colors and layout tokens
assets/brand/           App icon and artwork
```

Keep non-route code (components, hooks, utilities) outside `src/app/`.

### Keep web and mobile domain code in sync

`src/entities/owner/` mirrors the web app's `src/features/workspace/domain/`. Change both sides together. The web regression suite compares them when both repositories sit side by side.

## Native builds

Expo Go includes only its bundled native modules. If you add a library with native code, build a development client first:

```sh
npx expo run:android   # or: npx expo run:ios
```

Cloud builds use EAS (`npx eas-cli@latest build`). Native folders (`ios/`, `android/`) are generated. Configure native behavior in `app.json` and config plugins instead of editing them by hand.

## Documentation

- [Implementation checklist and integration notes](docs/workspace-implementation.md): delivered workflows, data model, and remaining work.
- [Web regional setup and translations](../web/docs/localization.md): locale defaults, demo access, and the n8n catalog workflow.
