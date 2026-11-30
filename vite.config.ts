import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// De build wordt een enkel HTML-bestand dat je met dubbelklikken kunt openen.
export default defineConfig({ plugins: [viteSingleFile()] });
