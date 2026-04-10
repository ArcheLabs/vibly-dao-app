import Link from "next/link";

import { getDashboardSummary } from "@/lib/vibdao/data";
import { formatTokenAmount } from "@/lib/vibdao/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const summary = await getDashboardSummary();

  return (
    <div className="page">
      <div className="heroCard">
        <p className="eyebrow">VibDAO</p>
        <h2>DAO Dashboard</h2>
        <p className="muted">
          Overview of on-chain governance activity, treasury, and fellowship.
        </p>
      </div>

      <div className="statsGrid">
        <div className="statCard">
          <span>Proposals</span>
          <strong>{summary.proposalCount}</strong>
        </div>
        <div className="statCard">
          <span>Active Fellows</span>
          <strong>{summary.activeFellowCount}</strong>
        </div>
        <div className="statCard">
          <span>Donations</span>
          <strong>{summary.donationCount}</strong>
        </div>
        <div className="statCard">
          <span>Total Donated</span>
          <strong>{formatTokenAmount(summary.totalDonated)} DOT</strong>
        </div>
        <div className="statCard">
          <span>Total Granted</span>
          <strong>{formatTokenAmount(summary.totalGranted)} DOT</strong>
        </div>
        <div className="statCard">
          <span>Salary Claimed</span>
          <strong>{formatTokenAmount(summary.totalClaimedSalary)} DOT</strong>
        </div>
        <div className="statCard">
          <span>Salary Claims</span>
          <strong>{summary.salaryClaimCount}</strong>
        </div>
        <div className="statCard">
          <span>Treasury Transfers</span>
          <strong>{summary.treasuryTransferCount}</strong>
        </div>
      </div>

      {summary.syncState && (
        <div className="panel">
          <div className="panelHeader">
            <h3>Indexer Status</h3>
          </div>
          <div className="statsGrid">
            <div className="statCard">
              <span>Latest Block</span>
              <strong>{summary.syncState.latestProcessedBlock}</strong>
            </div>
            <div className="statCard">
              <span>Chain ID</span>
              <strong>{summary.syncState.chainId}</strong>
            </div>
            <div className="statCard">
              <span>Mode</span>
              <strong>{summary.syncState.mode}</strong>
            </div>
          </div>
        </div>
      )}

      <div className="gridTwo">
        <Link
          href="/vibdao/proposals"
          className="panel"
          style={{ textDecoration: "none" }}
        >
          <h3>Proposals →</h3>
          <p className="muted">
            View, vote on, and manage governance proposals.
          </p>
        </Link>
        <Link
          href="/vibdao/treasury"
          className="panel"
          style={{ textDecoration: "none" }}
        >
          <h3>Treasury →</h3>
          <p className="muted">
            View treasury transfers, grants, and salary payments.
          </p>
        </Link>
      </div>
    </div>
  );
}
