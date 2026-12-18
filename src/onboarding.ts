// Fica fora da página de onboarding para essa página só ser descarregada quando é preciso.
export const ONBOARDING_KEY = "pocket.onboarded";

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_KEY) === "1";
  } catch {
    return true;
  }
}
