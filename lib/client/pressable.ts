import type { HTMLAttributes, KeyboardEvent } from "react";

/** Entrée ou Espace déclenche le clic, sauf si la touche vise un bouton placé à l'intérieur. */
export function clickOnKey(event: KeyboardEvent<HTMLElement>) {
  if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  event.currentTarget.click();
}

/** Rend un bloc cliquable utilisable au clavier et annoncé par les lecteurs d'écran. */
export function pressable(onClick: () => void, pressed?: boolean): HTMLAttributes<HTMLElement> {
  return { role: "button", tabIndex: 0, "aria-pressed": pressed, onClick, onKeyDown: clickOnKey };
}
