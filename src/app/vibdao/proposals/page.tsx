import Link from "next/link";

import { getProposals } from "@/lib/vibdao/data";
import {
  shortenAddress,
  formatTokenAmount,
  formatUnixDate,
  titleCase,
} from "@/lib/vibdao/format";

export const dynamic = "force-dynamic";

export default async function ProposalsPage() {
  const proposals = await getProposals(100);

  return (
    <div className="page">
      <div className="heroCard">
        <p className="eyebrow">Governance</p>
        <h2>Proposals</h2>
        <p className="muted">
          All on-chain governance proposals. Click a proposal to see details,
          vote, queue, or execute.
        </p>
        <div>
          <Link href="/proposals/create-proposal" className="button">
            Create Proposal
          </Link>
        </div>
      </div>

      {proposals.length === 0 ? (
        <div className="panel">
          <p className="muted">No proposals yet.</p>
        </div>
      ) : (
        <div className="stackSm">
          {proposals.map((p) => {
            const title =
              p.metadata?.title ||
              p.description?.slice(0, 80) ||
              `Proposal #${shortenAddress(p.proposalId, 6)}`;

            return (
              <Link
                key={p.id}
                href={`/vibdao/proposals/${p.proposalId}`}
                className="proposalCard"
                style={{ display: "block", textDecoration: "none" }}
              >
                <div className="proposalTop">
                  <h3 style={{ flex: 1, minWidth: 0 }}>{title}</h3>
                  <span className="pill">{titleCase(p.state)}</span>
                </div>
                <div
                  className="listMeta"
                  style={{ marginTop: "0.6rem", fontSize: "0.88rem" }}
                >
                  <span className="muted">
                    Type: {titleCase(p.proposalType)}
                  </span>
                  <span className="muted">By {shortenAddress(p.proposer)}</span>
                  <span className="muted">
                    {formatUnixDate(p.createdTimestamp)}
                  </span>
                  <span className="muted">
                    For: {formatTokenAmount(p.forVotes)} / Against:{" "}
                    {formatTokenAmount(p.againstVotes)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
