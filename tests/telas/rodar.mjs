// Empacota cada teste com esbuild (trocando o React Native pelo react-native-web) e roda no Node
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readdirSync, mkdirSync } from 'node:fs';

const testes = readdirSync('.').filter((f) => f.endsWith('.test.jsx'));
mkdirSync('build', { recursive: true });
let falhou = false;
for (const arquivo of testes) {
  const saida = `build/${arquivo.replace('.jsx', '.mjs')}`;
  await build({
    entryPoints: [arquivo], outfile: saida, bundle: true, platform: 'node', format: 'esm',
    loader: { '.js': 'jsx' }, jsx: 'automatic', logLevel: 'warning',
    alias: {
      'react-native': './mocks/react-native.js',
      'react-native-safe-area-context': './mocks/safe-area.js',
      '@react-native-async-storage/async-storage': './mocks/async-storage.js',
      '@react-navigation/bottom-tabs': './mocks/bottom-tabs.js',
      '@expo/vector-icons': './mocks/vector-icons.js',
    },
    external: ['react', 'react-dom', 'react-native-web', '@testing-library/react', 'global-jsdom'],
  });
  console.log(`\n▶ ${arquivo}`);
  try {
    execFileSync(process.execPath, ['--no-warnings', saida], { stdio: 'inherit' });
  } catch {
    falhou = true;
  }
}
process.exit(falhou ? 1 : 0);
