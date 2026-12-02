# Ordinary people for hospitality scenes

Status: complete
Owner: Codex
Created: 2026-12-02
Updated: 2026-12-02

## Problem and outcome

The hotel's role-specific characters use the catalog's helmeted pilot body. A new original supplies exposed faces, everyday clothing and service equipment for a small hotel.

## Scope

The hospitality-person template, HP-16, belongs to the hotel people pack. The hotel repository chooses individual wardrobe colors and casts its people from this source.

## Approach

An articulated 19-joint human supports continuous cloth across elbows, knees and waist. Clothing and hair use closed procedural cross-sections. Five complexion and five hairstyle choices vary independently of twelve outfits. The dining outfit adds a wrist-mounted covered serving tray.

## Acceptance criteria

- The studio and SDK expose the human identity, role controls and versioned original.
- Sitting at a bistro table and walking with a level dish work in the hotel simulation.
- The original retains its 19-joint rig across every outfit, standard and high detail, and passes an independent seven-view visual review.

## Implementation steps

- Build and lock the family without changing earlier original models.
- Check each outfit, capture the studio turnaround and review the resulting appearance at hotel scale.
- Use the new family for the hotel's twelve staff and guest appearances.

## Outcome

The catalog now contains 901 originals and 907 locked versions. Linux CI initially measured the startup scripts at 315.4 KiB against the 315 KiB budget. Compacting the unchanged fields of 40 terrain entries and loading GLB export code on demand reduced the measured local startup scripts to 313.8 KiB. All 14,601 tests, strict type checks, lint, production builds, bundle budgets, studio smoke and complete browser checks passed. The independent visual review approved the final silhouette. Each exported receptionist uses one opaque draw, 3,763 vertices and 5,008 triangles at standard detail. The waiter adds one separately controllable tray joint to the body's 19 joints. The visual judge noted that the resting arms begin to merge with the jacket at about 30 pixels of character height.
