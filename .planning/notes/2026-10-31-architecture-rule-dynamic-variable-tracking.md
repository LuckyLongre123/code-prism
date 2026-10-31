---
date: "2026-10-31 19:30"
promoted: false
---

ARCHITECTURE RULE: DYNAMIC VARIABLE TRACKING. Do not hardcode tracked pointer names in JSON configs. The execution engine (AST/Proxy) must dynamically intercept all variable assignments at runtime. It should inspect the assigned value's type/reference (e.g., identifying Node-like objects via structural typing or injected heap IDs) and automatically register any user-defined variables as active pointers for the Visualizer or as primitive variables for the Variables Panel.

