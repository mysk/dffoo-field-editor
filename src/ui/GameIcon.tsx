import { imageSrc } from '../lib/images';

/** URL of a sprite in public/images/icons, by file name. */
export const gameIconSrc = (name: string): string => imageSrc(`icons/${name}.png`);

/** One of the game's sprites. It has no name for screen readers, so put a label beside it. */
export function GameIcon({ name, size }: { name: string; size: number }) {
  return <img src={gameIconSrc(name)} alt="" width={size} height={size} draggable={false} style={{ width: size, height: size, objectFit: 'contain' }} />;
}
