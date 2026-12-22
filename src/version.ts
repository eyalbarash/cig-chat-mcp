/** Version shared by all MCP initialization profiles and the CLI. */
import { createRequire } from 'node:module';
export const VERSION: string = createRequire(import.meta.url)('../package.json').version;
