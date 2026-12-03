import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderConfigFile, renderTemplate } from './render-config.mjs';

describe('renderTemplate', () => {
  it('substitutes ${VAR} from the environment', () => {
    const { output, missing } = renderTemplate('{"validationApiBase": "${API_URL}"}', {
      API_URL: 'https://example.org/api',
    });
    expect(JSON.parse(output)).toEqual({ validationApiBase: 'https://example.org/api' });
    expect(missing).toEqual([]);
  });

  it('uses ${VAR:-default} when the variable is unset or empty', () => {
    const text = '{"a": "${A:-http://localhost:8000}", "b": "${B:-x}"}';
    expect(JSON.parse(renderTemplate(text, { B: '' }).output)).toEqual({
      a: 'http://localhost:8000',
      b: 'x',
    });
    expect(JSON.parse(renderTemplate(text, { A: 'set' }).output).a).toBe('set');
  });

  it('reports variables with no value and leaves them in place', () => {
    const { output, missing } = renderTemplate('"${A}" "${A}" "${B}"', {});
    expect(missing).toEqual(['A', 'B']);
    expect(output).toBe('"${A}" "${A}" "${B}"');
  });

  it('escapes values so they stay valid JSON string content', () => {
    const { output } = renderTemplate('{"v": "${V}"}', { V: 'a"b\\c' });
    expect(JSON.parse(output).v).toBe('a"b\\c');
  });

  it('leaves text without placeholders unchanged', () => {
    const text = '{"validationApiBase": "../../", "price": "$5"}';
    expect(renderTemplate(text, {}).output).toBe(text);
  });
});

describe('renderConfigFile', () => {
  let dir;
  let template;
  let output;
  const quiet = { log: () => {}, warn: () => {} };

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'wcmp2-config-'));
    template = join(dir, 'config.template.json');
    output = join(dir, 'config.json');
    writeFileSync(output, '{"validationApiBase": "https://original/"}');
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('does nothing when there is no template', () => {
    expect(renderConfigFile(template, output, {}, quiet)).toBe('no-template');
    expect(readFileSync(output, 'utf8')).toContain('https://original/');
  });

  it('writes the rendered template', () => {
    writeFileSync(template, '{"validationApiBase": "${API_URL}"}');
    expect(renderConfigFile(template, output, { API_URL: 'http://localhost:8000' }, quiet)).toBe(
      'written',
    );
    expect(JSON.parse(readFileSync(output, 'utf8'))).toEqual({
      validationApiBase: 'http://localhost:8000',
    });
  });

  it('keeps the existing config when a variable is missing', () => {
    writeFileSync(template, '{"validationApiBase": "${API_URL}"}');
    expect(renderConfigFile(template, output, {}, quiet)).toBe('missing-vars');
    expect(readFileSync(output, 'utf8')).toContain('https://original/');
  });

  it('keeps the existing config when the result is not valid JSON', () => {
    writeFileSync(template, '{"validationApiBase": ${API_URL}}');
    expect(renderConfigFile(template, output, { API_URL: 'x' }, quiet)).toBe('invalid-json');
    expect(readFileSync(output, 'utf8')).toContain('https://original/');
  });
});
