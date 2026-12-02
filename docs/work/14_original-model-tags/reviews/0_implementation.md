# Review 0: implementation

## Target

Form Foundry `3b1d4d3` compared with `ef14353`. The scope was the original catalog, search and metadata publication.

## Reviewers and coverage

An independent Codex reviewer inspected local source, builders and generated records. External model review was unavailable because sending the repository diff to an external review service was not approved.

## Reports

### Independent Codex reviewer

Request changes. The 91 human and seven robot matches are disjoint, and the 900 models retain their IDs, codes, names, recipes and variations. The two browse category changes are the courtesy cart and wooden duck decoy. The guest facet misses Luxury First-Class Guest. Several valid exact facets, including the room-service trolley, roadside motel and demi-lune console table, depended on words in their IDs. The stone golem has the physical form of a humanoid construct. Descriptions of airfield aprons, a coat tree and a witch-hat roof still generate unrelated tags. The design spec gives historical totals.

## Findings and disposition

| ID | Finding | Disposition | Verification |
| --- | --- | --- | --- |
| F0 | Guest detection omitted a traveler and could include a guest bed. | Accepted. Restrict the word to characters and preserve literal matches. | Paired catalog search test. |
| F1 | Several valid asset facets had only been discoverable through their IDs. | Accepted. Check all originals for this class and author the supported attributes. | Hotel, airport and garden tag tests. |
| F2 | A stone golem inherited the biological animal tag. | Accepted. Record its humanoid shape, creature and construct identity alongside its established browse category. | Search assertions for each relevant subject. |
| F3 | Aircraft aprons, a furniture tree and a cottage roof produced clothing or plant tags. | Accepted. Distinguish those uses in contextual derivation. | Three pairs of positive and negative queries. |
| F4 | The design spec gave outdated original catalog counts. | Accepted. Update counts from the 900-entry catalog and 41 discovered expansion packs. | Node catalog counts. |

## Verification

The initial headless studio gate passed. The full unit run identified a builder comparison that attempted to compare catalog-only tags against builder fields. The repair retains exact equality for all original fields and additionally checks that every authored tag reaches the published catalog. All 76 focused tests passed after repair. The legacy metadata retains explicit model codes across row reordering.

## Round outcome

Requested changes were implemented for a follow-up review of the exact repair commit.
