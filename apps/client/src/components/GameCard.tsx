import { Link } from "react-router-dom";
import type { GameMetadata } from "../data/games";

const accentClasses = {
  coral: "bg-coral",
  mint: "bg-mint",
  gold: "bg-gold",
};

export default function GameCard({ game }: { game: GameMetadata }) {
  return (
    <Link
      to={`/games/${game.id}`}
      className="group overflow-hidden rounded-[2rem] border border-ink/10 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(23,25,28,0.10)]"
    >
      <div className={`relative aspect-[4/3] ${accentClasses[game.accent]} p-6`}>
        <div className="absolute inset-6 grid grid-cols-3 overflow-hidden rounded-2xl border-2 border-ink/80 bg-paper shadow-[6px_6px_0_rgba(23,25,28,0.9)] transition duration-300 group-hover:-rotate-1">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="grid place-items-center border-[1px] border-ink/20 text-3xl font-black">
              {index === 0 ? "X" : index === 4 ? "O" : index === 8 ? "X" : ""}
            </div>
          ))}
        </div>
      </div>
      <div className="p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink/45">{game.category}</p>
        <h2 className="mt-2 text-xl font-bold">{game.name}</h2>
        <p className="mt-2 text-sm leading-6 text-ink/65">{game.shortDescription}</p>
      </div>
    </Link>
  );
}
