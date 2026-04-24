const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ──────────────────────────── Identity ────────────────────────────
const USER_ID = "ankitkumar_11022005";   // fullname_ddmmyyyy
const EMAIL_ID = "ak5944@srmist.edu.in"; // your college email
const COLLEGE_ROLL_NUMBER = "RA2311029010011";         // your roll number

// ──────────────────────────── Validation ────────────────────────────
const NODE_PATTERN = /^[A-Z]->[A-Z]$/;

function classifyEntries(data) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const validEdges = [];
  const seenEdges = new Set();

  for (const raw of data) {
    // Trim whitespace first, then validate
    const entry = typeof raw === "string" ? raw.trim() : String(raw).trim();

    // Check valid format: single uppercase -> single uppercase, no self-loops
    if (!NODE_PATTERN.test(entry) || entry[0] === entry[3]) {
      invalidEntries.push(entry === raw ? entry : raw); // keep original for display
      continue;
    }

    // Duplicate check
    if (seenEdges.has(entry)) {
      if (!duplicateEdges.includes(entry)) {
        duplicateEdges.push(entry);
      }
      continue;
    }

    seenEdges.add(entry);
    validEdges.push(entry);
  }

  return { validEdges, invalidEntries, duplicateEdges };
}

// ──────────────────────────── Graph Building ────────────────────────────
function buildGraph(validEdges) {
  // childParentMap: child -> first parent that claimed it
  const childParentMap = new Map(); // child -> parent
  const adjacency = new Map(); // parent -> [children...]
  const allNodes = new Set();

  for (const edge of validEdges) {
    const [parent, child] = edge.split("->");

    allNodes.add(parent);
    allNodes.add(child);

    // Diamond/multi-parent: first parent wins
    if (childParentMap.has(child)) {
      // silently discard subsequent parent edges
      continue;
    }

    childParentMap.set(child, parent);

    if (!adjacency.has(parent)) adjacency.set(parent, []);
    adjacency.get(parent).push(child);
  }

  return { adjacency, childParentMap, allNodes };
}

// ──────────────────────────── Connected Components ────────────────────────────
function getComponents(adjacency, childParentMap, allNodes) {
  const visited = new Set();
  const components = [];

  function dfsCollect(node, component) {
    if (visited.has(node)) return;
    visited.add(node);
    component.add(node);

    // traverse children
    const children = adjacency.get(node) || [];
    for (const child of children) dfsCollect(child, component);

    // traverse parent (to find disconnected siblings in same tree)
    const parent = childParentMap.get(node);
    if (parent && !visited.has(parent)) dfsCollect(parent, component);
  }

  for (const node of allNodes) {
    if (!visited.has(node)) {
      const component = new Set();
      dfsCollect(node, component);
      components.push(component);
    }
  }

  return components;
}

// ──────────────────────────── Cycle Detection ────────────────────────────
function hasCycle(root, adjacency) {
  const color = new Map(); // 0=white, 1=gray, 2=black

  function dfs(node) {
    color.set(node, 1); // gray / in-stack
    for (const child of (adjacency.get(node) || [])) {
      const c = color.get(child) || 0;
      if (c === 1) return true;  // back edge → cycle
      if (c === 0 && dfs(child)) return true;
    }
    color.set(node, 2); // black / done
    return false;
  }

  return dfs(root);
}

// ──────────────────────────── Tree Depth Calculation ────────────────────────────
function calcDepth(node, adjacency) {
  const children = adjacency.get(node) || [];
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map(c => calcDepth(c, adjacency)));
}

// ──────────────────────────── Tree Serialization ────────────────────────────
function buildTree(node, adjacency) {
  const obj = {};
  for (const child of (adjacency.get(node) || [])) {
    obj[child] = buildTree(child, adjacency);
  }
  return obj;
}

// ──────────────────────────── Main Processing ────────────────────────────
function processData(data) {
  const { validEdges, invalidEntries, duplicateEdges } = classifyEntries(data);
  const { adjacency, childParentMap, allNodes } = buildGraph(validEdges);
  const components = getComponents(adjacency, childParentMap, allNodes);

  const hierarchies = [];

  for (const component of components) {
    // Find root(s): nodes that never appear as a child
    const roots = [...component].filter(n => !childParentMap.has(n));

    let root;
    if (roots.length > 0) {
      root = roots.sort()[0]; // lexicographically smallest root
    } else {
      // Pure cycle — no real root; use lex smallest node
      root = [...component].sort()[0];
    }

    if (hasCycle(root, adjacency)) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
    } else {
      const tree = { [root]: buildTree(root, adjacency) };
      const depth = calcDepth(root, adjacency);
      hierarchies.push({ root, tree, depth });
    }
  }

  // ── Summary ──
  const nonCyclicTrees = hierarchies.filter(h => !h.has_cycle);
  const cyclicGroups = hierarchies.filter(h => h.has_cycle);

  let largestTreeRoot = "";
  let maxDepth = -Infinity;

  for (const h of nonCyclicTrees) {
    if (
      h.depth > maxDepth ||
      (h.depth === maxDepth && h.root < largestTreeRoot)
    ) {
      maxDepth = h.depth;
      largestTreeRoot = h.root;
    }
  }

  const summary = {
    total_trees: nonCyclicTrees.length,
    total_cycles: cyclicGroups.length,
    largest_tree_root: largestTreeRoot,
  };

  return {
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary,
  };
}

// ──────────────────────────── Routes ────────────────────────────
app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: "Request body must contain a 'data' array." });
    }

    const result = processData(data);
    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

// Serve frontend on root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅  Server running at http://localhost:${PORT}`));
