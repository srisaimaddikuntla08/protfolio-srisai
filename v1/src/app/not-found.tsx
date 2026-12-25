import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="not-found" id="main">
      <div className="not-found-inner">
        <p className="not-found-code">404 / Out of range</p>
        <h1>
          Nothing
          <br />
          here yet.
        </h1>
        <p>The page you followed does not exist. Projects and profile details are on the main page.</p>
        <Link className="magnetic" href="/">
          Back to portfolio <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
