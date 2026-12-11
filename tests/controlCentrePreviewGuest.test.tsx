import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import LinkedInProfileLink from '../src/components/shared/LinkedInProfileLink';

test('Owner report renders a missing LinkedIn value without crashing the preview', () => {
  assert.equal(renderToStaticMarkup(<LinkedInProfileLink />), 'Not supplied');
  assert.equal(renderToStaticMarkup(<LinkedInProfileLink value={null} compact />), '—');
  assert.match(renderToStaticMarkup(<LinkedInProfileLink value="linkedin.com/in/example" />),
    /href="https:\/\/linkedin\.com\/in\/example"/);
});
