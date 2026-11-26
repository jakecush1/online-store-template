/** A YouTube or Vimeo player. The address is checked and prepared in lib/catalog.ts. */
export function VideoEmbed({ src, title, className = "" }: { src: string; title: string; className?: string }) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-ink ${className}`}>
      <iframe
        src={src}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="absolute inset-0 size-full border-0"
      />
    </div>
  );
}
