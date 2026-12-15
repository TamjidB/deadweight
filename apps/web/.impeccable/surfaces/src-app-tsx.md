---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/styles.css","src/components"]
---

## Scope

Deadweight web app, single page (src/App.tsx, src/components, src/styles.css). Mode: Operate. Streamlining confirmed by the user: plain-language guided flow, one number plus how sure you are instead of three-box ranges, quick-pick adjustments, collapsible outcome summaries, a result led by a sentence with "Check these first" and the working on demand, settings tucked away.

## Audience and task

Program managers at small Canadian nonprofits, no SROI training, building a forecast for a funder or board in one to three sittings. Priority confirmed: ease first, rigour one click away, honesty checks never hidden. Secondary scene: LinkedIn screenshots.

## Constraints

Engine ranges stay lossless; exact low and high stay reachable. No third-party requests at runtime; fonts self-hosted from npm. Hallmark floor pinned: OKLCH tokens at :root, two families and two weights at most, untracked sentence-case labels, no em dashes in copy, at most one shadow, no card in card, instant focus-visible, reduced-motion fallbacks, overflow-x clip, capped centred container, tables with horizontal rules only. Example project stays labelled fictional.

## Direction contract

THESIS: The project is the logic model every nonprofit has drawn for a funder, carried one column further into value: what goes in, who changes, what changes, minus what would have happened anyway, what it adds up to. It refuses the KPI ratio card and the generic SaaS stepper.

OWN-WORLD: A photocopied worksheet: near-white stock, graphite ink, ruled boxes joined by arrows, numbered column heads. Highlighter yellow means only "read this first" (the headline figure, unanswered questions, checks first). Red pen means only a problem to fix. User figures set in Atkinson Hyperlegible Mono; everything printed in Atkinson Hyperlegible Next, 400 and 700. Square corners, no shadows, no cards in cards.

STORY: The visitor sees their program as a logic model, answers one column at a time in plain words, watches the value before adjustments shrink to what the program actually caused, and leaves with a sentence they can defend and the checks to do first.

FIRST VIEWPORT: Project page: a full-width five-box logic model strip under the project title, boxes joined by arrows, each showing its live figure (inputs total, groups, outcomes and value before adjustments, minus what adjustments remove, ratio and range); the strip is the navigation, the active box drawn in heavy graphite. Below, the active column's worksheet with a term margin at right. Intro: headline, two actions, and the strip filled with the fictional example as proof.

FORM: Logic model worksheet, candidate 1 of my ordered list (chosen by the user as the pick over the rolled Load line), seed 7eb7c813.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
