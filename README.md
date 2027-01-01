# QuickSpends

QuickSpends is an Expo mobile UI for personal finance tracking. The app is
currently a mock client: screens use in-memory sample data and do not connect
to an API, authentication provider, or database. Mock changes are lost when
the app restarts; local appearance and notification preferences remain on the
device.

## Project structure

```text
QuickSpends
├── mobile/              # Expo Router client
│   ├── app/              # Routes and navigation
│   ├── assets/           # App images and icons
│   ├── src/              # Screens, components, hooks, themes, utilities
│   ├── package.json      # Mobile dependencies and Expo scripts
│   └── package-lock.json
├── backend/             # Go API module and its server package
├── docs/                # Product scope and architecture notes
├── Makefile             # Commands for mobile and Go server work
└── .planning/           # Project planning metadata
```

## Getting started

Prerequisites: a Node.js version supported by Expo (22.13+ on 22.x, 24.3+ on
24.x, 26.x, or 27+) and npm. For native development, use Expo Go or an
Android/iOS emulator.

```bash
make mobile-install
make mobile-start
```

Run `make mobile-android`, `make mobile-ios`, or `make mobile-web` to start a
target directly. The app opens with a demo profile and sample data; sign-in
and sign-up forms also accept local mock credentials.

## Available scripts

- `make mobile-start`, `make mobile-start-dev`, `make mobile-tunnel`: Start Expo.
- `make mobile-lint`: Run ESLint for the mobile app.
- `make mobile-build-android-preview`: Build an Android preview with EAS.
- `make server-run`, `make server-test`, `make server-build`: Run Go server tasks.
- `make help`: List the available command groups.

The mobile client is still mock-only. The Go service is not implemented yet;
the server targets become usable when its Go module and API entry point are
added. See the [backend layout](backend/README.md) for the planned structure.

## Product planning

See the [feature inventory](docs/FEATURE_INVENTORY.md) for current scope
decisions.
