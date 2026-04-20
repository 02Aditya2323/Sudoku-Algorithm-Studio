/*
Algorithm Name: Sudoku Constraint Graph Coloring
Time Complexity: O(V + E) to build the graph and O(V) to recolor it, where V = 81 and E = 810
Project Role: Builds the separate Sudoku graph view, colors nodes by digit, and keeps the graph synchronized with the board during solving.
*/
(function () {
  function cellsShareConstraint(aRow, aCol, bRow, bCol) {
    return (
      aRow === bRow ||
      aCol === bCol ||
      (Math.floor(aRow / 3) === Math.floor(bRow / 3) && Math.floor(aCol / 3) === Math.floor(bCol / 3))
    );
  }

  function buildGraphLegend() {
    const { graphLegend } = window.appEls;
    const { getDigitColor } = window.AppUtils;

    graphLegend.innerHTML = "";
    for (let value = 1; value <= 9; value += 1) {
      const item = document.createElement("div");
      item.className = "legend-item";
      item.innerHTML = `<span class="legend-dot" style="background:${getDigitColor(value)}"></span><span>${value}</span>`;
      graphLegend.appendChild(item);
    }
  }

  function buildGraph() {
    const { graphSvg } = window.appEls;
    const { cellKey } = window.AppUtils;
    const state = window.appState;
    const ns = "http://www.w3.org/2000/svg";
    const viewSize = 420;
    const margin = 34;
    const step = 36;
    const boxGap = 10;
    const positions = [];
    const nodes = [];
    const edges = [];

    graphSvg.innerHTML = "";

    const edgeLayer = document.createElementNS(ns, "g");
    const nodeLayer = document.createElementNS(ns, "g");

    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const index = row * 9 + col;
        const x = margin + col * step + Math.floor(col / 3) * boxGap;
        const y = margin + row * step + Math.floor(row / 3) * boxGap;
        positions[index] = { x, y, row, col };
      }
    }

    for (let first = 0; first < 81; first += 1) {
      for (let second = first + 1; second < 81; second += 1) {
        const a = positions[first];
        const b = positions[second];
        if (!cellsShareConstraint(a.row, a.col, b.row, b.col)) {
          continue;
        }

        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.setAttribute("class", "graph-edge");
        edgeLayer.appendChild(line);
        edges.push(line);
      }
    }

    positions.forEach(({ x, y, row, col }, index) => {
      const group = document.createElementNS(ns, "g");
      const circle = document.createElementNS(ns, "circle");
      const label = document.createElementNS(ns, "text");

      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", "11");
      circle.setAttribute("class", "graph-node graph-node-empty");

      label.setAttribute("x", x);
      label.setAttribute("y", y + 0.5);
      label.setAttribute("class", "graph-node-text");
      label.textContent = "";

      group.appendChild(circle);
      group.appendChild(label);
      nodeLayer.appendChild(group);

      nodes[index] = {
        group,
        circle,
        label,
        row,
        col,
        key: cellKey(row, col)
      };
    });

    graphSvg.setAttribute("viewBox", `0 0 ${viewSize} ${viewSize}`);
    graphSvg.appendChild(edgeLayer);
    graphSvg.appendChild(nodeLayer);

    state.graph = { nodes, edges };
    updateGraphView();
  }

  function updateGraphView() {
    const state = window.appState;
    const { getDigitColor } = window.AppUtils;

    if (!state.graph.nodes.length) {
      return;
    }

    state.graph.nodes.forEach((node) => {
      const value = state.board[node.row][node.col];
      node.circle.setAttribute("fill", value === 0 ? "var(--empty-node)" : getDigitColor(value));
      node.circle.setAttribute("class", "graph-node");
      node.label.textContent = value === 0 ? "" : String(value);
      node.label.setAttribute("fill", value === 0 ? "transparent" : "#07101a");

      if (state.activeCell === node.key || state.hintCell === node.key) {
        node.circle.classList.add("graph-node-highlight");
      }
      if (state.searchMatches.has(node.key)) {
        node.circle.classList.add("graph-node-search");
      }
      if (state.lcsMatches.has(node.key)) {
        node.circle.classList.add("graph-node-lcs");
      }
      if (state.failCell === node.key) {
        node.circle.classList.add("graph-node-fail");
      }
      if (state.successCells.has(node.key)) {
        node.circle.classList.add("graph-node-success");
      }
    });
  }

  function toggleGraph() {
    const state = window.appState;
    const { graphPanel, graphToggleBtn } = window.appEls;

    state.graphVisible = !state.graphVisible;
    graphPanel.classList.toggle("hidden", !state.graphVisible);
    graphToggleBtn.textContent = state.graphVisible ? "Hide Graph View" : "Show Graph View";
    window.SudokuBoard.renderBoard();
  }

  window.SudokuGraph = {
    cellsShareConstraint,
    buildGraphLegend,
    buildGraph,
    updateGraphView,
    toggleGraph
  };
})();
