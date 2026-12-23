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
