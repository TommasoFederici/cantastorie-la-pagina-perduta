import { IMPORTED } from './imported';
import { Pix } from './pixels';

/** Usa lo sprite importato al posto del disegno da codice, se c'è. Le varianti si chiamano `personaggio-variante`. */
export function withImported<T extends Readonly<Record<string, (look?: never) => Pix>>>(drawn: T): T {
  return Object.fromEntries(Object.entries(drawn).map(([id, draw]) => [id, (look?: never) => {
    const image = IMPORTED[look ? `${id}-${look as string}` : id];
    return image ? Pix.of(image) : draw(look);
  }])) as T;
}

type HeroDraw = (armed?: boolean) => Pix;
/** Come `withImported`, per gli eroi: `nome` e `nome-oggetto`. O ci sono tutte e due le immagini o resta il disegno da codice, per non mescolare due mani. */
export function heroesWithImported<K extends string>(drawn: Readonly<Record<K, HeroDraw>>): Record<K, HeroDraw> {
  return Object.fromEntries(Object.entries<HeroDraw>(drawn).map(([id, draw]) => [id, (armed = false) => {
    const [bare, held] = [IMPORTED[id], IMPORTED[`${id}-oggetto`]];
    return bare && held ? Pix.of(armed ? held : bare) : draw(armed);
  }])) as Record<K, HeroDraw>;
}
