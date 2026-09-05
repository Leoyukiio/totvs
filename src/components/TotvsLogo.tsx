import { cn } from "@/lib/utils";

/**
 * Marca do produto no estilo TOTVS (wordmark em azul).
 *
 * Recriação estilizada do wordmark para uso interno neste projeto — NÃO é o
 * arquivo oficial da marca TOTVS (que é protegido). Se você tiver acesso ao
 * asset oficial, salve-o em `public/totvs-logo.svg` e troque o wordmark abaixo
 * por: <img src="/totvs-logo.svg" alt="TOTVS" className="h-6" />
 */
export function TotvsLogo({
  className,
  variant = "dark",
  showProduct = true,
}: {
  className?: string;
  variant?: "dark" | "light";
  showProduct?: boolean;
}) {
  const wordColor = variant === "light" ? "text-white" : "text-totvs-blue";
  const productColor = variant === "light" ? "text-slate-300" : "text-slate-400";

  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <TotvsMark className="h-8 w-8" />
      <div className="flex items-baseline gap-1.5 leading-none">
        <span className={cn("text-[22px] font-black tracking-tighter", wordColor)}>
          TOTVS
        </span>
        {showProduct && (
          <span className={cn("text-[15px] font-light tracking-tight", productColor)}>
            Atende
          </span>
        )}
      </div>
    </div>
  );
}

/** Símbolo compacto (mesma arte do favicon) — quadrado azul com o "T". */
export function TotvsMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="TOTVS">
      <rect width="40" height="40" rx="9" fill="#0C63CE" />
      {/* T estilizado */}
      <rect x="9" y="12" width="22" height="5.2" rx="2.2" fill="#fff" />
      <rect x="17.4" y="12" width="5.2" height="17" rx="2.2" fill="#fff" />
      {/* traço em ciano remetendo à conexão/diálogo da marca */}
      <rect x="9" y="24.5" width="10" height="4.5" rx="2.2" fill="#22D3EE" />
    </svg>
  );
}
