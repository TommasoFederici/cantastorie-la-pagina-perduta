import { IMPORTED } from './imported';
import { Pix } from './pixels';

/** Usa lo sprite importato al posto del disegno da codice, se c'è. Le varianti si chiamano `personaggio-variante`. */
export function withImported<T extends Readonly<Record<string, (look?: never) => Pix>>>(drawn: T): T {
  return Object.fromEntries(Object.entries(drawn).map(([id, draw]) => [id, (look?: never) => {
    const image = IMPORTED[look ? `${id}-${look as string}` : id];
    return image ? Pix.of(image) : draw(look);
  }])) as T;
}
