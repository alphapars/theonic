import solc from "solc";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const content = await readFile("contracts/ManifestRegistry.sol", "utf8");
const output = JSON.parse(
  solc.compile(
    JSON.stringify({
      language: "Solidity",
      sources: { "Registry.sol": { content } },
      settings: {
        evmVersion: "paris",
        outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
      },
    }),
  ),
);
if (output.errors?.some((e) => e.severity === "error"))
  throw Error(JSON.stringify(output.errors));
await mkdir("dist/contracts", { recursive: true });
await writeFile(
  "dist/contracts/ManifestRegistry.json",
  JSON.stringify(output.contracts["Registry.sol"].ManifestRegistry, null, 2),
);
console.log("Compiled ManifestRegistry", solc.version());
