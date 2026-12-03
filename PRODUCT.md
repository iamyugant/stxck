# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Self-directed retail investors researching their own money, from beginners to confident do-it-yourselfers. They want an analyst's reasoning without the jargon, and a safe way to practise an idea before putting real money behind it. They open the app on a phone or a laptop, ask a question about a company or the market, and want to understand it well enough to decide for themselves. (Confirmed by the user.)

## Product Purpose

Stxck is an AI stock analyst you talk to. It answers market questions in plain English, backed by live data calls the user can watch it make, and it lets the user act on an answer: add the ticker to a watchlist, set a price alert, backtest the idea, or buy it in a $100,000 paper portfolio. It is research and education, not investment advice, and no brokerage is connected. Success is a user who understands a stock better after one conversation and can trace every number to its source.

## Positioning

Answers are never a dead end and never unsourced. Every market number comes from a visible tool call, never from the model's memory, and every analysis ends in one-tap actions. A general chatbot answers from memory; a brokerage app shows a chart and no argument. Stxck shows both the case for a stock and the case against it, and lets the user practise the decision.

## Operating Context

- Ask in a chat thread; the analyst streams its status, summarised reasoning, tool steps, cards, text and sources as they arrive.
- Supporting views: screener (42 US large caps), charts, paper portfolio, chat history, ⌘K command palette, settings.
- Runs on desktop and phone (375px up). Free hosting means the first request after idle takes about 30 seconds.
- Demo mode, with templated answers on live data, is the default state for most visitors until an Anthropic API key is configured.

## Capabilities and Constraints

- React 19 + Vite frontend, Express 5 backend, Claude agent with 11 market tools, Yahoo Finance data, accounts with email and password, data kept in the user's browser. Single container, deployed on Render.
- Interface language is English. Satoshi (400/500/700) is the interface typeface, loaded from Fontshare.
- Terminology: the product is written "Stxck" with a capital S in text; the logo is lowercase "stxck". Gains are "up", losses "down".
- Not built: billing (the Pro tier is a waitlist), cross-device sync, server-side alerts, options, crypto or non-US listings.
- Open: nothing is measured yet. There is no analytics, so no usage numbers exist to quote.

## Brand Commitments

A brand kit was built on 2026-12-02 and is binding for this redesign. See `brand/GUIDELINES.md`: the crossover-x logo, the Electric Blue / Coral Orange / Teal / Charcoal Blue / Slate Gray / White / Ivory / Charcoal Black palette (`brand/tokens.css`), Satoshi, and the usage rules and contrast limits in the guidelines. Teal means up, Coral means down, Blue means action.

## Evidence on Hand

- Brand kit: `brand/` (logo, icons, palette, guidelines, presentation board).
- Screenshots of the previous design: `docs/screenshots/`.
- Live site: https://stxck.onrender.com. Public source: https://github.com/iamyugant/stxck.
- No testimonials, customers, usage figures, press or case studies exist. Future work must not invent any.

## Product Principles

1. Show the work. Nothing is stated that the interface cannot trace to a source.
2. An answer is a launchpad: research and action live on one surface.
3. Both sides of every argument, never only the upside.
4. Practise before you risk: paper money is a first-class feature, not a footnote.
5. Degrade honestly. Stale data is labelled in place, and the product stays usable with no AI key.

## Accessibility & Inclusion

Targets WCAG 2.2 AA for text. Known constraints from the brand palette (measured, in `brand/GUIDELINES.md`): white on Electric Blue is 3.65:1, and Coral and Teal fail as text on light backgrounds, so gain/loss on light surfaces needs a marker plus dark text. The app is dark-first, where every palette colour passes. Respects `prefers-reduced-motion`.
