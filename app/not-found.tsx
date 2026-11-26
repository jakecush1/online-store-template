import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-28 text-center">
      <p className="label text-muted">Page not found</p>
      <h1 className="mt-2 text-5xl md:text-6xl">That one got away</h1>
      <p className="mx-auto mt-4 max-w-md text-lg text-muted">
        The page you are looking for has moved or no longer exists.
      </p>
      <Link href="/shop" className="btn btn-primary mt-8">
        Browse the shop
      </Link>
    </div>
  );
}
