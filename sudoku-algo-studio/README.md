# Sudoku Algorithm Studio

This refactor keeps the original Sudoku Algorithm Studio functionality intact while splitting the project into focused HTML, CSS, and JavaScript files. The global application state lives in `js/main.js`, and every other module reads or updates that shared state as needed.

## JavaScript Modules

### `js/mergesort.js`
Algorithm name: Merge Sort  
Time complexity: `O(n log n)`

This file contains only the merge sort logic used by the puzzle generator. Whenever the generator evaluates valid candidates for a cell while building a solved board, it routes those values through this module so the project can explicitly show that Merge Sort was part of the generation pipeline.

### `js/backtracking.js`
Algorithm name: Sudoku Backtracking Solver and Puzzle Generator  
Time complexity: `O(9^n)` worst case for solving, with extra backtracking work during uniqueness checks

This file owns the main Sudoku search logic. It generates a full valid board, removes numbers based on the selected difficulty while preserving a unique solution, and performs the animated backtracking solve that drives the attempts counter, backtrack counter, success/failure coloring, and solver status messages.

### `js/mrv.js`
Algorithm name: Minimum Remaining Values (MRV) Greedy Selection  
Time complexity: `O(81 x C)` per scan, where `C` is candidate-generation cost

This file isolates the greedy heuristic used before each backtracking step. It scans the board for empty cells, asks for each cell’s candidate list, and returns the location with the fewest remaining values so the visualizer can explain why that cell was chosen next.

### `js/graph.js`
Algorithm name: Sudoku Constraint Graph Coloring  
Time complexity: `O(V + E)` to build and `O(V)` to update, where `V = 81` and `E = 810`

This file models the Sudoku board as a graph. It builds the node-and-edge visualization, colors nodes based on the current digits on the board, and updates the graph continuously while solving, searching, or comparing so the separate graph panel stays synchronized with the grid.

### `js/lcs.js`
Algorithm name: Longest Common Subsequence (LCS)  
Time complexity: `O(n x m)`

This file contains the dynamic-programming LCS implementation and the project-specific LCS comparison flow. After the puzzle is solved, it compares the user’s 9-number input row with a selected solved row, computes the subsequence, and pushes the matching positions into the visual comparison panel and board highlights.

### `js/kmp.js`
Algorithm name: Knuth-Morris-Pratt (KMP) String Search  
Time complexity: `O(n + m)`

This file contains the prefix-table builder, the KMP search routine, and the Sudoku-specific search integration. It scans each solved row and column for the user-entered digit sequence and highlights the first match directly on the Sudoku board and inside the KMP panel.

### `js/board.js`
Algorithm name: Board Rendering and UI Update Pipeline  
Time complexity: `O(81)` for board refreshes and `O(k)` for list or sequence rendering

This file is the UI layer for the app. It renders the Sudoku cells, applies all visual states such as active, fail, success, MRV, LCS, and KMP highlights, updates counters and status text, controls busy/idle button states, renders logs, and manages the tooltip and comparison displays.

### `js/main.js`
Algorithm name: Application State Orchestration  
Time complexity: `O(1)` setup, plus delegated module costs

This file initializes the refactored project. It creates the global state object, exposes shared helper utilities, caches DOM references, wires all event listeners, and starts the application by building the board, building the graph, and generating the initial puzzle.
