import Image from "next/image";
import light from "./stagy-light.png";
import logo from "./stagy.png";

export function StagyLogo({ className, onDark }: { className?: string; onDark?: boolean }) {
  return <Image src={onDark ? light : logo} alt="Stagy" sizes="160px" className={className} />;
}
