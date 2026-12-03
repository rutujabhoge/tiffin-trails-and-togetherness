import type { ReactNode } from "react";

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <p className="text-xs font-semibold uppercase text-forest">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl leading-tight text-foreground sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      {children && <div className={`mt-5 ${align === "center" ? "flex justify-center" : ""}`}>{children}</div>}
    </div>
  );
}