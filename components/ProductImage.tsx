import Image from "next/image";
import { withBase } from "@/lib/base";

// One image component for the whole store. Put photos in /public and refer to
// them by path, e.g. "/products/cedar-birdhouse.jpg". JPG, PNG and WebP photos
// are resized and compressed automatically; SVGs are served as they are.
// The parent element sets the shape (it must be "relative" with a size).

type Props = {
  src: string;
  alt: string;
  /** Tells the browser how wide the image is on screen, so it downloads the right size. */
  sizes: string;
  /** Load straight away. Use for the first image a visitor sees. */
  preload?: boolean;
  className?: string;
};

export function ProductImage({ src, alt, sizes, preload = false, className = "" }: Props) {
  return (
    <Image
      src={withBase(src)}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      className={`object-cover ${className}`}
    />
  );
}
