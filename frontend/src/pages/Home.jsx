import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Box } from "@mui/material";
import api from "../services/api";
import { initOceanScene } from "../utils/oceanScene";

const CHAPTER_RANGES = [
  [0, 0.13],
  [0.15, 0.3],
  [0.4, 0.57],
  [0.62, 0.76],
  [0.86, 1.1],
];

const FALLBACK_CATEGORIES = [
  { _id: "fish", name: "Fish" },
  { _id: "prawns", name: "Prawns" },
  { _id: "squid", name: "Squid" },
  { _id: "crab", name: "Crab" },
];

const chapterBaseSx = {
  position: "fixed",
  zIndex: 3,
  left: "clamp(20px, 6vw, 88px)",
  bottom: "clamp(52px, 10vh, 96px)",
  width: "min(480px, calc(100% - 32px))",
  opacity: 0,
  transform: "translateY(22px)",
  transition: "opacity 0.7s ease, transform 0.7s ease",
  pointerEvents: "none",
  color: "#eaf6fb",
  textShadow: "0 2px 22px rgba(0, 15, 35, 0.7)",
  "&.on": {
    opacity: 1,
    transform: "none",
    pointerEvents: "auto",
  },
  "@media (max-width: 760px)": {
    left: "16px",
    right: "16px",
    width: "auto",
    bottom: "54px",
    p: "18px 20px",
    borderRadius: "16px",
    bgcolor: "rgba(6, 20, 38, 0.56)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(255, 255, 255, 0.14)",
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
};

const chapterRightSx = {
  ...chapterBaseSx,
  left: "auto",
  right: "clamp(20px, 6vw, 88px)",
  textAlign: "left",
  "@media (max-width: 760px)": {
    left: "16px",
    right: "16px",
    width: "auto",
    bottom: "54px",
    p: "18px 20px",
    borderRadius: "16px",
    bgcolor: "rgba(6, 20, 38, 0.56)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(255, 255, 255, 0.14)",
  },
};

const h1Sx = {
  m: 0,
  fontFamily: '"Outfit", sans-serif',
  fontWeight: 900,
  letterSpacing: "-0.03em",
  lineHeight: 1.08,
  fontSize: "clamp(30px, 4.6vw, 60px)",
};

const h2Sx = {
  m: 0,
  fontFamily: '"Outfit", sans-serif',
  fontWeight: 900,
  letterSpacing: "-0.025em",
  lineHeight: 1.12,
  fontSize: "clamp(24px, 3.3vw, 42px)",
};

const bodyTextSx = {
  mt: { xs: "10px", md: "14px" },
  mb: 0,
  fontSize: "clamp(13.5px, 1.15vw, 16px)",
  lineHeight: 1.65,
  color: "#d6e8f2",
  maxWidth: "430px",
};

const primaryBtnSx = {
  display: "inline-block",
  px: { xs: "18px", md: "24px" },
  py: { xs: "10px", md: "12px" },
  borderRadius: "99px",
  fontWeight: 700,
  fontSize: { xs: "13.5px", md: "14.5px" },
  textDecoration: "none",
  color: "#052233",
  bgcolor: "#38bdf8",
  cursor: "pointer",
  border: "none",
  transition: "transform 0.2s ease, background-color 0.2s ease",
  "&:hover": {
    transform: "translateY(-2px)",
    bgcolor: "#7dd3fc",
  },
};

const outlineBtnSx = {
  ...primaryBtnSx,
  bgcolor: "rgba(255, 255, 255, 0.08)",
  color: "#ffffff",
  border: "1px solid rgba(255, 255, 255, 0.4)",
  backdropFilter: "blur(6px)",
  "&:hover": {
    transform: "translateY(-2px)",
    bgcolor: "rgba(255, 255, 255, 0.18)",
  },
};

const secondaryBtnSx = {
  ...primaryBtnSx,
  bgcolor: "#fb923c",
  color: "#2a1100",
  "&:hover": {
    transform: "translateY(-2px)",
    bgcolor: "#fdba74",
  },
};

const chipSx = {
  px: { xs: "15px", md: "20px" },
  py: { xs: "8px", md: "10px" },
  borderRadius: "99px",
  border: "1px solid rgba(255, 255, 255, 0.45)",
  bgcolor: "rgba(8, 40, 66, 0.45)",
  backdropFilter: "blur(8px)",
  color: "#ffffff",
  textDecoration: "none",
  fontWeight: 700,
  fontSize: { xs: "13px", md: "14px" },
  transition: "background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease",
  "&:hover": {
    bgcolor: "#38bdf8",
    borderColor: "#38bdf8",
    color: "#052233",
  },
};

function Home() {
  const [categories, setCategories] = useState([]);
  const canvasRef = useRef(null);
  const trackRef = useRef(null);
  const markerRef = useRef(null);
  const depthRef = useRef(null);
  const cueRef = useRef(null);
  const chapterRefs = useRef([]);

  useEffect(() => {
    let active = true;
    api
      .get("/categories")
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        setCategories(Array.isArray(data) ? data : data?.categories || []);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const cleanup = initOceanScene({
      canvas,
      trackEl: trackRef.current,
      markerEl: markerRef.current,
      depthEl: depthRef.current,
      cueEl: cueRef.current,
      onProgress: (p) => {
        CHAPTER_RANGES.forEach(([start, end], index) => {
          const el = chapterRefs.current[index];
          if (el) {
            el.classList.toggle("on", p >= start && p <= end);
          }
        });
      },
    });

    return cleanup;
  }, []);

  const scrollToCategories = () => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(maxScroll * 0.68), behavior: "smooth" });
  };

  const displayCategories =
    categories.length > 0 ? categories.slice(0, 6) : FALLBACK_CATEGORIES;

  return (
    <Box sx={{ position: "relative", bgcolor: "#0b192c", color: "#eaf6fb" }}>
      <Box
        component="canvas"
        ref={canvasRef}
        id="gl"
        sx={{ position: "fixed", inset: 0, width: "100%", height: "100%", display: "block", zIndex: 0 }}
      />

      <Box
        id="scrim"
        sx={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(3, 14, 28, 0.62), transparent 55%), linear-gradient(rgba(3, 14, 28, 0.4), transparent 18%)",
        }}
      />

      {/* Chapter 1 */}
      <Box
        component="section"
        ref={(el) => {
          chapterRefs.current[0] = el;
        }}
        className="on"
        sx={chapterBaseSx}
      >
        <Box component="h1" sx={h1Sx}>
          Fresh Ocean Catch.
          <Box component="span" sx={{ fontWeight: 500, display: "block" }}>
            Delivered Daily.
          </Box>
        </Box>
        <Box component="p" sx={bodyTextSx}>
          Premium fish and seafood, selected by hand and delivered fresh to your doorstep.
        </Box>
        <Box sx={{ display: "flex", gap: "10px", flexWrap: "wrap", mt: { xs: "16px", md: "22px" } }}>
          <Box component={Link} to="/shop" sx={primaryBtnSx}>
            Explore Products
          </Box>
          <Box component="button" type="button" onClick={scrollToCategories} sx={outlineBtnSx}>
            View Categories
          </Box>
        </Box>
        <Box
          sx={{
            mt: { xs: "14px", md: "20px" },
            fontSize: { xs: "12px", md: "13px" },
            fontWeight: 600,
            color: "#a9c7d8",
            display: "flex",
            gap: { xs: "14px", md: "20px" },
            flexWrap: "wrap",
          }}
        >
          <span>Fresh quality</span>
          <span>Easy ordering</span>
          <span>Secure shopping</span>
        </Box>
      </Box>

      {/* Chapter 2 */}
      <Box
        component="section"
        ref={(el) => {
          chapterRefs.current[1] = el;
        }}
        sx={chapterRightSx}
      >
        <Box component="h2" sx={h2Sx}>
          Cast by hand at first light.
        </Box>
        <Box component="p" sx={bodyTextSx}>
          Our fishermen throw the net before sunrise, then let it sink and wait for the sea to fill it.
        </Box>
      </Box>

      {/* Chapter 3 */}
      <Box
        component="section"
        ref={(el) => {
          chapterRefs.current[2] = el;
        }}
        sx={chapterBaseSx}
      >
        <Box component="h2" sx={h2Sx}>
          Down where the fish gather.
        </Box>
        <Box component="p" sx={bodyTextSx}>
          Fish, squid and prawns swim in the deep, cold water. When the net closes, the whole catch is lifted in one pull.
        </Box>
      </Box>

      {/* Chapter 4 */}
      <Box
        component="section"
        id="categories"
        ref={(el) => {
          chapterRefs.current[3] = el;
        }}
        sx={chapterRightSx}
      >
        <Box component="h2" sx={h2Sx}>
          Pick your catch.
        </Box>
        <Box component="p" sx={bodyTextSx}>
          Choose a category to see what came up today.
        </Box>
        <Box sx={{ display: "flex", gap: "10px", flexWrap: "wrap", mt: { xs: "16px", md: "22px" } }}>
          {displayCategories.map((cat) => (
            <Box
              key={cat._id}
              component={Link}
              to={categories.length > 0 ? `/shop?category=${cat._id}` : "/shop"}
              sx={chipSx}
            >
              {cat.name}
            </Box>
          ))}
        </Box>
      </Box>

      {/* Chapter 5 */}
      <Box
        component="section"
        id="about"
        ref={(el) => {
          chapterRefs.current[4] = el;
        }}
        sx={chapterBaseSx}
      >
        <Box component="h2" sx={h2Sx}>
          Freshness is our promise.
        </Box>
        <Box component="dl" sx={{ mt: { xs: "14px", md: "18px" }, mb: 0, maxWidth: "430px" }}>
          <Box component="dt" sx={{ font: { xs: '800 15px "Outfit", sans-serif', md: '800 17px "Outfit", sans-serif' }, pt: { xs: "10px", md: "12px" }, borderTop: "1px solid rgba(255, 255, 255, 0.25)" }}>
            Quality selection
          </Box>
          <Box component="dd" sx={{ m: { xs: "2px 0 10px", md: "4px 0 12px" }, fontSize: { xs: "12.5px", md: "13.5px" }, color: "#c5dbe8", lineHeight: 1.55 }}>
            Every item is checked before it reaches your cart.
          </Box>
          <Box component="dt" sx={{ font: { xs: '800 15px "Outfit", sans-serif', md: '800 17px "Outfit", sans-serif' }, pt: { xs: "10px", md: "12px" }, borderTop: "1px solid rgba(255, 255, 255, 0.25)" }}>
            Convenient shopping
          </Box>
          <Box component="dd" sx={{ m: { xs: "2px 0 10px", md: "4px 0 12px" }, fontSize: { xs: "12.5px", md: "13.5px" }, color: "#c5dbe8", lineHeight: 1.55 }}>
            Browse, order and pay in a few taps.
          </Box>
          <Box component="dt" sx={{ font: { xs: '800 15px "Outfit", sans-serif', md: '800 17px "Outfit", sans-serif' }, pt: { xs: "10px", md: "12px" }, borderTop: "1px solid rgba(255, 255, 255, 0.25)" }}>
            Customer focused
          </Box>
          <Box component="dd" sx={{ m: { xs: "2px 0 10px", md: "4px 0 12px" }, fontSize: { xs: "12.5px", md: "13.5px" }, color: "#c5dbe8", lineHeight: 1.55 }}>
            Real people answer when you need help.
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: "10px", flexWrap: "wrap", mt: { xs: "14px", md: "20px" } }}>
          <Box component={Link} to="/shop" sx={secondaryBtnSx}>
            Start Shopping
          </Box>
        </Box>
      </Box>

      {/* Scroll Cue */}
      <Box
        ref={cueRef}
        sx={{
          position: "fixed",
          zIndex: 3,
          left: "50%",
          bottom: { xs: "14px", md: "22px" },
          transform: "translateX(-50%)",
          fontSize: { xs: "12px", md: "13px" },
          fontWeight: 600,
          color: "#ffffff",
          opacity: 0.85,
          transition: "opacity 0.4s ease",
          pointerEvents: "none",
          whiteSpace: "nowrap",
        }}
      >
        Scroll to cast the net
      </Box>

      {/* Depth Gauge */}
      <Box
        sx={{
          position: "fixed",
          zIndex: 4,
          right: "clamp(14px, 2.4vw, 34px)",
          top: "110px",
          bottom: "110px",
          width: "2px",
          bgcolor: "rgba(255, 255, 255, 0.25)",
          borderRadius: "2px",
          "@media (max-width: 760px)": { display: "none" },
        }}
      >
        <Box
          ref={markerRef}
          component="i"
          sx={{
            position: "absolute",
            left: "-5px",
            top: 0,
            width: "12px",
            height: "12px",
            borderRadius: "50%",
            bgcolor: "#fb923c",
            boxShadow: "0 0 0 4px rgba(251, 146, 60, 0.25)",
          }}
        />
      </Box>
      <Box
        ref={depthRef}
        sx={{
          position: "fixed",
          zIndex: 4,
          right: "clamp(14px, 2.4vw, 34px)",
          bottom: "70px",
          font: '700 13px "Plus Jakarta Sans", sans-serif',
          textAlign: "right",
          color: "#ffffff",
          textShadow: "0 1px 8px rgba(0, 0, 0, 0.5)",
          "@media (max-width: 760px)": { display: "none" },
        }}
      >
        Surface
      </Box>

      {/* Scroll Track */}
      <Box ref={trackRef} id="track" sx={{ height: "760vh" }} />
    </Box>
  );
}

export default Home;
