# BFHL — Node Hierarchy Explorer

A full-stack submission for the **SRM Full Stack Engineering Challenge**.

## Features

- **POST /bfhl** REST API that processes node relationship strings
- Validates entries, detects duplicates, builds hierarchical trees
- Detects cycles using DFS (gray/black coloring)
- Calculates tree depth (node count on longest root-to-leaf path)
- Handles diamond graphs (first-parent wins), pure cycles (lex smallest root)
- Fully CORS-enabled, responds in well under 3 seconds

## Stack

| Layer     | Tech              |
|-----------|-------------------|
| Backend   | Node.js + Express |
| Frontend  | Vanilla HTML/CSS/JS |
| Hosting   | Render / Railway  |

## Local Development

```bash
npm install
npm start          # http://localhost:3000
```

The frontend is served at `/` and the API is at `POST /bfhl`.

## API Usage

```bash
curl -X POST http://localhost:3000/bfhl \
  -H "Content-Type: application/json" \
  -d '{"data": ["A->B","A->C","B->D","X->Y","Y->Z","Z->X","hello"]}'
```

## Processing Rules Implemented

1. ✅ Trim whitespace, then validate `X->Y` pattern (single uppercase only)
2. ✅ Self-loops (`A->A`) treated as invalid
3. ✅ First occurrence of duplicate edges used; subsequent pushed to `duplicate_edges`
4. ✅ Diamond / multi-parent: first-encountered parent wins
5. ✅ Cycle detection via DFS; `has_cycle: true`, `tree: {}`, no `depth` field
6. ✅ Depth = number of nodes on longest root-to-leaf path
7. ✅ `largest_tree_root` tiebreaker: lexicographically smaller root wins

## Hosting

Deploy to Render (free tier):
1. Create new **Web Service** → connect this repo
2. Build command: `npm install`
3. Start command: `node server.js`
4. Environment: `NODE_ENV=production`
