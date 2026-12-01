import Link from "next/link";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container shell">
      <nav className="nav" aria-label="Primary">
        <Link href="/" className="brand">VAULT</Link>
        <div className="nav-links">
          <Link href="/stores">Stores</Link>
          <Link href="/browse">Browse</Link>
          <Link href="/dashboard">Sell</Link>
          <span aria-label="Cart">Cart (0)</span>
        </div>
      </nav>
      {children}
      <footer className="footer">
        <div>© {new Date().getFullYear()} Vault · Physical media, still physical.</div>
        <div className="footer-links">
          <Link href="/stores">Stores</Link>
          <Link href="/browse">Browse</Link>
        </div>
      </footer>
    </div>
  );
}
