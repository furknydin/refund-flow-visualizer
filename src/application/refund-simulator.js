import { NODES, SCENARIOS } from '../domain/refund-model.js';

export class RefundSimulator {
  #scenarioId;
  #index = 0;
  #listeners = new Set();

  constructor(scenarioId = 'success') {
    this.#assertScenario(scenarioId);
    this.#scenarioId = scenarioId;
  }

  get snapshot() {
    const path = SCENARIOS[this.#scenarioId].path;
    const visited = path.slice(0, this.#index + 1);
    const currentId = path[this.#index];
    const has = id => visited.includes(id);

    let refundState = 'NOT_CREATED';
    let paymentState = 'CAPTURED';
    let reservedAmount = 0;
    let refundedAmount = 0;
    let attempt = 0;

    if (has('validate')) { refundState = 'PENDING'; reservedAmount = 400; }
    if (has('send')) { refundState = 'PROCESSING'; attempt = 1; }
    if (has('unknown')) refundState = 'UNKNOWN';
    if (has('retry')) attempt = 2;
    if (has('release')) { refundState = 'FAILED'; reservedAmount = 0; }
    if (has('finalize')) {
      refundState = 'SUCCEEDED';
      paymentState = 'PARTIALLY_REFUNDED';
      reservedAmount = 0;
      refundedAmount = 400;
    }

    return Object.freeze({
      scenarioId: this.#scenarioId,
      path,
      visited,
      index: this.#index,
      total: path.length,
      currentId,
      currentNode: NODES[currentId],
      refundState,
      paymentState,
      reservedAmount,
      refundedAmount,
      attempt,
      canGoBack: this.#index > 0,
      canGoNext: this.#index < path.length - 1
    });
  }

  next() { if (this.snapshot.canGoNext) this.#index += 1; this.#notify(); }
  previous() { if (this.snapshot.canGoBack) this.#index -= 1; this.#notify(); }
  reset() { this.#index = 0; this.#notify(); }

  selectScenario(scenarioId) {
    this.#assertScenario(scenarioId);
    this.#scenarioId = scenarioId;
    this.#index = 0;
    this.#notify();
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    listener(this.snapshot);
    return () => this.#listeners.delete(listener);
  }

  #notify() { const snapshot = this.snapshot; this.#listeners.forEach(listener => listener(snapshot)); }
  #assertScenario(id) { if (!SCENARIOS[id]) throw new Error(`Unknown scenario: ${id}`); }
}
