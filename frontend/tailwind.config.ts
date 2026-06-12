import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: "#06130f",
          900: "#071a15",
          850: "#09231c",
          800: "#0c2d24"
        },
        gold: {
          500: "#d6b15c",
          400: "#e6ca7d"
        },
        signal: {
          cyan: "#47d7d1",
          lime: "#8bdc65",
          rose: "#ff6b7a",
          amber: "#ffbd59"
        }
      },
      boxShadow: {
        glow: "0 0 40px rgba(71, 215, 209, 0.18)",
        panel: "0 18px 60px rgba(0, 0, 0, 0.38)"
      },
      backgroundImage: {
        "pitch-grid":
          "linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)",
        "radial-noise":
          "radial-gradient(circle at 18% 12%, rgba(71,215,209,0.18), transparent 28%), radial-gradient(circle at 82% 0%, rgba(214,177,92,0.16), transparent 30%), linear-gradient(135deg, #06130f 0%, #0a181d 46%, #111013 100%)"
      }
    }
  },
  plugins: []
};

export default config;
