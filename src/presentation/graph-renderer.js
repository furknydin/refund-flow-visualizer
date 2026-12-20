import { EDGES, NODES } from '../domain/refund-model.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

const marker = status => `url(#arrow-${status})`;

export function renderGraph(container, snapshot) {
  const width = Math.max(320, Math.floor(container.clientWidth || 920));
  const height = 870;
  const columns = [width / 6, width / 2, width * 5 / 6];
  const nodeWidth = Math.min(178, width / 3 - 14);
  const nodeHeight = 48;
  const rowY = [34, 96, 190, 252, 314, 376, 438, 518, 580, 650, 712, 774, 836];
  const point = id => ({ x: columns[NODES[id].column], y: rowY[NODES[id].row] });
  const usedEdge = (from, to) => snapshot.visited.some((id, index) => index > 0 && id === to && snapshot.visited[index - 1] === from);
  const activeEdge = (from, to) => snapshot.index > 0 && snapshot.path[snapshot.index - 1] === from && snapshot.currentId === to;

  const markerDefinitions = [
    ['idle', 'var(--line)'], ['done', 'var(--success)'], ['active', 'var(--accent)']
  ].map(([id, color]) => `
    <marker id="arrow-${id}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0 0L7 3.5L0 7Z" fill="${color}" />
    </marker>`).join('');

  const edges = [...EDGES]
    .sort((a, b) => Number(usedEdge(a[0], a[1])) - Number(usedEdge(b[0], b[1])))
    .map(([from, to, label]) => {
      const source = point(from);
      const target = point(to);
      const status = activeEdge(from, to) ? 'active' : usedEdge(from, to) ? 'done' : 'idle';
      const strokeWidth = status === 'active' ? 3 : 1.6;
      const sourceBottom = source.y + nodeHeight / 2;
      const targetTop = target.y - nodeHeight / 2;
      let path;
      let labelX = (source.x + target.x) / 2;
      let labelY = (sourceBottom + targetTop) / 2 - 5;

      if (from === 'query' && to === 'verify') {
        const lane = source.x - nodeWidth / 2 - 8;
        const upper = target.y - 34;
        path = `M${source.x - nodeWidth / 2} ${source.y} H${lane} V${upper} H${target.x} V${targetTop}`;
        labelX = (lane + target.x) / 2;
        labelY = upper - 5;
      } else if (from === 'retryResult' && to === 'verify') {
        path = `M${source.x - nodeWidth / 2} ${source.y} H${target.x + nodeWidth / 2}`;
      } else if (from === 'release' && to === 'failedEvent') {
        const lane = Math.min(width - 4, source.x + nodeWidth / 2 + 8);
        path = `M${source.x + nodeWidth / 2} ${source.y} H${lane} V${target.y} H${target.x + nodeWidth / 2}`;
      } else if (source.x === target.x) {
        path = `M${source.x} ${sourceBottom} V${targetTop}`;
        labelX = source.x + 6;
      } else {
        const middle = (sourceBottom + targetTop) / 2;
        path = `M${source.x} ${sourceBottom} V${middle} H${target.x} V${targetTop}`;
        labelX = target.x;
        labelY = middle - 5;
      }

      return `
        <path class="graph-edge ${status}" d="${path}" stroke-width="${strokeWidth}" marker-end="${marker(status)}" />
        ${label ? `<text class="graph-edge-label" x="${labelX}" y="${labelY}" text-anchor="middle">${escapeHtml(label)}</text>` : ''}`;
    }).join('');

  const nodes = Object.values(NODES).map(node => {
    const { x, y } = point(node.id);
    const isActive = snapshot.currentId === node.id;
    const isDone = snapshot.visited.includes(node.id) && !isActive;
    const state = isActive ? 'active' : isDone ? 'done' : 'idle';
    return `
      <g class="graph-node ${state}" data-node="${node.id}">
        <rect x="${x - nodeWidth / 2}" y="${y - nodeHeight / 2}" width="${nodeWidth}" height="${nodeHeight}" rx="7" />
        ${isDone ? `<text class="node-check" x="${x - nodeWidth / 2 + 8}" y="${y - nodeHeight / 2 + 13}">✓</text>` : ''}
        <text class="node-title" x="${x}" y="${y - 3}" text-anchor="middle">${escapeHtml(node.label)}</text>
        <text class="node-subtitle" x="${x}" y="${y + 14}" text-anchor="middle">${escapeHtml(node.subtitle)}</text>
      </g>`;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Execute Refund akışı. Aktif adım: ${escapeHtml(snapshot.currentNode.label)}">
      <title>Execute Refund expanded flow</title>
      <defs>${markerDefinitions}</defs>
      <line class="section-line" x1="8" y1="142" x2="${width - 8}" y2="142" />
      <text class="section-title" x="12" y="162">executeRefund() · expanded</text>
      ${edges}
      ${nodes}
    </svg>`;
}
