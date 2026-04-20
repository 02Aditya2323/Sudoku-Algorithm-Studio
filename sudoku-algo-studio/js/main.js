/*
Algorithm Name: Application State Orchestration
Time Complexity: O(1) setup work plus the cost of delegated module calls
Project Role: Defines the global state object, shared utilities, DOM references, event listeners, and application initialization order for the refactored Sudoku project.
*/
(function () {
  const DIGIT_COLORS = {
    1: getComputedStyle(document.documentElement).getPropertyValue("--digit-1").trim(),
    2: getComputedStyle(document.documentElement).getPropertyValue("--digit-2").trim(),
    3: getComputedStyle(document.documentElement).getPropertyValue("--digit-3").trim(),
    4: getComputedStyle(document.documentElement).getPropertyValue("--digit-4").trim(),
    5: getComputedStyle(document.documentElement).getPropertyValue("--digit-5").trim(),
    6: getComputedStyle(document.documentElement).getPropertyValue("--digit-6").trim(),
    7: getComputedStyle(document.documentElement).getPropertyValue("--digit-7").trim(),
    8: getComputedStyle(document.documentElement).getPropertyValue("--digit-8").trim(),
    9: getComputedStyle(document.documentElement).getPropertyValue("--digit-9").trim()
  };

  const DIFFICULTY_CONFIG = {
    easy: { label: "Easy", removals: 36 },
    medium: { label: "Medium", removals: 46 },
    hard: { label: "Hard", removals: 54 }
  };

  function createEmptyBoard() {
    return Array.from({ length: 9 }, () => Array(9).fill(0));
  }

  function cloneBoard(board) {
    return board.map((row) => row.slice());
  }

  function cellKey(row, col) {
    return `${row}-${col}`;
  }

  function formatCell(row, col) {
    return `(${row + 1}, ${col + 1})`;
  }

  function shuffle(values) {
    const arr = values.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function countFilledCells(board) {
    return board.flat().filter((value) => value !== 0).length;
  }

  function sleep(ms) {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  }

  function getDigitColor(value) {
    return DIGIT_COLORS[value] || "var(--text)";
  }

  function parseDigitSequence(input, exactLength = null) {
    const parts = input
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);

    if (!parts.length) {
      return { error: "Enter at least one digit between 1 and 9." };
    }

    const values = parts.map((part) => Number(part));
    if (values.some((value) => !Number.isInteger(value) || value < 1 || value > 9)) {
      return { error: "Only digits 1 through 9 are allowed." };
    }

    if (exactLength !== null && values.length !== exactLength) {
      return { error: `Enter exactly ${exactLength} digits for this comparison.` };
    }

    return { values };
  }

  window.AppConfig = {
    DIGIT_COLORS,
    DIFFICULTY_CONFIG
  };

  window.AppUtils = {
    createEmptyBoard,
    cloneBoard,
    cellKey,
    formatCell,
    shuffle,
    countFilledCells,
    sleep,
    getDigitColor,
    parseDigitSequence
  };

  window.appEls = {
    board: document.getElementById("sudoku-board"),
    statusPill: document.getElementById("status-pill"),
    boardSummary: document.getElementById("board-summary"),
    difficultyLabel: document.getElementById("difficulty-label"),
    difficultySelect: document.getElementById("difficulty-select"),
    generateBtn: document.getElementById("generate-btn"),
    solveBtn: document.getElementById("solve-btn"),
    resetBtn: document.getElementById("reset-btn"),
    stopBtn: document.getElementById("stop-btn"),
    speedSlider: document.getElementById("speed-slider"),
    speedLabel: document.getElementById("speed-label"),
    graphToggleBtn: document.getElementById("graph-toggle-btn"),
    graphPanel: document.getElementById("graph-panel"),
    graphSvg: document.getElementById("graph-svg"),
    graphLegend: document.getElementById("graph-legend"),
    tooltip: document.getElementById("cell-tooltip"),
    algorithmName: document.getElementById("algorithm-name"),
    algorithmComplexity: document.getElementById("algorithm-complexity"),
    algorithmDecision: document.getElementById("algorithm-decision"),
    attemptCount: document.getElementById("attempt-count"),
    backtrackCount: document.getElementById("backtrack-count"),
    filledCount: document.getElementById("filled-count"),
    emptyCount: document.getElementById("empty-count"),
    mergeLog: document.getElementById("merge-log"),
    actionLog: document.getElementById("action-log"),
    lcsRowSelect: document.getElementById("lcs-row-select"),
    lcsInput: document.getElementById("lcs-input"),
    lcsBtn: document.getElementById("lcs-btn"),
    lcsMessage: document.getElementById("lcs-message"),
    lcsVisual: document.getElementById("lcs-visual"),
    kmpInput: document.getElementById("kmp-input"),
    kmpBtn: document.getElementById("kmp-btn"),
    kmpMessage: document.getElementById("kmp-message"),
    kmpVisual: document.getElementById("kmp-visual")
  };

  window.appState = {
    board: createEmptyBoard(),
    puzzle: createEmptyBoard(),
    solution: createEmptyBoard(),
    fixed: new Set(),
    generationLog: [],
    actionLog: [],
    attempts: 0,
    backtracks: 0,
    solved: false,
    isSolving: false,
    cancelRequested: false,
    graphVisible: false,
    currentDifficulty: "medium",
    activeCell: null,
    tryingCell: null,
    failCell: null,
    hintCell: null,
    hintText: "",
    successCells: new Set(),
    searchMatches: new Set(),
    lcsMatches: new Set(),
    currentAlgorithm: {
      name: "Idle",
      complexity: "Ready",
      decision: "Generate a puzzle to start the visualizer."
    },
    graph: {
      nodes: [],
      edges: []
    }
  };

  function attachEvents() {
    const els = window.appEls;
    els.generateBtn.addEventListener("click", window.SudokuBacktracking.generatePuzzle);
    els.solveBtn.addEventListener("click", window.SudokuBacktracking.solvePuzzle);
    els.resetBtn.addEventListener("click", window.SudokuBacktracking.resetPuzzle);
    els.stopBtn.addEventListener("click", window.SudokuBacktracking.handleStop);
    els.graphToggleBtn.addEventListener("click", window.SudokuGraph.toggleGraph);
    els.speedSlider.addEventListener("input", window.SudokuBoard.updateSpeedLabel);
    els.lcsBtn.addEventListener("click", window.SudokuLCS.runLCSComparison);
    els.kmpBtn.addEventListener("click", window.SudokuKMP.runKMPSearch);
    window.addEventListener("resize", window.SudokuBoard.renderTooltip);
  }

  async function init() {
    window.SudokuBoard.buildBoard();
    window.SudokuGraph.buildGraphLegend();
    window.SudokuGraph.buildGraph();
    attachEvents();
    window.SudokuBoard.updateSpeedLabel();
    window.SudokuBoard.renderLogs();
    await window.SudokuBacktracking.generatePuzzle();
  }

  window.SudokuApp = {
    init
  };

  init();
})();
