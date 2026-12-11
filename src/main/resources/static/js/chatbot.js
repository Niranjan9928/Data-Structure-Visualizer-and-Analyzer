/* ===== Student Data Structures Tutor Chatbot ===== */
(function () {
  const MAX_HIST = 14;
  let history = [];
  let activeQuiz = null;
  let initialized = false;

  const CHIPS_BY_VIEW = {
    STACK: ['Explain my stack', 'Stack vs Queue', 'Infix to postfix A+B*C', 'Valid parentheses code'],
    QUEUE: ['Explain my queue', 'Circular queue vs Queue', 'Queue using 2 stacks', 'Time complexity of Queue'],
    LINKED_LIST: ['Explain my linked list', 'Array vs Linked List', 'Reverse a linked list', 'Detect cycle in list'],
    BST: ['Analyze my BST', 'BST time complexity', 'AVL rotations explained', 'Trace BST 50, 30, 70, 20, 40'],
    GRAPH: ['Analyze my graph', 'BFS vs DFS', 'How Dijkstra works', 'Prim vs Kruskal'],
    SORT: ['Analyze my array', 'Merge Sort vs Quick Sort', 'Trace bubble sort 5, 2, 8, 1', 'Sorting time complexities'],
    DEFAULT: ['Stack vs Queue', 'Array vs Linked List', 'Trace BST 10, 5, 15, 3', 'Practice quiz']
  };

  const QUIZZES = [
    { q: 'Which data structure is used internally by **BFS (Breadth-First Search)** and **Recursion (call stack)** respectively?', opts: ['A) Stack, Queue', 'B) Queue, Stack', 'C) Heap, Tree', 'D) Array, Graph'], ans: 'B', exp: 'BFS explores level-by-level using a **Queue (FIFO)**, whereas function calls / recursion use the **Call Stack (LIFO)**.' },
    { q: 'What is the **worst-case** time complexity of searching in an unbalanced **Binary Search Tree (BST)** of n nodes?', opts: ['A) O(1)', 'B) O(log n)', 'C) O(n)', 'D) O(n log n)'], ans: 'C', exp: 'If elements are inserted in sorted order, a BST degenerates into a skewed chain of height n, making search **O(n)**. Balanced BSTs (AVL/Red-Black) guarantee **O(log n)**.' },
    { q: 'Which sorting algorithm has **O(n log n)** worst-case time complexity and is **stable**, using O(n) extra space?', opts: ['A) Quick Sort', 'B) Heap Sort', 'C) Merge Sort', 'D) Insertion Sort'], ans: 'C', exp: '**Merge Sort** guarantees O(n log n) in best, average, and worst cases and preserves relative order (stable), using O(n) auxiliary space.' },
    { q: 'In a singly linked list with only a `head` pointer, what is the time complexity to **insert at the end (tail)**?', opts: ['A) O(1)', 'B) O(log n)', 'C) O(n)', 'D) O(n²)',], ans: 'C', exp: 'Without a `tail` pointer, you must traverse all n nodes from `head` to reach the last node, which takes **O(n)** time.' },
    { q: 'Which traversal of a **Binary Search Tree (BST)** always produces elements in **sorted ascending order**?', opts: ['A) Pre-order', 'B) In-order', 'C) Post-order', 'D) Level-order'], ans: 'B', exp: '**In-order** traversal visits Left → Root → Right. Because left < root < right in a BST, it outputs values in sorted ascending order.' },
    { q: 'Which algorithm finds shortest paths from a single source in a graph with **non-negative** edge weights?', opts: ['A) Kruskal', 'B) Dijkstra', 'C) DFS', 'D) Prim'], ans: 'B', exp: '**Dijkstra’s algorithm** greedily settles the closest unvisited vertex and relaxes outgoing edges, assuming all edge weights are ≥ 0.' }
  ];

  /* ---------------- Interactive Solvers ---------------- */
  function extractNumbers(text) {
    const cleaned = text.replace(/size\s*=?\s*\d+/gi, '');
    const m = cleaned.match(/-?\d+(\.\d+)?/g);
    return m ? m.map(Number) : [];
  }

  function solveInfixToPostfix(exprRaw) {
    const tokens = exprRaw.replace(/\s+/g, '').match(/[A-Za-z0-9]+|[+\-*/^()]/g);
    if (!tokens || tokens.length < 3) return null;
    const prec = { '^': 3, '*': 2, '/': 2, '+': 1, '-': 1 };
    const rightAssoc = { '^': true };
    const st = [], out = [], trace = [];
    for (const t of tokens) {
      if (/^[A-Za-z0-9]+$/.test(t)) {
        out.push(t);
      } else if (t === '(') {
        st.push(t);
      } else if (t === ')') {
        while (st.length && st[st.length - 1] !== '(') out.push(st.pop());
        if (st.length && st[st.length - 1] === '(') st.pop();
      } else if (prec[t]) {
        while (st.length && st[st.length - 1] !== '(' &&
          (prec[st[st.length - 1]] > prec[t] || (prec[st[st.length - 1]] === prec[t] && !rightAssoc[t]))) {
          out.push(st.pop());
        }
        st.push(t);
      }
      trace.push(`Read \`${t}\` → Stack: \`[${st.join(' ') || 'empty'}]\` | Output: \`${out.join(' ')}\``);
    }
    while (st.length) {
      const op = st.pop();
      if (op !== '(') out.push(op);
    }
    return `**Infix → Postfix Conversion**\nExpression: \`${tokens.join(' ')}\`\n\n**Step-by-step trace:**\n${trace.map(l => `- ${l}`).join('\n')}\n\n**Postfix Result:** \`${out.join(' ')}\` (or \`${out.join('')}\`)`;
  }

  function solvePostfixEval(exprRaw) {
    const tokens = exprRaw.trim().split(/\s+/);
    if (tokens.length < 3) return null;
    const st = [], trace = [];
    for (const t of tokens) {
      if (/^-?\d+(\.\d+)?$/.test(t)) {
        st.push(Number(t));
        trace.push(`Push \`${t}\` → Stack: \`[${st.join(', ')}]\``);
      } else if (/^[+\-*/^]$/.test(t)) {
        if (st.length < 2) return `Invalid postfix expression near operator \`${t}\` (stack underflow).`;
        const b = st.pop(), a = st.pop();
        const res = t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : t === '/' ? a / b : Math.pow(a, b);
        st.push(Number.isInteger(res) ? res : Number(res.toFixed(4)));
        trace.push(`Pop \`${a}\` and \`${b}\`, compute \`${a} ${t} ${b} = ${st[st.length - 1]}\` → Stack: \`[${st.join(', ')}]\``);
      }
    }
    if (st.length !== 1) return null;
    return `**Postfix Evaluation**\nExpression: \`${tokens.join(' ')}\`\n\n${trace.map(l => `- ${l}`).join('\n')}\n\n**Final Answer:** \`${st[0]}\``;
  }

  function solveBstBuild(nums) {
    if (nums.length < 2 || nums.length > 20) return null;
    let root = null;
    const ins = (n, v) => {
      if (!n) return { v, l: null, r: null };
      if (v < n.v) n.l = ins(n.l, v);
      else if (v > n.v) n.r = ins(n.r, v);
      return n;
    };
    const unique = [...new Set(nums)];
    unique.forEach(v => { root = ins(root, v); });
    const ino = [], pre = [], post = [], lvl = [];
    const wIn = n => { if (n) { wIn(n.l); ino.push(n.v); wIn(n.r); } };
    const wPre = n => { if (n) { pre.push(n.v); wPre(n.l); wPre(n.r); } };
    const wPost = n => { if (n) { wPost(n.l); wPost(n.r); post.push(n.v); } };
    const q = root ? [root] : [];
    while (q.length) { const n = q.shift(); lvl.push(n.v); if (n.l) q.push(n.l); if (n.r) q.push(n.r); }
    wIn(root); wPre(root); wPost(root);
    const height = n => !n ? 0 : 1 + Math.max(height(n.l), height(n.r));
    return `**BST Trace for \`[${unique.join(', ')}]\`**\n- **Root:** \`${root.v}\`\n- **Height (nodes):** \`${height(root)}\` (edges: \`${height(root) - 1}\`)\n- **In-order (sorted):** \`${ino.join(' → ')}\`\n- **Pre-order:** \`${pre.join(' → ')}\`\n- **Post-order:** \`${post.join(' → ')}\`\n- **Level-order (BFS):** \`${lvl.join(' → ')}\``;
  }

  function solveSortTrace(algo, nums) {
    if (nums.length < 2 || nums.length > 15) return null;
    const a = nums.slice(), lines = [];
    let cmp = 0, sw = 0;
    if (algo === 'selection') {
      for (let i = 0; i < a.length - 1; i++) {
        let m = i;
        for (let j = i + 1; j < a.length; j++) { cmp++; if (a[j] < a[m]) m = j; }
        if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; sw++; }
        lines.push(`Pass ${i + 1}: \`[${a.join(', ')}]\` (min placed at index ${i})`);
      }
    } else if (algo === 'insertion') {
      for (let i = 1; i < a.length; i++) {
        const key = a[i]; let j = i - 1;
        while (j >= 0) { cmp++; if (a[j] > key) { a[j + 1] = a[j]; sw++; j--; } else break; }
        a[j + 1] = key;
        lines.push(`Insert \`${key}\`: \`[${a.join(', ')}]\``);
      }
    } else {
      for (let i = 0; i < a.length - 1; i++) {
        let swapped = false;
        for (let j = 0; j < a.length - i - 1; j++) {
          cmp++;
          if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; sw++; swapped = true; }
        }
        lines.push(`Pass ${i + 1}: \`[${a.join(', ')}]\``);
        if (!swapped) break;
      }
    }
    const label = algo === 'selection' ? 'Selection Sort' : algo === 'insertion' ? 'Insertion Sort' : 'Bubble Sort';
    return `**${label} Dry Run** on \`[${nums.join(', ')}]\`\n\n${lines.map(l => `- ${l}`).join('\n')}\n\n**Sorted:** \`[${a.join(', ')}]\` (${cmp} comparisons, ${sw} swaps)`;
  }

  function solveBinarySearch(target, arr) {
    if (arr.length < 2) return null;
    const sorted = arr.slice().sort((a, b) => a - b);
    let l = 0, r = sorted.length - 1, step = 1;
    const lines = [];
    while (l <= r) {
      const mid = (l + r) >> 1;
      lines.push(`Step ${step++}: \`low=${l}, high=${r}, mid=${mid}\` → \`arr[${mid}] = ${sorted[mid]}\``);
      if (sorted[mid] === target) {
        lines.push(`Found \`${target}\` at index \`${mid}\`!`);
        break;
      } else if (sorted[mid] < target) {
        l = mid + 1;
      } else {
        r = mid - 1;
      }
    }
    if (l > r) lines.push(`\`${target}\` is not in the array.`);
    return `**Binary Search for \`${target}\`** in \`[${sorted.join(', ')}]\`\n\n${lines.map(x => `- ${x}`).join('\n')}\n\n**Time Complexity:** \`O(log n)\` | **Space:** \`O(1)\` iterative`;
  }

  function solveHashing(nums, size) {
    if (!nums.length || size < 2 || size > 31) return null;
    const table = Array(size).fill(null);
    const lines = [];
    for (const k of nums) {
      let h = ((k % size) + size) % size, probe = 0;
      const start = h;
      while (table[h] !== null && probe < size) {
        probe++;
        h = (start + probe) % size;
      }
      if (probe >= size) { lines.push(`Key \`${k}\`: table full!`); continue; }
      table[h] = k;
      lines.push(`Key \`${k}\` → \`${k} % ${size} = ${start}\`${probe ? ` (collision! probed +${probe} → slot **${h}**)` : ` → slot **${h}**`}`);
    }
    const slots = table.map((v, i) => `${i}:${v === null ? '_' : v}`).join(' | ');
    return `**Hash Table (Linear Probing, size ${size})**\n\n${lines.map(l => `- ${l}`).join('\n')}\n\n**Final Table:** \`[${slots}]\``;
  }

  /* ---------------- Live Workspace Inspector ---------------- */
  function inspectCurrent(ctx) {
    if (!ctx || !ctx.type || !ctx.state) {
      return `Open any structure from the sidebar (**Stack, Queue, Linked List, BST, Graph, or Sorting**) and ask **"Analyze my structure"** — I’ll inspect your live elements, height, traversals, or best algorithms!`;
    }
    const t = ctx.type, s = ctx.state, n = ctx.size || 0;
    if (t === 'STACK') {
      const it = s.items || [];
      if (!it.length) return `Your stack **"${ctx.name}"** is currently empty. Try pushing a few values! Remember: **LIFO** (Last-In, First-Out) — \`push\` and \`pop\` both run in **O(1)** time.`;
      return `**Live Stack Analysis — "${ctx.name}"**\n- **Size:** ${it.length} item(s)\n- **Bottom (index 0):** \`${it[0]}\`\n- **Top (index ${it.length - 1}):** \`${it[it.length - 1]}\` ← next to be popped\n- **Push / Pop / Peek:** \`O(1)\` | **Search:** \`O(n)\``;
    }
    if (t === 'QUEUE') {
      const it = s.items || [];
      if (!it.length) return `Your queue **"${ctx.name}"** is empty. Enqueue values from the controls! Remember: **FIFO** (First-In, First-Out).`;
      return `**Live Queue Analysis — "${ctx.name}"**\n- **Size:** ${it.length} item(s)\n- **Front (next out):** \`${it[0]}\`\n- **Rear (last in):** \`${it[it.length - 1]}\`\n- **Enqueue / Dequeue:** \`O(1)\` (with linked list or circular buffer) | **Search:** \`O(n)\``;
    }
    if (t === 'LINKED_LIST') {
      const it = s.items || [];
      if (!it.length) return `Your linked list **"${ctx.name}"** is empty. Insert at head or tail to create nodes!`;
      return `**Live Linked List Analysis — "${ctx.name}"**\n- **Length:** ${it.length} node(s)\n- **Head:** \`${it[0]}\` | **Tail:** \`${it[it.length - 1]}\`\n- **Chain:** \`${it.join(' → ')} → NULL\`\n- **Insert Head:** \`O(1)\` | **Insert At / Search / Delete:** \`O(n)\``;
    }
    if (t === 'BST') {
      if (!s.root) return `Your BST **"${ctx.name}"** is empty. Insert a number to create the root!`;
      const ino = [], pre = [], post = [];
      const wIn = x => { if (x) { wIn(x.l); ino.push(x.v); wIn(x.r); } };
      const wPre = x => { if (x) { pre.push(x.v); wPre(x.l); wPre(x.r); } };
      const wPost = x => { if (x) { wPost(x.l); wPost(x.r); post.push(x.v); } };
      const h = x => !x ? 0 : 1 + Math.max(h(x.l), h(x.r));
      const leaves = x => !x ? 0 : (!x.l && !x.r ? 1 : leaves(x.l) + leaves(x.r));
      const isBal = x => {
        if (!x) return true;
        return Math.abs(h(x.l) - h(x.r)) <= 1 && isBal(x.l) && isBal(x.r);
      };
      wIn(s.root); wPre(s.root); wPost(s.root);
      return `**Live BST Analysis — "${ctx.name}"**\n- **Nodes:** ${n} | **Height:** ${h(s.root)} nodes | **Leaf nodes:** ${leaves(s.root)}\n- **Root:** \`${s.root.v}\` | **Min:** \`${ino[0]}\` | **Max:** \`${ino[ino.length - 1]}\`\n- **Height-balanced?** ${isBal(s.root) ? 'Yes (AVL-balanced!)' : 'No (skewed — AVL rotations would rebalance it)'}\n- **In-order:** \`${ino.join(', ')}\`\n- **Pre-order:** \`${pre.join(', ')}\`\n- **Post-order:** \`${post.join(', ')}\``;
    }
    if (t === 'GRAPH') {
      const N = s.nodes || [], E = s.edges || [];
      if (!N.length) return `Your graph **"${ctx.name}"** is empty. Add nodes (e.g. \`A\`, \`B\`) and weighted edges!`;
      const deg = Object.fromEntries(N.map(id => [id, 0]));
      E.forEach(e => { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
      const seen = new Set([N[0]]), q = [N[0]];
      while (q.length) {
        const u = q.shift();
        E.forEach(e => {
          const v = e.a === u ? e.b : e.b === u ? e.a : null;
          if (v && !seen.has(v)) { seen.add(v); q.push(v); }
        });
      }
      const connected = seen.size === N.length;
      const degList = N.map(id => `${id}(${deg[id]})`).join(', ');
      return `**Live Graph Analysis — "${ctx.name}"**\n- **Vertices (V):** ${N.length} | **Edges (E):** ${E.length}\n- **Connected?** ${connected ? 'Yes (all nodes reachable)' : `No (${seen.size}/${N.length} reachable from ${N[0]})`}\n- **Node degrees:** \`${degList}\`\n- Try **BFS** (shortest unweighted hops), **DFS** (cycle/component check), or **Dijkstra** (lowest total weight).`;
    }
    if (t === 'SORT') {
      const it = s.items || [];
      if (!it.length) return `Your sorting array **"${ctx.name}"** is empty. Press **Random** or insert numbers!`;
      let sorted = true, inv = 0;
      for (let i = 0; i < it.length; i++) {
        for (let j = i + 1; j < it.length; j++) if (it[i] > it[j]) { sorted = false; inv++; }
      }
      const rec = sorted ? 'Already sorted — **Insertion Sort** finishes in **O(n)**!'
        : it.length <= 20 ? 'Small array — **Insertion Sort** or **Quick Sort** works great.'
        : 'Larger array — **Merge Sort**, **Quick Sort**, or **Heap Sort** (`O(n log n)`) will outperform `O(n²)` sorts.';
      return `**Live Array Analysis — "${ctx.name}"**\n- **Length (n):** ${it.length} | **Inversions:** ${inv}\n- **Min:** \`${Math.min(...it)}\` | **Max:** \`${Math.max(...it)}\`\n- **Recommendation:** ${rec}`;
    }
    return '';
  }

  /* ---------------- Knowledge Base Topics ---------------- */
  const TOPICS = [
    {
      keys: ['stack vs queue', 'queue vs stack', 'difference between stack and queue'],
      ans: `**Stack vs Queue**\n- **Stack (LIFO — Last In, First Out):** Insert (\`push\`) and remove (\`pop\`) happen at the **same end (top)**. Used in recursion, undo/redo, expression evaluation, balanced parentheses.\n- **Queue (FIFO — First In, First Out):** Insert (\`enqueue\`) at the **rear**, remove (\`dequeue\`) from the **front**. Used in BFS, CPU/print scheduling, buffering.\n- **Both:** \`O(1)\` insert/delete, \`O(n)\` search.`
    },
    {
      keys: ['array vs linked list', 'linked list vs array', 'difference between array and linked list'],
      ans: `**Array vs Linked List**\n- **Random Access:** Array is \`O(1)\` via index \`arr[i]\`; Linked List is \`O(n)\` (must traverse from head).\n- **Insert / Delete at Start:** Array is \`O(n)\` (shifting elements); Linked List is \`O(1)\`.\n- **Memory:** Array is contiguous & cache-friendly (fixed size unless dynamic); Linked List uses extra pointer memory per node (\`data + next\`) and allocates dynamically.`
    },
    {
      keys: ['bfs vs dfs', 'dfs vs bfs', 'breadth first vs depth first'],
      ans: `**BFS vs DFS**\n- **BFS (Breadth-First Search):** Uses a **Queue**. Explores level by level. Guarantees the **shortest path** in unweighted graphs. Space: \`O(V)\` (wide graphs use more memory).\n- **DFS (Depth-First Search):** Uses a **Stack** (or recursion). Goes as deep as possible before backtracking. Great for cycle detection, topological sort, and connected components.\n- **Time Complexity (both):** \`O(V + E)\` with adjacency list.`
    },
    {
      keys: ['merge sort vs quick sort', 'quick sort vs merge sort', 'quicksort vs mergesort'],
      ans: `**Merge Sort vs Quick Sort**\n- **Worst-Case Time:** Merge Sort is guaranteed \`O(n log n)\`; Quick Sort is \`O(n²)\` on bad pivots (though \`O(n log n)\` average).\n- **Space:** Merge Sort needs \`O(n)\` extra array; Quick Sort is **in-place** (\`O(log n)\` recursion stack).\n- **Stability:** Merge Sort is **stable**; standard Quick Sort is **unstable**.\n- **Practical tip:** Quick Sort is often faster in RAM due to cache locality; Merge Sort is preferred for linked lists and external sorting.`
    },
    {
      keys: ['bst vs avl', 'avl vs bst', 'avl tree', 'avl rotation', 'll rr lr rl'],
      ans: `**AVL Tree & Rotations (Self-Balancing BST)**\nAn **AVL Tree** maintains **Balance Factor = height(left) − height(right) ∈ {-1, 0, +1}** at every node so search/insert/delete stay **O(log n)**.\n\n**4 Rotation Cases when unbalanced:**\n- **LL (Left-Left):** Single **Right Rotation**\n- **RR (Right-Right):** Single **Left Rotation**\n- **LR (Left-Right):** **Left Rotation** on left child, then **Right Rotation** on node\n- **RL (Right-Left):** **Right Rotation** on right child, then **Left Rotation** on node`
    },
    {
      keys: ['red black', 'red-black', 'b tree', 'b-tree', 'b+ tree'],
      ans: `**Balanced Trees Overview**\n- **AVL Tree:** Strictly balanced (BF ∈ {-1,0,1}) → faster lookups, slightly more rotations on insert/delete.\n- **Red-Black Tree:** Roughly balanced (longest path ≤ 2× shortest) → fewer rotations, used in \`TreeMap\` / \`std::map\`.\n- **B-Tree / B+ Tree:** Multi-way balanced trees with high branching factor, minimizing disk reads — used in **databases and file systems** (like MySQL InnoDB indexes!).`
    },
    {
      keys: ['tree vs graph', 'graph vs tree'],
      ans: `**Tree vs Graph**\n- A **Tree** is a special connected **acyclic** graph with \`n\` nodes and exactly \`n - 1\` edges, a root, and unique paths between nodes.\n- A **Graph** can have **cycles**, disconnected components, directed or weighted edges, and no single root.`
    },
    {
      keys: ['dijkstra vs bellman', 'bellman-ford', 'bellman ford', 'floyd warshall', 'floyd-warshall'],
      ans: `**Shortest Path Algorithms**\n- **Dijkstra:** Single-source, **non-negative** weights only. Time: \`O((V + E) log V)\` with min-heap.\n- **Bellman-Ford:** Single-source, **handles negative weights** and detects negative cycles! Time: \`O(V · E)\`.\n- **Floyd-Warshall:** **All-pairs** shortest paths using DP. Time: \`O(V³)\`, Space: \`O(V²)\`.`
    },
    {
      keys: ['prim vs kruskal', 'kruskal', 'prim', 'minimum spanning tree', 'mst'],
      ans: `**Minimum Spanning Tree (MST): Prim vs Kruskal**\nAn MST connects all \`V\` vertices using \`V - 1\` edges with minimum total weight (no cycles).\n- **Kruskal’s:** Sort all edges by weight, pick smallest that doesn’t form a cycle (**Union-Find / DSU**). Best for **sparse** graphs: \`O(E log E)\`.\n- **Prim’s:** Grow MST from a start vertex by greedily picking the cheapest edge to an unvisited vertex (**Min-Heap**). Best for **dense** graphs: \`O((V + E) log V)\`.`
    },
    {
      keys: ['adjacency matrix', 'adjacency list', 'represent graph'],
      ans: `**Graph Representations**\n- **Adjacency Matrix (V × V array):** Edge lookup \`O(1)\`, Space \`O(V²)\`. Best for **dense** graphs.\n- **Adjacency List (array of lists):** Iterating neighbors is \`O(deg(v))\`, Space \`O(V + E)\`. Best for **sparse** graphs (most real-world graphs).`
    },
    {
      keys: ['circular queue', 'deque', 'double ended queue', 'priority queue'],
      ans: `**Queue Variants**\n- **Circular Queue:** Wraps rear index back to 0 using \`(rear + 1) % capacity\`, fixing wasted space in array queues.\n- **Deque (Double-Ended Queue):** Insert & delete from **both** front and rear in \`O(1)\`.\n- **Priority Queue:** Elements leave by **highest/lowest priority** rather than arrival order — usually implemented with a **Binary Heap** (\`O(log n)\` insert/extract).`
    },
    {
      keys: ['doubly linked', 'circular linked', 'singly linked'],
      ans: `**Linked List Types**\n- **Singly Linked List:** \`[data | next]\`. Forward traversal only.\n- **Doubly Linked List:** \`[prev | data | next]\`. Forward & backward traversal; deleting a known node pointer is \`O(1)\`, at cost of 1 extra pointer.\n- **Circular Linked List:** Last node's \`next\` points back to \`head\` (used in round-robin scheduling).`
    },
    {
      keys: ['hash table', 'hashing', 'collision', 'chaining', 'linear probing', 'quadratic probing', 'load factor'],
      ans: `**Hash Tables & Collision Resolution**\nMaps keys to array indices via \`index = hash(key) % size\` for **O(1) average** lookup/insert/delete (worst-case \`O(n)\` if all keys collide).\n- **Separate Chaining:** Each bucket holds a linked list (or tree) of colliding keys.\n- **Open Addressing (Linear / Quadratic Probing, Double Hashing):** Stores all keys in the table itself; probes next free slot on collision.\n- **Load Factor (α = n / capacity):** Keep α < 0.75 by resizing & rehashing.`
    },
    {
      keys: ['heap', 'min heap', 'max heap', 'heapify', 'heap sort'],
      ans: `**Binary Heap & Heap Sort**\nA **Complete Binary Tree** stored compactly in an array:\n- Parent of \`i\`: \`(i - 1) / 2\` | Left: \`2i + 1\` | Right: \`2i + 2\`\n- **Max-Heap:** Parent ≥ children (root is max). **Min-Heap:** Parent ≤ children (root is min).\n- **Get Min/Max:** \`O(1)\` | **Insert / Extract:** \`O(log n)\` | **Build Heap:** \`O(n)\`\n- **Heap Sort:** Build max-heap + repeatedly swap root with end → \`O(n log n)\` time, \`O(1)\` extra space.`
    },
    {
      keys: ['trie', 'prefix tree'],
      ans: `**Trie (Prefix Tree)**\nTree where each edge represents a character, storing strings by shared prefixes.\n- **Insert / Search / StartsWith:** \`O(L)\` where \`L\` is word length (independent of dictionary size!).\n- **Use cases:** Autocomplete, spell checkers, IP routing.`
    },
    {
      keys: ['union find', 'disjoint set', 'dsu'],
      ans: `**Disjoint Set Union (Union-Find)**\nTracks non-overlapping sets with two operations:\n- **Find(x):** Finds set representative (uses **Path Compression**).\n- **Union(x, y):** Merges sets (uses **Union by Rank/Size**).\n- **Complexity:** Nearly \`O(1)\` amortized (\`O(α(n))\`), used in Kruskal's MST and cycle detection.`
    },
    {
      keys: ['topological sort', 'topo sort', 'kahn', 'dag'],
      ans: `**Topological Sort (DAGs only)**\nLinear ordering of vertices in a **Directed Acyclic Graph** where every directed edge \`u → v\` places \`u\` before \`v\`.\n- **Kahn’s Algorithm (BFS):** Repeatedly output nodes with **in-degree 0** and decrement neighbors' in-degrees. If fewer than \`V\` nodes are output, the graph has a cycle!\n- **DFS Method:** Push node to a stack after visiting all descendants; pop stack for topological order.\n- **Time:** \`O(V + E)\`.`
    },
    {
      keys: ['reverse linked list', 'reverse a linked list'],
      ans: `**Reverse a Singly Linked List** — Time \`O(n)\`, Space \`O(1)\`\n\`\`\`java\nListNode prev = null, curr = head;\nwhile (curr != null) {\n    ListNode next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n}\nreturn prev;\n\`\`\`\nKey idea: save \`curr.next\` before flipping \`curr.next = prev\`, then advance both pointers.`
    },
    {
      keys: ['detect cycle', 'cycle in linked list', 'floyd', 'tortoise and hare', 'middle of linked list'],
      ans: `**Floyd’s Slow & Fast Pointers (Linked List)** — Time \`O(n)\`, Space \`O(1)\`\n- **Detect Cycle:** Move \`slow\` by 1 step and \`fast\` by 2 steps. If \`fast == slow\`, a cycle exists; if \`fast\` hits \`null\`, no cycle.\n- **Find Middle:** When \`fast\` reaches the end, \`slow\` is at the middle node!\n\`\`\`java\nListNode slow = head, fast = head;\nwhile (fast != null && fast.next != null) {\n    slow = slow.next;\n    fast = fast.next.next;\n    if (slow == fast) return true;\n}\nreturn false;\n\`\`\``
    },
    {
      keys: ['valid parentheses', 'balanced parentheses', 'balanced brackets'],
      ans: `**Valid Parentheses (Using Stack)** — Time \`O(n)\`, Space \`O(n)\`\nPush opening brackets \`(\`, \`{\`, \`[\`. On a closing bracket, check if the stack top matches its pair; if empty or mismatched, return \`false\`.\n\`\`\`java\nStack<Character> st = new Stack<>();\nfor (char c : s.toCharArray()) {\n    if (c == '(') st.push(')');\n    else if (c == '{') st.push('}');\n    else if (c == '[') st.push(']');\n    else if (st.isEmpty() || st.pop() != c) return false;\n}\nreturn st.isEmpty();\n\`\`\``
    },
    {
      keys: ['queue using stack', 'queue using 2 stacks', 'stack using queue'],
      ans: `**Queue Using Two Stacks** — Amortized \`O(1)\` per operation\n- Use \`inStack\` for **enqueue** (just \`inStack.push(x)\`).\n- For **dequeue / peek**: if \`outStack\` is empty, pop all elements from \`inStack\` and push onto \`outStack\`, then pop from \`outStack\`.\n- Each element is moved at most once, giving **O(1) amortized** time!`
    },
    {
      keys: ['next greater element', 'monotonic stack'],
      ans: `**Next Greater Element (Monotonic Stack)** — Time \`O(n)\`, Space \`O(n)\`\nMaintain a **decreasing stack** of indices. When a larger element \`nums[i]\` arrives, pop smaller elements from the stack and record \`nums[i]\` as their next greater element.`
    },
    {
      keys: ['two sum', '2 sum'],
      ans: `**Two Sum (HashMap)** — Time \`O(n)\`, Space \`O(n)\`\nFor each \`nums[i]\`, check if \`target - nums[i]\` is already in a \`HashMap<value, index>\`.\n\`\`\`java\nMap<Integer, Integer> map = new HashMap<>();\nfor (int i = 0; i < nums.length; i++) {\n    int need = target - nums[i];\n    if (map.containsKey(need)) return new int[]{map.get(need), i};\n    map.put(nums[i], i);\n}\n\`\`\``
    },
    {
      keys: ['lowest common ancestor', 'lca', 'validate bst', 'height of binary tree', 'invert binary tree'],
      ans: `**Essential BST / Tree Coding Patterns**\n- **Tree Height:** \`1 + max(height(left), height(right))\` (\`O(n)\`).\n- **Validate BST:** Pass valid \`(min, max)\` bounds down recursion (\`O(n)\`).\n- **LCA in BST:** If both \`p, q < root\`, go left; if both \`> root\`, go right; otherwise \`root\` is the LCA (\`O(h)\`)!\n- **Invert Tree:** Swap \`root.left\` and \`root.right\` recursively.`
    },
    {
      keys: ['time complexity', 'space complexity', 'big o', 'big-o', 'complexity'],
      ans: `**Data Structures & Sorting Big-O Cheat Sheet**\n- **Array:** Access \`O(1)\`, Search \`O(n)\`, Insert/Del \`O(n)\`\n- **Stack / Queue:** Push/Pop/Enqueue/Dequeue \`O(1)\`, Search \`O(n)\`\n- **Linked List:** Insert Head \`O(1)\`, Search/Del \`O(n)\`\n- **Hash Table:** Search/Insert/Del \`O(1)\` avg (\`O(n)\` worst)\n- **BST (Balanced):** Search/Insert/Del \`O(log n)\` (\`O(n)\` worst if unbalanced)\n- **Binary Heap:** Peek \`O(1)\`, Insert/Extract \`O(log n)\`\n- **Sorting:** Bubble/Selection/Insertion \`O(n²)\`; Merge/Heap \`O(n log n)\`; Quick \`O(n log n)\` avg / \`O(n²)\` worst`
    },
    {
      keys: ['infix', 'postfix', 'prefix'],
      ans: `**Infix, Prefix & Postfix Expressions**\n- **Infix:** Operator between operands (\`A + B\`). Needs parentheses & precedence rules.\n- **Postfix (RPN):** Operator after operands (\`A B +\`). Evaluated in 1 pass using a **Stack**, no parentheses needed!\n- **Prefix:** Operator before operands (\`+ A B\`).\n\n*Tip:* Ask me \`infix to postfix A+B*C\` or \`evaluate postfix 2 3 * 5 +\` and I’ll solve it step-by-step!`
    },
    {
      keys: ['bubble sort', 'selection sort', 'insertion sort', 'merge sort', 'quick sort', 'sorting'],
      ans: `**Sorting Algorithms Summary**\n- **Bubble Sort:** Repeatedly swaps adjacent out-of-order pairs. \`O(n²)\` (or \`O(n)\` best if already sorted), stable, \`O(1)\` space.\n- **Selection Sort:** Finds min and places it at front. Always \`O(n²)\`, unstable, \`O(1)\` space (minimizes swaps).\n- **Insertion Sort:** Inserts each item into sorted left prefix. \`O(n²)\` worst, \`O(n)\` best, stable — great for small/nearly-sorted arrays.\n- **Merge Sort:** Divide & conquer merge. Always \`O(n log n)\`, stable, \`O(n)\` space.\n- **Quick Sort:** Partition around pivot. \`O(n log n)\` avg, \`O(n²)\` worst, \`O(log n)\` stack.\n\n*Tip:* Ask me \`trace bubble sort 5, 2, 8, 1\` to see a step-by-step dry run!`
    },
    {
      keys: ['bst', 'binary search tree', 'inorder', 'preorder', 'postorder', 'level order'],
      ans: `**Binary Search Tree (BST) & Traversals**\nProperty: **Left subtree < Node < Right subtree**.\n- **In-order (L, Root, R):** Gives sorted ascending output!\n- **Pre-order (Root, L, R):** Good for copying/serializing the tree.\n- **Post-order (L, R, Root):** Good for deleting/freeing nodes bottom-up.\n- **Level-order (BFS):** Visits level-by-level using a Queue.\n- **Delete 3 cases:** (1) Leaf → remove; (2) 1 child → replace with child; (3) 2 children → replace with **in-order successor** (smallest in right subtree).\n\n*Tip:* Ask \`trace bst 50, 30, 70, 20, 40\` or \`analyze my bst\`!`
    },
    {
      keys: ['graph', 'bfs', 'dfs', 'dijkstra'],
      ans: `**Graphs & Core Algorithms**\nA graph \`G = (V, E)\` models pairwise connections.\n- **BFS (Queue):** Level-order exploration, shortest path in unweighted graphs (\`O(V + E)\`).\n- **DFS (Stack/Recursion):** Deep exploration, cycle detection, components (\`O(V + E)\`).\n- **Dijkstra:** Shortest weighted path (non-negative weights, \`O((V + E) log V)\`).\n\n*Tip:* Try adding nodes and edges in the Graph workspace, or ask \`analyze my graph\`!`
    },
    {
      keys: ['stack', 'lifo'],
      ans: `**Stack (LIFO — Last In, First Out)**\nElements are added and removed only from the **top**.\n- **Operations:** \`push(x)\` \`O(1)\`, \`pop()\` \`O(1)\`, \`peek()\` \`O(1)\`, \`isEmpty()\` \`O(1)\`.\n- **Applications:** Function call stack, undo/redo, browser back button, DFS, postfix evaluation, bracket matching.`
    },
    {
      keys: ['queue', 'fifo'],
      ans: `**Queue (FIFO — First In, First Out)**\nElements enter at the **rear** (\`enqueue\`) and leave from the **front** (\`dequeue\`).\n- **Operations:** \`enqueue(x)\` \`O(1)\`, \`dequeue()\` \`O(1)\`, \`peek()\` \`O(1)\`.\n- **Applications:** BFS traversal, task/CPU scheduling, printer queues, level-order tree traversal.`
    },
    {
      keys: ['linked list', 'pointer', 'head', 'tail'],
      ans: `**Linked List**\nNodes stored non-contiguously, each holding \`value\` and \`next\` pointer(s).\n- **Pros:** \`O(1)\` insert/delete at head (or given pointer), dynamic size.\n- **Cons:** \`O(n)\` search/index access, extra memory for pointers, less cache-friendly than arrays.`
    },
    {
      keys: ['binary search'],
      ans: `**Binary Search**\nSearches a **sorted** array by halving the search interval each step: compare \`mid\` with \`target\`.\n- **Time:** \`O(log n)\` | **Space:** \`O(1)\` iterative.\n- *Try asking:* \`binary search 7 in 1, 3, 5, 7, 9, 11\``
    },
    {
      keys: ['recursion', 'dynamic programming', 'dp', 'memoization', 'tabulation', 'backtracking'],
      ans: `**Recursion, Backtracking & Dynamic Programming**\n- **Recursion:** Function solves smaller subproblems until a base case (uses the Call Stack).\n- **Backtracking:** Try a choice, recurse, and **undo** the choice if it fails (N-Queens, Sudoku, Subsets).\n- **Dynamic Programming (DP):** Overlapping subproblems + optimal substructure. Either **Top-Down Memoization** (recursion + cache) or **Bottom-Up Tabulation** (iterative table).`
    }
  ];

  function answerDsQuestion(raw, ctx) {
    const q = raw.trim();
    const low = q.toLowerCase();

    // 1. Active quiz answer check
    if (activeQuiz && /^[abcd]\b/i.test(q) && q.length <= 3) {
      const pick = q[0].toUpperCase();
      const right = pick === activeQuiz.ans;
      const ans = activeQuiz.ans, exp = activeQuiz.exp;
      activeQuiz = null;
      return `${right ? '**Correct!**' : `**Not quite** — the right option is **${ans}**.`}\n${exp}\n\nType \`quiz\` for another question!`;
    }

    // 2. Quiz request
    if (/\b(quiz|practice|test me|mcq)\b/.test(low)) {
      const item = QUIZZES[Math.floor(Math.random() * QUIZZES.length)];
      activeQuiz = item;
      return `**Practice Question:**\n${item.q}\n\n${item.opts.map(o => `- ${o}`).join('\n')}\n\n*Reply with **A**, **B**, **C**, or **D**!*`;
    }

    // 3. Live workspace analysis
    if (/\b(my |current |this )(structure|stack|queue|list|linked list|tree|bst|graph|array)\b/.test(low) ||
        /^(explain|analyze|inspect|check)\s+(my|current|this)/.test(low)) {
      return inspectCurrent(ctx);
    }

    // 4. Interactive Solvers
    // 4a. Infix -> Postfix
    if (low.includes('infix') && low.includes('postfix')) {
      const expr = q.replace(/.*(?:postfix|convert|expression|of|:)\s*/i, '').trim() || q.split(/\s+/).pop();
      const res = solveInfixToPostfix(expr);
      if (res) return res;
    }

    // 4b. Evaluate Postfix
    if ((low.includes('evaluate') || low.includes('solve') || low.includes('eval')) && low.includes('postfix')) {
      const m = q.match(/(?:postfix(?:\s+expression)?(?:\s+of)?[:\s]+)([0-9+\-*/^\s.]+)/i);
      if (m) {
        const res = solvePostfixEval(m[1]);
        if (res) return res;
      }
    }

    // 4c. Binary Search trace
    if (low.includes('binary search')) {
      const nums = extractNumbers(q);
      if (nums.length >= 3) {
        const res = solveBinarySearch(nums[0], nums.slice(1));
        if (res) return res;
      }
    }

    // 4d. Hash table probing trace
    if (low.includes('hash') && (low.includes('probing') || low.includes('size') || low.includes('mod'))) {
      const sizeMatch = q.match(/size\s*=?\s*(\d+)/i);
      const nums = extractNumbers(q);
      if (sizeMatch && nums.length >= 2) {
        const res = solveHashing(nums, parseInt(sizeMatch[1], 10));
        if (res) return res;
      }
    }

    // 4e. BST trace
    if ((low.includes('bst') || low.includes('inorder') || low.includes('preorder') || low.includes('postorder')) &&
        (low.includes('trace') || low.includes('insert') || low.includes('build') || low.includes('of '))) {
      const nums = extractNumbers(q);
      if (nums.length >= 2) {
        const res = solveBstBuild(nums);
        if (res) return res;
      }
    }

    // 4f. Sort dry-run trace
    if ((low.includes('trace') || low.includes('dry run') || low.includes('step')) && low.includes('sort')) {
      const nums = extractNumbers(q);
      if (nums.length >= 2) {
        const algo = low.includes('selection') ? 'selection' : low.includes('insertion') ? 'insertion' : 'bubble';
        const res = solveSortTrace(algo, nums);
        if (res) return res;
      }
    }

    // 5. Knowledge Base Weighted Search
    let best = null, bestScore = 0;
    for (const topic of TOPICS) {
      let score = 0;
      for (const k of topic.keys) {
        if (low.includes(k)) score += k.length + (k.includes(' ') ? 6 : 0);
      }
      if (score > bestScore) { bestScore = score; best = topic; }
    }
    if (best && bestScore > 0) return best.ans;

    // 6. Greetings / Help
    if (/^(hi|hello|hey|help|what can you do)\b/i.test(low)) {
      return `Hi! I’m your **Data Structures Tutor**. Here is how I can help:\n- **Concepts & Comparisons:** *"Stack vs Queue"*, *"AVL rotations"*, *"BFS vs DFS"*\n- **Step-by-step Solvers:**\n  - \`infix to postfix (A+B)*C\`\n  - \`evaluate postfix 2 3 * 5 +\`\n  - \`trace bst 50, 30, 70, 20, 40\`\n  - \`trace bubble sort 5, 2, 8, 1\`\n  - \`binary search 7 in 1, 3, 5, 7, 9\`\n- **Live Inspection:** *"Analyze my BST"* or *"Explain my graph"*\n- **Coding & Practice:** *"Reverse a linked list"*, *"Two Sum"*, or type \`quiz\`!`;
    }

    // 7. Helpful DS-scoped fallback
    return `I’m built specifically to help with **Data Structures & Algorithms**! Try asking about:\n- **Any DS topic:** Arrays, Stack, Queue, Linked List, Hash Table, BST, AVL, Heap, Trie, Graph, Union-Find, DP\n- **A dry-run problem:** e.g. \`trace bst 10, 5, 15, 3\`, \`infix to postfix A+B*C\`, or \`trace bubble sort 5, 1, 4, 2\`\n- **Your current workspace:** \`analyze my structure\`\n- **Practice:** type \`quiz\` for a quick exam-style question.`;
  }

  /* ---------------- Markdown Formatter ---------------- */
  function formatReply(text) {
    const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const codeBlocks = [];
    let safe = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(
        `<div class="chat-code-wrap"><button type="button" class="chat-copy">Copy</button><pre class="chat-code"><code>${escHtml(code.trimEnd())}</code></pre></div>`
      );
      return `@@CODE${idx}@@`;
    });

    safe = escHtml(safe)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    const lines = safe.split('\n');
    let out = '', listTag = null;
    const closeList = () => { if (listTag) { out += `</${listTag}>`; listTag = null; } };
    for (const line of lines) {
      const h = line.match(/^#{1,4}\s+(.+)/);
      const ol = line.match(/^\d+\.\s+(.+)/);
      if (h) {
        closeList();
        out += `<h4>${h[1]}</h4>`;
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        if (listTag !== 'ul') { closeList(); out += '<ul>'; listTag = 'ul'; }
        out += `<li>${line.slice(2)}</li>`;
      } else if (ol) {
        if (listTag !== 'ol') { closeList(); out += '<ol>'; listTag = 'ol'; }
        out += `<li>${ol[1]}</li>`;
      } else {
        closeList();
        if (line.trim() === '') out += '<div class="chat-gap"></div>';
        else out += `<p>${line}</p>`;
      }
    }
    closeList();
    return out.replace(/@@CODE(\d+)@@/g, (_, i) => codeBlocks[+i]);
  }

  /* ---------------- UI Wiring ---------------- */
  let sending = false;

  function appendMsg(role, text, opts = {}) {
    const log = document.getElementById('chatLog');
    if (!log) return null;
    const div = document.createElement('div');
    div.className = `chat-msg ${role}${opts.err ? ' err' : ''}`;
    if (opts.typing) {
      div.innerHTML = '<span class="chat-typing" aria-label="Thinking"><i></i><i></i><i></i></span>';
    } else if (role === 'bot') {
      div.innerHTML = formatReply(text);
    } else {
      div.innerHTML = `<p>${String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</p>`;
    }
    if (opts.offlineFallbackFor) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn sm';
      btn.style.marginTop = '8px';
      btn.textContent = 'Answer with offline DS tutor';
      btn.onclick = () => {
        btn.remove();
        const ans = answerDsQuestion(opts.offlineFallbackFor, window.getDsContext ? window.getDsContext() : {});
        appendMsg('bot', ans);
        history.push({ role: 'bot', text: ans });
      };
      div.appendChild(btn);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function renderChips() {
    const box = document.getElementById('chatChips');
    const ctxPill = document.getElementById('chatCtx');
    if (!box) return;
    const ctx = window.getDsContext ? window.getDsContext() : { view: 'dashboard', type: null };
    const key = ctx.type || 'DEFAULT';
    if (ctxPill) ctxPill.textContent = ctx.type ? (TYPE_LABEL[ctx.type] || ctx.type) : 'General DS';
    const list = CHIPS_BY_VIEW[key] || CHIPS_BY_VIEW.DEFAULT;
    box.innerHTML = list.map(label => `<button type="button" class="chat-chip">${label}</button>`).join('');
  }

  async function sendQuestion(text) {
    const q = text.trim();
    if (!q || sending) return;
    sending = true;
    const sendBtn = document.getElementById('chatSend');
    if (sendBtn) sendBtn.disabled = true;

    appendMsg('user', q);
    const typingEl = appendMsg('bot', '', { typing: true });
    const ctx = window.getDsContext ? window.getDsContext() : {};

    try {
      const res = await API.post('/chat', { message: q, context: ctx, history });
      if (typingEl) typingEl.remove();

      if (res && res.reply) {
        history.push({ role: 'user', text: q }, { role: 'bot', text: res.reply });
        if (history.length > MAX_HIST) history = history.slice(-MAX_HIST);
        appendMsg('bot', res.reply);
      } else {
        appendMsg('bot', 'No response received from AI service.', { err: true, offlineFallbackFor: q });
      }
    } catch (e) {
      if (typingEl) typingEl.remove();
      appendMsg('bot', `**Error:** ${e.message}`, { err: true, offlineFallbackFor: q });
    } finally {
      sending = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  window.updateChatContext = renderChips;
  window.answerDsQuestion = answerDsQuestion; // exposed for testing

  window.initChatbot = function () {
    const fab = document.getElementById('chatFab');
    const panel = document.getElementById('chatPanel');
    const closeBtn = document.getElementById('chatClose');
    const clearBtn = document.getElementById('chatClear');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    const chips = document.getElementById('chatChips');
    const log = document.getElementById('chatLog');
    if (!fab || !panel || initialized) return;
    initialized = true;

    // Clear any previously stored browser keys so keys live strictly on the server
    try {
      localStorage.removeItem('dsms_ai_key');
      localStorage.removeItem('dsms_ai_provider');
      localStorage.removeItem('dsms_ai_model');
    } catch (e) {}

    const toggle = open => {
      const show = open !== undefined ? open : panel.hidden;
      panel.hidden = !show;
      fab.setAttribute('aria-expanded', String(show));
      if (show) { renderChips(); setTimeout(() => input && input.focus(), 40); }
    };

    fab.onclick = () => toggle(true);
    closeBtn.onclick = () => toggle(false);
    clearBtn.onclick = () => {
      history = []; activeQuiz = null;
      log.innerHTML = '';
      appendMsg('bot', 'Chat cleared! Ask me any Data Structure question — concepts, code, Big-O, or your live workspace.');
    };
    chips.onclick = e => {
      const b = e.target.closest('.chat-chip');
      if (b) sendQuestion(b.textContent);
    };
    log.onclick = e => {
      const btn = e.target.closest('.chat-copy');
      if (!btn) return;
      const code = btn.nextElementSibling ? btn.nextElementSibling.textContent : '';
      navigator.clipboard && navigator.clipboard.writeText(code).then(() => {
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
      });
    };
    form.onsubmit = e => {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      sendQuestion(v);
    };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) toggle(false);
    });

    renderChips();
    appendMsg('bot', 'Hi! I’m **DS Tutor**. Ask me any question about Data Structures, algorithms, code, or your current workspace!');
  };
})();
