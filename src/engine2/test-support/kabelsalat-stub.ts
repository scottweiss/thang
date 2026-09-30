// Test-only stub: @strudel/core's repl.mjs imports SalatRepl from @kabelsalat/web,
// which the installed version does not export. Node's ESM loader rejects the
// missing named export; the pattern engine never uses it.
export class SalatRepl {}
export const registerNode = () => {};
export default {};
