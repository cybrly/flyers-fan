const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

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
      },
    },
  },
  plugins: [],
}
