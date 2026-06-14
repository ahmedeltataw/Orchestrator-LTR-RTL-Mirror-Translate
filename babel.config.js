module.exports = {
  presets: [
    ['@babel/preset-env', {
      targets: { chrome: '59' },
    }],
  ],
  plugins: [
    '@babel/plugin-transform-optional-catch-binding',
  ],
};
