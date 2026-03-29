/**
 * AI platformlarına metin ekleme adapterleri.
 * ProseMirror/contentEditable tabanlı editorler icin
 * document.execCommand('insertText') kullanilir.
 */

export function insertText(element: HTMLElement, text: string): void {
  element.focus();

  // Mevcut icerigi temizle
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
    element.value = '';
    element.value = text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }

  // contentEditable / ProseMirror
  const selection = window.getSelection();
  if (selection) {
    // Tum metni sec
    selection.selectAllChildren(element);
    selection.deleteFromDocument();
  }

  // execCommand ProseMirror tarafindan dinlenir
  const inserted = document.execCommand('insertText', false, text);

  if (!inserted) {
    // Fallback: InputEvent dispatch
    element.textContent = '';
    const inputEvent = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertFromPaste',
      data: text,
    });
    element.dispatchEvent(inputEvent);

    // Son care: dogrudan DOM
    if (!element.textContent) {
      element.textContent = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

export function getText(element: HTMLElement): string {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
    return element.value;
  }
  return element.textContent || '';
}
