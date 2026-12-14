import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const source = await readFile(new URL('../../src/components/shared/LinkedInProfileLink.tsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React },
});
const componentModule = `import React from ${JSON.stringify(import.meta.resolve('react'))};\n${outputText}`;
const { default: LinkedInProfileLink } = await import(`data:text/javascript;base64,${Buffer.from(componentModule).toString('base64')}`);

const render = props => renderToStaticMarkup(createElement(LinkedInProfileLink, props));

test('missing and non-string profile values render the normal placeholders', () => {
  assert.equal(render({}), 'Not supplied');
  for (const value of [undefined, null, '', ' \t\n ', 42, false, {}, [], Symbol('profile')]) {
    assert.equal(render({ value }), 'Not supplied');
    assert.equal(render({ value, compact: true }), '—');
  }
});

test('invalid profile URLs remain plain text or a compact placeholder', () => {
  for (const value of [
    'not a URL',
    'https://linkedin.com.example.org/in/example',
    'https://linkedin.com/company/example',
    'https://user@linkedin.com/in/example',
    'https://linkedin.com:444/in/example',
    'javascript:alert(1)',
  ]) {
    assert.equal(render({ value }), value);
    assert.equal(render({ value, compact: true }), '—');
  }
});

test('valid LinkedIn profiles retain secure links in both display modes', () => {
  const value = '  http://uk.linkedin.com/in/example/  ';
  for (const compact of [false, true]) {
    const html = render({ value, compact });
    assert.match(html, /href="https:\/\/uk\.linkedin\.com\/in\/example\/"/);
    assert.match(html, /target="_blank" rel="noopener noreferrer"/);
    assert.match(html, /aria-label="http:\/\/uk\.linkedin\.com\/in\/example\/ \(opens in a new tab\)"/);
  }
  assert.match(render({ value: 'linkedin.com/in/example' }), /href="https:\/\/linkedin\.com\/in\/example"/);
});
