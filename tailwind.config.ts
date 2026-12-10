import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Tokens semánticos: se definen como variables CSS en globals.css
        base: 'rgb(var(--c-base) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-raised': 'rgb(var(--c-surface-raised) / <alpha-value>)',
        section: 'rgb(var(--c-section) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        mute: 'rgb(var(--c-mute) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        edge: 'rgb(var(--c-edge) / <alpha-value>)',
        brand: 'rgb(var(--c-brand) / <alpha-value>)',
        'brand-deep': 'rgb(var(--c-brand-deep) / <alpha-value>)',
        onbrand: 'rgb(var(--c-onbrand) / <alpha-value>)',
        brandbg: 'rgb(var(--c-brand-bg) / <alpha-value>)',
        alert: 'rgb(var(--c-alert) / <alpha-value>)',
        alertbg: 'rgb(var(--c-alert-bg) / <alpha-value>)',
        alertline: 'rgb(var(--c-alert-line) / <alpha-value>)',
        bad: 'rgb(var(--c-bad) / <alpha-value>)',
        badbg: 'rgb(var(--c-bad-bg) / <alpha-value>)',
        ok: 'rgb(var(--c-ok) / <alpha-value>)',
        okbg: 'rgb(var(--c-ok-bg) / <alpha-value>)',
        focus: 'rgb(var(--c-focus) / <alpha-value>)',
      },
      borderRadius: {
        card: '16px',
        control: '12px',
      },
      boxShadow: {
        subtle: '0 1px 2px rgb(15 23 42 / 0.05)',
        card: '0 10px 30px rgb(15 23 42 / 0.08)',
        lift: '0 18px 45px rgb(15 23 42 / 0.12)',
      },
      maxWidth: {
        content: '76rem',
      },
    },
  },
  plugins: [],
};

export default config;
