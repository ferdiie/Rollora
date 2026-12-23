const reactNative = require('@react-native/jest-preset/jest/resolver');
const reanimated = require('react-native-reanimated/jest/resolver');

// Jest accepts one resolver, but React Native and Reanimated each need their own.
module.exports = (request, options) =>
  reanimated(request, {
    ...options,
    defaultResolver: (path, inner) =>
      reactNative(path, { ...inner, defaultResolver: options.defaultResolver }),
  });
