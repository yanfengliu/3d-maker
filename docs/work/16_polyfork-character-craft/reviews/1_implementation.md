# Review 1: implementation

## Target

Product commit `82bfe04`, tree `74adf5bfde3b6edf1b47bb51e829511a0d9f2949`.

## Reviewers and coverage

The reviewer inspected the versioned recipe, both SDK editions, mesh weights and animated garment surfaces.

## Reports

### Independent reviewer

# Form Foundry cast implementation review

Reviewed Git tree `74adf5bfde3b6edf1b47bb51e829511a0d9f2949` against `eef001e`. The local source and gate files matched that tree during the probes.

- **F0 · Wardrobe browser check can pass on idle motion.** The full browser gate opens the app with autoplay enabled. At `scripts/check-capabilities.mjs:358–364` the chef and porter portraits are sampled several frames apart while Idle rotates the chest, head and arm. A changing pixel hash alone cannot establish that the outfit changed on screen. Pause and seek to the same time for both captures. Verify that a second chef sample at that time has the same hash.
- **F1 · The dining apron intersects the forward thigh during Walk.** The apron at `src/models/kits/hotel-cast-wardrobe.ts:58` spans both thighs in a single broad front face per row. At 0.64 seconds in the standard SDK actor’s Walk clip, a frontal ray from (−0.04, 0.640, 2) through the interior of the apron sees the trouser first at z 0.190. The two apron surfaces are at z 0.176 and 0.167, inside the trouser volume whose rear surface is at z 0.009. This occurs partway up the apron face between the 0.583 m and 0.820 m bind-pose rows. The ownership test verifies the weights on the outer vertices but misses the crossing between them. Reproduce using `node /private/tmp/polyfork-foundry-apron-probe.mjs /Users/yanfengliu/worktrees/foundry-polyfork-cast` against the target's built SDK. Check the opposing stride as well when correcting the garment.

Both recipe, standard and HD lock records recomputed exactly for the default and Hotel Cast editions. The standalone SDK constructed all 12 outfits for both editions at both qualities, for 48 builds. All 399,052 inspected vertices had nonnegative weights summing to one and valid bone indices, all 6,359 sampled Walk vertices had finite coordinates, and every build retained 19 named joints and 87 clips. The porter capture shows a broad planar face, rectangular eyes, projecting nose, squared hair, coat studs, brass epaulettes and trouser stripes, consistent with the recorded reference study. The earlier edition retains its declared three controls and geometry hashes, and the new edition adds its fourth control under its own variation ID. The owner ran the full gates separately.

## Findings and disposition

Accepted F0 and F1. Matched playback checks and an animated skirt clearance check are covered in the subsequent reviews.

## Verification

The reviewer reconstructed both lock records and tested 48 SDK builds. The owner reproduced the visible apron crossing in a four-frame waiter walk study.

## Round outcome

Corrections required.
