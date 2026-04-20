/*
Algorithm Name: Knuth-Morris-Pratt (KMP) String Search
Time Complexity: O(n + m)
Project Role: Searches the solved Sudoku rows and columns for a user-entered digit sequence and highlights the first KMP match on the board.
*/
(function () {
  function buildKMPPrefix(pattern) {
    const prefix = Array(pattern.length).fill(0);
    let length = 0;

    for (let index = 1; index < pattern.length; ) {
      if (pattern[index] === pattern[length]) {
        length += 1;
        prefix[index] = length;
        index += 1;
      } else if (length > 0) {
        length = prefix[length - 1];
      } else {
        prefix[index] = 0;
        index += 1;
      }
    }

    return prefix;
  }

  function kmpSearch(text, pattern) {
    if (!pattern.length || pattern.length > text.length) {
      return -1;
    }

    const prefix = buildKMPPrefix(pattern);
    let textIndex = 0;
    let patternIndex = 0;

    while (textIndex < text.length) {
      if (text[textIndex] === pattern[patternIndex]) {
        textIndex += 1;
        patternIndex += 1;
        if (patternIndex === pattern.length) {
          return textIndex - pattern.length;
        }
      } else if (patternIndex > 0) {
        patternIndex = prefix[patternIndex - 1];
      } else {
        textIndex += 1;
      }
    }

    return -1;
  }

  function runKMPSearch() {
    const state = window.appState;
    const { kmpInput, kmpMessage, kmpVisual } = window.appEls;
    const { parseDigitSequence, cellKey } = window.AppUtils;

    if (!state.solved) {
      kmpMessage.textContent = "Solve the puzzle first so KMP can search the completed grid.";
      return;
    }

    const parsed = parseDigitSequence(kmpInput.value);
    if (parsed.error) {
      kmpMessage.textContent = parsed.error;
      return;
    }

    const pattern = parsed.values;
    let result = null;

    for (let row = 0; row < 9 && !result; row += 1) {
      const start = kmpSearch(state.solution[row], pattern);
      if (start !== -1) {
        result = { type: "row", index: row, start };
      }
    }

    for (let col = 0; col < 9 && !result; col += 1) {
      const column = state.solution.map((row) => row[col]);
      const start = kmpSearch(column, pattern);
      if (start !== -1) {
        result = { type: "column", index: col, start };
      }
    }

    state.searchMatches = new Set();
    if (!result) {
      kmpMessage.textContent = `Sequence ${pattern.join(" ")} does not appear in any solved row or column.`;
      kmpVisual.innerHTML = "";
      window.SudokuBoard.setAlgorithm(
        "KMP Sequence Search",
        "O(n + m) per scanned row or column",
        `KMP scanned the solved grid and did not find the sequence ${pattern.join(" ")}.`,
        true
      );
      window.SudokuBoard.updateStatusPill("KMP Checked");
      window.SudokuBoard.renderBoard();
      return;
    }

    for (let offset = 0; offset < pattern.length; offset += 1) {
      if (result.type === "row") {
        state.searchMatches.add(cellKey(result.index, result.start + offset));
      } else {
        state.searchMatches.add(cellKey(result.start + offset, result.index));
      }
    }

    const targetLabel = result.type === "row"
      ? `row ${result.index + 1}, starting at column ${result.start + 1}`
      : `column ${result.index + 1}, starting at row ${result.start + 1}`;

    window.SudokuBoard.renderSequenceComparison(kmpVisual, [
      { label: "Pattern", values: pattern, matches: new Set(pattern.map((_, index) => index)) }
    ]);

    kmpMessage.textContent = `KMP found ${pattern.join(" ")} in ${targetLabel}. The matching cells are highlighted in gold.`;
    window.SudokuBoard.setAlgorithm(
      "KMP Sequence Search",
      "O(n + m) per scanned row or column",
      `KMP matched the sequence ${pattern.join(" ")} in ${targetLabel}.`,
      true
    );
    window.SudokuBoard.updateStatusPill("KMP Match");
    window.SudokuBoard.renderBoard();
  }

  window.SudokuKMP = {
    buildKMPPrefix,
    kmpSearch,
    runKMPSearch
  };
})();
