import gopOriginal from "../../ad-assets/gopconnect-be-informed.png";
import freedomOriginal from "../../ad-assets/freedom-pavement-inline.png";
import piaBannerOriginal from "../../ad-assets/PIA980.jpg";
import gopSmall from "../assets/ad-display/gopconnect-300.webp";
import gopMedium from "../assets/ad-display/gopconnect-600.webp";
import gopFull from "../assets/ad-display/gopconnect.webp";
import freedomSmall from "../assets/ad-display/freedom-pavement-300.webp";
import freedomMedium from "../assets/ad-display/freedom-pavement-600.webp";
import freedomFull from "../assets/ad-display/freedom-pavement.webp";
import piaBanner from "../assets/ad-display/pia-banner.webp";

const displaySources: Record<string, string> = {
  [gopOriginal]: `${gopSmall} 300w, ${gopMedium} 600w, ${gopFull} 1254w`,
  [freedomOriginal]: `${freedomSmall} 300w, ${freedomMedium} 600w, ${freedomFull} 1254w`,
  [piaBannerOriginal]: piaBanner,
};

// The shared classifieds catalog and email templates continue to use their original URLs.
export function adImage(image: string, sizes: string) {
  const srcSet = displaySources[image];
  return { src: image, srcSet, sizes: srcSet ? sizes : undefined };
}
