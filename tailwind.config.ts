import type { Config } from "tailwindcss";
import animate from 'tailwindcss-animate'

// Màu theme đọc từ biến CSS trong src/styles/themes.css — xem DESIGN.md.
// Giữ tên cũ (primary/surface/text) để các màn hình hiện có tự đổi theo theme.
const config: Config = {
  content: ["./index.html", "./src/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      // Trôi nhẹ cho minh họa ở trang đăng nhập (dùng kèm motion-safe:)
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
      },
      colors: {
        primary: {
          50: "var(--tint)",
          100: "var(--tint-strong)",
          500: "var(--ink)",
          600: "var(--ink)",
          700: "var(--ink-strong)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          on: "var(--on-accent)",
        },
        // Đọc từ biến CSS để đổi theo chế độ sáng/tối (themes.css)
        success: {
          50: "var(--success-50)",
          100: "var(--success-100)",
          500: "var(--success-500)",
          600: "var(--success-600)",
          700: "var(--success-700)",
        },
        danger: {
          50: "var(--danger-50)",
          100: "var(--danger-100)",
          200: "var(--danger-200)",
          300: "var(--danger-300)",
          500: "var(--danger-500)",
          600: "var(--danger-600)",
          700: "var(--danger-700)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          muted: "var(--surface-muted)",
          border: "var(--surface-border)",
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
      },
    },
  },
  plugins: [animate],
};

export default config;
