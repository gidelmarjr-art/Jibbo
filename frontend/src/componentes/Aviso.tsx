import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useAviso } from '../lib/loja.ts';

/** Desce do botão "Minha caixa", longe dos controles que a pessoa está usando. */
export function Aviso() {
  const { aviso, fechar } = useAviso();
  useEffect(() => { if (!aviso) return; const id = setTimeout(fechar, aviso.acao ? 7000 : 4200); return () => clearTimeout(id); }, [aviso, fechar]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-(--m) top-[5.25rem] z-[70] flex justify-end">
      <AnimatePresence mode="popLayout">
        {aviso && (
          <motion.div key={aviso.n} className="pointer-events-auto flex items-center gap-5 rounded-(--rm) bg-fundo px-6 py-4 font-semibold shadow-[0_14px_44px_rgb(11_20_40/0.28)]" initial={{ clipPath: 'inset(-60px -60px 100% -60px)' }} animate={{ clipPath: 'inset(-60px -60px -60px -60px)' }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
            <span>{aviso.texto}</span>
            {aviso.acao && <button type="button" className="texto-link -my-2 min-h-11" onClick={() => { aviso.acao!.fazer(); fechar(); }}>{aviso.acao.nome}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
