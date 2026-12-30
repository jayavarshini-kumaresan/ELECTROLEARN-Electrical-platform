import compCapacitorImg from '../assets/images/comp_capacitor_photo_1797530370122.jpg';
import compDiodeLedImg from '../assets/images/comp_diode_led_photo_1797530370710.jpg';
import compResistorImg from '../assets/images/comp_resistor_photo_1797530370932.jpg';
import compTransistorImg from '../assets/images/comp_transistor_photo_1797530369396.jpg';
import hero3dImg from '../assets/images/hero_electolearn_1798641027229.jpg';

export const HERO_ELECTOLEARN_IMAGE = hero3dImg;

const COMPONENT_IMAGE_MAP: Record<string, string> = {
  resistor: compResistorImg,
  capacitor: compCapacitorImg,
  diode: compDiodeLedImg,
  led: compDiodeLedImg,
  transistor: compTransistorImg,
  bjt: compTransistorImg,
  mosfet: compTransistorImg,
};

/**
 * Resolves a Vite-bundled component photo URL so images load reliably
 * in both local dev and production/shared builds without relying on raw /src paths.
 */
export function resolveComponentPhoto(componentId: string, fallbackUrl?: string): string | undefined {
  if (COMPONENT_IMAGE_MAP[componentId]) {
    return COMPONENT_IMAGE_MAP[componentId];
  }
  if (!fallbackUrl) return undefined;
  if (fallbackUrl.includes('comp_resistor_photo')) return compResistorImg;
  if (fallbackUrl.includes('comp_capacitor_photo')) return compCapacitorImg;
  if (fallbackUrl.includes('comp_diode_led_photo')) return compDiodeLedImg;
  if (fallbackUrl.includes('comp_transistor_photo')) return compTransistorImg;
  return fallbackUrl;
}
