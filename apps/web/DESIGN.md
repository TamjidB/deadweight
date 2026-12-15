---
name: Deadweight
description: Social return on investment, with the working shown.
colors:
  graphite-ink: "oklch(24% 0.01 265)"
  graphite-soft: "oklch(38% 0.01 265)"
  pencil-grey: "oklch(47% 0.01 265)"
  connector-grey: "oklch(63% 0.01 265)"
  hairline-rule: "oklch(87% 0.005 265)"
  worksheet-paper: "oklch(98.6% 0.002 95)"
  paper-shade: "oklch(95.8% 0.003 95)"
  box-white: "oklch(100% 0 0)"
  highlighter: "oklch(91.5% 0.145 102)"
  red-pen: "oklch(49% 0.17 27)"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.125rem, 4.6vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 2.9vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  question:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.4
  figure:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, Menlo, monospace"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
rounded:
  sm: "2px"
  round: "50%"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.graphite-ink}"
    textColor: "{colors.worksheet-paper}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "{colors.graphite-soft}"
    textColor: "{colors.worksheet-paper}"
  button-secondary:
    backgroundColor: "{colors.box-white}"
    textColor: "{colors.graphite-ink}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "42px"
  button-secondary-hover:
    backgroundColor: "{colors.paper-shade}"
  input:
    backgroundColor: "{colors.box-white}"
    textColor: "{colors.graphite-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "42px"
  pick:
    backgroundColor: "{colors.box-white}"
    textColor: "{colors.graphite-ink}"
    rounded: "{rounded.sm}"
    padding: "9px 14px"
  pick-selected:
    backgroundColor: "{colors.graphite-ink}"
    textColor: "{colors.worksheet-paper}"
  strip-box:
    backgroundColor: "{colors.box-white}"
    textColor: "{colors.graphite-ink}"
    rounded: "{rounded.sm}"
  strip-box-head-active:
    backgroundColor: "{colors.graphite-ink}"
    textColor: "{colors.worksheet-paper}"
  highlight-mark:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.graphite-ink}"
  tag:
    textColor: "{colors.graphite-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
  tag-problem:
    textColor: "{colors.red-pen}"
---

# Design System: Deadweight

## Overview

**Creative North Star: "The Logic Model Worksheet"**

Deadweight looks like a photocopied worksheet that a careful evaluator has filled in: near-white stock, graphite ink, ruled boxes joined by arrows, numbered column heads. The logic model (what goes in, who changes, what changes, what would have happened anyway, what it adds up to) is carried one column further into value, and that five-box strip is both the summary and the way through the tool. Everything below the strip is a plain worksheet: questions in large bold type, answers in ruled boxes, the term of art in a margin note beside the question.

Two inks are allowed besides graphite, and each has one meaning. A highlighter stroke means "read this first". A red pen means "this is a problem you need to fix". Nothing else gets colour, so a reader learns the code in one screen and can trust it everywhere.

The density is calm, not sparse: generous rows, hairline rules between questions, heavy rules under headings. The system refuses the KPI card, the gradient hero metric and the SaaS stepper. Numbers are written down, not dramatised.

**Key Characteristics:**
- Graphite on near-white paper, with square 2px corners and no shadows.
- Ruled boxes and rules, never floating cards.
- A five-box logic model strip joined by arrows, live with the user's own figures.
- Words in Atkinson Hyperlegible Next; figures in Atkinson Hyperlegible Mono.
- Highlighter for "read this first", red pen for problems, and no other accent.
- One authored motion: a highlighter stroke sweeps across a strip figure when an answer changes it.

## Colors

A monochrome graphite worksheet with exactly two marking inks.

### Primary
- **Graphite Ink** (oklch(24% 0.01 265)): body text, every structural rule and box border, filled primary buttons, selected chips and the active strip head. The page's whole drawing is done in this one ink.

### Secondary
- **Highlighter** (oklch(91.5% 0.145 102)): the "read this first" mark. It sits behind the headline figure in the result sentence ($0.81), behind unanswered 0% reasons and "N to explain" counts, in the numbered discs of "Check these first", in text selection, and in the sweep that marks a changed strip figure.

### Tertiary
- **Red Pen** (oklch(49% 0.17 27)): problems only. It colours the title and tag of a check the user must fix or explain, the "Fix these before relying on the result" box for an invalid project file, and the note when an exact range is out of order.

### Neutral
- **Graphite Soft** (oklch(38% 0.01 265)): secondary text such as ledes, hints, outcome summaries, tags and the primary button's hover.
- **Pencil Grey** (oklch(47% 0.01 265)): the quietest text: taglines, captions, the footer, margin notes.
- **Connector Grey** (oklch(63% 0.01 265)): the arrows between strip boxes, tornado bars, quiet tag borders and the scrollbar.
- **Hairline Rule** (oklch(87% 0.005 265)): the soft rule between questions, table rows and list items, and the margin-note rule.
- **Worksheet Paper** (oklch(98.6% 0.002 95)): the page. Near-white with a trace of warmth; it must not drift toward cream.
- **Paper Shade** (oklch(95.8% 0.003 95)): hover fill on boxes, buttons and rows, and the exact-range panel.
- **Box White** (oklch(100% 0 0)): the inside of every ruled box: inputs, chips, buttons and strip boxes. Boxes read as cut-outs, a step lighter than the paper.

### Named Rules
**The Two Inks Rule.** Highlighter means only "read this first" and red pen means only "fix this". If a mark is neither, it is graphite.

**The No Accent Rule.** There is no brand colour. Graphite does the work; colour appears only where it carries one of the two meanings.

## Typography

**Body Font:** Atkinson Hyperlegible Next (with ui-sans-serif, system-ui)
**Figure Font:** Atkinson Hyperlegible Mono (with ui-monospace, Menlo)

**Character:** A typeface designed for legibility, set at only two weights (400 and 700), paired with its own monospace for the numbers the user writes in. The pairing reads like neat handwriting on a form: plain words, figures in tidy columns.

### Hierarchy
- **Display** (700, clamp(2.125rem, 4.6vw, 3.5rem), 1.06, -0.03em): the intro headline only, held to 19ch.
- **Headline** (700, clamp(1.5rem, 2.9vw, 2.25rem), 1.22, -0.02em): the result sentence, held to 32ch. The project title uses the same weight at clamp(1.75rem, 3.4vw, 2.5rem).
- **Title** (700, 1.875rem, 1.15, -0.02em): step headings, preceded by a circled step number.
- **Question** (700, 1.1875rem, 1.3): every question label, held to 48ch, and outcome names in their summary rows.
- **Body** (400, 1rem, 1.55): hints, answers and prose, held to 62 to 72ch. Ledes step up to 1.1875rem in Graphite Soft.
- **Label** (700, 0.8125rem): field labels such as "How sure are you?", table heads and footnotes. Sentence case, never tracked, never uppercase.
- **Figure** (Mono 700, 1.375rem, tabular numerals): the live figure in each strip box. In running text, tables and charts, figures use Mono at the surrounding size and weight.

### Named Rules
**The Figures Only Rule.** Mono is for numerals and nothing else. In "900 a year" or "0.92 to 1.87", the numbers are Mono and the words are Next. Mono is never a costume for labels, chips or headings.

**The Two Weights Rule.** 400 and 700, nothing between. Hierarchy comes from size, rules and position.

## Layout

A single centred column capped at 1240px, with side padding of clamp(16px, 4vw, 40px). Horizontal overflow is clipped at the root.

The project view stacks in this order: masthead (wordmark, tagline and project actions, closed by a 3px graphite rule), project title and meta, the five-box strip, the current step, the previous and next buttons, and the footer. The strip is a five-column grid with 30px gutters that hold the connecting arrows. It uses subgrid rows, so every box's head, figure and sub-line line up across the row.

Each question is a two-column row: the question and its answer on the left, a margin note of up to 17rem on the right that names the term of art, separated by a hairline. Rows are divided by hairline rules with 24px of padding.

Spacing follows a fixed scale: 4, 8, 12, 16, 24, 40 and 64px. Sections within the result are 64px apart.

Breakpoints:
- **1060px:** strip gutters tighten to 22px and strip figures shrink.
- **900px:** margin notes drop below their question, and the intro's three principles stack.
- **760px:** in a project, the strip becomes five tabs that each keep a short live figure ($215K, 2, 4, −$283K, 0.81). On the intro, the example strip stacks vertically with downward arrows. Chart labels move above their bars, and the inputs table becomes stacked rows.

## Elevation & Depth

The system is flat. There are no shadows anywhere. Depth comes from rules and fills: graphite borders draw the boxes, Box White lifts the inside of a box a step above the paper, and Paper Shade marks hover. Emphasis is a heavier rule (1.5px for boxes, 3px under the masthead and step headings), never a lift.

### Named Rules
**The Photocopy Rule.** If it would not survive a photocopier, it does not belong: no shadows, no gradients, no blur, no glass.

## Shapes

Square corners with only a 2px softening on every box, button, chip, input and bar end. The only round shapes are the circled step numbers and the highlighter discs that number "Check these first". Borders are 1.5px graphite for anything the user acts on and 1px Hairline Rule for dividers. Tables use horizontal rules only, never vertical lines or zebra fills. Nothing nests a box inside a box.

## Components

### Buttons
Plain and decisive, like a printed form's boxes.
- **Shape:** 2px corners, 42px tall (34px small), 16px side padding, 1.5px graphite border, label in 700.
- **Primary:** filled Graphite Ink with paper text, for the main action of each area: "Try the example" on the intro, Save in the masthead, "Copy this summary" on the result, and "Next" between steps.
- **Secondary:** Box White with a graphite border.
- **Quiet and text buttons:** no border; text buttons are underlined at 1px and thicken to 2px on hover.
- **Hover / Focus:** hover shifts the fill (Graphite Soft for primary, Paper Shade for secondary). Focus is an instant 2.5px graphite outline offset 2px, with no transition.

### Chips (quick picks and segmented choices)
- **Style:** ruled Box White boxes with 9px by 14px padding. Percentage picks are set in Mono; the word "Other" is set in Next.
- **State:** the selected chip fills with Graphite Ink and paper text. The "How sure are you?" control is a smaller variant with hairline borders until selected.

### Strip Boxes (signature)
The logic model itself. Five ruled boxes joined by connector-grey arrows, each with a head (circled number and step name, ruled off below), a large Mono figure and a Pencil Grey sub-line. The active step's head is filled Graphite Ink. A finished step shows a check; a step with something to explain shows a highlighted "N to explain". When an answer changes a figure, a highlighter stroke sweeps across it from the left and fades over 1.6s. Under reduced motion it does not move.

### Inputs / Fields
- **Style:** Box White, 1.5px graphite border, 2px corners, 42px tall. Number inputs set their value in Mono with a prefix or suffix ($, %, years).
- **Reasons:** reason fields start one line tall and grow with their text, so a reason is never cut off.
- **Focus:** the instant 2.5px graphite outline.
- **Error:** a red pen note below the field, in words.

### Outcome Rows
Collapsible rows between 1.5px rules: a ruled outcome code (O1), the group in Graphite Soft followed by the outcome in bold, a one-line summary of figures on the right, and a chevron. The group name sits inline before the outcome, never above it.

### Charts
Thin graphite bars, at most 20px tall. In the waterfall, the value the program cannot claim is drawn as outlined bars, and a 1.5px dashed Graphite Soft reference line marks what the program costs, labelled with its name and figure. The tornado uses Connector Grey bars, a dashed line at 1 : 1 and a solid graphite line for the ratio now. Values sit at the row end in Mono, and every chart has a written caption.

### Check List
"Check these first" is a numbered list with highlighter discs, at most four items, one per outcome where possible. The kind tag follows the title inline. Problems ("To fix", "To explain") are in red pen; everything else ("To report", "Moves the ratio most") is graphite.

## Do's and Don'ts

### Do:
- **Do** draw structure with rules: 1.5px graphite for boxes and controls, 1px Hairline Rule for dividers, 3px graphite under the masthead and step headings.
- **Do** keep the highlighter for "read this first" and the red pen for problems, as in the Two Inks Rule.
- **Do** set numerals in Atkinson Hyperlegible Mono and every word in Atkinson Hyperlegible Next, at 400 or 700.
- **Do** put the term of art in the margin beside a plain-language question, never in the question itself.
- **Do** keep a short live figure in each strip tab on phones.
- **Do** give every motion a reduced-motion fallback, and make focus outlines instant.

### Don't:
- **Don't** use shadows, gradients, gradient text or glass.
- **Don't** put a box inside a box, or wrap a section in a card.
- **Don't** place a small label above a heading or title (a kicker or eyebrow); put the qualifier inline after it.
- **Don't** use Mono for labels, chips or headings.
- **Don't** use colour for anything except the two inks.
- **Don't** add vertical rules or zebra stripes to tables.
- **Don't** use tracking or uppercase on labels.
- **Don't** use em dashes in interface copy.
