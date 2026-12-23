import { installSkin } from './skin';

installSkin();
const box = document.querySelector<HTMLElement>('#dialog')!;
const title = document.querySelector<HTMLElement>('#dialog-title')!;
const text = document.querySelector<HTMLElement>('#dialog-text')!;

export function showDialog(heading: string, body: string): void {
  title.textContent = heading;
  title.hidden = !heading;
  text.textContent = body;
  box.hidden = false;
}
export function hideDialog(): void { box.hidden = true; }

const heading = document.querySelector<HTMLElement>('#title')!;
export function showTitle(name: string): void {
  heading.textContent = name;
  // Il titolo del gioco è l'incipit del libro: più grande, con il fregio. Gli altri sono titoli di capitolo.
  heading.classList.toggle('incipit', name === document.title);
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
