# Binary Tree

Draws a binary search tree in the browser with plain JavaScript and a canvas.

## Layout

The tree uses a "traditional" fixed-slot layout: level `d` has `2^d` equal
slots, and every node is drawn in the middle of its slot, even when some
slots are empty.

The drawing is recursive. Each node gets a horizontal range `[left, right]`:

1. Draw the node at `x = (left + right) / 2`.
2. Give the left child `[left, x]` and the right child `[x, right]`.
3. Move one level down and repeat for each child.

An empty child keeps its range reserved, so the other nodes never move.
Because the bottom level needs `2^(height - 1)` slots, the width doubles
with each level. The layout works well up to about 6–7 levels.

## Usage

Open `index.html` in a browser. Type a value and press **Add** (or Enter),
press **Random tree** for a new random tree, or press **Clear** to start over.

Open `animation.html` to watch the layout being built step by step: each
segment finds its middle, the node pops up there, and the two halves drop
down to the children. You can pause, change the speed, scrub the timeline
and try a new random tree.
