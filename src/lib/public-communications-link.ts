// Remove the bearer link before analytics or the app is mounted.
let link = "";
if (typeof location !== "undefined" && /^\/communication-preferences\/?$/.test(location.pathname) &&
    /^#[a-f0-9]{64}$/.test(location.hash)) {
  link = location.hash.slice(1);
  history.replaceState(history.state, "", location.pathname);
}
export const initialCommunicationLink = link;
