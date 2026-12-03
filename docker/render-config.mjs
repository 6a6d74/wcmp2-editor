// Render the editor's runtime config.json from a template at container start.
//
// If a template is mounted (default /app/config.template.json), every
// ${VAR} or ${VAR:-default} in it is replaced with the value from the
// container's environment and the result is written to dist/config.json.
// With no template, the config.json built into the image is left alone.
//
// This script never stops the editor from starting: if a variable is unset
// (and has no default), or the result is not valid JSON, it logs a warning
// and leaves the existing config.json unchanged.
//
// Use the placeholders inside JSON strings: substituted values are escaped
// as JSON string content, so quotes and backslashes in them are safe.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PLACEHOLDER = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g;

/**
 * Replace ${VAR} and ${VAR:-default} in text with values from env.
 * An empty value counts as unset for ${VAR:-default}, as in a shell.
 * Returns the rendered text and the names of variables with no value.
 */
export function renderTemplate(text, env) {
  const missing = [];
  const output = text.replace(PLACEHOLDER, (match, name, fallback) => {
    const value = env[name];
    if (value !== undefined && value !== '') return jsonEscape(value);
    if (fallback !== undefined) return jsonEscape(fallback);
    missing.push(name);
    return match;
  });
  return { output, missing: [...new Set(missing)] };
}

function jsonEscape(value) {
  return JSON.stringify(String(value)).slice(1, -1);
}

/**
 * Render templatePath into outputPath. Returns a short status string;
 * writes outputPath only when the template renders to valid JSON.
 */
export function renderConfigFile(templatePath, outputPath, env, log = console) {
  if (!existsSync(templatePath)) return 'no-template';

  const { output, missing } = renderTemplate(readFileSync(templatePath, 'utf8'), env);
  if (missing.length > 0) {
    log.warn(
      `[wcmp2-editor] ${templatePath}: no value for ${missing.join(', ')}; ` +
        `keeping the existing ${outputPath}`,
    );
    return 'missing-vars';
  }
  try {
    JSON.parse(output);
  } catch (err) {
    log.warn(
      `[wcmp2-editor] ${templatePath} does not render to valid JSON (${err.message}); ` +
        `keeping the existing ${outputPath}`,
    );
    return 'invalid-json';
  }
  writeFileSync(outputPath, output);
  log.log(`[wcmp2-editor] wrote ${outputPath} from ${templatePath}`);
  return 'written';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const appDir = fileURLToPath(new URL('..', import.meta.url));
  const templatePath = process.env.WCMP2_CONFIG_TEMPLATE || `${appDir}config.template.json`;
  const outputPath = `${appDir}dist/config.json`;
  try {
    renderConfigFile(templatePath, outputPath, process.env);
  } catch (err) {
    console.warn(`[wcmp2-editor] could not render config: ${err.message}`);
  }
}
