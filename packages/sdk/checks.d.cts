import type { ValidateFunction } from "ajv";
import type { Manifest, Envelope } from "./index.js";
export const check: ValidateFunction<Manifest>;
export const signed: ValidateFunction<Envelope>;
