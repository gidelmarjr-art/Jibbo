/** JIBBO com o corte reto no meio. O tamanho vem do font-size de quem usa. */
export const Marca = ({ className = '' }: { className?: string }) => (
  <span className={`marca ${className}`} role="img" aria-label="Jibbo"><span aria-hidden>JIBBO</span><span aria-hidden>JIBBO</span></span>
);
