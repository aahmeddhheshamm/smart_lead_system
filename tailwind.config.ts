const colors = {
  white: "rgba(var(--white))",
  black: "rgba(var(--black))",
  primary: {
    700: "rgba(var(--primary-700))",
    600: "rgba(var(--primary-600))",
    500: "rgba(var(--primary-500))",
    400: "rgba(var(--primary-400))",
    300: "rgba(var(--primary-300))",
    200: "rgba(var(--primary-200))",
    100: "rgba(var(--primary-100))",
    50: "rgba(var(--primary-50))",
    20: "rgba(var(--primary-20))",
  },
  neural: {
    500: "rgba(var(--neural-500))",
    400: "rgba(var(--neural-400))",
    300: "rgba(var(--neural-300))",
    200: "rgba(var(--neural-200))",
    100: "rgba(var(--neural-100))",
  },
  gray: {
    100: "rgba(var(--gray-100))",
    300: "rgba(var(--gray-300))",
    200: "rgba(var(--gray-200))",
    500: "rgba(var(--gray-500))",
    700: "rgba(var(--gray-700))",
    800: "rgba(var(--gray-800))",
  },
  heading: "rgba(var(--heading))",
  line: "rgba(var(--line))",
  tableHeader: "rgba(var(--table-header))",
  dashboardBg: "rgba(var(--dashboardBg))",
  // semantic tokens (frontend spec §3)
  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  errors: {
    100: '#DC2626',
    200: '#B91C1C',
    300: '#DC2626',
    400: '#EF4444',
  },
}
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,vue}'],
    theme: {
    extend: {
      colors,
      borderRadius: {
        DEFAULT: '8px',
        lg: '10px',
        xl: '12px',
      },
      container: {
        center: true,
        padding: {
          "2xl": "7.436rem",
        },
      },
    }
  },
  plugins: []
}
