"use client";

import { useState } from "react";
import { ProductImage } from "./ProductImage";
import { useProductSelection } from "./ProductSelection";

/** The photos on a product page. They follow the chosen option when it has its own photos. */
export function ProductGallery({ name }: { name: string }) {
  const { images } = useProductSelection();
  // The key starts the gallery again at the first photo whenever the set changes.
  return <Gallery key={images.join("|")} images={images} name={name} />;
}

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [current, setCurrent] = useState(0);
  const active = images[current] ?? images[0];

  return (
    <div>
      <div className="relative aspect-square overflow-hidden bg-sand">
        <ProductImage
          key={active}
          src={active}
          alt={images.length > 1 ? `${name}, photo ${current + 1} of ${images.length}` : name}
          sizes="(min-width: 1024px) 50vw, 100vw"
          preload
        />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-3">
          {images.map((image, index) => (
            <li key={image}>
              <button
                type="button"
                onClick={() => setCurrent(index)}
                aria-label={`Show photo ${index + 1}`}
                aria-current={index === current}
                className={`relative block aspect-square w-full overflow-hidden bg-sand ring-1 ring-offset-2 ring-offset-paper ${
                  index === current ? "ring-ink" : "ring-transparent hover:ring-line"
                }`}
              >
                <ProductImage src={image} alt="" sizes="120px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
