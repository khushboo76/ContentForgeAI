import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_#eef2ff,_transparent_42%),_#fafafa] px-6 py-16 text-center">
      <div className="max-w-3xl">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-indigo-600">ContentForge</p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">CONTENT FORGE</h1>
        <p className="mt-3 text-base font-medium text-indigo-600 sm:text-lg">
          Content Regeneration Platform
        </p>
        <h2 className="mt-8 text-2xl font-semibold tracking-tight text-slate-800 sm:text-3xl">
          One source. Endless ways to make it matter.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
          Transform your ideas into polished posts, briefings, presentations, and more—ready for the people you want to reach.
        </p>
        <Link
          href="/signin"
          className="mt-8 inline-flex rounded-lg bg-accent px-6 py-3 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:opacity-90"
        >
          Enter your workspace
        </Link>
        <div className="mx-auto mt-12 grid max-w-xl gap-3 text-left sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white/80 p-4 shadow-sm">
            <p className="font-semibold text-slate-800">Start with one idea</p>
            <p className="mt-1 text-sm leading-5 text-slate-500">Bring a note, document, URL, or media file.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white/80 p-4 shadow-sm">
            <p className="font-semibold text-slate-800">Create every format</p>
            <p className="mt-1 text-sm leading-5 text-slate-500">Generate the deliverables your audience needs.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
