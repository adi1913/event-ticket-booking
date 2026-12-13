/** Design tokens live here: colour, type scale, shadows, motion. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    screens: { xs: "480px", sm: "640px", md: "768px", lg: "1024px", xl: "1280px", "2xl": "1536px" },
    extend: {
      colors: {
        paper: "#FAF7F2", // warm off-white page background
        sand: "#EFE9DF", // subtle surface / skeletons
        ink: { DEFAULT: "#16130F", soft: "#3A352E", muted: "#6B655C" },
        line: { DEFAULT: "#E4DDD0", strong: "#CFC6B6" },
        accent: { DEFAULT: "#D6401F", strong: "#B8340F", soft: "#FCE9E3" }, // coral; white on DEFAULT = 4.5:1
        success: { DEFAULT: "#1F7A4D", soft: "#E3F3EA" },
        warning: { DEFAULT: "#9A5B00", soft: "#FCF0D9" },
        danger: { DEFAULT: "#B42318", soft: "#FDE8E6" },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', "Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      fontSize: {
        display: ["clamp(2.25rem, 6vw, 4.25rem)", { lineHeight: "1.02", letterSpacing: "-0.035em", fontWeight: "800" }],
        headline: ["clamp(1.75rem, 3.5vw, 2.5rem)", { lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "800" }],
        title: ["1.25rem", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "700" }],
        eyebrow: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.08em", fontWeight: "700" }],
      },
      borderRadius: { md: "6px", lg: "10px" },
      boxShadow: {
        card: "0 1px 2px rgb(22 19 15 / 0.06)",
        pop: "0 12px 32px -12px rgb(22 19 15 / 0.28)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "rise-in": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out",
        "slide-in-right": "slide-in-right 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        "rise-in": "rise-in 200ms ease-out",
      },
    },
  },
  plugins: [],
};
