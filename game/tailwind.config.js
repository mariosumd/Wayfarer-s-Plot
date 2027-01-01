module.exports = {
  content: {
    relative: true,
    files: ['../wayfarer_s_plot.html', './*.js'],
  },
  theme: {
    extend: {
      colors: {
        cream: '#FAF5EA',
        parchment: '#EFE5D1',
        sand: '#E4D5B9',
        sage: '#7F9A7F',
        'sage-dark': '#5F7A5F',
        'sage-light': '#E2ECE0',
        terracotta: '#C87A5B',
        'terra-dark': '#A65F43',
        honey: '#E8B85C',
        'honey-dark': '#C9983A',
        ink: '#3C352C',
        'ink-soft': '#6E6254',
        skysoft: '#82A8BE',
        soil: '#8B684C',
        'soil-wet': '#654933',
      },
      fontFamily: {
        display: ['Quicksand', 'Nunito', 'system-ui', 'sans-serif'],
        sans: ['Nunito', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        cozy: '0 6px 20px -6px rgba(60, 53, 44, 0.14)',
        'cozy-sm': '0 3px 10px -3px rgba(60, 53, 44, 0.12)',
        'btn-sage': '0 4px 0 #5F7A5F',
        'btn-terra': '0 4px 0 #A65F43',
        'btn-honey': '0 4px 0 #C9983A',
      },
    },
  },
};
