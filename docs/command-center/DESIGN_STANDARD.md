# Command Center Design Standard

One look across every page. Take the layout, spacing, chart style and icon style from the three reference boards (Insighta, Portfolio, Skyview). Never copy their sections. Use this file as the spec for every new page.

Code lives in:
- Tokens: `app/command/command.css` (CSS variables, prefixed `--cc-`)
- Primitives: `components/command/ui.tsx` (Card, Kpi, Pill, Delta, SourceTag, SectionTitle, IconButton)
- Charts: `components/command/charts.tsx` (GlowArea, SegmentBars, Heatmap, SegmentGauge, Donut, Sparkline, StackMeter)

If a new page needs something not listed here, add it to those files first, then use it.

---

## 1. Color

| Token | Hex | Use |
|---|---|---|
| `--cc-primary` | `#05b6b6` | Main brand teal. Buttons, active nav, main chart fills |
| `--cc-glow` | `#01dcd8` | Line strokes, focus rings, highlight numbers, glow |
| `--cc-mint` | `#daffff` | Secondary. Tooltip chips, hero text highlight, light fills |
| `--cc-deep` | `#037a7a` | Lower chart bars, inactive segments with color |
| `--cc-abyss` | `#06343a` | Hero card gradient end, deep fills |
| `--cc-bg` | `#040809` | Page background (near black, teal tint) |
| `--cc-card` | `#0a1113` | Card surface |
| `--cc-card-2` | `#0e171a` | Nested surface (inner panels, inputs) |
| `--cc-line` | `rgba(218,255,255,0.07)` | Card borders, dividers |
| `--cc-text` | `#f2fbfb` | Primary text |
| `--cc-text-2` | `#9fb5b7` | Labels |
| `--cc-text-3` | `#5d7476` | Axis ticks, captions |
| `--cc-up` | `#3ee08f` | Positive delta |
| `--cc-down` | `#ff5c5c` | Negative delta, overdue |
| `--cc-warn` | `#ffb547` | Needs decision, warnings |
| `--cc-grok` | `#b6a4ff` | Anything from Grokbot (Michael) |
| `--cc-claude` | `#ff9a6b` | Anything from Claude |

Rules
- Teal is the only brand color. Green, red, amber are for status only.
- Grokbot and Claude each own one color so you can scan the source of any item in under a second.
- One hero card per page may use the teal gradient (`--cc-primary` to `--cc-abyss`), like the purple Insights card on the reference.
- Never pure white backgrounds. Never more than two accent colors inside one chart.

## 2. Type

- Font: Inter. Numbers use `font-variant-numeric: tabular-nums`.
- Page title: 26px / 500 / -0.01em
- Card title: 14px / 500, `--cc-text`, with a 14px line icon in `--cc-text-2` before it
- KPI value: 40px / 400 / -0.03em (large and light, like `200.9k`)
- KPI unit/suffix: 20px, `--cc-text-2`
- Label: 12px / 400, `--cc-text-2`
- Caption and axis: 11px, `--cc-text-3`
- Hero statement (gradient card): 26px / 400 with one key number in a mint chip

## 3. Space and shape

- 4px base grid. Page padding 24px. Card gap 14px.
- Card padding 20px. Card radius 18px. Inner panel radius 12px. Pills radius 999px.
- Card: `--cc-card` fill, 1px `--cc-line` border, no heavy shadow. Hover lifts border to `rgba(1,220,216,0.25)`.
- Grid: 12 columns. KPI row = 3 or 4 tiles. Main charts span 6 to 8 columns. Side rail cards span 4.

## 4. Layout shell

- Left icon rail (72px). Icon over 10px uppercase label, like the Portfolio board. Active item gets a teal-tinted rounded tile.
- Top bar: brand on the left, segmented pill toggle in the center (business switcher: HBM, CheckPoint, The Works, Personal), search, bell, avatar on the right.
- Under the top bar: page title on the left, date range pill and one primary action button (teal outline, glowing) on the right.

## 5. Icons

- Line icons only. 1.75 stroke, rounded caps and joins, 16px in cards, 18px in the rail. (`lucide-react` is installed. Use it.)
- Each card title has one icon. Each KPI tile has an arrow button top right (36px circle, `--cc-line` border) that opens the source.

## 6. Charts

All charts: no gridlines except faint horizontal (`--cc-line`), no chart borders, axis ticks in `--cc-text-3` 11px, no axis lines.

| Chart | When | Style |
|---|---|---|
| GlowArea | Trends over time (revenue, traffic, leads) | 2px `--cc-glow` line with a blur glow, fill gradient from 25% teal to 0. Active point gets a vertical pill highlight and a mint value chip |
| SegmentBars | Compare two scores (done vs overdue) | Stacked horizontal bars, 6px tall, 3px gap. Filled = color, empty = `--cc-card-2` |
| Heatmap | Activity by day and hour or day and client | Rounded squares, 3 levels: hatched (low), deep teal (mid), glow teal (high) |
| SegmentGauge | One percent score (health, goal progress) | Half circle of rounded segments, filled ones in teal gradient, rest `--cc-card-2`, big number in middle |
| Donut | Share of a whole (lead sources, revenue by business) | Thick ring, teal shades, one hatched slice for "other", total in center |
| Sparkline | Tiny trend inside a KPI tile or list row | 1.5px line, no axis |
| StackMeter | Three-part split (day, morning, evening) | One thin bar split into colored lengths, value and label under each |

Bars in bar charts use rounded tops (radius 6) and fade from `--cc-glow` at the top to `--cc-deep`.

## 7. Components

- **Kpi tile**: icon + label, arrow button, big value, delta pill (green up, red down, with arrow and %), optional sparkline.
- **Delta pill**: 11px, 2px 8px padding, filled status color at 18% with full color text.
- **SourceTag**: small dot + name for the data source (Stripe, ClickUp, Meta, GHL, Grok, Claude). Shows `Sample` in amber when the source is not connected yet. Every card shows where its number comes from.
- **AI note**: inner panel at the bottom of a card with a 14px spark icon, bold lead word ("Grok note:" or "Claude note:") in the source color, then one sentence.
- **Decision card**: title, client or business, who raised it (Grok or Claude), due date, then 2 to 3 option buttons. Clicking one sends the decision to Claude and Grok and shows "Sent" with time.

## 8. Writing on screen

- Lead with the outcome. "3 decisions waiting on you" beats "Decisions".
- Numbers first, words second.
- No emoji.
- Every empty state tells the user the next step ("Connect Stripe to see revenue").

## 9. Motion

- 200ms ease for hovers. Charts animate in once on load (600ms). Nothing loops except the live dot on the "Live" tag.
