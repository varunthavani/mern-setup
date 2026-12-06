import { Fragment, memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { SHLOK_PATH } from "./shapes.js";

/** The Saptapadi mantra in Devanagari (both languages) inside the golden cartouche. */
function SanskritShlok() {
  const { config, tx } = useApp();
  const { shlok, meaning } = config.saptapadi;
  if (!shlok?.length) return null;
  return (
    <div className="sp-shlok" data-sp="shlok">
      <svg className="sp-shlok__frame" viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={SHLOK_PATH} fill="url(#sp-ivory)" stroke="url(#sp-gold)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <path
          d={SHLOK_PATH}
          transform="translate(300 95) scale(0.965 0.88) translate(-300 -95)"
          fill="none"
          stroke="url(#sp-gold)"
          strokeWidth="0.9"
          vectorEffect="non-scaling-stroke"
          opacity="0.75"
        />
      </svg>
      <blockquote className="sp-shlok__text" lang="sa">
        {shlok.map((line) => (
          <p key={line} className="sp-shlok__line" data-sp="line">
            {/* each half-verse stays whole; a narrow frame breaks only between them */}
            {line.split(/(?<=[।॥])\s+/).map((half, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="sp-shlok__pada">{half}</span>
              </Fragment>
            ))}
          </p>
        ))}
      </blockquote>
      {meaning && (
        <p className="sp-shlok__meaning" data-sp="line">
          {tx(meaning)}
        </p>
      )}
    </div>
  );
}

export default memo(SanskritShlok);
