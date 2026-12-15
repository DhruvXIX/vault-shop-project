import Link from "next/link";
import { NavAuth } from "@/components/nav-auth";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container shell">
      <nav className="nav" aria-label="Primary">
        <Link href="/" className="brand">VAULT</Link>
        <div className="nav-links">
          <Link href="/stores">Stores</Link>
          <Link href="/browse">Browse</Link>
          <Link href="/dashboard">Sell</Link>
          <NavAuth />
          <span aria-label="Cart">Cart (0)</span>
        </div>
      </nav>
      {children}
      <footer className="footer">
        <div>(c) {new Date().getFullYear()} Vault - Physical media, still physical.</div>
        <div className="footer-links">
          <Link href="/stores">Stores</Link>
          <Link href="/browse">Browse</Link>
        </div>
      </footer>
    </div>
  );
}
