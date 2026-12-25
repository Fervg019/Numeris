export type NavDirection = "fwd" | "back";

let direction: NavDirection = "fwd";

/** Call before a navigation that should slide from the other side. */
export function setNavDirection(next: NavDirection) {
  direction = next;
}

/** Read without clearing, so render stays pure. */
export function peekNavDirection(): NavDirection {
  return direction;
}

/** Reset after the new page has mounted. */
export function resetNavDirection() {
  direction = "fwd";
}
