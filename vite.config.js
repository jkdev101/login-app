import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import https from 'https'

function nseProxyPlugin() {
  return {
    name: 'nse-proxy',
    configureServer(server) {
      server.middlewares.use('/api/fii-dii', (req, res) => {
        const options = {
          hostname: 'www.nseindia.com',
          path: '/',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          }
        };

        https.get(options, (nseRes) => {
          const cookies = nseRes.headers['set-cookie'] ? nseRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ') : '';
          
          const apiOptions = {
            hostname: 'www.nseindia.com',
            path: '/api/fiidiiTradeReact',
            headers: {
              ...options.headers,
              'Cookie': cookies,
              'Referer': 'https://www.nseindia.com/reports/fii-dii',
            }
          };

          https.get(apiOptions, (apiRes) => {
            let data = '';
            apiRes.on('data', d => data += d);
            apiRes.on('end', () => {
              res.setHeader('Content-Type', 'application/json');
              res.end(data);
            });
          }).on('error', (e) => {
             res.statusCode = 500;
             res.end(JSON.stringify({ error: e.message }));
          });
        }).on('error', (e) => {
             res.statusCode = 500;
             res.end(JSON.stringify({ error: e.message }));
        });
      })
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), nseProxyPlugin()],
  server: {
    proxy: {
      '/api/ollama': {
        target: 'http://localhost:11434',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ollama/, ''),
      },
      '/nse': {
        target: 'https://archives.nseindia.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nse/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        }
      }
    }
  }
})
