import * as server from '../entries/pages/_layout.server.js';

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export { server };
export const server_id = "src/routes/+layout.server.js";
export const imports = ["_app/immutable/nodes/0.CsHS9ec6.js","_app/immutable/chunks/Bs79sRa-.js","_app/immutable/chunks/BowgRskT.js","_app/immutable/chunks/F66QWK7H.js","_app/immutable/chunks/Mp6dz8uC.js","_app/immutable/entry/payload.CUtS0xj-.js","_app/immutable/chunks/Ct8cFlsM.js","_app/immutable/chunks/BFL7CGTa.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/dEVxdhrk.js"];
export const stylesheets = ["_app/immutable/assets/0.BTZDmATB.css"];
export const fonts = [];
