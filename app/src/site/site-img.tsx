import type { ImgHTMLAttributes } from "react";

// Η Ιστοσελίδα αντιγράφει το h34 pixel προς pixel: το CSS του περιμένει σκέτο <img> (display, object-fit, aspect-ratio),
// και τα αρχεία είναι ήδη βελτιστοποιημένα για web. Το next/image θα άλλαζε διάταξη και φόρτωση, γι' αυτό δεν μπαίνει εδώ.
export function SiteImg({ alt, ...props }: ImgHTMLAttributes<HTMLImageElement> & { alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} {...props} />;
}
