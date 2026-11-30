
import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-700">
          BONGORA
        </p>

        <h1 className="mt-4 text-8xl font-bold tracking-tight text-gray-900">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-semibold text-gray-800">
          Page Not Found
        </h2>

        <p className="mt-3 text-gray-500">
          Sorry, the page you are looking for doesn't exist or may have been
          moved.
        </p>

        <Link
          to="/"
          className="mt-8 inline-flex rounded-md bg-gray-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
        >
          Back to Home
        </Link>
      </div>
    </section>
  );
}

export default NotFoundPage;
