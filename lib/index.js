// Node entry point: loads the plain-script library and re-exports it as an ES module.
import './root-cause.js';

export const {
  CONSTRAINT_TYPES, WHERE_KEYS, BREACH_MODES, portLabel, knowledgeTable,
  validate, Solver, cardOrder, resolve,
} = globalThis.RootCause;
export default globalThis.RootCause;
