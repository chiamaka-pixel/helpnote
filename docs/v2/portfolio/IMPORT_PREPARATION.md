# Inventory import preparation

Phase 2.0C adds an offline review mode to the 2.0B dry run. The approved titles, key order and aliases come from the [inventory](../PROJECT_INVENTORY.md) and the planner. The [proposal manifest](IMPORT_MANIFEST.json) lists suggested type and industry, status evidence, project document paths, confirmed and uncertain GitHub URLs, milestone titles without dates or progress, and outstanding owner decisions. Proposal paths are repository-relative. Review destinations and access permissions before linking documentation in HelpNote.

## Matching and preservation

| Proposed action | Evidence and behavior |
| --- | --- |
| Create | No reviewed title or key matches. The existing RPC can create a project with the approved title and key after authorization. |
| Link | One unclaimed title match after trimming and case folding. The existing RPC can add the key to the explicitly approved existing ID. |
| Skip | One project already has the key and no competing match. Preserve the entire project, including an owner-edited title. |
| Conflict | Multiple candidates, a title claimed by a different key, or an unclaimed row using an earlier CareBridge or StockSure title. Review IDs and confirm intent. |

Metadata comparison identifies matching, empty, occupied and unobserved fields. Existing nonempty values stay private in the output. An empty cell requires approval before any proposed enrichment. A description-presence flag supports review without exporting description text. Status evidence never updates a status. Document links, repository links and milestones are independent proposals. Review existing items in the authorized workspace before adding any. No content or completion history should be invented.

The [existing 2.0B RPC](../../../supabase/migrations/20261213001100_project_workspace_integration.sql) checks the authenticated owner claim, respects RLS, serializes claims per owner, prevents duplicate keys and rejects changed or ambiguous titles. A successful link preserves the ID, description, notes, tasks and ownership. An unclaimed earlier title needs explicit review and the exact existing title for the RPC’s validation. The planner performs no database operations. Keep any eventual write step separate from this report and recheck a fresh snapshot before it runs.

## Obtain the actual snapshot after separate authorization

1. Confirm the intended Supabase project, authenticated owner identity and authority to export the minimum matching data. Use the owner’s authenticated RLS session where available. Select only project ID and title plus optional inventory key, type, industry and description presence. Include archived projects in matching.
2. If the owner authorizes the Supabase SQL Editor for this export, verify the owner UUID from Authentication → Users in the intended project. The SQL Editor can bypass RLS, so use the explicit verified owner filter below. Start with a read-only transaction. Keep the UUID and any actual output private.
3. Copy only the JSON array from the result into a UTF-8 file outside all Git worktrees. Use an access-restricted folder. Keep any report alongside it. Exclude descriptions, private documents, notes, recordings, credentials, financial data and unrelated records.
4. From HelpNote’s repository root, run the offline planner against the snapshot after confirming the working branch. Review counts, each ID, missing metadata, candidate links and decisions. Repeat with a fresh snapshot if records change before any authorized action.

```sql
begin transaction read only;

select coalesce(
  jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'title', p.title,
      'inventory_key', to_jsonb(p)->>'inventory_key',
      'project_type', to_jsonb(p)->>'project_type',
      'industry', to_jsonb(p)->>'industry',
      'description_present', char_length(btrim(coalesce(p.description, ''))) > 0
    ) order by p.id
  ),
  '[]'::jsonb
) as snapshot
from public.projects p
where p.user_id = 'REPLACE_WITH_VERIFIED_OWNER_UUID'::uuid;

rollback;
```

Optional v2 columns resolve to null against v1. Treat those nulls as unavailable for enrichment until the schema version is confirmed. The planner displays exported nulls as empty.

```powershell
node scripts/project-inventory-plan.mjs 'X:\private\owner-projects.json' --portfolio |
  Set-Content -LiteralPath 'X:\private\owner-inventory-plan.json' -Encoding utf8
```

Review the results privately. Approve each action and enrichment independently, defer unclear identities, and leave existing descriptions and documents intact without an explicit edit decision. The previous synthetic dry run’s 22 creates, one link, one skip and one conflict describe fixture data only. Running the planner does not import even an approved row.

## Synthetic verification

The 2.0C report used five fictional rows and returned 21 creates, one link, one skip and two conflicts. One conflict was an earlier approved title and the other contained two duplicate-title candidates. Re-running the same snapshot produced identical output, including the instruction to preserve a pre-existing description. The disposable PostgreSQL integration suite separately verified that the real import RPC reuses the existing project ID, preserves linked notes and tasks, and rejects unauthorized access. The [automated planner tests](../../../tests/project-workspace.test.mjs) and [SQL integration suite](../../../supabase/tests/project_integration.sql) can be rerun locally.
