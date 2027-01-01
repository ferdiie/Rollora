import type { ExpoConfig } from 'expo/config';

type ConfigFunction = (context: { config: ExpoConfig }) => ExpoConfig;

const appConfig: ConfigFunction = jest.requireActual('../../app.config.js');
const { expo: config }: { expo: ExpoConfig } = jest.requireActual('../../app.json');

afterEach(() => {
  delete process.env.ROLLORA_DEMO;
  delete process.env.ROLLORA_SITE_PATH;
});

test('the app is app.json for iPhone and Android', () => {
  expect(appConfig({ config })).toEqual({ ...config, platforms: ['ios', 'android'] });
});

test('the demo adds the web and its address, and changes nothing else', () => {
  process.env.ROLLORA_DEMO = '1';
  const { platforms, web, experiments, ...rest } = appConfig({ config });
  expect(platforms).toEqual(['ios', 'android', 'web']);
  expect(web?.output).toBe('single');
  expect(experiments).toEqual({ ...config.experiments, baseUrl: '/app' });
  const { experiments: _experiments, ...original } = config;
  expect(rest).toEqual(original);
});

test('the demo also works inside the folder that GitHub Pages uses', () => {
  process.env.ROLLORA_DEMO = '1';
  process.env.ROLLORA_SITE_PATH = '/Rollora';
  expect(appConfig({ config }).experiments?.baseUrl).toBe('/Rollora/app');
});

describe('Android', () => {
  const options = (name: string) => config.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === name)?.[1];

  test('keeps the name that installed apps are updated by', () => {
    expect(config.android?.package).toBe('com.ferdiie.rollora');
  });

  test('asks for photos and nothing else', () => {
    expect(options('expo-media-library')).toMatchObject({ granularPermissions: ['photo'] });
    expect(config.android?.blockedPermissions?.toSorted()).toEqual([
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]);
  });

  test('the public version is an APK that needs no computer, and can replace the last one', () => {
    const { production } = jest.requireActual('../../eas.json').build;
    expect(production).toEqual({ distribution: 'internal', autoIncrement: true, android: { buildType: 'apk' } });
  });

  test('never copies choices to Google Drive', () => {
    expect(config.android?.allowBackup).toBe(false);
  });

  test('needs Android 11, the first with a system trash, and includes only code for phones', () => {
    expect(options('expo-build-properties')).toEqual({ android: { minSdkVersion: 30, buildArchs: ['armeabi-v7a', 'arm64-v8a'] } });
  });
});
