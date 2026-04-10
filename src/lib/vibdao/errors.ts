export type ErrorLevel = "info" | "warning" | "error";

export type FriendlyError = { text: string; level: ErrorLevel };

/**
 * Map raw viem / RPC errors into concise, user-friendly messages.
 *
 * Common patterns:
 *  - "returned no data (0x)" → contract not deployed (chain restarted)
 *  - HTTP / fetch failures     → Anvil not running
 *  - revert / Unauthorized     → permission / state issue
 */
export function friendlyContractError(error: unknown): FriendlyError {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes("returned no data") || raw.includes('"0x"')) {
    return {
      text: "Contract unavailable — the local chain may have been restarted. Redeploy contracts and restart the indexer.",
      level: "warning",
    };
  }

  if (
    raw.includes("could not be found") ||
    raw.includes("HTTP request failed") ||
    raw.includes("fetch failed")
  ) {
    return {
      text: "Cannot reach the local RPC node. Make sure Anvil is running.",
      level: "warning",
    };
  }

  if (raw.includes("User rejected") || raw.includes("user rejected")) {
    return { text: "Transaction rejected by user.", level: "info" };
  }

  if (raw.includes("Unauthorized") || raw.includes("revert")) {
    return {
      text: "Contract call reverted. You may not have the required permissions.",
      level: "error",
    };
  }

  // Fallback: truncate very long viem messages for readability
  const short = raw.length > 200 ? `${raw.slice(0, 200)}…` : raw;
  return { text: short, level: "error" };
}
