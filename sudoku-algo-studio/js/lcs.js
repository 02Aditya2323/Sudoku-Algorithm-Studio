/*
Algorithm Name: Longest Common Subsequence (LCS)
Time Complexity: O(n x m)
Project Role: Compares a user-entered 9-number row against a solved Sudoku row and highlights the subsequence matches on the board and in the comparison panel.
*/
(function () {
  function computeLCS(input, target) {
    const rows = input.length + 1;
    const cols = target.length + 1;
    const dp = Array.from({ length: rows }, () => Array(cols).fill(0));

    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        if (input[i - 1] === target[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    const inputMatches = new Set();
    const targetMatches = new Set();
    const sequence = [];
    let i = input.length;
    let j = target.length;

    while (i > 0 && j > 0) {
      if (input[i - 1] === target[j - 1]) {
        inputMatches.add(i - 1);
        targetMatches.add(j - 1);
        sequence.unshift(input[i - 1]);
        i -= 1;
        j -= 1;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        i -= 1;
      } else {
        j -= 1;
      }
    }

    return {
      length: dp[input.length][target.length],
      inputMatches,
      targetMatches,
      sequence
    };
  }

  function runLCSComparison() {
    const state = window.appState;
    const { lcsInput, lcsMessage, lcsRowSelect, lcsVisual } = window.appEls;
    const { parseDigitSequence, cellKey } = window.AppUtils;

    if (!state.solved) {
      lcsMessage.textContent = "Solve the puzzle first so the final row is available for comparison.";
      return;
    }

    const parsed = parseDigitSequence(lcsInput.value, 9);
    if (parsed.error) {
      lcsMessage.textContent = parsed.error;
      return;
    }

    const rowIndex = Number(lcsRowSelect.value);
    const solvedRow = state.solution[rowIndex];
    const result = computeLCS(parsed.values, solvedRow);

    state.searchMatches = new Set(state.searchMatches);
    state.lcsMatches = new Set(Array.from(result.targetMatches, (col) => cellKey(rowIndex, col)));

    window.SudokuBoard.renderSequenceComparison(lcsVisual, [
      { label: "Input", values: parsed.values, matches: result.inputMatches },
      { label: `Row ${rowIndex + 1}`, values: solvedRow, matches: result.targetMatches },
      { label: "LCS", values: result.sequence.length ? result.sequence : ["-"] }
    ]);

    lcsMessage.textContent = `LCS length ${result.length}. Matching positions are highlighted on row ${rowIndex + 1}.`;
    window.SudokuBoard.setAlgorithm(
      "LCS Row Comparison",
      "Dynamic programming: O(n x m), with n = input length and m = 9",
      `Compared your row against solved row ${rowIndex + 1}; the longest common subsequence has length ${result.length}.`,
      true
    );
    window.SudokuBoard.updateStatusPill("LCS Ready");
    window.SudokuBoard.renderBoard();
  }

  window.SudokuLCS = {
    computeLCS,
    runLCSComparison
  };
})();
