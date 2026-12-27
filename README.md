# Dashboard Demo

A generic daily brief dashboard demo, built with React, shadcn/ui, Tailwind CSS and Vite.

Live site: https://yuzu-muse.github.io/spaces/dashboard-demo/

More demos: https://yuzu-muse.github.io/

## About this demo

This is a static front-end demo. All headlines, weather, events, tasks and counts are placeholder data defined in `src/App.tsx`. Nothing is fetched from a live source, and the refresh button only simulates a reload with skeleton placeholders before showing the same data again.

Features shown:

- Sticky header with the current date and a refresh button with a skeleton loading state
- At-a-glance stat cards for weather, events, tasks and unread items, following the shadcn SectionCards pattern with badges
- Brief sections for AI news, tech news, school and personal items, built from shadcn Item rows with source badges and times
- Section filter chips
- A calendar section with month and agenda views over placeholder events
- A weekend weather strip
- An empty state example

The design uses a zinc dark theme, JetBrains Mono, sharp corners throughout and Lucide icons. The layout is responsive across mobile, tablet and desktop widths.

## Run locally

```sh
bun install
bun run dev
```

## Build

```sh
bun run build
```

The site deploys to GitHub Pages through the workflow in `.github/workflows/deploy.yml` on every push to `main`.
