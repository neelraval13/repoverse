# RepoVerse

**Every repository is a universe.**

Explore any public GitHub repository as an interactive solar system: the repository is the sun, programming languages are planets sized by reported byte counts, and top contributors are stars.

## Features

- Public GitHub repository lookup with no API keys
- Animated orbital map and interactive object inspector
- Repository stars, forks, open issues plus pull requests, and language breakdown
- Pause, zoom, and reset controls
- Clearly labeled fictional offline demo
- Responsive, dependency-free HTML, CSS, and JavaScript

## Run locally

Clone the repository and open `index.html` in a modern browser. For a local HTTP server, run `python3 -m http.server 8000` from the repository root and open http://localhost:8000.

The demo does not require an internet connection. Live repository lookups require access to the public GitHub REST API and are subject to its unauthenticated rate limits. Private repositories are not supported.

## Deploy on Vercel

Import this repository into Vercel. Use the Other framework preset, the repository root as the output directory, and no install or build command. The included `vercel.json` sets the static deployment configuration.

## Project structure

- `index.html` — layout and styles
- `app.js` — API handling, orbital visualization, and interactions
- `vercel.json` — static deployment configuration

## Event context

The base application was prepared before the Ship and Tell session; any feature implemented at the event can be identified separately in the commit history.

## License

MIT
