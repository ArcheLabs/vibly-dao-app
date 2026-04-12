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
      text: "Contract unavailable — the chain may have been restarted. Redeploy contracts and restart the indexer.",
      level: "warning",
    };
  }

  if (
    raw.includes("could not be found") ||
    raw.includes("HTTP request failed") ||
    raw.includes("fetch failed")
  ) {
    return {
      text: "Cannot reach the RPC node. Make sure the network is available.",
      level: "warning",
    };
  }

  if (raw.includes("User rejected") || raw.includes("user rejected")) {
    return { text: "Transaction cancelled.", level: "info" };
  }

  if (raw.includes("InvalidState")) {
    return {
      text: "The proposal is not in the right state for this action. Refresh the page and check the current status.",
      level: "warning",
    };
  }

  if (raw.includes("Unauthorized")) {
    return {
      text: "You don't have permission for this action. Check that you have enough VIB voting power or fellow status.",
      level: "error",
    };
  }

  if (raw.includes("InvalidSelector")) {
    return {
      text: "This action type is not allowed by the governor contract.",
      level: "error",
    };
  }

  if (raw.includes("InvalidProposal")) {
    return {
      text: "Invalid proposal parameters. Each proposal must target exactly one contract.",
      level: "error",
    };
  }

  if (
    raw.includes("InsufficientBalance") ||
    raw.includes("InsufficientFunds")
  ) {
    return {
      text: "Insufficient balance in your wallet or the treasury.",
      level: "error",
    };
  }

  if (raw.includes("revert")) {
    return {
      text: "Contract call reverted. The action may not be available in the current state.",
      level: "error",
    };
  }

  // Fallback: truncate very long viem messages for readability
  const short = raw.length > 200 ? `${raw.slice(0, 200)}…` : raw;
  return { text: short, level: "error" };
}
