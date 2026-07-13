// Expo loads .env before evaluating this file.
const appJson = require('./app.json');

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...appJson.expo.extra,
      googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      // DEV_ADMIN_LOGIN_START — remove with src/auth/devAdminLogin.ts
      devSupabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      // DEV_ADMIN_LOGIN_END
    },
  },
};
