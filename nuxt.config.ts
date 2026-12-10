import tailwindcss from '@tailwindcss/vite'
import { RETIRED_POSTS } from './data/retired-posts'

const themeInit = `(function(){try{var t=localStorage.getItem('altisly-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var r=(t==='light'||t==='dark')?t:(d?'dark':'light');document.documentElement.setAttribute('data-theme',r);}catch(e){}})();`

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: true },

  ssr: true,

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  runtimeConfig: {
    public: {
      treasuryUrl: 'https://treasury.altisly.com',
      adsenseArticleSlot: process.env.ADSENSE_ARTICLE_SLOT || '',
    },
  },

  routeRules: {
    '/write': { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
    '/api/write/**': { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
    '/**': {
      headers: {
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Content-Security-Policy-Report-Only': "require-trusted-types-for 'script'",
      },
    },
    // The page is gone; anything still pointing here lands on the product site.
    '/isura': { redirect: { to: 'https://isura.altisly.com', statusCode: 301 } },
    '/expertise/**': { redirect: '/about' },
    '/developers/**': { redirect: '/' },
    '/get-started': { redirect: '/contact' },
    '/status': { redirect: '/' },
    '/company/security': { redirect: '/about' },
    '/products/**': { redirect: '/' },
    '/industries/**': { redirect: '/about' },
    '/diagnose/run': { redirect: '/diagnose' },
    '/solutions/**': { redirect: '/about' },
    ...Object.fromEntries(
      Object.entries(RETIRED_POSTS).map(([slug, to]) => [`/blog/${slug}`, { redirect: { to, statusCode: 301 } }]),
    ),
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en', 'data-theme': 'light' },
      title: 'Altisly · We build the systems businesses run on',
      meta: [
        { charset: 'UTF-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        { name: 'theme-color', content: '#11231C' },
        // Keeps AdSense site verification without loading the ad script on every page.
        { name: 'google-adsense-account', content: 'ca-pub-4228173539269709' },
        {
          name: 'description',
          content:
            'Altisly builds AI-enabled workflows serious teams scale on: treasury, payments, identity, and health infrastructure.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'icon', type: 'image/png', href: '/android-chrome-192x192.png', sizes: '192x192' },
        { rel: 'icon', type: 'image/png', href: '/favicon-32x32.png', sizes: '32x32' },
        { rel: 'icon', type: 'image/png', href: '/favicon-16x16.png', sizes: '16x16' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'preload',
          as: 'style',
          href: 'https://fonts.googleapis.com/css2?family=Onest:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Onest:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap',
          media: 'print',
          onload: "this.onload=null;this.media='all'",
        },
      ],
      script: [
        { innerHTML: themeInit, tagPosition: 'head' },
      ],
    },
  },
})
