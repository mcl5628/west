import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  server: {
    host: true // lets you open the dev site on your phone over the same Wi-Fi
  },
  build: {
    rollupOptions: {
      // two pages: the website and the admin page (open it at /admin.html)
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin.html')
      }
    }
  }
})