import Link from 'next/link';

export default function HomePage() {
  return (
    <section className="grid gap-10 md:grid-cols-2 items-center">
      <div className="space-y-6">
        <p className="text-sm uppercase tracking-[0.4em] text-white/60">Camping Friends</p>
        <h1 className="text-4xl md:text-6xl font-semibold leading-tight">
          Rencontre ton groupe de camping, instantanement.
        </h1>
        <p className="text-white/70 text-lg">
          Swipe, match et discute avec des campeurs autour de toi. Partage un feu de camp,
          planifie une rando, ou lance un morpion depuis la discussion.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="px-6 py-3 rounded-full bg-blush text-white font-medium hover:opacity-90 transition"
          >
            Creer un compte
          </Link>
          <Link
            href="/swipe"
            className="px-6 py-3 rounded-full border border-white/20 text-white hover:bg-white/10 transition"
          >
            Commencer
          </Link>
        </div>
      </div>
      <div className="glass card-shadow rounded-3xl p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-white/70">Autour de toi</span>
          <span className="text-xs bg-neon/20 text-neon px-2 py-1 rounded-full">Temps reel</span>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 bg-white/5 rounded-2xl p-4">
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-neon/60 to-blush/60" />
              <div>
                <p className="font-medium">Campeur {i}</p>
                <p className="text-sm text-white/60">Pret pour une balade</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-white/60 text-sm">Invite, match et discute au meme endroit.</p>
      </div>
    </section>
  );
}
