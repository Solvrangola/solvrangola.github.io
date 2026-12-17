type LogoProps = {
  variant?: "compact" | "full" | "mono";
  className?: string;
  title?: string;
};

const SOURCES = {
  compact: { src: "/brand/logo-solvra-compacto.png", width: 1000, height: 132 },
  full: { src: "/brand/logo-solvra.png", width: 1200, height: 209 },
  mono: { src: "/brand/logo-solvra-branco.png", width: 1200, height: 209 },
} as const;

export default function Logo({ variant = "compact", className, title = "SOLVRA" }: LogoProps) {
  const { src, width, height } = SOURCES[variant];
  const alt =
    variant === "full" ? `${title} — Comércio e Prestação de Serviços, Lda` : title;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      width={width}
      height={height}
      decoding="async"
    />
  );
}
