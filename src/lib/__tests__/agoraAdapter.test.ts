import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getLocalAgoraProposal,
  getLocalAgoraUserVotesForProposal,
} from "../vibdao/agoraAdapter";
import type { ProposalRecord } from "../vibdao/types";

const mockGetProposalById = vi.fn();

vi.mock("../vibdao/data", () => ({
  getProposalById: (...args: unknown[]) => mockGetProposalById(...args),
  getAddressClaims: vi.fn(),
  getAddressDonations: vi.fn(),
  getDashboardSummary: vi.fn(),
  getDonations: vi.fn(),
  getFellows: vi.fn(),
  getProposals: vi.fn(),
}));

function createProposal(
  overrides: Partial<ProposalRecord> = {}
): ProposalRecord {
  return {
    id: "1",
    proposalId: "42",
    proposer: "0x1111111111111111111111111111111111111111",
    target: "0x2222222222222222222222222222222222222222",
    proposalType: "TREASURY_TRANSFER",
    value: "0",
    calldata: "0xdeadbeef",
    description: "# Test Proposal\nBody",
    snapshotBlock: "100",
    deadlineBlock: "120",
    createdBlock: "90",
    createdTimestamp: "1710000000",
    queuedAt: null,
    eta: null,
    executedAt: null,
    operationId: null,
    state: "active",
    forVotes: "100",
    againstVotes: "20",
    abstainVotes: "5",
    quorumVotes: "50",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    actions: [],
    votes: [],
    metadata: {
      proposalId: "42",
      title: "Proposal 42",
      summary: "Summary",
      body: "Body",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    ...overrides,
  };
}

describe("agoraAdapter proposal/action mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps all proposal actions into Proposed Actions payload", async () => {
    const proposal = createProposal({
      actions: [
        {
          id: "a1",
          proposalId: "42",
          target: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          selector: "0x12345678",
          actionType: "transfer",
          recipient: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          member: null,
          amount: "1000000000000000000",
          monthlySalary: null,
          rank: null,
          rawData: "0x1111",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "a2",
          proposalId: "42",
          target: "0xcccccccccccccccccccccccccccccccccccccccc",
          selector: "0x87654321",
          actionType: "add_fellow",
          recipient: null,
          member: "0xdddddddddddddddddddddddddddddddddddddddd",
          amount: null,
          monthlySalary: "200000000000000000",
          rank: null,
          rawData: "0x2222",
          createdAt: "2026-01-01T00:00:01.000Z",
        },
      ],
    });

    mockGetProposalById.mockResolvedValue(proposal);

    const adapted = await getLocalAgoraProposal("42");
    const option = (adapted.proposalData as any).options[0];

    expect(option.targets).toEqual([
      "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "0xcccccccccccccccccccccccccccccccccccccccc",
    ]);
    expect(option.calldatas).toEqual(["0x1111", "0x2222"]);
    expect(option.signatures).toEqual(["", ""]);
    expect(option.values).toEqual(["0", "0"]);
    expect(option.functionArgsName).toHaveLength(2);
    expect(option.functionArgsName[0].functionName).toBe("transfer");
    expect(option.functionArgsName[1].functionName).toBe("add_fellow");
  });

  it("falls back to root target/value/calldata when actions are absent", async () => {
    const proposal = createProposal({
      target: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
      value: "123",
      calldata: "0xabab",
      actions: [],
    });

    mockGetProposalById.mockResolvedValue(proposal);

    const adapted = await getLocalAgoraProposal("42");
    const option = (adapted.proposalData as any).options[0];

    expect(option.targets).toEqual([
      "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
    ]);
    expect(option.values).toEqual(["123"]);
    expect(option.calldatas).toEqual(["0xabab"]);
    expect(option.signatures).toEqual([""]);
  });

  it("parses vote blockTimestamp in milliseconds without scaling twice", async () => {
    const proposal = createProposal({
      votes: [
        {
          id: "v1",
          proposalId: "42",
          voter: "0xABCDEFabcdefABCDEFabcdefABCDEFabcdefABCD",
          support: 1,
          weight: "10",
          reason: null,
          blockNumber: "200",
          blockTimestamp: "1710000000000",
          txHash: "0xhash",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });

    mockGetProposalById.mockResolvedValue(proposal);

    const votes = await getLocalAgoraUserVotesForProposal({
      proposalId: "42",
      address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
    });

    expect(votes).toHaveLength(1);
    expect(votes[0].timestamp).toBeInstanceOf(Date);
    expect((votes[0].timestamp as Date).getTime()).toBe(1710000000000);
  });
});
