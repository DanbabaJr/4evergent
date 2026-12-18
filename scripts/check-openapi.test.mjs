import { test } from "node:test";
import assert from "node:assert/strict";
import { validateOpenApiContracts } from "./check-openapi.mjs";

const noDrifts = {};
const emptyOpenApi = { paths: {} };

test("checker rejects a documented error code that no handler or test emits", () => {
  const problems = validateOpenApiContracts({
    errorCodesSource: "export const API_ERRORS = { DEAD_CODE: { status: 409 } };",
    docsApi: "### Error codes\\n| Code | HTTP | Description |\\n|---|---|---|\\n| `DEAD_CODE` | 409 | old |\\n\\n---",
    emittedSources: "",
    openapi: emptyOpenApi,
    knownDrifts: noDrifts,
  });
  assert.ok(problems.some((problem) => problem.includes("never emitted") && problem.includes("DEAD_CODE")));
});

test("checker rejects a defined error code missing from the documentation table", () => {
  const problems = validateOpenApiContracts({
    errorCodesSource: "export const API_ERRORS = { UNDOCUMENTED_CODE: { status: 500 } };",
    docsApi: "### Error codes\\n| Code | HTTP | Description |\\n|---|---|---|\\n\\n---",
    emittedSources: "apiError(res, \"UNDOCUMENTED_CODE\");",
    openapi: emptyOpenApi,
    knownDrifts: noDrifts,
  });
  assert.ok(problems.some((problem) => problem.includes("missing from docs/api.md") && problem.includes("UNDOCUMENTED_CODE")));
});

test("checker rejects a list response missing a pagination field returned by its handler", () => {
  const problems = validateOpenApiContracts({
    errorCodesSource: "",
    docsApi: "",
    emittedSources: "",
    openapi: { paths: { "/items": { get: { responses: { "200": { content: { "application/json": { schema: { type: "object", properties: { items: { type: "array" } } } } } } } } } },
    paginationRequirements: { "/items": ["hasMore"] },
    knownDrifts: noDrifts,
  });
  assert.ok(problems.some((problem) => problem.includes("GET /items") && problem.includes("hasMore")));
});
