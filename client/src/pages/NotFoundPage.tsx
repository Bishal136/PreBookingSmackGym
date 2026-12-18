import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas-deep px-6 py-12 text-primary">
      <section className="w-full max-w-lg rounded-2xl border border-line bg-surface-card p-8 text-center sm:p-10">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-electric-lime uppercase">
          SMACKGYM · PRE-LAUNCH
        </p>

        <p
          aria-hidden="true"
          className="mt-3 font-display text-7xl leading-none tracking-tight text-primary sm:text-8xl"
        >
          404
        </p>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-primary">
          Page not found
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          This route does not exist on the SMACKGYM pre-booking site. Head back to
          reserve your Android or Web founding access spot.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-electric-lime px-5 py-2.5 text-sm font-semibold text-on-lime transition-colors hover:bg-lime-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to waitlist</span>
          </Link>

          <Link
            to="/admin/login"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-medium text-primary transition-colors hover:border-subtle hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
          >
            Admin login
          </Link>
        </div>
      </section>
    </main>
  );
}
