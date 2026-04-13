import { describe, expect, it } from "vitest";
import { vi } from "vitest";

vi.mock("../viem", () => ({
    getPublicClient: vi.fn(() => ({
        getStorageAt: vi.fn(async () => null),
    })),
}));

vi.mock("../abiUtils", () => ({
    cachedGetContractAbi: vi.fn(async () => null),
}));

vi.mock("../utils", () => ({
    getCanonicalType: (input: { type?: string }) => input?.type ?? "",
}));

describe("transactionDecoder known selector fallback", () => {
    it("decodes grantToken parameters even without ABI lookup", async () => {
        const { decodeWithKnownSelector } = await import("../transactionDecoder");

        const calldata =
            "0xf8fb886f00000000000000000000000015d34aaf54267db7d7c367839aaf71a00a2c6a650000000000000000000000000000000000000000000000008ac7230489e80000" as `0x${string}`;

        const decoded = await decodeWithKnownSelector(calldata);

        expect(decoded?.functionName).toBe("grantToken");
        expect(decoded?.parameters.recipient?.value?.toLowerCase()).toBe(
            "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65"
        );
        expect(decoded?.parameters.amount?.value).toBe("10000000000000000000");
    });
});
