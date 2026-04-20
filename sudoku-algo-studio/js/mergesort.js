/*
Algorithm Name: Merge Sort
Time Complexity: O(n log n)
Project Role: Provides the standalone merge sort implementation used to order Sudoku candidate numbers before the generator places values into the grid.
*/
(function () {
  function mergeSort(items, compare) {
    if (items.length <= 1) {
      return items.slice();
    }

    const middle = Math.floor(items.length / 2);
    const left = mergeSort(items.slice(0, middle), compare);
    const right = mergeSort(items.slice(middle), compare);
    const merged = [];

    let leftIndex = 0;
    let rightIndex = 0;

    while (leftIndex < left.length && rightIndex < right.length) {
      if (compare(left[leftIndex], right[rightIndex]) <= 0) {
        merged.push(left[leftIndex]);
        leftIndex += 1;
      } else {
        merged.push(right[rightIndex]);
        rightIndex += 1;
      }
    }

    return merged.concat(left.slice(leftIndex), right.slice(rightIndex));
  }

  window.SudokuMergeSort = {
    mergeSort
  };
})();
