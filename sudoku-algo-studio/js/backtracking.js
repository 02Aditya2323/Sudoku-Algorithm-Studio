/*
Algorithm Name: Sudoku Backtracking Solver and Puzzle Generator
Time Complexity: O(9^n) in the worst case for solving, with additional backtracking-based uniqueness checks during generation
Project Role: Generates solved boards, carves puzzles by difficulty, and runs the fully visualized MRV-guided backtracking solver for the Sudoku board.
*/
(function () {
  function getCandidates(board, row, col) {
    if (board[row][col] !== 0) {
      return [];
    }

    const used = new Set();

    for (let index = 0; index < 9; index += 1) {
      used.add(board[row][index]);
      used.add(board[index][col]);
    }

    const startRow = Math.floor(row / 3) * 3;
    const startCol = Math.floor(col / 3) * 3;

    for (let r = startRow; r < startRow + 3; r += 1) {
      for (let c = startCol; c < startCol + 3; c += 1) {
        used.add(board[r][c]);
      }
    }

    const candidates = [];
    for (let value = 1; value <= 9; value += 1) {
      if (!used.has(value)) {
        candidates.push(value);
      }
    }

    return candidates;
  }

  function isPlacementValid(board, row, col, value) {
    for (let index = 0; index < 9; index += 1) {
      if (index !== col && board[row][index] === value) {
        return false;
      }
      if (index !== row && board[index][col] === value) {
        return false;
      }
    }

    const startRow = Math.floor(row / 3) * 3;
    const startCol = Math.floor(col / 3) * 3;
    for (let r = startRow; r < startRow + 3; r += 1) {
      for (let c = startCol; c < startCol + 3; c += 1) {
        if ((r !== row || c !== col) && board[r][c] === value) {
          return false;
        }
      }
    }

    return true;
  }

  function getMergeSortedCandidates(board, row, col, randomize = false) {
    const { shuffle } = window.AppUtils;
    const rawCandidates = getCandidates(board, row, col);

    if (!randomize) {
      return {
        raw: rawCandidates.slice(),
        ordered: window.SudokuMergeSort.mergeSort(rawCandidates, (a, b) => a - b)
      };
    }

    const weighted = shuffle(rawCandidates).map((value, index) => ({
      value,
      priority: Math.random() + index * 0.0001
    }));
    const ordered = window.SudokuMergeSort
      .mergeSort(weighted, (a, b) => a.priority - b.priority)
      .map((entry) => entry.value);

    return {
      raw: rawCandidates.slice(),
      ordered
    };
  }

  function selectMRVCell(board) {
    return window.SudokuMRV.selectMRVCell(
      board,
      (candidateBoard, row, col) => getMergeSortedCandidates(candidateBoard, row, col, false).ordered
    );
  }

  function ensureNotCancelled() {
    if (window.appState.cancelRequested) {
      throw new Error("solve-cancelled");
    }
  }

  async function stepPause(multiplier = 1) {
    window.SudokuBoard.renderBoard();
    await window.AppUtils.sleep(window.SudokuBoard.getSolveDelay(multiplier));
    ensureNotCancelled();
  }

  function fillSolvedBoard(board, index = 0) {
    const { formatCell } = window.AppUtils;

    if (index === 81) {
      return true;
    }

    const row = Math.floor(index / 9);
    const col = index % 9;
    if (board[row][col] !== 0) {
      return fillSolvedBoard(board, index + 1);
    }

    const { raw, ordered } = getMergeSortedCandidates(board, row, col, true);
    window.SudokuBoard.pushGenerationLog(
      `Cell ${formatCell(row, col)}: Merge Sort ordered valid candidates [${raw.join(", ")}] into [${ordered.join(", ")}] before placement.`
    );

    for (const candidate of ordered) {
      board[row][col] = candidate;
      if (fillSolvedBoard(board, index + 1)) {
        return true;
      }
      board[row][col] = 0;
    }

    return false;
  }

  function countSolutions(board, limit = 2) {
    const choice = selectMRVCell(board);

    if (!choice) {
      return 1;
    }

    if (choice.candidates.length === 0) {
      return 0;
    }

    let total = 0;
    for (const candidate of choice.candidates) {
      board[choice.row][choice.col] = candidate;
      total += countSolutions(board, limit - total);
      board[choice.row][choice.col] = 0;
      if (total >= limit) {
        return total;
      }
    }

    return total;
  }

  function carvePuzzle(solution, difficulty) {
    const { cloneBoard, shuffle } = window.AppUtils;
    const { DIFFICULTY_CONFIG } = window.AppConfig;
    const puzzle = cloneBoard(solution);
    const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));
    let removed = 0;
    const targetRemovals = DIFFICULTY_CONFIG[difficulty].removals;

    for (const position of positions) {
      if (removed >= targetRemovals) {
        break;
      }

      const row = Math.floor(position / 9);
      const col = position % 9;
      const current = puzzle[row][col];
      puzzle[row][col] = 0;

      const candidateBoard = cloneBoard(puzzle);
      const solutions = countSolutions(candidateBoard, 2);
      if (solutions !== 1) {
        puzzle[row][col] = current;
        continue;
      }

      removed += 1;
    }

    return puzzle;
  }

  function buildFixedSet(board) {
    const { cellKey } = window.AppUtils;
    const fixed = new Set();

    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        if (board[row][col] !== 0) {
          fixed.add(cellKey(row, col));
        }
      }
    }

    return fixed;
  }

  async function generatePuzzle() {
    const state = window.appState;
    const { difficultySelect } = window.appEls;
    const { DIFFICULTY_CONFIG } = window.AppConfig;
    const { createEmptyBoard, cloneBoard, countFilledCells } = window.AppUtils;

    state.cancelRequested = true;
    state.isSolving = false;
    window.SudokuBoard.setBusyControls(true);

    state.currentDifficulty = difficultySelect.value;
    state.attempts = 0;
    state.backtracks = 0;
    state.generationLog = [];
    state.actionLog = [];
    state.solved = false;
    state.fixed = new Set();
    window.SudokuBoard.resetHighlights();
    window.SudokuBoard.clearAnalysisPanels();
    window.SudokuBoard.setAlgorithm(
      "Puzzle Generation",
      "Backtracking fill: O(9^81) worst case; uniqueness checks add extra backtracking",
      `Generating a ${DIFFICULTY_CONFIG[state.currentDifficulty].label.toLowerCase()} puzzle from a fully solved grid.`,
      true
    );
    window.SudokuBoard.updateStatusPill("Generating");
    window.SudokuBoard.renderLogs();

    await window.AppUtils.sleep(20);

    const solvedBoard = createEmptyBoard();
    fillSolvedBoard(solvedBoard);
    window.SudokuBoard.pushActionLog("Solved template constructed. Removing values while preserving a unique solution.");

    const puzzle = carvePuzzle(solvedBoard, state.currentDifficulty);

    state.solution = cloneBoard(solvedBoard);
    state.puzzle = cloneBoard(puzzle);
    state.board = cloneBoard(puzzle);
    state.fixed = buildFixedSet(puzzle);
    state.cancelRequested = false;
    state.successCells = new Set();

    window.SudokuBoard.setAlgorithm(
      "Puzzle Generation",
      "Backtracking fill + uniqueness checks",
      `${DIFFICULTY_CONFIG[state.currentDifficulty].label} puzzle ready with ${81 - countFilledCells(puzzle)} empty cells.`,
      true
    );
    window.SudokuBoard.updateStatusPill("Puzzle Ready");
    window.SudokuBoard.setBusyControls(false);
    window.SudokuBoard.renderBoard();
    window.SudokuBoard.renderLogs();
  }

  async function solveWithBacktracking(board) {
    const state = window.appState;
    const { formatCell, cellKey } = window.AppUtils;

    ensureNotCancelled();
    const choice = selectMRVCell(board);

    if (!choice) {
      return true;
    }

    if (choice.candidates.length === 0) {
      return false;
    }

    const key = cellKey(choice.row, choice.col);
    state.activeCell = key;
    state.hintCell = key;
    state.hintText = `Chosen by MRV because it has only ${choice.candidates.length} candidate${choice.candidates.length === 1 ? "" : "s"}: ${choice.candidates.join(", ")}.`;
    window.SudokuBoard.setAlgorithm(
      "Greedy MRV Selection",
      "MRV scan: O(81 x 9) candidate checks per selection",
      `MRV picked cell ${formatCell(choice.row, choice.col)} because it has only ${choice.candidates.length} candidate${choice.candidates.length === 1 ? "" : "s"}.`,
      true
    );
    await stepPause(0.9);

    for (const candidate of choice.candidates) {
      ensureNotCancelled();
      state.attempts += 1;
      board[choice.row][choice.col] = candidate;
      state.tryingCell = key;
      state.failCell = null;
      window.SudokuBoard.setAlgorithm(
        "Backtracking Solver",
        "Worst case O(9^n); MRV reduces branching on average",
        `Backtracking tried ${candidate} in cell ${formatCell(choice.row, choice.col)}.`,
        true
      );
      await stepPause(1);

      if (!isPlacementValid(board, choice.row, choice.col, candidate)) {
        board[choice.row][choice.col] = 0;
        state.backtracks += 1;
        state.failCell = key;
        state.tryingCell = null;
        window.SudokuBoard.setAlgorithm(
          "Backtracking Solver",
          "Worst case O(9^n)",
          `Backtracking tried ${candidate} in cell ${formatCell(choice.row, choice.col)} but it violated a Sudoku constraint.`,
          true
        );
        await stepPause(0.9);
        state.failCell = null;
        continue;
      }

      const solved = await solveWithBacktracking(board);
      if (solved) {
        state.tryingCell = null;
        state.failCell = null;
        state.successCells.add(key);
        state.activeCell = key;
        window.SudokuBoard.setAlgorithm(
          "Backtracking Solver",
          "Worst case O(9^n); MRV reduces branching on average",
          `Placed ${candidate} in cell ${formatCell(choice.row, choice.col)} and kept it because the deeper search succeeded.`,
          true
        );
        await stepPause(0.45);
        return true;
      }

      state.backtracks += 1;
      state.activeCell = key;
      state.hintCell = key;
      state.tryingCell = null;
      state.failCell = key;
      window.SudokuBoard.setAlgorithm(
        "Backtracking Solver",
        "Worst case O(9^n); MRV reduces branching on average",
        `Backtracking tried ${candidate} in cell ${formatCell(choice.row, choice.col)} and failed, so the solver removed it.`,
        true
      );
      await stepPause(0.9);

      board[choice.row][choice.col] = 0;
      state.failCell = null;
      state.activeCell = key;
      window.SudokuBoard.renderBoard();
      await window.AppUtils.sleep(Math.max(20, Math.round(window.SudokuBoard.getSolveDelay() * 0.28)));
      ensureNotCancelled();
    }

    state.activeCell = key;
    return false;
  }

  async function solvePuzzle() {
    const state = window.appState;
    const { countFilledCells } = window.AppUtils;

    if (state.isSolving) {
      return;
    }

    if (countFilledCells(state.board) === 81) {
      state.solved = true;
      window.SudokuBoard.updateStatusPill("Solved");
      window.SudokuBoard.setAlgorithm(
        "Backtracking Solver",
        "Complete",
        "The current board is already solved.",
        true
      );
      window.SudokuBoard.renderBoard();
      return;
    }

    state.isSolving = true;
    state.cancelRequested = false;
    state.attempts = 0;
    state.backtracks = 0;
    state.successCells = new Set();
    state.searchMatches = new Set();
    state.lcsMatches = new Set();
    window.SudokuBoard.setBusyControls(true);
    window.SudokuBoard.updateStatusPill("Solving");
    window.SudokuBoard.setAlgorithm(
      "Backtracking Solver",
      "Worst case O(9^n); MRV reduces branching on average",
      "Starting the visual solve using MRV to choose the next cell.",
      true
    );
    window.SudokuBoard.renderBoard();

    try {
      const solved = await solveWithBacktracking(state.board);
      if (solved) {
        state.solved = true;
        state.hintCell = null;
        state.hintText = "";
        state.tryingCell = null;
        state.failCell = null;
        window.SudokuBoard.setAlgorithm(
          "Backtracking Solver",
          "Completed search",
          `Solved the puzzle after ${state.attempts} attempts and ${state.backtracks} backtracks.`,
          true
        );
        window.SudokuBoard.updateStatusPill("Solved");
      } else {
        state.solved = false;
        window.SudokuBoard.setAlgorithm(
          "Backtracking Solver",
          "Search exhausted",
          "No valid solution was found for the current board.",
          true
        );
        window.SudokuBoard.updateStatusPill("No Solution");
      }
    } catch (error) {
      if (error.message === "solve-cancelled") {
        window.SudokuBoard.setAlgorithm(
          "Backtracking Solver",
          "Interrupted",
          "The solve animation was stopped before completion.",
          true
        );
        window.SudokuBoard.updateStatusPill("Stopped");
      } else {
        throw error;
      }
    } finally {
      state.isSolving = false;
      state.cancelRequested = false;
      window.SudokuBoard.setBusyControls(false);
      window.SudokuBoard.renderBoard();
    }
  }

  function resetPuzzle() {
    const state = window.appState;
    const { cloneBoard } = window.AppUtils;

    state.cancelRequested = true;
    state.isSolving = false;
    state.board = cloneBoard(state.puzzle);
    state.solved = false;
    state.attempts = 0;
    state.backtracks = 0;
    state.fixed = buildFixedSet(state.puzzle);
    window.SudokuBoard.resetHighlights();
    window.SudokuBoard.clearAnalysisPanels();
    window.SudokuBoard.updateStatusPill("Puzzle Reset");
    window.SudokuBoard.setAlgorithm(
      "Reset",
      "O(81)",
      "Board restored to the generated puzzle state.",
      true
    );
    state.cancelRequested = false;
    window.SudokuBoard.setBusyControls(false);
  }

  function handleStop() {
    const state = window.appState;
    if (!state.isSolving) {
      return;
    }
    state.cancelRequested = true;
    window.SudokuBoard.pushActionLog("Stop requested. The solver will pause at the next animation checkpoint.");
  }

  window.SudokuBacktracking = {
    getCandidates,
    isPlacementValid,
    getMergeSortedCandidates,
    fillSolvedBoard,
    countSolutions,
    carvePuzzle,
    buildFixedSet,
    generatePuzzle,
    solveWithBacktracking,
    solvePuzzle,
    resetPuzzle,
    handleStop
  };
})();
