# Isolated local preview

The working preview uses a disposable project database and synthetic Auth and Storage behind a loopback API. It has no connection to the hosted Supabase project. Start each service in a separate terminal at the repository root when its port is free.

| Service | Port | Command |
| --- | --- | --- |
| Disposable PostgreSQL fixture | 55442 | `node scripts/test-projects-upgrade.mjs --hold` |
| Local API adapter | 8198 | `node scripts/preview/api.mjs` |
| Next.js development preview | 3199 | `node scripts/preview/start.mjs` |

Start the API after PostgreSQL reports that the fixture is ready. Start Next.js after the API is listening. Open `http://127.0.0.1:3199/login` and use the synthetic `review@example.test` account with the `fixture-only` password. These values work only with the synthetic Auth adapter. The preview launcher sets the loopback API origin and the fixture key before compiling browser code. The fetch guard mocks Groq calls and blocks external fetch requests.

If a port is occupied, check its loopback listener and the process's command before changing anything. Reuse the verified HelpNote fixture process when it still matches the current code and schema. Stop only the terminal started for that fixture when restarting. To run the SQL regression suite while the preview is active, choose a separate unused port with `node scripts/test-projects-upgrade.mjs --port=55443`.

The development endpoint and PostgreSQL fixture are intended for synthetic data. Keep the preview on `127.0.0.1`. Run production builds as a separate check and compile them with a loopback fixture URL before passing a preview build to a browser.
