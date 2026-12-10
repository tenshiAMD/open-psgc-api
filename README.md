# open-psgc-api

[![open-psgc-api](https://github.com/tenshiAMD/open-psgc-api/badge.svg)](https://github.com/tenshiAMD/open-psgc-api/)

Philippine Standard Geographic Code (PSGC) API built as a static JSON and HTML REST-like data provider.

## Live Documentation & API

- Website / API Root: [https://enshiamd.github.io/open-psgc-api/](https://tenshiamd.github.io/open-psgc-api/)
- OpenAPI / Swagger Docs available in `public/docs.json`.

## Prerequisites

- Node.js
- npm

## Installation

```bash
npm install
```

## Data Generation Pipeline

The API data is generated from raw PSGC CSV data through a two-step build process:

1. **Convert CSV to JSON:**

2. **Generate Static JSON & HTML Endpoints:**
   ```bash
   npm run build -- ./tmp/data.json
   ```

## Local Development & Serving

To start a local static server serving the generated API files in `public/`:

```bash
npm start
```

## Testing

```bash
bin/cleanup.sh
npm test
```

## Developer & Agent Guide

See [AGENTS.md](./AGENTS.md) for detailed architecture, script breakdowns, geographic levels, data cleaning rules, and generation logic.
