// Animated explanation of the fixed-slot layout.
//
// The recursion runs once, up front, and records a timeline: "at time T this
// segment appears", "at time T this node pops up", and so on. Drawing a frame
// at time t then only asks how far along each item is at that moment. That
// makes pausing, changing speed and scrubbing back and forth easy.
//
// Uses Node, insert and height from tree.js.

const A = {
  SLOT: 50,   // width of one bottom-level slot (logical pixels)
  LEVEL: 80,  // vertical distance between levels
  MARGIN: 30, // space left and right of the root segment
  TOP: 40,    // y of the root level
  BOTTOM: 50, // space below the bottom level (for labels)
  RADIUS: 16, // node circle radius
};

// How long each step takes at 1x speed, in milliseconds.
const DUR = {
  levelStep: 450, // intro: one level label appears
  slotStep: 180,  // intro: one bottom-level slot appears (sped up for many)
  dimension: 600, // intro: the total-width measurement line grows
  hold: 1200,     // intro: time to look at the measurement
  fade: 600,      // intro: labels and slots fade away
  segment: 700, // a segment rises (root) or drops down a level (children)
  empty: 700,   // pause on an empty child's reserved segment
  read: 300,    // pause so the caption can be read
  middle: 700,  // two dots slide in from the ends and meet in the middle
  edge: 300,    // the edge from the parent grows down
  pop: 450,     // the node pops up
};

const COLOR = {
  line: "#94a3b8",
  active: "#2563eb",
  empty: "#cbd5e1",
  dot: "#f59e0b",
  node: "#0f172a",
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const easeOutBack = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;

// ---------------------------------------------------------------------------
// Timeline: run the same recursion as drawTree, but record steps with times.
// ---------------------------------------------------------------------------

function buildTimeline(root) {
  const levels = height(root);
  const width = 2 ** (levels - 1) * A.SLOT;
  const items = [];
  const captions = [];
  let T = 0; // the clock while building

  // Positions are shown relative to the root segment's left end (0).
  const label = (x) => String(+(x - A.MARGIN).toFixed(1));
  const say = (text) => captions.push({ start: T, text });

  function visit(node, left, right, depth, parent, side) {
    const y = A.TOP + depth * A.LEVEL;

    // 1. The segment [left, right] appears: the root's rises from the
    //    measurement at the bottom, a child's drops down from its parent.
    const segment = {
      type: "segment", left, right, y,
      fromY: parent ? parent.y : bottomY,
      empty: node === null,
      start: T, dur: DUR.segment,
    };
    items.push(segment);
    say(parent
      ? `${side} child gets [${label(left)}, ${label(right)}]`
      : `That width becomes the root's segment [${label(left)}, ${label(right)}]`);
    T += DUR.segment;

    // An empty child: the segment stays, reserved and blank. Stop here.
    if (node === null) {
      say(`Empty ${side.toLowerCase()} child: [${label(left)}, ${label(right)}] stays reserved`);
      T += DUR.empty;
      segment.activeUntil = T;
      return;
    }

    say(`visit(${node.value}, left = ${label(left)}, right = ${label(right)})`);
    T += DUR.read;

    // 2. Find the middle: two dots slide in from the ends and meet.
    const x = (left + right) / 2;
    const middle = { type: "middle", left, right, x, y, start: T, dur: DUR.middle };
    items.push(middle);
    say(`middle = (${label(left)} + ${label(right)}) / 2 = ${label(x)}`);
    T += DUR.middle;

    // 3. Connect to the parent, then the node pops up in the middle.
    if (parent) {
      items.push({ type: "edge", x1: parent.x, y1: parent.y, x2: x, y2: y, start: T, dur: DUR.edge });
      T += DUR.edge;
    }
    items.push({ type: "node", x, y, value: node.value, start: T, dur: DUR.pop });
    middle.dotsUntil = T + DUR.pop / 2;
    say(`Draw ${node.value} at x = ${label(x)}`);
    T += DUR.pop;
    segment.activeUntil = T;
    middle.labelUntil = T;
    T += DUR.read;

    // 4. Cut at the middle: left half to the left child, right half to the
    //    right child, one level down. The bottom level has no children.
    if (depth + 1 < levels) {
      visit(node.left, left, x, depth + 1, { x, y }, "Left");
      visit(node.right, x, right, depth + 1, { x, y }, "Right");
    }
  }

  // Intro: how the total width is decided, before any drawing starts.
  //   1. Count the levels (the tree's height).
  //   2. Level d has 2^d slots, so the bottom level has the most.
  //   3. Width = bottom slots × slot width. Every level above splits
  //      that same width into fewer, wider slots.
  const bottomY = A.TOP + (levels - 1) * A.LEVEL;
  if (root) {
    const intro = [];
    const slots = 2 ** (levels - 1);
    const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

    say(`First measure the tree: it has ${plural(levels, "level")}`);
    for (let d = 0; d < levels; d++) {
      intro.push({
        type: "text", x: A.MARGIN, y: A.TOP + d * A.LEVEL - 24,
        text: `level ${d}: ${plural(2 ** d, "slot")}`,
        start: T, dur: 300,
      });
      T += DUR.levelStep;
    }
    T += DUR.read;

    say(`The bottom level needs the most room: 2^${levels - 1} = ${plural(slots, "slot")}`);
    for (let i = 0; i < slots; i++) {
      intro.push({ type: "slot", x: A.MARGIN + i * A.SLOT, y: bottomY, w: A.SLOT, start: T, dur: 250 });
      T += Math.min(DUR.slotStep, 1600 / slots);
    }
    T += 2 * DUR.read;

    say(`Each slot is ${A.SLOT} wide, so width = ${slots} × ${A.SLOT} = ${width}`);
    intro.push({
      type: "dimension", left: A.MARGIN, right: A.MARGIN + width, y: bottomY + 26,
      text: `${slots} × ${A.SLOT} = ${width}`,
      start: T, dur: DUR.dimension,
    });
    T += DUR.dimension + DUR.hold;

    // Everything from the intro fades while the root segment rises.
    for (const item of intro) {
      item.fadeStart = T;
      item.fadeEnd = T + DUR.fade;
      items.push(item);
    }

    visit(root, A.MARGIN, A.MARGIN + width, 0, null, "");
  }
  say("Done: every node sits in the middle of its own slot");

  return {
    items,
    captions,
    label,
    total: T + 800,
    width: width + 2 * A.MARGIN,
    height: A.TOP + Math.max(levels - 1, 0) * A.LEVEL + A.BOTTOM,
  };
}

// ---------------------------------------------------------------------------
// Drawing one frame at time t.
// ---------------------------------------------------------------------------

function drawFrame(ctx, timeline, t) {
  const { items, label } = timeline;
  const progress = (item) => clamp01((t - item.start) / item.dur);
  const started = items.filter((item) => t >= item.start);

  ctx.clearRect(0, 0, timeline.width, timeline.height);
  ctx.textBaseline = "middle";

  // Intro: level labels, bottom slots and the width measurement.
  // Each fades in when it starts and fades out with the rest of the intro.
  for (const it of started.filter((item) => item.fadeEnd !== undefined)) {
    const alpha = progress(it) * (1 - clamp01((t - it.fadeStart) / (it.fadeEnd - it.fadeStart)));
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;

    if (it.type === "text") {
      ctx.fillStyle = "#475569";
      ctx.font = "13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(it.text, it.x, it.y);
    } else if (it.type === "slot") {
      ctx.fillStyle = "#dbeafe";
      ctx.strokeStyle = COLOR.active;
      ctx.lineWidth = 1;
      ctx.fillRect(it.x + 2, it.y - 14, it.w - 4, 28);
      ctx.strokeRect(it.x + 2, it.y - 14, it.w - 4, 28);
    } else if (it.type === "dimension") {
      // A measuring line that grows outwards from the centre.
      const p = easeInOut(progress(it));
      const centre = (it.left + it.right) / 2;
      const half = ((it.right - it.left) / 2) * p;
      ctx.strokeStyle = COLOR.dot;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centre - half, it.y);
      ctx.lineTo(centre + half, it.y);
      for (const x of [centre - half, centre + half]) {
        ctx.moveTo(x, it.y - 6);
        ctx.lineTo(x, it.y + 6);
      }
      ctx.stroke();
      if (p === 1) {
        ctx.fillStyle = COLOR.dot;
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(it.text, centre, it.y + 15);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";

  // Segments, so everything else is drawn on top of them.
  for (const s of started.filter((item) => item.type === "segment")) {
    const p = easeInOut(progress(s));
    const left = s.left;
    const right = s.right;
    const y = s.fromY + (s.y - s.fromY) * p; // root rises, children drop

    const active = t < s.activeUntil;
    ctx.strokeStyle = active ? COLOR.active : s.empty ? COLOR.empty : COLOR.line;
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.setLineDash(s.empty ? [6, 5] : []);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // End ticks.
    ctx.beginPath();
    for (const x of [left, right]) {
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
    }
    ctx.stroke();

    // Endpoint values on the segment being worked on.
    if (active && p === 1) {
      ctx.fillStyle = COLOR.active;
      ctx.font = "12px sans-serif";
      ctx.fillText(label(left), left, y + 30);
      ctx.fillText(label(right), right, y + 30);
    }
  }

  // Edges grow from the parent down to the child.
  ctx.strokeStyle = COLOR.node;
  ctx.lineWidth = 1.5;
  for (const e of started.filter((item) => item.type === "edge")) {
    const p = easeInOut(progress(e));
    ctx.beginPath();
    ctx.moveTo(e.x1, e.y1);
    ctx.lineTo(e.x1 + (e.x2 - e.x1) * p, e.y1 + (e.y2 - e.y1) * p);
    ctx.stroke();
  }

  // Finding the middle: two dots slide in from the ends and meet.
  for (const m of started.filter((item) => item.type === "middle")) {
    const p = easeInOut(progress(m));
    if (t < m.dotsUntil) {
      ctx.fillStyle = COLOR.dot;
      for (const x of [m.left + (m.x - m.left) * p, m.right - (m.right - m.x) * p]) {
        ctx.beginPath();
        ctx.arc(x, m.y, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    if (p === 1 && t < m.labelUntil) {
      ctx.fillStyle = COLOR.dot;
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(label(m.x), m.x, m.y + 30);
    }
  }

  // Nodes pop up with a small overshoot.
  for (const n of started.filter((item) => item.type === "node")) {
    const s = Math.max(0, easeOutBack(progress(n)));
    ctx.beginPath();
    ctx.arc(n.x, n.y, A.RADIUS * s, 0, 2 * Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = COLOR.node;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (s > 0.4) {
      ctx.fillStyle = COLOR.node;
      ctx.font = `${Math.round(14 * Math.min(s, 1))}px sans-serif`;
      ctx.fillText(String(n.value), n.x, n.y);
    }
  }
}

function captionAt(timeline, t) {
  let text = "";
  for (const c of timeline.captions) {
    if (c.start <= t) text = c.text;
  }
  return text;
}
