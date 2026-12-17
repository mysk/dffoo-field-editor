/** Where the game images are served: public/images under the site's base path, set in next.config.ts. */
const IMAGES_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/images`;

/** URL of a file in public/images, such as `maps/001.webp` or `characters/8.png`. */
export function imageSrc(path: string): string {
  return `${IMAGES_URL}/${path}`;
}
