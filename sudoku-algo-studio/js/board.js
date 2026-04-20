/*
Algorithm Name: Board Rendering and UI Update Pipeline
Time Complexity: O(81) for board refreshes and O(k) for log/sequence rendering, where k is the number of displayed items
Project Role: Handles all DOM rendering, board highlighting, counters, logs, tooltips, speed labels, and shared UI updates for the Sudoku visualizer.
*/
(function () {
  function pushGenerationLog(message) {
    const state = window.appState;
    state.generationLog.unshift(message);
    state.generationLog = state.generationLog.slice(0, 18);
    renderLogs();
  }

  function pushActionLog(message) {
    const state = window.appState;
    state.actionLog.unshift(message);
    state.actionLog = state.actionLog.slice(0, 24);
    renderLogs();
  }

  function setAlgorithm(name, complexity, decision, logDecision = true) {
    const { algorithmName, algorithmComplexity, algorithmDecision } = window.appEls;
    const state = window.appState;

    state.currentAlgorithm = { name, complexity, decision };
    algorithmName.textContent = name;
    algorithmComplexity.textContent = complexity;
    algorithmDecision.textContent = decision;

    if (logDecision) {
      pushActionLog(`${name}: ${decision}`);
    }
  }

  function renderLogs() {
    const state = window.appState;
    const { mergeLog, actionLog } = window.appEls;

    mergeLog.innerHTML = state.generationLog.length
      ? state.generationLog.map((entry) => `<div class="log-entry"><small>Generation</small>${entry}</div>`).join("")
      : `<div class="log-entry"><small>Generation</small>Generate a puzzle to inspect how Merge Sort ordered each cell's candidates.</div>`;

    actionLog.innerHTML = state.actionLog.length
      ? state.actionLog.map((entry) => `<div class="log-entry"><small>Action</small>${entry}</div>`).join("")
      : `<div class="log-entry"><small>Action</small>Solver, LCS, and KMP decisions will appear here.</div>`;
  }

  function updateStatusPill(label) {
    window.appEls.statusPill.textContent = label;
  }

  function updateStats() {
    const { countFilledCells } = window.AppUtils;
    const { DIFFICULTY_CONFIG } = window.AppConfig;
    const { attemptCount, backtrackCount, filledCount, emptyCount, boardSummary, difficultyLabel } = window.appEls;
    const state = window.appState;
    const filled = countFilledCells(state.board);

    attemptCount.textContent = state.attempts.toString();
    backtrackCount.textContent = state.backtracks.toString();
    filledCount.textContent = filled.toString();
    emptyCount.textContent = (81 - filled).toString();
    boardSummary.textContent = `${filled} filled cells, ${81 - filled} empty cells. ${state.solved ? "Solved board ready for LCS and KMP analysis." : "Use Solve Visually to animate the backtracking search."}`;
    difficultyLabel.textContent = `Difficulty: ${DIFFICULTY_CONFIG[state.currentDifficulty].label}`;
  }

  function renderBoard() {
    const { getDigitColor, cellKey } = window.AppUtils;
    const state = window.appState;

    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const key = cellKey(row, col);
        const cell = document.getElementById(`cell-${row}-${col}`);
        const value = state.board[row][col];

        cell.textContent = value === 0 ? "" : String(value);
        cell.style.color = value === 0 ? "transparent" : getDigitColor(value);
        cell.className = "cell";

        if (value === 0) {
          cell.classList.add("empty");
        }
        if (state.fixed.has(key)) {
          cell.classList.add("given");
        }
        if (state.activeCell === key) {
          cell.classList.add("active");
        }
        if (state.tryingCell === key) {
          cell.classList.add("trying");
        }
        if (state.successCells.has(key)) {
          cell.classList.add("success");
        }
        if (state.failCell === key) {
          cell.classList.add("fail");
        }
        if (state.hintCell === key) {
          cell.classList.add("hint");
        }
        if (state.searchMatches.has(key)) {
          cell.classList.add("search-match");
        }
        if (state.lcsMatches.has(key)) {
          cell.classList.add("lcs-match");
        }
        if (col === 2 || col === 5) {
          cell.classList.add("box-right");
        }
        if (row === 2 || row === 5) {
          cell.classList.add("box-bottom");
        }
      }
    }

    updateStats();
    renderTooltip();
    window.SudokuGraph.updateGraphView();
  }

  function renderTooltip() {
    const { board, tooltip } = window.appEls;
    const state = window.appState;

    if (!state.hintCell || !state.hintText) {
      tooltip.classList.add("hidden");
      return;
    }

    const [row, col] = state.hintCell.split("-").map(Number);
    const cell = document.getElementById(`cell-${row}-${col}`);
    const boardRect = board.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();

    tooltip.textContent = state.hintText;
    tooltip.style.left = `${cellRect.left - boardRect.left + cellRect.width / 2}px`;
    tooltip.style.top = `${cellRect.top - boardRect.top - 10}px`;
    tooltip.classList.remove("hidden");
  }

  function resetHighlights() {
    const state = window.appState;
    state.activeCell = null;
    state.tryingCell = null;
    state.failCell = null;
    state.hintCell = null;
    state.hintText = "";
    state.successCells = new Set();
    state.searchMatches = new Set();
    state.lcsMatches = new Set();
    renderBoard();
  }

  function buildBoard() {
    const { board } = window.appEls;
    board.innerHTML = "";

    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const cell = document.createElement("div");
        cell.id = `cell-${row}-${col}`;
        cell.className = "cell empty";
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);
        board.appendChild(cell);
      }
    }

    renderBoard();
  }

  function clearAnalysisPanels() {
    const { lcsVisual, kmpVisual, lcsMessage, kmpMessage } = window.appEls;
    lcsVisual.innerHTML = "";
    kmpVisual.innerHTML = "";
    lcsMessage.textContent = "Solve the current puzzle first to compare against the final board.";
    kmpMessage.textContent = "Matches will highlight directly on the board once the puzzle is solved.";
  }

  function setBusyControls(isBusy) {
    const { generateBtn, solveBtn, resetBtn, stopBtn, difficultySelect } = window.appEls;
    generateBtn.disabled = isBusy;
    solveBtn.disabled = isBusy;
    resetBtn.disabled = isBusy;
    stopBtn.disabled = !isBusy;
    difficultySelect.disabled = isBusy;
  }

  function getSolveDelay(multiplier = 1) {
    const speedValue = Number(window.appEls.speedSlider.value);
    const delay = Math.round(40 + ((100 - speedValue) / 100) ** 1.7 * 860);
    return Math.max(20, Math.round(delay * multiplier));
  }

  function updateSpeedLabel() {
    window.appEls.speedLabel.textContent = `${getSolveDelay()} ms`;
  }

  function renderSequenceComparison(container, rows) {
    container.innerHTML = rows
      .map(({ label, values, matches = new Set() }) => {
        const chips = values
          .map((value, index) => `<span class="chip ${matches.has(index) ? "match" : "dim"}">${value}</span>`)
          .join("");
        return `<div class="sequence-row"><span class="sequence-label">${label}</span>${chips}</div>`;
      })
      .join("");
  }

  window.SudokuBoard = {
    pushGenerationLog,
    pushActionLog,
    setAlgorithm,
    renderLogs,
    updateStatusPill,
    updateStats,
    renderBoard,
    renderTooltip,
    resetHighlights,
    buildBoard,
    clearAnalysisPanels,
    setBusyControls,
    getSolveDelay,
    updateSpeedLabel,
    renderSequenceComparison
  };
})();
