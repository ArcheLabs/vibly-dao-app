import { getDashboardSummary, getTreasuryTransfers } from "@/lib/vibdao/data";
import {
  shortenAddress,
  formatTokenAmount,
  formatUnixDate,
  titleCase,
} from "@/lib/vibdao/format";

export const dynamic = "force-dynamic";

export default async function TreasuryPage() {
  const [summary, transfers] = await Promise.all([
    getDashboardSummary(),
    getTreasuryTransfers(100),
  ]);

  return (
    <div className="page">
      <div className="heroCard">
        <p className="eyebrow">Treasury</p>
        <h2>Treasury Overview</h2>
        <p className="muted">
          All on-chain treasury activity including grants, salary payments, and
          donations.
        </p>
      </div>

      <div className="statsGrid">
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
          <span>Treasury Transfers</span>
          <strong>{summary.treasuryTransferCount}</strong>
        </div>
      </div>

      <div className="panel">
        <div className="panelHeader">
          <h3>Recent Transfers</h3>
        </div>
        {transfers.length === 0 ? (
          <p className="muted">No treasury transfers yet.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Recipient</th>
                  <th>Amount</th>
                  <th>Block</th>
                  <th>Time</th>
                  <th>Tx</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className="pill">{titleCase(t.transferType)}</span>
                    </td>
                    <td>{shortenAddress(t.recipient)}</td>
                    <td>{formatTokenAmount(t.amount)} DOT</td>
                    <td>{t.blockNumber}</td>
                    <td className="muted">
                      {formatUnixDate(t.blockTimestamp)}
                    </td>
                    <td className="muted" style={{ fontFamily: "monospace" }}>
                      {shortenAddress(t.txHash, 6)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
