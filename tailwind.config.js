const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
// Team colors are hex values set at runtime, so opacity needs color-mix;
// `border-[var(--team-primary)]/30` silently produces no CSS.
const teamColor = (name) => `color-mix(in srgb, var(--team-${name}) calc(<alpha-value> * 100%), transparent)`;

// Values live in src/index.css, one set per site. `white` is the text and
// hairline color: cream on flyers.fan, true white on scumbag.hockey.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        white: token('paper'),
        'ink-deep': token('ink-deep'),
        ink: token('ink'),
        'ink-panel': token('ink-panel'),
        'ink-raised': token('ink-raised'),
        hot: token('hot'),
        bad: token('bad'),
        red: { 400: token('red-400') },
        team: teamColor('primary'),
        'team-accent': teamColor('accent'),
      },
    },
  },
  plugins: [],
}
