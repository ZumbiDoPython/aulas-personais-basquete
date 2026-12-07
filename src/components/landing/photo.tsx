import Image from "next/image";

type PhotoProps = {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes: string;
  preload?: boolean;
};

export function Photo({
  src,
  alt,
  className,
  imgClassName,
  sizes,
  preload,
}: PhotoProps) {
  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        className={`object-cover ${imgClassName ?? ""}`}
      />
    </div>
  );
}
