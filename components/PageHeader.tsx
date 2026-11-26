/** The title block at the top of the information pages. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      <p className="label text-muted">{eyebrow}</p>
      <h1 className="mt-2 text-5xl md:text-6xl">{title}</h1>
      {intro && <p className="mt-5 text-lg text-muted">{intro}</p>}
    </header>
  );
}
