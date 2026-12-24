/**
 * Adds the platforms to app.json. The demo website needs ROLLORA_DEMO=1, so it can't affect the
 * iPhone app. The list isn't in app.json, because Expo refuses to build for the web when a list
 * there leaves it out.
 */
module.exports = ({ config }) => {
  const app = { ...config, platforms: ['ios'] };
  if (process.env.ROLLORA_DEMO !== '1') return app;
  return {
    ...app,
    platforms: ['ios', 'web'],
    web: { output: 'single', favicon: './assets/images/icon.png' },
    // Where scripts/build-site.mjs puts the app on GitHub Pages.
    experiments: { ...config.experiments, baseUrl: '/Rollora/app' },
  };
};
