import Link from "next/link";
import { notFound } from "next/navigation";

import { getProposalById } from "@/lib/vibdao/data";
import { getClientContracts } from "@/lib/vibdao/contracts";
import {
  shortenAddress,
  formatTokenAmount,
  formatUnixDate,
  supportLabel,
  titleCase,
} from "@/lib/vibdao/format";
import { GrantClaimBanner } from "@/components/vibdao/GrantClaimBanner";
import { ProposalActionBar } from "@/components/vibdao/ProposalActionBar";

export const dynamic = "force-dynamic";

function StatePill({ state }: { state: string }) {
  const colorMap: Record<string, string> = {
    active: "background: rgba(15, 118, 110, 0.15); color: #0f766e;",
    succeeded: "background: rgba(22, 163, 74, 0.15); color: #15803d;",
    queued: "background: rgba(202, 138, 4, 0.15); color: #a16207;",
    executed: "background: rgba(22, 163, 74, 0.15); color: #15803d;",
    defeated: "background: rgba(220, 38, 38, 0.15); color: #b91c1c;",
    canceled: "background: rgba(107, 114, 128, 0.15); color: #4b5563;",
    expired: "background: rgba(107, 114, 128, 0.15); color: #4b5563;",
    pending: "background: rgba(202, 138, 4, 0.15); color: #a16207;",
  };
  return (
    <span
      className="pill"
      style={Object.fromEntries(
        (colorMap[state.toLowerCase()] ?? colorMap.pending)
          .split(";")
          .filter(Boolean)
          .map((s) => {
            const [k, v] = s.split(":");
            return [k.trim(), v.trim()];
          })
      )}
    >
      {titleCase(state)}
    </span>
  );
}

function VoteBar({
  forVotes,
  againstVotes,
  abstainVotes,
}: {
  forVotes: string;
  againstVotes: string;
  abstainVotes: string;
}) {
  const f = Number(formatTokenAmount(forVotes));
  const a = Number(formatTokenAmount(againstVotes));
  const ab = Number(formatTokenAmount(abstainVotes));
  const total = f + a + ab || 1;

  return (
    <div
      style={{
        display: "flex",
        height: 8,
        borderRadius: 4,
        overflow: "hidden",
        background: "var(--line)",
      }}
    >
      <div style={{ width: `${(f / total) * 100}%`, background: "#16a34a" }} />
      <div style={{ width: `${(a / total) * 100}%`, background: "#dc2626" }} />
      <div style={{ width: `${(ab / total) * 100}%`, background: "#9ca3af" }} />
    </div>
  );
}

export default async function ProposalDetailPage({
  params,
}: {
  params: Promise<{ proposalId: string }>;
}) {
  const { proposalId } = await params;
  const proposal = await getProposalById(proposalId);
  if (!proposal) notFound();

  const contracts = getClientContracts();
  const title =
    proposal.metadata?.title ||
    proposal.description?.slice(0, 80) ||
    `Proposal #${shortenAddress(proposal.proposalId, 6)}`;

  return (
    <div className="page">
      {/* Header */}
      <div className="heroCard">
        <div>
          <Link
            href="/proposals"
            className="textLink"
            style={{ fontSize: "0.9rem" }}
          >
            ← Back to Proposals
          </Link>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ flex: 1, minWidth: 0 }}>{title}</h2>
          <StatePill state={proposal.state} />
        </div>
        {proposal.metadata?.summary && (
          <p className="muted">{proposal.metadata.summary}</p>
        )}
        <div className="statsGrid">
          <div className="statCard">
            <span>Type</span>
            <strong>{titleCase(proposal.proposalType)}</strong>
          </div>
          <div className="statCard">
            <span>Proposer</span>
            <strong>{shortenAddress(proposal.proposer)}</strong>
          </div>
          <div className="statCard">
            <span>Created</span>
            <strong>{formatUnixDate(proposal.createdTimestamp)}</strong>
          </div>
          <div className="statCard">
            <span>Snapshot Block</span>
            <strong>{proposal.snapshotBlock}</strong>
          </div>
          <div className="statCard">
            <span>Deadline Block</span>
            <strong>{proposal.deadlineBlock}</strong>
          </div>
          {proposal.eta && (
            <div className="statCard">
              <span>ETA</span>
              <strong>{formatUnixDate(proposal.eta)}</strong>
            </div>
          )}
          {proposal.executedAt && (
            <div className="statCard">
              <span>Executed</span>
              <strong>{formatUnixDate(proposal.executedAt)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Proposal Actions */}
      <div className="panel">
        <div className="panelHeader">
          <h3>Proposed Actions</h3>
        </div>
        {proposal.actions.length > 0 ? (
          <div className="stackSm">
            {proposal.actions.map((action) => (
              <div key={action.id} className="listCard">
                <div className="stackXs">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.6rem",
                    }}
                  >
                    <span className="pill">{titleCase(action.actionType)}</span>
                    <span className="muted" style={{ fontSize: "0.85rem" }}>
                      → {shortenAddress(action.target)}
                    </span>
                  </div>
                  {action.recipient && (
                    <p className="muted" style={{ margin: 0 }}>
                      Recipient: {shortenAddress(action.recipient)}
                    </p>
                  )}
                  {action.member && (
                    <p className="muted" style={{ margin: 0 }}>
                      Fellow: {shortenAddress(action.member)}
                    </p>
                  )}
                  {action.amount && (
                    <p className="muted" style={{ margin: 0 }}>
                      Amount: {formatTokenAmount(action.amount)} DOT
                    </p>
                  )}
                  {action.monthlySalary && (
                    <p className="muted" style={{ margin: 0 }}>
                      Monthly Salary: {formatTokenAmount(action.monthlySalary)}{" "}
                      DOT
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No decoded actions available.</p>
        )}
      </div>

      {/* Grant Claim Banner */}
      <GrantClaimBanner proposal={proposal} contracts={contracts} />

      {/* Voting Summary */}
      <div className="panel">
        <div className="panelHeader">
          <h3>Votes</h3>
          <span className="muted">{proposal.votes.length} vote(s)</span>
        </div>

        <div className="stackSm" style={{ marginBottom: "1rem" }}>
          <div className="statsGrid">
            <div className="statCard">
              <span>For</span>
              <strong style={{ color: "#16a34a" }}>
                {formatTokenAmount(proposal.forVotes)}
              </strong>
            </div>
            <div className="statCard">
              <span>Against</span>
              <strong style={{ color: "#dc2626" }}>
                {formatTokenAmount(proposal.againstVotes)}
              </strong>
            </div>
            <div className="statCard">
              <span>Abstain</span>
              <strong style={{ color: "#6b7280" }}>
                {formatTokenAmount(proposal.abstainVotes)}
              </strong>
            </div>
            {proposal.quorumVotes && (
              <div className="statCard">
                <span>Quorum</span>
                <strong>{formatTokenAmount(proposal.quorumVotes)}</strong>
              </div>
            )}
          </div>
          <VoteBar
            forVotes={proposal.forVotes}
            againstVotes={proposal.againstVotes}
            abstainVotes={proposal.abstainVotes}
          />
        </div>

        {proposal.votes.length > 0 && (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Voter</th>
                  <th>Support</th>
                  <th>Weight</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {proposal.votes.map((vote) => (
                  <tr key={vote.id}>
                    <td style={{ fontFamily: "var(--sans)" }}>
                      {shortenAddress(vote.voter)}
                    </td>
                    <td>
                      <span
                        style={{
                          color:
                            vote.support === 1
                              ? "#16a34a"
                              : vote.support === 0
                                ? "#dc2626"
                                : "#6b7280",
                          fontWeight: 600,
                        }}
                      >
                        {supportLabel(vote.support)}
                      </span>
                    </td>
                    <td>{formatTokenAmount(vote.weight)}</td>
                    <td className="muted">{vote.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Description / Body */}
      {(proposal.metadata?.body || proposal.description) && (
        <div className="panel">
          <div className="panelHeader">
            <h3>Description</h3>
          </div>
          <p
            className="muted"
            style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
          >
            {proposal.metadata?.body || proposal.description}
          </p>
        </div>
      )}

      {/* Governance Action Bar */}
      <ProposalActionBar proposal={proposal} contracts={contracts} />
    </div>
  );
}
