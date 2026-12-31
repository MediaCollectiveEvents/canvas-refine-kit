export function privateClientShell(template) {
  if (!/<div id="root"><\/div>/.test(template) || !/<\/head>/.test(template) || /name="robots"/.test(template)) {
    throw new Error("Unexpected private client template.");
  }
  return template.replace("</head>", '<meta data-rh="true" name="robots" content="noindex, nofollow, noarchive"/>\n</head>');
}

export function injectBody(shell, content) {
  if (!/<div id="root"><\/div>/.test(shell)) throw new Error("Expected an empty React root.");
  // The browser's normal createRoot call replaces this static snapshot. Keep
  // motion styles visible before JS executes instead of leaving a blank page.
  // Actual CSS (including layout, brand and responsive styles) stays the same.
  const visible = content.replace(/\bstyle="([^"]*)"/g, (match, style) => {
    if (!/(?:^|;)\s*opacity:\s*0(?:\.0+)?\s*(?:;|$)/i.test(style)) return match;
    return `style="${style.split(";").filter(decl => !/^\s*(?:opacity:\s*0(?:\.0+)?\s*|transform:\s*translate[^(]*\([^)]*\)\s*)$/i.test(decl)).join(";")}"`;
  });
  const note = '<noscript><p style="margin:0;padding:1rem;background:#101d24;color:white">JavaScript is needed for invitations, forms and interactive controls. <a style="text-decoration:underline;color:white" href="/events">Browse events</a> · <a style="text-decoration:underline;color:white" href="/community">Community</a> · <a style="text-decoration:underline;color:white" href="/partners">Partners</a> · <a style="text-decoration:underline;color:white" href="/insights">Insights</a> · <a style="text-decoration:underline;color:white" href="/faq">FAQs</a> · <a style="text-decoration:underline;color:white" href="mailto:chris@mediacollective.events">Contact us by email</a>.</p><style>[data-public-prerender]>div>header{position:static!important}[data-public-prerender] main.site-header-clearance{padding-top:0!important}[data-public-prerender] button{display:none!important}[data-public-prerender] #past-events[hidden]{display:block!important}[data-public-prerender] [aria-hidden="true"]{pointer-events:none}</style></noscript>';
  return shell.replace('<div id="root"></div>', () => `<div id="root"><div data-public-prerender="true">${note}${visible}</div></div>`);
}

