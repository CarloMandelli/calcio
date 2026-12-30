/** Pannelli e cuciture di un pallone classico visto di fronte, raggio 100. */
const PANNELLI =
  'M-33 -11L-17 -23L0 -34L17 -23L33 -11L27 9L20 28L0 28L-20 28L-27 9Z' +
  'M-20 -96L0 -98L20 -96L27 -90L33 -79L17 -76L0 -69L-17 -76L-33 -79L-27 -90Z' +
  'M85 -49L94 -30L98 -11L94 -2L85 7L77 -7L65 -21L67 -39L65 -56L77 -53Z' +
  'M73 66L58 80L40 90L31 88L20 83L31 71L40 56L58 51L73 45L75 57Z' +
  'M-40 90L-58 80L-73 66L-75 57L-73 45L-58 51L-40 56L-31 71L-20 83L-31 88Z' +
  'M-98 -11L-94 -30L-85 -49L-77 -53L-65 -56L-67 -39L-65 -21L-77 -7L-85 7L-94 -2Z'
const CUCITURE =
  'M0 -34L0 -69M33 -11L50 -16L65 -21M20 28L31 43L40 56M-20 28L-31 43L-40 56M-33 -11L-50 -16L-65 -21' +
  'M33 -79L50 -69L65 -56M-33 -79L-50 -69L-65 -56M85 7L81 26L73 45M20 83L0 85L-20 83M-73 45L-81 26L-85 7'

export const PANNELLI_E_CUCITURE = `<path class="pallone-pannelli" d="${PANNELLI}" />
    <path class="pallone-cuciture" d="${CUCITURE}" />`

/** Disegno del pallone da colpire, con il cerchio che delimita la zona valida. */
export function disegnoPallone(impattoMassimo: number): string {
  return `<svg viewBox="-100 -100 200 200" aria-hidden="true">
    <circle class="pallone-fondo" r="100" />
    ${PANNELLI_E_CUCITURE}
    <circle class="pallone-limite" r="${impattoMassimo * 100}" />
  </svg>`
}
