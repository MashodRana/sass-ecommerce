'use client';

import { useI18n } from "@/lib/i18n/i18n-context";

export default function Home() {
  const { t, language, setLanguage } = useI18n();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-50 dark:bg-zinc-950">
      <header className="fixed top-0 w-full flex justify-end p-6 gap-4">
        <button 
          onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition-all font-medium"
        >
          {t('language')}: {language.toUpperCase()}
        </button>
      </header>

      <main className="text-center">
        <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white mb-8">
          {t('welcome')}
        </h1>
        <div className="flex gap-4 justify-center">
          <button className="px-6 py-3 border border-gray-300 rounded-full dark:border-zinc-700 dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-900 transition-all">
            {t('login')}
          </button>
          <button className="px-6 py-3 border border-gray-300 rounded-full dark:border-zinc-700 dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-900 transition-all">
            {t('register')}
          </button>
        </div>
      </main>
    </div>
  );
}
