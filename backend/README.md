# Go backend

This directory owns the Go API module and stays independent from the Expo
client in `../mobile/`. The service has not been implemented yet. Use the Go
package name `server` for the HTTP server implementation under
`internal/server/`.

As the backend is added, keep its code organized by responsibility:

```text
backend/
├── cmd/
│   └── api/       # HTTP server entry point
├── internal/
│   ├── server/    # Go package named server; setup and HTTP handlers
│   └── ...        # Other private application and domain packages
├── migrations/    # Versioned database migrations
├── go.mod
└── README.md
```

Keep API contracts and user-facing product decisions in `../docs/`. The mobile
client should call the API through a client module under `mobile/src/lib/` or
`mobile/src/services/`; it should not import Go implementation details.

Use the root `Makefile` for backend commands (`make server-run`,
`make server-test`, `make server-build`, and `make server-tidy`). These targets
will work once the Go module and API entry point are added.
