# GitHub repository audit and plan

This is the planning-stage baseline. The [2.0C portfolio mapping](portfolio/REPOSITORY_MAPPING.md) records the later source review, confirmed links and unresolved candidates.

Read-only review checked GitHub connector results and then the authenticated owner's repository list. The second view returned 21 owner repositories. The name screen produced 11 candidates, all with default branch `main` and none marked archived. Scope is repositories visible to the authorized owner credential and the named local project root. Alternate accounts, collaborators' repositories and unsynced work may contain additional matches. Local root had HelpNote and excluded ABYSS.

| Repository or group | Observed metadata | Mapping decision |
| --- | --- | --- |
| `helpnote` | Private, README readable, tag `v1.0.0` and Production URL independently established. Latest GitHub Release endpoint did not return a release object. | Confirmed |
| `portfolio`, `tech-creator-studio`, `tgadget-store` | Private, README readable, no latest Release returned. | Candidate only |
| `-schoolhub`, `schoolhub-frontend`, `birthday-wishlist`, `goodysleek-birthday-wishlist`, `kora-and-thread` | Public, README readable, no latest Release returned. | Candidate or alternative; do not change visibility |
| `dispatchpro` | Public, README unavailable through this check, no latest Release returned. | Candidate only |
| `birthday-message-` | Private, README unavailable through this check. | Exclude pending evidence; name alone is insufficient |

README availability is inventory evidence, not a feature or milestone review. Candidate associations require a repository-level review of README, actual code, default/active branches, releases/tags, workflows and deployment evidence. Only HelpNote received that system audit. Unknown repository is not proof that none exists.

## Manual links first

One project may link multiple repositories. Store canonical HTTPS URL, owner/name, optional repository ID, visibility as observed, default branch, description, deployment URLs and last verification, with release source and timestamp. Validate host and URL shape and avoid server fetches from arbitrary provided URLs. Manual editing remains usable without credentials. Only proven project/repo pairs get verified links.

Planned private repositories can be created individually after owner approval and confirmed no usable existing repo. Prefer an initial README, ignore rules, brief, requirements, architecture and roadmap on each. Reserve repository names only after identity review. Do not create a batch solely because inventory entries are planned.

Later sync should read approved repos using a minimally scoped GitHub App installation or equivalent server-side permission, stable IDs for renames, response caching, rate-limit backoff and explicit status. Use an allowlist and redacted error logging. Never persist credentials with ordinary project data. No automatic Git writes, merges, visibility changes or deletions.
