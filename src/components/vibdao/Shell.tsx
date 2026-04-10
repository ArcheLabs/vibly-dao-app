import Link from "next/link";
import { ReactNode } from "react";
import { WalletStatus } from "./WalletStatus";
import { publicEnv } from "@/lib/vibdao/public-env";

const navItems = [
  { href: "/vibdao", label: "Dashboard" },
  { href: "/vibdao/proposals", label: "Proposals" },
  { href: "/delegates", label: "Delegates" },
  { href: "/donate", label: "Donate" },
  { href: "/fellowship", label: "Fellows" },
  { href: "/claim", label: "Claim" },
  { href: "/vibdao/treasury", label: "Treasury" },
  { href: "/proposals/create-proposal", label: "Create" },
];

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <p className="eyebrow">{publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME}</p>
          <h1>Agora governance routes with local DAO data</h1>
          <p className="muted">
            Read from Postgres, write to the active VibDAO chain, and keep the
            full donation-to-execution flow visible.
          </p>
        </div>
        <nav className="nav">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="navLink">
              {item.label}
            </Link>
          ))}
        </nav>
        <WalletStatus />
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
