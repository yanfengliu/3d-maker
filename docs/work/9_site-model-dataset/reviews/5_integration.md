# Distant traveller V2 and release compatibility

## Target

The replacement policy is Form Foundry commit `1d1f5a434c1a906fa38624d5802c800a5fc2fb63` against `4eb68bc90148356b2d5bf0359ebd2007a0ed8833`. The final asset integration and SFO capability tests are in `b1d38c3d9d704935d3a19c0e1a05bbe0d55e083e`. The test file reviewed before that commit has Git blob `492828eb4af197de3bc9ffd16e36d516b8f00d4f`.

## Reviewers and coverage

The airport integration owner independently reviewed the model retirement guard, historical fingerprints, saved references, and application of the SFO geometry fixtures to a live successor. The dataset author verified the actual traveller GLB and final studio views.

## Reports

### Airport integration owner

> My review so far covers the working policy delta from 4eb68bc. I inspected historical lock/pin preservation, compatibility aliases on legacy recipe imports and studio links, and rejection tests for missing evidence/lost rig capabilities. No blocker in those paths. Public GLB URLs and pinned hashes still need express compatibility or consumer migration before any individual retirement.

> Correction: the roof guard at 1d1f5a4 was already conditional. Public SFO geometry tests still open '/v1.glb' directly; coordinate with replacement_rule about applying release-specific capability coverage to a future successor.

> I independently inspected the historical lookup, recipe -> Studio and full/modular SDK path, hash retention, rig/clip retention and missing-proof fixtures at 1d1f5a4. I verified your SFO loader now uses currentModelKey instead of a literal v1 binary and runs the semantic checks against the resolved version. No remaining material policy finding.

## Findings and disposition

F6. The retirement policy now requires checking existing public GLB URLs, consumers and pinned hashes before removing an asset. Both traveller versions remain available under their exact original release paths and byte digests.

F7. The SFO tests now resolve the catalog's live successor before checking native rig and clip behavior, floor contact and staircase geometry. The tests retain the original mesh-count assertions for the active V1 and require a reproducible release for the revised traveller. A deterministic fixture resolves a retired V1 to the actual V2 catalog entry. The roof already handled its original recorded release conditionally.

## Verification

The final traveller GLB imported into three.js, reproduced byte-for-byte from repository inputs and matched every sampled airport pose. The inspection covered six cardinal and one perspective camera at 1280 × 960. The first complete studio run recorded three 15-second timeouts in the unchanged Commercial Airline Pilot and Field Botanist procedural tests while the airport test suite was consuming CPU. The same suite then passed all 10,099 tests in 55 files in 202 seconds with the airport unit tests paused. Strict TypeScript, zero-warning ESLint, the production application and SDK bundles, bundle checks and both Chrome studio gates passed.

## Round outcome

The integration owner accepted the policy and SFO capability coverage. Both traveller models retain their own catalog records, checksums and downloadable files.
