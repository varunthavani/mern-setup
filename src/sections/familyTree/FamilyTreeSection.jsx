import { useLayoutEffect, useRef } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { useInView } from "../../hooks/useInView.js";
import { gsap, ScrollTrigger } from "../../animations/gsap.js";
import Particles from "../../components/Particles.jsx";
import DivineDecorations, { Lantern } from "./DivineDecorations.jsx";
import FamilyTree from "./FamilyTree.jsx";
import FamilyCoupleFrame from "./FamilyCoupleFrame.jsx";
import { FrameDefs, Scroll } from "./FamilyFrames.jsx";

const PETALS = { src: "/assets/hero/petals.webp", count: 12, cell: 72 };

/**
 * The entry sequence, once per visit: the heading, then each tree grows in
 * from its roots, its title frame, grandparents, parents and the members on
 * the lower branches appear in turn, and finally the couple frame glows.
 */
function useFamilyTreeReveal(scope) {
  const { reducedMotion, phase } = useApp();
  const ready = phase === "done";

  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return undefined;
    const ctx = gsap.context(() => {
      const q = (sel, el = root) => Array.from(el.querySelectorAll(sel));
      const head = q("[data-ft='head'] > *");
      const trees = q("[data-ft='tree']");
      const couple = root.querySelector("[data-ft='couple']");
      if (reducedMotion) {
        gsap.set([...head, ...q("[data-ft], .ftt__art, .ftt__diya")], { clearProps: "opacity,transform,clipPath" });
        couple?.classList.add("is-lit");
        return;
      }
      gsap.set(head, { opacity: 0, y: 24 });
      trees.forEach((tree) => {
        gsap.set(q(".ftt__art", tree), { opacity: 0, clipPath: "inset(100% 0 0 0)" });
        gsap.set(q("[data-ft='banner'], [data-ft='plate'], .ftt__diya", tree), { opacity: 0, y: 14, scale: 0.94 });
      });
      gsap.set(couple, { opacity: 0, y: 26, scale: 0.94 });
      if (!ready) return;

      gsap.to(head, {
        opacity: 1,
        y: 0,
        duration: 1.1,
        ease: "power3.out",
        stagger: 0.14,
        scrollTrigger: { trigger: root, start: "top 78%", once: true },
      });

      trees.forEach((tree) => {
        const pop = { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "back.out(1.5)" };
        const tl = gsap.timeline({ scrollTrigger: { trigger: tree, start: "top 82%", once: true } });
        tl.to(q(".ftt__art", tree), { opacity: 1, clipPath: "inset(0% 0 0 0)", duration: 1.5, ease: "power2.out" })
          .to(q("[data-ft='banner']", tree), pop, "-=0.75")
          .to(q("[data-slot='elders']", tree), pop, "-=0.35")
          .to(q("[data-slot='left'], [data-slot='right'], [data-slot='single']", tree), { ...pop, stagger: 0.14 }, "-=0.3")
          .to(q(".ftt__members > [data-ft='plate']", tree), { ...pop, stagger: 0.12 }, "-=0.3")
          .to(q(".ftt__diya", tree), { ...pop, duration: 0.9 }, "-=0.4");
      });

      if (couple)
        gsap.to(couple, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: { trigger: couple, start: "top 88%", once: true },
          onComplete: () => couple.classList.add("is-lit"),
        });
    }, root);
    if (ready) requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, [reducedMotion, ready, scope]);
}

/**
 * "અમારો પરિવાર · વંશવૃક્ષ" — the two families as illustrated trees: the
 * groom's family on the left, the bride's on the right (stacked on phones),
 * meeting at the royal "Maulik & Radhika" frame. All names come from
 * src/config/familyTree.js and follow the language switch.
 */
export default function FamilyTreeSection() {
  const { config, tx } = useApp();
  const ref = useRef(null);
  useFamilyTreeReveal(ref);
  const live = useInView(ref, { rootMargin: "120px" });
  const data = config.familyTree;
  const [groom, bride] = data.sides;

  return (
    <section ref={ref} id="familyTree" className={`ft${live ? " is-live" : ""}`} aria-labelledby="family-tree-title">
      <FrameDefs />
      <div className="ft__bg" aria-hidden="true" />
      <DivineDecorations />
      <Particles petals={5} gold={14} sprite={PETALS} className="ft__particles" />

      <header className="ft__head" data-ft="head">
        <h2 id="family-tree-title" className="ft__title">
          {tx(data.heading)}
        </h2>
        <p className="ft__subtitle">
          <Scroll />
          <span>{tx(data.subtitle)}</span>
          <Scroll flip />
        </p>
      </header>

      <div className="ft__trees">
        {groom && <FamilyTree side={groom} />}
        <div className="ft__center" aria-hidden="true">
          <Lantern />
          <Scroll className="ft__divider ft__divider--l" />
          <span className="ft__divider-gem" />
          <Scroll className="ft__divider ft__divider--r" flip />
        </div>
        {bride && <FamilyTree side={bride} mirror />}
      </div>

      <FamilyCoupleFrame />
    </section>
  );
}
