'use client';

import { useI18n } from '@/lib/i18n/i18n-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  const { t, language, setLanguage } = useI18n();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Badge variant="secondary">Shadcn Enabled</Badge>
        <Button variant="outline" onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}>
          {t('language')}: {language.toUpperCase()}
        </Button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-6 px-6 pb-10 pt-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-4xl">{t('welcome')}</CardTitle>
            <CardDescription>Storefront primitives now use shadcn/ui foundations.</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button>{t('login')}</Button>
            <Button variant="outline">{t('register')}</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
            <CardDescription>Use these primitives for products, cart, and checkout pages.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
              <li>Product cards</li>
              <li>Filter chips</li>
              <li>Cart drawer</li>
              <li>Checkout form</li>
            </ul>
          </CardContent>
        </Card>
        <div className="md:col-span-3">
          <div className="h-px bg-border" />
        </div>
      </main>
    </div>
  );
}
