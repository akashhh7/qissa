import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="border-b border-ink/10 bg-paper/95">
      <nav className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="text-2xl font-black tracking-tight" aria-label="Qissa home">
          qis<span className="text-coral">s</span>a
        </Link>
        <Link
          to="/"
          className="rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold transition hover:border-ink hover:bg-white"
        >
          Games
        </Link>
      </nav>
    </header>
  );
}
