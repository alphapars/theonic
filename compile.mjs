import Ajv from "ajv";
import formats from "ajv-formats";
import standalone from "ajv/dist/standalone/index.js";
import { writeFile } from "node:fs/promises";
import { schema, envelopeSchema } from "./dist/packages/sdk/schema.js";
const ajv = new Ajv({
  allErrors: true,
  strict: false,
  ownProperties: true,
  code: { source: true },
});
formats(ajv);
ajv.addFormat("https", /^https:\/\/[^\s\\]+$/i);
ajv.addSchema(schema, "merchant");
ajv.addSchema(envelopeSchema, "signed");
await writeFile(
  "dist/packages/sdk/checks.cjs",
  standalone(ajv, { check: "merchant", signed: "signed" }),
);
