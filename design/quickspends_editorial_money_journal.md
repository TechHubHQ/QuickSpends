---
name: "QuickSpends — Modern Blue Glass"
description: "Modern dark-mode personal finance design system with deep midnight-navy surfaces, cobalt & ice-cyan accents, and frosted glass panels."
---

# QuickSpends UI Design

## Overview

QuickSpends is a modern personal finance app for INR tracking, built around a dark-mode frosted-glass aesthetic. Deep midnight-navy surfaces host translucent glassmorphic cards (`backdrop-blur-md`), crisp luminous borders, and electric cobalt-to-cyan blue accents. Tabular numerals and clean geometric sans-serif typography keep balances, UPI detections, and transaction rows effortless to scan.

- **Target Audience:** Mobile-first INR spenders managing UPI activity, accounts, budgets, savings, investments, and analytics.
- **Design Style:** Modern Glassmorphism in Dark Mode — deep navy-slate canvas (`#060D1A`), translucent frosted-glass surfaces, electric blue (`#3B82F6`) and ice cyan (`#38BDF8`) accents, and crisp `tabular-nums` hierarchy.

## Colors

Dark mode is the primary theme. Deep midnight-navy surfaces prevent halation, while luminous ice-cyan and cobalt-blue accents provide clear focal hierarchy. Semantic colors remain consistent: coral for expenses, mint for income, indigo for transfers, and amber for pending UPI review.

```yaml
colors:
  midnight-navy: "#060D1A"
  cobalt-blue: "#3B82F6"
  ice-cyan: "#38BDF8"
  dark:
    primary: "#60A5FA"
    on-primary: "#060D1A"
    primary-container: "#1E3A8A"
    on-primary-container: "#DBEAFE"
    accent: "#38BDF8"
    on-accent: "#060D1A"
    secondary: "#FDA4AF"
    on-secondary: "#4C0519"
    secondary-container: "#4C1D24"
    on-secondary-container: "#FFE4E6"
    tertiary: "#A5B4FC"
    on-tertiary: "#1E1B4B"
    tertiary-container: "#2E2A5E"
    on-tertiary-container: "#E0E7FF"
    positive: "#34D399"
    on-positive: "#022C22"
    positive-container: "#064E3B"
    on-positive-container: "#D1FAE5"
    pending: "#FBBF24"
    on-pending: "#1C1917"
    pending-container: "#451A03"
    on-pending-container: "#FEF3C7"
    error: "#FDA4AF"
    on-error: "#4C0519"
    error-container: "#7F1D1D"
    on-error-container: "#FEE2E2"
    surface: "#060D1A"
    on-surface: "#F1F5F9"
    surface-elevated: "#0F1D33"
    on-surface-elevated: "#F1F5F9"
    surface-glass: "#132440"
    on-surface-glass: "#F1F5F9"
    surface-container-lowest: "#040914"
    surface-container-low: "#0B1526"
    surface-container: "#12213A"
    surface-container-high: "#1B2E4E"
    on-surface-variant: "#94A3B8"
    outline: "#253B5E"
    outline-strong: "#38578A"
  light:
    primary: "#1D4ED8"
    on-primary: "#FFFFFF"
    primary-container: "#DBEAFE"
    on-primary-container: "#1E3A8A"
    accent: "#0284C7"
    on-accent: "#131313"
    secondary: "#BE123C"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFE4E6"
    on-secondary-container: "#881337"
    tertiary: "#4338CA"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#E0E7FF"
    on-tertiary-container: "#312E81"
    positive: "#047857"
    on-positive: "#FFFFFF"
    positive-container: "#D1FAE5"
    on-positive-container: "#064E3B"
    pending: "#B45309"
    on-pending: "#FFFFFF"
    pending-container: "#FEF3C7"
    on-pending-container: "#78350F"
    error: "#B91C1C"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#7F1D1D"
    surface: "#F1F5F9"
    on-surface: "#0F172A"
    surface-elevated: "#FFFFFF"
    on-surface-elevated: "#0F172A"
    surface-glass: "#FFFFFF"
    on-surface-glass: "#0F172A"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#E2E8F0"
    surface-container: "#CBD5E1"
    surface-container-high: "#94A3B8"
    on-surface-variant: "#475569"
    outline: "#CBD5E1"
    outline-strong: "#94A3B8"
```

## Typography

**Wix Madefor Display** brings crisp, modern geometric authority to large INR totals and page headings. **Instrument Sans** handles controls, navigation, and dense financial details with high legibility. **Red Hat Mono** formats UPI handles and transaction references. All currency amounts, dates, and percentages use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.025em
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  display-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.02em
  display-md-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.01em
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0em
```

## Layout & Spacing

Mobile-first single-column layout for a `390 × 844` pt phone frame with safe-area padding (`pb-24` above the floating glass bottom navigation) and clean modular spacing.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

**Glassmorphism** — Translucent frosted-glass panels (`bg-dark-surface-glass/70 backdrop-blur-md`) layered over subtle radial blue ambient glows on the deep midnight-navy canvas, framed by crisp `1px` luminous borders (`border-dark-outline-strong/60`).

## Shapes

Modern rounded geometry (`12px`–`20px` for glass cards, `24px` top corners for bottom sheets, `9999px` pills for actions and segmented controls).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Smooth, restrained transitions for tab switches, glass sheet reveals, and interactive press states.

```yaml
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, modern, and confident.
- **Numbers & Currency:** INR formatting (`₹90,750`, `₹1,50,000`), signed amounts (`−₹385`, `+₹72,000`), and `tabular-nums`.
- **UPI Transparency:** Present detected UPI payments as detected activity awaiting user review.
