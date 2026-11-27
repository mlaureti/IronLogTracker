import fs from "node:fs";

function writeResult(result) {
  process.stdout.write(JSON.stringify(result));
}

try {
  const raw = fs.readFileSync(0, "utf8");
  if (!raw.trim()) {
    writeResult({ decision: "ask" });
    process.exit(0);
  }

  const payload = JSON.parse(raw);
  const cmd = String(payload?.toolCall?.args?.CommandLine ?? "");

  const pkgMutationPattern =
    /\b(?:npm|pnpm|yarn|bun)\s+(?:install|i|add|remove|uninstall|update|up)\b/i;
  const releaseDestructivePattern =
    /\b(?:gcloud\s+run\s+deploy|npm\s+publish|git\s+push|git\s+reset\s+--hard)\b/i;

  if (pkgMutationPattern.test(cmd)) {
    writeResult({
      decision: "force_ask",
      reason:
        "Supply-chain gate: verify package safety and run npm audit before modifying dependencies.",
    });
  } else if (releaseDestructivePattern.test(cmd)) {
    writeResult({
      decision: "force_ask",
      reason:
        "Release/destructive command gate: explicit user confirmation required.",
    });
  } else {
    writeResult({ decision: "ask" });
  }
} catch {
  writeResult({ decision: "ask" });
}
