import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vitepress'

const endpointTag =
  /<div class="endpoint"><span class="method (\w+)">(\w+)<\/span><span class="path">([^<]+)<\/span><\/div>/g

function pageMarkdown(file: string): string {
  return readFileSync(file, 'utf8').replace(endpointTag, '`$2 $3`').trim() + '\n'
}

export default defineConfig({
  title: 'Dwesk PABX API',
  description: 'Outbound calling, queue upload, content management and webhooks for the Dwesk PABX platform.',
  base: '/dxesk-pabx-api-docs/',
  cleanUrls: true,
  srcExclude: ['README.md'],
  lastUpdated: true,

  transformPageData(pageData, { siteConfig }) {
    if (pageData.frontmatter.layout === 'home') return
    pageData.markdown = pageMarkdown(resolve(siteConfig.srcDir, pageData.relativePath))
  },

  head: [
    [
      'script',
      {},
      "try{localStorage.getItem('vitepress-theme-appearance')||localStorage.setItem('vitepress-theme-appearance','light')}catch(e){}",
    ],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
      },
    ],
    ['link', { rel: 'icon', href: '/dxesk-pabx-api-docs/favicon.ico' }],
  ],

  themeConfig: {
    logo: { src: '/logo_side.png', alt: 'Dwesk' },
    siteTitle: 'API Documentation',

    nav: [
      { text: 'Guides', link: '/guide/' },
      { text: 'API Reference', link: '/api/outbound-call' },
      { text: 'Webhooks', link: '/webhooks/' },
      { text: 'Reference', link: '/reference/errors' },
    ],

    sidebar: [
      {
        text: 'Getting Started',
        items: [
          { text: 'Overview', link: '/guide/' },
          { text: 'Quickstart', link: '/guide/quickstart' },
          { text: 'Authentication', link: '/guide/authentication' },
          { text: 'Base URL', link: '/guide/environments' },
          { text: 'TypeScript Setup', link: '/guide/typescript' },
          { text: 'Building Your Dashboard', link: '/guide/build-your-dashboard' },
          { text: 'Answer Calls in Your App', link: '/guide/answer-calls-in-your-app' },
          { text: 'How Calls Reach Your App', link: '/guide/how-calls-reach-your-app' },
        ],
      },
      {
        text: 'API Reference',
        items: [
          { text: 'Outbound Calls', link: '/api/outbound-call' },
          { text: 'Queue Number Upload', link: '/api/queue-upload' },
          { text: 'Content Upload', link: '/api/content-upload' },
          { text: 'Direct Agent Mapping', link: '/api/direct-mapping' },
          { text: 'Recording Export', link: '/api/recordings' },
          { text: 'Customer Calls', link: '/api/customer-calls' },
          { text: 'Call Records', link: '/api/call-records' },
          { text: 'Call Record Counts', link: '/api/call-record-counts' },
          { text: 'IVR Call Summary', link: '/api/ivr-call-summary' },
          { text: 'IVR Call Recording', link: '/api/ivr-recordings' },
          { text: 'IVR Reports', link: '/api/ivr-reports' },
          { text: 'Phone Login', link: '/api/phone-login' },
        ],
      },
      {
        text: 'Webhooks',
        items: [
          { text: 'Overview', link: '/webhooks/' },
          { text: 'Incoming Call', link: '/webhooks/incoming-call' },
          { text: 'Pre-Connect', link: '/webhooks/pre-connect' },
          { text: 'Queue Call End', link: '/webhooks/queue-call-end' },
          { text: 'Outbound Call End', link: '/webhooks/outbound-call-end' },
          { text: 'Connect Agent Call End', link: '/webhooks/connect-agent-call-end' },
          { text: 'Call Records Feed', link: '/webhooks/call-records-feed' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'Error Codes', link: '/reference/errors' },
          { text: 'Cause Codes', link: '/reference/cause-codes' },
          { text: 'Audio Requirements', link: '/reference/audio' },
          { text: 'Dashboard Metrics', link: '/reference/dashboard-metrics' },
          { text: 'Types', link: '/reference/types' },
        ],
      },
    ],

    outline: { level: [2, 3], label: 'On this page' },
    docFooter: { prev: true, next: true },
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/dxesk/dxesk-pabx-api-docs' }],
    footer: {
      message: 'Dwesk PABX API Documentation',
      copyright: 'Axon Group International (Pvt) Ltd',
    },
  },
})
