import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

export default getRequestConfig(async () => {
  // Read language from cookie (set when user saves language in settings)
  const cookieStore = await cookies();
  const locale = cookieStore.get('preferred_language')?.value || 'en';

  // Supported languages — fallback to English if not found
  const supported = ['en', 'hi', 'te', 'es', 'fr'];
  const safeLocale = supported.includes(locale) ? locale : 'en';

  return {
    locale: safeLocale,
    messages: (await import(`./messages/${safeLocale}.json`)).default,
  };
});
