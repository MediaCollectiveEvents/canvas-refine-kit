import assert from 'node:assert/strict';
import test from 'node:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {OwnerWorkspaceProvider, OwnerWorkspaceNav} from '../src/components/shared/OwnerWorkspace';

test('Owner navigation hides Control Centre by default', () => {
  const html=renderToStaticMarkup(<OwnerWorkspaceProvider><OwnerWorkspaceNav/></OwnerWorkspaceProvider>);
  assert.doesNotMatch(html,/Control Centre/);
  assert.match(html,/Reports &amp; backups/);
});

test('Authorised preview adds a Control Centre entry to the existing owner menu', () => {
  const html=renderToStaticMarkup(<OwnerWorkspaceProvider controlCentre><OwnerWorkspaceNav/></OwnerWorkspaceProvider>);
  assert.match(html,/<button[^>]+><span>Control Centre<\/span>/);
  assert.match(html,/Reports &amp; backups/);
});
