import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

const INITIAL_TRANSFORMS = {
  up: "translateY(32px)",
  down: "translateY(-32px)",
  left: "translateX(-36px)",
  right: "translateX(36px)",
  scale: "scale(0.94)",
};

function ScrollReveal({
  children,
  direction = "up",
  delay = 0,
  duration = 650,
  sx = {},
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={ref}
      sx={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translate3d(0, 0, 0) scale(1)"
          : INITIAL_TRANSFORMS[direction] || INITIAL_TRANSFORMS.up,
        transition: `opacity ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
        willChange: "opacity, transform",
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export default ScrollReveal;
