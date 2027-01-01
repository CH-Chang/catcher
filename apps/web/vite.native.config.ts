import { defineConfig, mergeConfig } from 'vite';
import web from './vite.config';

export default mergeConfig(web, defineConfig({ build: { rolldownOptions: { input: ['index.html', 'background.html'] } } }));
