// Binary tree drawn with a "traditional" fixed-slot layout.
//
// Think of the tree's width as a strip of paper:
//   - the root owns the whole strip and is drawn in its middle;
//   - the strip is cut at that middle: the left child gets the left half,
//     the right child gets the right half;
//   - every child does the same with its own piece, one level lower.
// A missing child keeps its piece reserved and empty, so every node always
// lands on its designated place. Level d therefore has 2^d equal slots.

const SLOT = 44;   // width of one slot on the bottom level, in pixels
const LEVEL = 70;  // vertical distance between levels
const MARGIN = 30; // empty space around the drawing
const RADIUS = 16; // node circle radius

class Node {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
  }
}

// Binary search tree insert: smaller values go left, larger go right.
// Duplicates are ignored. Returns the (possibly new) root.
function insert(root, value) {
  if (root === null) return new Node(value);
  if (value < root.value) root.left = insert(root.left, value);
  else if (value > root.value) root.right = insert(root.right, value);
  return root;
}

// Number of levels in the tree (0 for an empty tree).
function height(node) {
  if (node === null) return 0;
  return 1 + Math.max(height(node.left), height(node.right));
}

function drawTree(canvas, root) {
  const levels = height(root);

  // The bottom level needs room for every possible node: 2^(levels-1) slots.
  const width = levels > 0 ? 2 ** (levels - 1) * SLOT : SLOT;
  const cssWidth = width + 2 * MARGIN;
  const cssHeight = 2 * MARGIN + Math.max(levels - 1, 0) * LEVEL;

  // Draw at the screen's pixel density so lines and text stay sharp.
  const dpr = window.devicePixelRatio || 1;
  canvas.width = cssWidth * dpr;
  canvas.height = cssHeight * dpr;
  canvas.style.width = cssWidth + "px";
  canvas.style.height = cssHeight + "px";

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  if (root === null) return;

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#334155";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // left, right: the edges of this node's piece of the strip.
  // parentX, parentY: where the parent was drawn (undefined for the root).
  function visit(node, left, right, y, parentX, parentY) {
    if (node === null) return; // empty slot: stays reserved and blank

    const x = (left + right) / 2; // stand in the middle of your piece

    if (parentX !== undefined) {
      ctx.beginPath();
      ctx.moveTo(parentX, parentY);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    // Cut the piece at the middle and hand one half to each child.
    visit(node.left, left, x, y + LEVEL, x, y);
    visit(node.right, x, right, y + LEVEL, x, y);

    // Drawn after the children, so the circle covers the ends of the edges.
    ctx.beginPath();
    ctx.arc(x, y, RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.fillText(String(node.value), x, y);
  }

  visit(root, MARGIN, MARGIN + width, MARGIN);
}
