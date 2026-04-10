/**
 * VibDAO Contract Integration Tests
 *
 * Prerequisites:
 *   1. Anvil running:  cd ../vibly-dao-contracts && pnpm chain:start
 *   2. Contracts deployed:  pnpm deploy:local
 *
 * Run:
 *   npx vitest run src/__tests__/vibdao-contracts.integration.test.ts
 *
 * These tests use viem against a live local Anvil node to verify that every
 * contract interaction the frontend performs works end-to-end. No browser, no
 * React — just raw contract calls using the same ABIs the app uses.
 */

import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeAll } from "vitest";
import {
    type Abi,
    type PublicClient,
    type WalletClient,
    createPublicClient,
    createWalletClient,
    defineChain,
    encodeFunctionData,
    decodeEventLog,
    getAddress,
    http,
    parseEther,
} from "viem";
import { mnemonicToAccount } from "viem/accounts";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const RPC_URL = process.env.VIBDAO_TEST_RPC_URL ?? "http://127.0.0.1:8545";
const MNEMONIC =
    process.env.VIBDAO_TEST_MNEMONIC ??
    "test test test test test test test test test test test junk";

const chain = defineChain({
    id: 31337,
    name: "VibDAO Local",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [RPC_URL] } },
});

// Accounts — use indices 5-7 to avoid conflict with seed-local accounts 0-4
const deployer = mnemonicToAccount(MNEMONIC, { addressIndex: 0 });
const alice = mnemonicToAccount(MNEMONIC, { addressIndex: 5 });
const bob = mnemonicToAccount(MNEMONIC, { addressIndex: 6 });
// Use a random high index for the governance target so each test run
// gets a fresh address that is not already a fellow.
const fellowIndex = 10 + (Date.now() % 1000);
const charlie = mnemonicToAccount(MNEMONIC, { addressIndex: fellowIndex });

// ---------------------------------------------------------------------------
// Shared state
// ---------------------------------------------------------------------------

let publicClient: PublicClient;
let deployerWallet: WalletClient;
let aliceWallet: WalletClient;
let bobWallet: WalletClient;
let charlieWallet: WalletClient;

type Addresses = {
    dot: `0x${string}`;
    donationController: `0x${string}`;
    governor: `0x${string}`;
    payroll: `0x${string}`;
    treasury: `0x${string}`;
    timelock: `0x${string}`;
    vibToken: `0x${string}`;
};

type Abis = {
    dot: Abi;
    donationController: Abi;
    governor: Abi;
    payroll: Abi;
    treasury: Abi;
    timelock: Abi;
    vibToken: Abi;
};

let addresses: Addresses;
let abis: Abis;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function readJson<T>(filePath: string): T {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

function loadAbi(root: string, name: string): Abi {
    return readJson<{ abi: Abi }>(path.join(root, "abi", `${name}.json`)).abi;
}

async function write(
    wallet: WalletClient,
    address: `0x${string}`,
    abi: Abi,
    functionName: string,
    args: unknown[],
    value?: bigint
) {
    const hash = await wallet.writeContract({
        address,
        abi,
        functionName,
        args,
        account: wallet.account!,
        chain,
        ...(value != null ? { value } : {}),
    });
    return publicClient.waitForTransactionReceipt({ hash });
}

async function read(
    address: `0x${string}`,
    abi: Abi,
    functionName: string,
    args: unknown[] = []
) {
    return publicClient.readContract({ address, abi, functionName, args });
}

async function mineBlocks(count: number) {
    for (let i = 0; i < count; i++) {
        await publicClient.request({
            method: "evm_mine" as never,
            params: [] as never,
        });
    }
}

async function increaseTime(seconds: number) {
    await publicClient.request({
        method: "evm_increaseTime" as never,
        params: [seconds] as never,
    });
    await publicClient.request({
        method: "evm_mine" as never,
        params: [] as never,
    });
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeAll(() => {
    const appRoot = path.resolve(__dirname, "..", "..");
    const contractsRoot =
        [
            path.join(appRoot, "vibdao-contracts"),
            path.resolve(appRoot, "..", "vibly-dao-contracts"),
        ].find(
            (d) =>
                fs.existsSync(path.join(d, "deployments")) &&
                fs.existsSync(path.join(d, "abi"))
        ) ?? path.join(appRoot, "vibdao-contracts");

    const dep = readJson<Record<string, string>>(
        path.join(contractsRoot, "deployments", "local.json")
    );

    addresses = {
        dot: getAddress(dep.MockDOT) as `0x${string}`,
        donationController: getAddress(dep.DonationController) as `0x${string}`,
        governor: getAddress(dep.VibGovernor) as `0x${string}`,
        payroll: getAddress(dep.FellowshipPayroll) as `0x${string}`,
        treasury: getAddress(dep.TreasuryVault) as `0x${string}`,
        timelock: getAddress(dep.VibTimelock) as `0x${string}`,
        vibToken: getAddress(dep.VIBVotes) as `0x${string}`,
    };

    abis = {
        dot: loadAbi(contractsRoot, "MockDOT"),
        donationController: loadAbi(contractsRoot, "DonationController"),
        governor: loadAbi(contractsRoot, "VibGovernor"),
        payroll: loadAbi(contractsRoot, "FellowshipPayroll"),
        treasury: loadAbi(contractsRoot, "TreasuryVault"),
        timelock: loadAbi(contractsRoot, "VibTimelock"),
        vibToken: loadAbi(contractsRoot, "VIBVotes"),
    };

    publicClient = createPublicClient({ chain, transport: http(RPC_URL) });
    deployerWallet = createWalletClient({
        account: deployer,
        chain,
        transport: http(RPC_URL),
    });
    aliceWallet = createWalletClient({
        account: alice,
        chain,
        transport: http(RPC_URL),
    });
    bobWallet = createWalletClient({
        account: bob,
        chain,
        transport: http(RPC_URL),
    });
    charlieWallet = createWalletClient({
        account: charlie,
        chain,
        transport: http(RPC_URL),
    });
});

// ===========================================================================
// Tests
// ===========================================================================

describe("VibDAO Contract Integration", () => {
    // -----------------------------------------------------------------------
    // 1 · MockDOT / Faucet  (mirrors FaucetCard)
    // -----------------------------------------------------------------------
    describe("MockDOT / Faucet", () => {
        it("reads balanceOf for a fresh account", async () => {
            const bal = (await read(addresses.dot, abis.dot, "balanceOf", [
                alice.address,
            ])) as bigint;
            expect(bal).toBeTypeOf("bigint");
        });

        it("mints tokens to a user", async () => {
            const before = (await read(addresses.dot, abis.dot, "balanceOf", [
                alice.address,
            ])) as bigint;

            await write(deployerWallet, addresses.dot, abis.dot, "mint", [
                alice.address,
                parseEther("100"),
            ]);

            const after = (await read(addresses.dot, abis.dot, "balanceOf", [
                alice.address,
            ])) as bigint;
            expect(after - before).toBe(parseEther("100"));
        });
    });

    // -----------------------------------------------------------------------
    // 2 · Donation  (mirrors DonateForm — ERC20 flow)
    // -----------------------------------------------------------------------
    describe("Donation (ERC20)", () => {
        it("approves and donates tokens", async () => {
            // Mint enough DOT so Alice can donate 200 (need voting power for gov tests)
            await write(deployerWallet, addresses.dot, abis.dot, "mint", [
                alice.address,
                parseEther("500"),
            ]);

            const treasuryBefore = (await read(addresses.dot, abis.dot, "balanceOf", [
                addresses.treasury,
            ])) as bigint;

            await write(aliceWallet, addresses.dot, abis.dot, "approve", [
                addresses.donationController,
                parseEther("200"),
            ]);

            await write(
                aliceWallet,
                addresses.donationController,
                abis.donationController,
                "donate",
                [alice.address, parseEther("200")]
            );

            const treasuryAfter = (await read(addresses.dot, abis.dot, "balanceOf", [
                addresses.treasury,
            ])) as bigint;

            expect(treasuryAfter - treasuryBefore).toBe(parseEther("200"));
        });

        it("grants VIB voting tokens after donation", async () => {
            const vibBal = (await read(
                addresses.vibToken,
                abis.vibToken,
                "balanceOf",
                [alice.address]
            )) as bigint;
            expect(vibBal).toBeGreaterThan(0n);
        });

        it("reverts on zero donation", async () => {
            await expect(
                write(
                    aliceWallet,
                    addresses.donationController,
                    abis.donationController,
                    "donate",
                    [alice.address, 0n]
                )
            ).rejects.toThrow();
        });
    });

    // -----------------------------------------------------------------------
    // 3 · Governance — full propose → vote → queue → execute lifecycle
    //     (mirrors ProposalCreateForm + ProposalActionBar)
    // -----------------------------------------------------------------------
    describe("Governance Lifecycle", () => {
        let proposalId: bigint;
        // Unique description per run to avoid proposal ID collisions on a dirty chain
        const proposalDescription = `Integration test: add charlie as fellow [${Date.now()}]`;

        it("creates a proposal (addFellow)", async () => {
            // Mine a block to ensure Alice's VIB checkpoint is settled
            await mineBlocks(1);

            const calldata = encodeFunctionData({
                abi: abis.payroll,
                functionName: "addFellow",
                args: [charlie.address, parseEther("5")],
            });

            const receipt = await write(
                aliceWallet,
                addresses.governor,
                abis.governor,
                "propose",
                [[addresses.payroll], [0n], [calldata], proposalDescription]
            );

            const log = receipt.logs.find(
                (l) => l.address.toLowerCase() === addresses.governor.toLowerCase()
            );
            expect(log).toBeDefined();

            const decoded = decodeEventLog({
                abi: abis.governor,
                data: log!.data,
                topics: log!.topics,
                strict: false,
            });
            expect(decoded.eventName).toBe("ProposalCreated");

            proposalId =
                typeof decoded.args === "object" &&
                    decoded.args !== null &&
                    "proposalId" in decoded.args
                    ? (decoded.args as { proposalId: bigint }).proposalId
                    : (decoded.args as bigint[])[0];

            expect(proposalId).toBeTypeOf("bigint");
        });

        it("reads proposal state: Pending → Active", async () => {
            expect(
                await read(addresses.governor, abis.governor, "state", [proposalId])
            ).toBe(0); // Pending

            await mineBlocks(2); // past votingDelay=1

            expect(
                await read(addresses.governor, abis.governor, "state", [proposalId])
            ).toBe(1); // Active
        });

        it("casts a vote", async () => {
            await write(aliceWallet, addresses.governor, abis.governor, "castVote", [
                proposalId,
                1, // For
            ]);

            const voted = await read(addresses.governor, abis.governor, "hasVoted", [
                proposalId,
                alice.address,
            ]);
            expect(voted).toBe(true);
        });

        it("transitions to Succeeded after voting period", async () => {
            await mineBlocks(20); // votingPeriod=10, mine extra to be safe

            expect(
                await read(addresses.governor, abis.governor, "state", [proposalId])
            ).toBe(3); // Succeeded
        });

        it("queues the proposal", async () => {
            await write(aliceWallet, addresses.governor, abis.governor, "queue", [
                proposalId,
            ]);

            expect(
                await read(addresses.governor, abis.governor, "state", [proposalId])
            ).toBe(4); // Queued
        });

        it("executes after timelock delay", async () => {
            await increaseTime(86401); // minDelay = 86400

            await write(aliceWallet, addresses.governor, abis.governor, "execute", [
                proposalId,
            ]);

            expect(
                await read(addresses.governor, abis.governor, "state", [proposalId])
            ).toBe(5); // Executed
        });

        it("verifies addFellow took effect", async () => {
            const info = (await read(addresses.payroll, abis.payroll, "fellows", [
                charlie.address,
            ])) as [boolean, bigint, bigint];

            expect(info[0]).toBe(true); // active
        });
    });

    // -----------------------------------------------------------------------
    // 4 · Claim  (mirrors ClaimCard)
    // -----------------------------------------------------------------------
    describe("Claim Payroll", () => {
        it("reads claimable > 0 for active fellow", async () => {
            // Fund charlie with ETH for gas (random mnemonic index has 0 ETH)
            const fundHash = await deployerWallet.sendTransaction({
                to: charlie.address,
                value: parseEther("1"),
                account: deployer,
                chain,
            });
            await publicClient.waitForTransactionReceipt({ hash: fundHash });

            await mineBlocks(10);

            const amount = (await read(addresses.payroll, abis.payroll, "claimable", [
                charlie.address,
            ])) as bigint;
            expect(amount).toBeGreaterThan(0n);
        });

        it("claims payroll tokens", async () => {
            const before = (await read(addresses.dot, abis.dot, "balanceOf", [
                charlie.address,
            ])) as bigint;

            await write(charlieWallet, addresses.payroll, abis.payroll, "claim", []);

            const after = (await read(addresses.dot, abis.dot, "balanceOf", [
                charlie.address,
            ])) as bigint;
            expect(after).toBeGreaterThan(before);
        });

        it("returns 0 claimable for non-fellow", async () => {
            const amount = (await read(addresses.payroll, abis.payroll, "claimable", [
                deployer.address,
            ])) as bigint;
            expect(amount).toBe(0n);
        });
    });

    // -----------------------------------------------------------------------
    // 5 · Treasury  (mirrors grantToken proposal type)
    // -----------------------------------------------------------------------
    describe("Treasury", () => {
        it("reads treasury balance > 0", async () => {
            const bal = (await read(addresses.dot, abis.dot, "balanceOf", [
                addresses.treasury,
            ])) as bigint;
            expect(bal).toBeGreaterThan(0n);
        });

        it("rejects direct grantToken (must go via timelock)", async () => {
            await expect(
                write(deployerWallet, addresses.treasury, abis.treasury, "grantToken", [
                    bob.address,
                    parseEther("1"),
                ])
            ).rejects.toThrow();
        });
    });

    // -----------------------------------------------------------------------
    // 6 · Calldata encoding  (mirrors ProposalCreateForm)
    // -----------------------------------------------------------------------
    describe("Proposal Calldata Encoding", () => {
        it("encodes grantToken with correct selector", () => {
            const data = encodeFunctionData({
                abi: abis.treasury,
                functionName: "grantToken",
                args: [bob.address, parseEther("25")],
            });
            expect(data.startsWith("0xf8fb886f")).toBe(true);
        });

        it("encodes addFellow with correct selector", () => {
            const data = encodeFunctionData({
                abi: abis.payroll,
                functionName: "addFellow",
                args: [bob.address, parseEther("100")],
            });
            expect(data.startsWith("0x3496298d")).toBe(true);
        });

        it("encodes removeFellow", () => {
            const data = encodeFunctionData({
                abi: abis.payroll,
                functionName: "removeFellow",
                args: [bob.address],
            });
            expect(data.length).toBeGreaterThan(10);
        });

        it("encodes updateSalary", () => {
            const data = encodeFunctionData({
                abi: abis.payroll,
                functionName: "updateSalary",
                args: [bob.address, parseEther("200")],
            });
            expect(data.length).toBeGreaterThan(10);
        });

        it("encodes setMinimumDonation", () => {
            const data = encodeFunctionData({
                abi: abis.donationController,
                functionName: "setMinimumDonation",
                args: [parseEther("1")],
            });
            expect(data.length).toBeGreaterThan(10);
        });
    });

    // -----------------------------------------------------------------------
    // 7 · VIBVotes token
    // -----------------------------------------------------------------------
    describe("VIBVotes Token", () => {
        it("reads name and symbol", async () => {
            const name = await read(addresses.vibToken, abis.vibToken, "name", []);
            const sym = await read(addresses.vibToken, abis.vibToken, "symbol", []);
            expect(name).toBeTypeOf("string");
            expect(sym).toBeTypeOf("string");
        });

        it("reads totalSupply > 0", async () => {
            const supply = (await read(
                addresses.vibToken,
                abis.vibToken,
                "totalSupply",
                []
            )) as bigint;
            expect(supply).toBeGreaterThan(0n);
        });

        it("confirms VIB is non-transferable (soulbound)", async () => {
            await expect(
                write(aliceWallet, addresses.vibToken, abis.vibToken, "transfer", [
                    bob.address,
                    parseEther("1"),
                ])
            ).rejects.toThrow();
        });
    });

    // -----------------------------------------------------------------------
    // 8 · Error handling
    // -----------------------------------------------------------------------
    describe("Error Handling", () => {
        it("reverts on unauthorized claim (non-fellow)", async () => {
            await expect(
                write(deployerWallet, addresses.payroll, abis.payroll, "claim", [])
            ).rejects.toThrow();
        });

        it("reverts on reading from zero address", async () => {
            const zero =
                "0x0000000000000000000000000000000000000000" as `0x${string}`;
            await expect(
                read(zero, abis.dot, "balanceOf", [alice.address])
            ).rejects.toThrow();
        });
    });
});
