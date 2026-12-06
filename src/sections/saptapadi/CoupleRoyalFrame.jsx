import { memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { FlowerSpray } from "./SaptapadiArt.jsx";
import { COUPLE_PATH, COUPLE_VIEW } from "./shapes.js";

const { w, h } = COUPLE_VIEW;
// the scalloped outline as a mask, so the photograph is cut to the frame's shape
const MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${COUPLE_PATH}"/></svg>`
)}")`;
const INSET = `translate(${w / 2} ${h / 2}) scale(0.965 0.955) translate(${-w / 2} ${-h / 2})`;
const OUTSET = `translate(${w / 2} ${h / 2}) scale(1.022 1.03) translate(${-w / 2} ${-h / 2})`;

/**
 * The original Maulik & Radhika photograph inside the royal scalloped golden
 * frame, with white flowers at its foot. The photo itself is shown untouched;
 * the warm light is a glow behind the frame.
 */
function CoupleRoyalFrame() {
  const { config, tx } = useApp();
  const photo = config.saptapadi.photo;
  return (
    <figure className="spc" data-sp="couple">
      <span className="spc__glow" aria-hidden="true" />
      <div className="spc__photo-wrap" style={{ WebkitMaskImage: MASK, maskImage: MASK }}>
        {photo?.src ? (
          <img
            className="spc__photo"
            data-sp="photo"
            src={photo.src}
            srcSet={photo.srcSet || undefined}
            sizes="(min-width: 1024px) 34vw, 90vw"
            width={photo.width}
            height={photo.height}
            alt={tx(photo.alt)}
            style={{ objectPosition: photo.focus || "50% 40%" }}
            loading="lazy"
            decoding="async"
            draggable="false"
          />
        ) : (
          <div className="spc__placeholder" data-sp="photo">
            Couple photo — set <code>saptapadi.photo.src</code> in src/config/saptapadi.js
          </div>
        )}
      </div>
      <svg className="spc__frame" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <path d={COUPLE_PATH} transform={OUTSET} fill="none" stroke="url(#sp-gold)" strokeWidth="1.6" opacity="0.8" />
        <path d={COUPLE_PATH} fill="none" stroke="url(#sp-gold)" strokeWidth="7" strokeLinejoin="round" />
        <path d={COUPLE_PATH} fill="none" stroke="#fff4cf" strokeOpacity="0.5" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={COUPLE_PATH} transform={INSET} fill="none" stroke="url(#sp-gold)" strokeWidth="1.8" />
        {/* finial at the crown */}
        <g transform="translate(300 8)">
          <path d="M0-2c6 6 6 13 0 18-6-5-6-12 0-18Z" fill="url(#sp-gold)" stroke="#8c5f16" strokeWidth="0.8" transform="translate(0 -14)" />
          <circle cy="-20" r="2.6" fill="#a50909" />
          <circle cy="4" r="3" fill="url(#sp-gold)" stroke="#8c5f16" strokeWidth="0.8" />
        </g>
      </svg>
      <FlowerSpray variant="posy" className="spc__posy spc__posy--l" />
      <FlowerSpray variant="posy" className="spc__posy spc__posy--r" />
    </figure>
  );
}

export default memo(CoupleRoyalFrame);
