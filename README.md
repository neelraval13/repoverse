# RepoVerse

**Every repository is a universe.**

Explore any public GitHub repository as an interactive solar system: the repository is the sun, programming languages are orbiting logo badges sized by reported byte counts, and top contributors appear as their GitHub profile avatars.

## Features

- Public GitHub repository lookup with no API keys
- Perspective-projected 3D orbital map, drag rotation, pinch/wheel zoom and interactive object inspector
- Repository stars, forks, open issues plus pull requests, and language breakdown
- Language logos from [Devicon](https://devicon.dev/) (pinned SVG assets via jsDelivr) and contributor avatars from the GitHub API, with text fallbacks if images cannot be loaded
- Pause, zoom, and reset controls
- Automatically loads GitHub's daily #1 trending repository, with the top five as shortcuts
- Responsive, dependency-free HTML, CSS, and JavaScript

## Run locally

Clone the repository and open `index.html` in a modern browser. For a local HTTP server, run `python3 -m http.server 8000` from the repository root and open http://localhost:8000.

Live repository lookups require internet access and are subject to the public GitHub REST API's unauthenticated rate limits. The deployed /api/trending Vercel function retrieves the official daily trending page; local static serving or upstream failures fall back to a clearly labeled list of real featured repositories. No fictional demo data is used. Private repositories are not supported.

## Deploy on Vercel

Import this repository into Vercel. Use the Other framework preset, the repository root as the output directory, and no install or build command. The included `vercel.json` sets the static deployment configuration.

## Project structure

- `index.html` — layout and styles
- `app.js` — API handling, orbital visualization, and interactions
- `api/trending.mjs` — cached daily ranking from GitHub's public Trending page
- `vercel.json` — static frontend deployment configuration

## Event context

The base application was prepared before the Ship and Tell session; any feature implemented at the event can be identified separately in the commit history.

## License

MIT
