module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Reanimated / worklets plugin is applied by babel-preset-expo on SDK 54+.
  };
};
