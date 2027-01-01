import { App } from '@capacitor/app';
import { askToLeave } from '@catcher/client';

function closeTopLayer() {
  const popover = document.querySelector<HTMLElement>('[popover=auto]:popover-open');
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (popover) popover.hidePopover();
  else dialog?.dispatchEvent(new Event('cancel', { cancelable: true }));
  return Boolean(popover ?? dialog);
}

export function followBackButton() {
  void App.addListener('backButton', () => {
    if (closeTopLayer()) return;
    if (location.pathname === '/') askToLeave();
    else history.back();
  });
}
