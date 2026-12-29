/**
 * React Dojo unique emblem: a sculpted 4-blade curved compass spark
 * layered over an offset diagonal echo with a precision diamond core.
 */
export function DojoLogoMark({
  size = 20,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      {/* Subtle diagonal secondary flare for layered depth */}
      <path
        d="M20 6 L23.2 16.8 L34 20 L23.2 23.2 L20 34 L16.8 23.2 L6 20 L16.8 16.8 Z"
        transform="rotate(45 20 20) scale(0.72) translate(7.8 7.8)"
        fill="currentColor"
        opacity="0.38"
      />
      {/* Primary sculpted 4-blade curved astroid mark */}
      <path
        d="M20 2.2
           C21.6 11.4 28.6 18.4 37.8 20
           C28.6 21.6 21.6 28.6 20 37.8
           C18.4 28.6 11.4 21.6 2.2 20
           C11.4 18.4 18.4 11.4 20 2.2 Z"
        fill="currentColor"
      />
      {/* Precision inner negative-space cut */}
      <path
        d="M20 14.2 L25.8 20 L20 25.8 L14.2 20 Z"
        fill="var(--dojo-logo-cut, #a03224)"
      />
      {/* Tiny bright core dot */}
      <circle cx="20" cy="20" r="2.1" fill="currentColor" />
    </svg>
  );
}

/**
 * Framed badge logo used in headers, navigation pills, and auth headers.
 */
export default function DojoLogo({
  size = "md",
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const box =
    size === "xs"
      ? "size-6 rounded-[4px]"
      : size === "sm"
        ? "size-7 rounded-[4px]"
        : size === "lg"
          ? "size-14 rounded-xl"
          : "size-8 rounded-[5px]";
  const iconSize = size === "xs" ? 15 : size === "sm" ? 18 : size === "lg" ? 36 : 21;

  return (
    <span
      aria-hidden="true"
      style={{ ["--dojo-logo-cut" as string]: "var(--color-vermilion-solid)" }}
      className={`grid shrink-0 place-items-center bg-vermilion-solid text-on-accent shadow-sm ${box} ${className}`}
    >
      <DojoLogoMark size={iconSize} />
    </span>
  );
}
