import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// A relative base makes the built site work at any path — the domain root
// on Netlify as well as a sub-path such as GitHub Pages' /wlove/.
export default defineConfig({
  base: './',
  plugins: [react()],
})
