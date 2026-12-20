import { RefundSimulator } from '../application/refund-simulator.js';
import { SCENARIOS } from '../domain/refund-model.js';
import { renderGraph } from './graph-renderer.js';

const app = document.querySelector('#app');
const simulator = new RefundSimulator();

app.innerHTML = `
  <header class="hero">
    <div>
      <p class="eyebrow">PAYMENT DOMAIN</p>
      <h1>Execute Refund</h1>
      <p class="hero-copy">PSP çağrısı, reconciliation, idempotent retry ve ledger kesinleşmesini adım adım izleyin.</p>
    </div>
    <div class="environment-pill"><span></span> simulation</div>
  </header>

  <section class="control-panel" aria-label="Simülasyon kontrolleri">
    <label for="scenario">PSP senaryosu</label>
    <select id="scenario">
      ${Object.entries(SCENARIOS).map(([id, scenario]) => `<option value="${id}">${scenario.label}</option>`).join('')}
    </select>
  </section>

  <section class="metric-grid" aria-live="polite">
    <article class="metric"><span>Capture</span><strong>1.000 TL</strong></article>
    <article class="metric"><span>Rezervasyon</span><strong id="reserved">0 TL</strong></article>
    <article class="metric"><span>İade edildi</span><strong id="refunded">0 TL</strong></article>
  </section>

  <section class="status-row" aria-live="polite">
    <div><span>Refund / Payment state</span><strong id="status">NOT_CREATED / CAPTURED</strong></div>
    <div class="attempt" id="attempt">PSP attempt: 0</div>
  </section>

  <nav class="step-controls" aria-label="Adım kontrolleri">
    <button type="button" class="button secondary" id="reset">Baştan</button>
    <button type="button" class="button secondary" id="previous">← Önceki</button>
    <button type="button" class="button primary" id="next">Sonraki →</button>
    <span id="counter">1 / 12</span>
  </nav>

  <section class="detail-card" aria-live="polite">
    <div class="detail-service" id="service"></div>
    <h2 id="title"></h2>
    <p id="explanation"></p>
    <pre><code id="payload"></code></pre>
    <p class="detail-result" id="result"></p>
  </section>

  <section class="diagram-section">
    <div class="diagram-heading">
      <div><p class="eyebrow">CONTROL FLOW</p><h2>Execute Refund orchestration</h2></div>
      <div class="legend" aria-label="Diyagram açıklaması">
        <span><i class="active"></i>Aktif</span><span><i class="done"></i>Çalıştı</span><span><i></i>Diğer yol</span>
      </div>
    </div>
    <div id="graph" class="graph"></div>
  </section>
`;

const elements = Object.fromEntries([
  'scenario', 'reserved', 'refunded', 'status', 'attempt', 'reset', 'previous', 'next',
  'counter', 'service', 'title', 'explanation', 'payload', 'result', 'graph'
].map(id => [id, document.querySelector(`#${id}`)]));

const resolvePayload = snapshot => {
  if (snapshot.currentId === 'classify') {
    if (snapshot.scenarioId === 'success') return { httpStatus: 202, status: 'PENDING' };
    if (snapshot.scenarioId === 'reject') return { status: 'FAILED', definitive: true };
    return { error: 'TIMEOUT', status: 'UNKNOWN' };
  }
  if (snapshot.currentId === 'query') {
    if (snapshot.scenarioId === 'found') return { merchantRefundId: 'ref_501', status: 'SUCCEEDED', providerRefundId: 'psp_ref_77' };
    if (snapshot.scenarioId === 'retry') return { status: 'NOT_FOUND', definitive: true, safeIdempotentRetry: true };
    return { status: 'UNKNOWN', safeIdempotentRetry: false };
  }
  return snapshot.currentNode.payload;
};

const render = snapshot => {
  elements.reserved.textContent = `${snapshot.reservedAmount} TL`;
  elements.refunded.textContent = `${snapshot.refundedAmount} TL`;
  elements.status.textContent = `${snapshot.refundState} / ${snapshot.paymentState}`;
  elements.status.dataset.state = snapshot.refundState.toLowerCase();
  elements.attempt.textContent = `PSP attempt: ${snapshot.attempt}`;
  elements.counter.textContent = `${snapshot.index + 1} / ${snapshot.total}`;
  elements.previous.disabled = !snapshot.canGoBack;
  elements.reset.disabled = !snapshot.canGoBack;
  elements.next.disabled = !snapshot.canGoNext;
  elements.service.textContent = snapshot.currentNode.service;
  elements.title.textContent = snapshot.currentNode.label;
  elements.explanation.textContent = snapshot.currentNode.explanation;
  elements.payload.textContent = JSON.stringify(resolvePayload(snapshot), null, 2);
  elements.result.textContent = snapshot.currentNode.result;
  renderGraph(elements.graph, snapshot);
};

elements.scenario.addEventListener('change', event => simulator.selectScenario(event.target.value));
elements.next.addEventListener('click', () => simulator.next());
elements.previous.addEventListener('click', () => simulator.previous());
elements.reset.addEventListener('click', () => simulator.reset());
window.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') simulator.next();
  if (event.key === 'ArrowLeft') simulator.previous();
});

simulator.subscribe(render);
new ResizeObserver(() => renderGraph(elements.graph, simulator.snapshot)).observe(elements.graph);
