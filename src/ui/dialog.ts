import { installSkin } from './skin';

installSkin();
const box = document.querySelector<HTMLElement>('#dialog')!;
const title = document.querySelector<HTMLElement>('#dialog-title')!;
const text = document.querySelector<HTMLElement>('#dialog-text')!;
const detail = document.querySelector<HTMLElement>('#dialog-note')!;

/** `note`: una riga a parte sotto il testo, «Nome: descrizione», con il nome in rosso. */
export function showDialog(heading: string, body: string, note = ''): void {
  title.textContent = heading;
  title.hidden = !heading;
  text.textContent = body;
  const name = document.createElement('b');
  name.textContent = note.slice(0, note.indexOf(':') + 1);
  detail.replaceChildren(name, note.slice(name.textContent.length));
  detail.hidden = !note;
  box.hidden = false;
}
export function hideDialog(): void { box.hidden = true; }

const heading = document.querySelector<HTMLElement>('#title')!;
/** `chapter` c'è solo per il titolo del gioco: `name` è la serie, `chapter` questo capitolo. */
export function showTitle(name: string, chapter?: string): void {
  heading.textContent = name;
  if (chapter) { const line = document.createElement('small'); line.textContent = chapter; heading.append(' ', line); }
  // Il titolo del gioco è l'incipit del libro: più grande, con il fregio. Gli altri sono titoli di capitolo.
  heading.classList.toggle('incipit', !!chapter);
  heading.hidden = false;
}
export function hideTitle(): void { heading.hidden = true; }

const place = document.querySelector<HTMLElement>('#place')!;
/** Nome della zona in cui si entra: compare in alto e svanisce da solo. */
export function showPlace(name: string): void {
  place.textContent = name;
  place.hidden = false;
  // Fa ripartire l'animazione anche se il cartiglio è già visibile.
  place.style.animation = 'none';
  void place.offsetWidth;
  place.style.animation = '';
}
export function hidePlace(): void { place.hidden = true; }
