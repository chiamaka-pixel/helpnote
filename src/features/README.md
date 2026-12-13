# Features

Each folder owns one product area. Keep its components, validation schemas, server operations and data access together. Create subfolders when the feature has enough code to need them.

Routes in `src/app` compose feature entry points. Reusable UI belongs in `src/components`, and shared infrastructure belongs in `src/lib`. See the [architecture](../../docs/ARCHITECTURE.md) for ownership and dependency boundaries.
