'use client';

import { useI18n } from "@/lib/i18n/i18n-context";

export default function Home() {
  const { t, language, setLanguage } = useI18n();

  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-zinc-950">
      <aside className="w-64 bg-white dark:bg-zinc-900 h-screen p-6 border-r dark:border-zinc-800">
        <h2 className="text-xl font-bold mb-8 text-indigo-600">Admin Panel</h2>
        <nav className="space-y-4 text-gray-600 dark:text-zinc-400">
          <div className="font-medium p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded cursor-pointer">{t('dashboard')}</div>
          <div className="font-medium p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded cursor-pointer">{t('products')}</div>
          <div className="font-medium p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded cursor-pointer">{t('orders')}</div>
          <div className="font-medium p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded cursor-pointer">{t('settings')}</div>
        </nav>
      </aside>

      <main className="flex-1 p-12">
        <header className="flex justify-between items-center mb-12">
          <h1 className="text-3xl font-bold dark:text-white uppercase tracking-wider">{t('dashboard')}</h1>
          <button 
            onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition-all font-medium"
          >
            {t('language')}: {language.toUpperCase()}
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl shadow-sm border dark:border-zinc-800">
             <h3 className="text-sm text-gray-500 uppercase font-bold">{t('products')}</h3>
             <p className="text-3xl font-extrabold mt-2 dark:text-white">124</p>
          </div>
          <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl shadow-sm border dark:border-zinc-800">
             <h3 className="text-sm text-gray-500 uppercase font-bold">{t('orders')}</h3>
             <p className="text-3xl font-extrabold mt-2 dark:text-white">56</p>
          </div>
          <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl shadow-sm border dark:border-zinc-800">
             <h3 className="text-sm text-gray-500 uppercase font-bold">Revenue</h3>
             <p className="text-3xl font-extrabold mt-2 dark:text-white">$12,450</p>
          </div>
        </div>
      </main>
    </div>
  );
}
