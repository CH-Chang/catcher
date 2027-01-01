const gap = 6;
const margin = 8;

export function placePanel(trigger: HTMLElement, panel: HTMLElement, height: number, width = 0) {
  const { left, top, bottom, width: triggerWidth } = trigger.getBoundingClientRect();
  const fitsBelow = bottom + gap + height < innerHeight || top < height;
  panel.style.left = `${Math.max(margin, Math.min(left, innerWidth - width - margin))}px`;
  panel.style.minWidth = `${width || triggerWidth}px`;
  panel.style.top = `${fitsBelow ? bottom + gap : top - gap - height}px`;
}
