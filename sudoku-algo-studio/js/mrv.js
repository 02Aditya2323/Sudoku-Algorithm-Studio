/*
Algorithm Name: Minimum Remaining Values (MRV) Greedy Selection
Time Complexity: O(81 x C) per scan, where C is the candidate-generation cost for a cell
Project Role: Chooses the next empty Sudoku cell with the fewest valid candidates before the backtracking solver branches.
*/
(function () {
  function selectMRVCell(board, candidateResolver) {
    let best = null;

    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        if (board[row][col] !== 0) {
          continue;
        }

        const candidates = candidateResolver(board, row, col);
        if (candidates.length === 0) {
          return { row, col, candidates };
        }

        if (!best || candidates.length < best.candidates.length) {
          best = { row, col, candidates };
        }
      }
    }

    return best;
  }

  window.SudokuMRV = {
    selectMRVCell
  };
})();
