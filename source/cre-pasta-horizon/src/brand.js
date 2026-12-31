// The name of the series lives here and nowhere else. Change these lines to rename the game everywhere.
export const SERIES = 'Cre-Pasta Horizon';
export const SLUG = 'cre-pasta-horizon';
/** Where this game lives on the web. Invitations from a copy without an address of its own, such as a file on a disk, lead there. */
export const HOME = 'https://btogs100.github.io/horizon-browser/cre-pasta-horizon/play/';
/**
 * Options for PeerJS, which connects the players of a convoy: https://peerjs.com/docs/#peer-options. Empty: its free public server.
 * With a server of your own: { host: 'play.example.com', port: 443, path: '/', secure: true }. A TURN server for networks that do not allow
 * direct connections goes into { config: { iceServers: [...] } }.
 */
export const PEERJS = {};
