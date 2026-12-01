import collieRunning from "../../CPCollieRunning.gif";
import stillCollie from "../assets/loading/collie-still.webp";
import smallCollie from "../assets/loading/collie-48.webp";
import mediumCollie from "../assets/loading/collie-144.webp";
import largeCollie from "../assets/loading/collie-240.webp";
import fullCollie from "../assets/loading/collie-full.webp";

const collieSources = `${smallCollie} 48w, ${mediumCollie} 144w, ${largeCollie} 240w, ${fullCollie} 864w`;
const displaySizes = { default: "min(240px, 68vw)", small: "min(140px, 46vw)", inline: "42px" };

type LoadingIndicatorProps = {
  label: string;
  size?: "default" | "small" | "inline";
  className?: string;
};

export function LoadingIndicator({
  label,
  size = "default",
  className = "",
}: LoadingIndicatorProps) {
  const classes = ["loading-indicator", `loading-indicator-${size}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} role="status" aria-live="polite">
      <picture>
        <source media="(prefers-reduced-motion: reduce)" type="image/webp" srcSet={stillCollie} />
        <source type="image/webp" srcSet={collieSources} sizes={displaySizes[size]} />
        <img className="loading-indicator-image" src={collieRunning} width={864} height={630} alt="" aria-hidden="true" />
      </picture>
      <span className="loading-indicator-label">{label}</span>
    </span>
  );
}
