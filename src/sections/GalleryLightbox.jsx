import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/*
 * The gallery's full-screen preview. Kept in its own chunk with the animation
 * library it needs (swipe, slide and fade), which is only downloaded when the
 * guest is about to open a photograph.
 */

/* ==========================================================================
   Full-screen preview
   ========================================================================== */
function Lightbox({ images, index, onClose, onNav, tx, t }) {
  const img = images[index];
  const closeRef = useRef(null);
  const [dir, setDir] = useState(0);

  const nav = useCallback(
    (d) => {
      setDir(d);
      onNav((index + d + images.length) % images.length);
    },
    [index, images.length, onNav]
  );

  useEffect(() => {
    const prevFocus = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") nav(1);
      if (e.key === "ArrowLeft") nav(-1);
      if (e.key === "Tab") {
        // keep focus inside the dialog
        const f = [...document.querySelectorAll(".lightbox button")];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("is-modal");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("is-modal");
      prevFocus?.focus?.();
    };
  }, [nav, onClose]);

  return (
    <motion.div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={tx(img.alt)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
    >
      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label={t("closeLabel")}>
        <X aria-hidden="true" />
      </button>
      <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={(e) => (e.stopPropagation(), nav(-1))} aria-label={t("previous")}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <figure className="lightbox__stage">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.img
            key={img.src}
            src={img.src}
            alt={tx(img.alt)}
            width={img.width}
            height={img.height}
            className="lightbox__img"
            style={{ "--ar": img.width / img.height }}
            custom={dir}
            initial={{ opacity: 0, x: dir * 80, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: dir * -80, scale: 0.94 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -400) nav(1);
              else if (info.offset.x > 60 || info.velocity.x > 400) nav(-1);
            }}
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          />
        </AnimatePresence>
      </figure>
      <button type="button" className="lightbox__nav lightbox__nav--next" onClick={(e) => (e.stopPropagation(), nav(1))} aria-label={t("next")}>
        <ChevronRight aria-hidden="true" />
      </button>
      <p className="lightbox__count">
        {index + 1} / {images.length}
      </p>
    </motion.div>
  );
}

/** Portalled: the gallery section is its own stacking context, so a fixed
    overlay inside it would sit beneath the sections that follow. */
export default function LightboxLayer({ open, ...props }) {
  return createPortal(<AnimatePresence>{open >= 0 && <Lightbox index={open} {...props} />}</AnimatePresence>, document.body);
}
