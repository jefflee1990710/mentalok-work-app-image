/** @module workimage/build — ship notices for the modules actually included in the bundle. */
import {defineConfig} from 'vite';
export default defineConfig({build:{license:{fileName:'THIRD-PARTY-LICENSES.txt'}}});
