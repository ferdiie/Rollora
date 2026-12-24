import type { ExpoConfig } from 'expo/config';

type ConfigFunction = (context: { config: ExpoConfig }) => ExpoConfig;

const appConfig: ConfigFunction = jest.requireActual('../../app.config.js');
const { expo: config }: { expo: ExpoConfig } = jest.requireActual('../../app.json');

afterEach(() => {
  delete process.env.ROLLORA_DEMO;
});

test('the iPhone app is app.json for iOS only', () => {
  expect(appConfig({ config })).toEqual({ ...config, platforms: ['ios'] });
});

test('the demo adds the web and its address, and changes nothing else', () => {
  process.env.ROLLORA_DEMO = '1';
  const { platforms, web, experiments, ...rest } = appConfig({ config });
  expect(platforms).toEqual(['ios', 'web']);
  expect(web?.output).toBe('single');
  expect(experiments).toEqual({ ...config.experiments, baseUrl: '/Rollora/app' });
  const { experiments: _experiments, ...original } = config;
  expect(rest).toEqual(original);
});
