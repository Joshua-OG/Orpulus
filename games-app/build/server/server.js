import { create_server } from './index.js';
const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	app_dir: "_app",
	app_path: "games/_app",
	assets: new Set(["favicon.svg","manifest.webmanifest","robots.txt"]),
	mime_types: {".svg":"image/svg+xml",".webmanifest":"application/manifest+json",".txt":"text/plain"},
	client: {start:"_app/immutable/entry/start.1cTPF8iP.js",app:"_app/immutable/entry/app.Dho65XJ4.js",imports:["_app/immutable/entry/start.1cTPF8iP.js","_app/immutable/entry/payload.CUtS0xj-.js","_app/immutable/chunks/nldAWQd6.js","_app/immutable/chunks/C_8cRDR6.js","_app/immutable/chunks/Ct8cFlsM.js","_app/immutable/chunks/Bs79sRa-.js","_app/immutable/chunks/Mp6dz8uC.js","_app/immutable/entry/app.Dho65XJ4.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
	
	nodes: [
		__memo(() => import('./nodes/0.js')),
		__memo(() => import('./nodes/1.js')),
		__memo(() => import('./nodes/2.js')),
		__memo(() => import('./nodes/3.js')),
		__memo(() => import('./nodes/4.js')),
		__memo(() => import('./nodes/5.js')),
		__memo(() => import('./nodes/6.js')),
		__memo(() => import('./nodes/7.js')),
		__memo(() => import('./nodes/8.js')),
		__memo(() => import('./nodes/9.js')),
		__memo(() => import('./nodes/10.js')),
		__memo(() => import('./nodes/11.js')),
		__memo(() => import('./nodes/12.js')),
		__memo(() => import('./nodes/13.js')),
		__memo(() => import('./nodes/14.js')),
		__memo(() => import('./nodes/15.js')),
		__memo(() => import('./nodes/16.js')),
		__memo(() => import('./nodes/17.js')),
		__memo(() => import('./nodes/18.js'))
	],
	remotes: {
		
	},
	routes: [
		{
			id: "/",
			pattern: /^\/$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 2 },
			endpoint: null
		},
		{
			id: "/admin",
			pattern: /^\/admin\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 3 },
			endpoint: null
		},
		{
			id: "/api/admin/questions",
			pattern: /^\/api\/admin\/questions\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/admin/questions/_server.js'))
		},
		{
			id: "/api/admin/settings",
			pattern: /^\/api\/admin\/settings\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/admin/settings/_server.js'))
		},
		{
			id: "/api/admin/users",
			pattern: /^\/api\/admin\/users\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/admin/users/_server.js'))
		},
		{
			id: "/api/ai/chat",
			pattern: /^\/api\/ai\/chat\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ai/chat/_server.js'))
		},
		{
			id: "/api/ai/generate",
			pattern: /^\/api\/ai\/generate\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ai/generate/_server.js'))
		},
		{
			id: "/api/ai/status",
			pattern: /^\/api\/ai\/status\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ai/status/_server.js'))
		},
		{
			id: "/api/auth/login",
			pattern: /^\/api\/auth\/login\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/auth/login/_server.js'))
		},
		{
			id: "/api/auth/logout",
			pattern: /^\/api\/auth\/logout\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/auth/logout/_server.js'))
		},
		{
			id: "/api/auth/register",
			pattern: /^\/api\/auth\/register\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/auth/register/_server.js'))
		},
		{
			id: "/api/content",
			pattern: /^\/api\/content\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/content/_server.js'))
		},
		{
			id: "/api/content/[id]",
			pattern: /^\/api\/content\/([^/]+?)\/?$/,
			params: [{"name":"id","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/content/_id_/_server.js'))
		},
		{
			id: "/api/data/[key]",
			pattern: /^\/api\/data\/([^/]+?)\/?$/,
			params: [{"name":"key","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/data/_key_/_server.js'))
		},
		{
			id: "/api/guest",
			pattern: /^\/api\/guest\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/guest/_server.js'))
		},
		{
			id: "/api/pin",
			pattern: /^\/api\/pin\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/pin/_server.js'))
		},
		{
			id: "/api/profile",
			pattern: /^\/api\/profile\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/profile/_server.js'))
		},
		{
			id: "/api/rooms",
			pattern: /^\/api\/rooms\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/rooms/_server.js'))
		},
		{
			id: "/api/rooms/[code]",
			pattern: /^\/api\/rooms\/([^/]+?)\/?$/,
			params: [{"name":"code","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/rooms/_code_/_server.js'))
		},
		{
			id: "/api/stats",
			pattern: /^\/api\/stats\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/stats/_server.js'))
		},
		{
			id: "/api/users",
			pattern: /^\/api\/users\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/users/_server.js'))
		},
		{
			id: "/create",
			pattern: /^\/create\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 4 },
			endpoint: null
		},
		{
			id: "/create/ai",
			pattern: /^\/create\/ai\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 5 },
			endpoint: null
		},
		{
			id: "/create/deck",
			pattern: /^\/create\/deck\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 6 },
			endpoint: null
		},
		{
			id: "/create/quiz",
			pattern: /^\/create\/quiz\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 7 },
			endpoint: null
		},
		{
			id: "/create/rules",
			pattern: /^\/create\/rules\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 8 },
			endpoint: null
		},
		{
			id: "/create/story",
			pattern: /^\/create\/story\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 9 },
			endpoint: null
		},
		{
			id: "/join",
			pattern: /^\/join\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 10 },
			endpoint: null
		},
		{
			id: "/leaderboard",
			pattern: /^\/leaderboard\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 11 },
			endpoint: null
		},
		{
			id: "/login",
			pattern: /^\/login\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 12 },
			endpoint: null
		},
		{
			id: "/mcp",
			pattern: /^\/mcp\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/mcp/_server.js'))
		},
		{
			id: "/play/[id]",
			pattern: /^\/play\/([^/]+?)\/?$/,
			params: [{"name":"id","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 13 },
			endpoint: null
		},
		{
			id: "/profile",
			pattern: /^\/profile\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 14 },
			endpoint: null
		},
		{
			id: "/register",
			pattern: /^\/register\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 17 },
			endpoint: null
		},
		{
			id: "/r/[code]",
			pattern: /^\/r\/([^/]+?)\/?$/,
			params: [{"name":"code","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 15 },
			endpoint: null
		},
		{
			id: "/r/[code]/tv",
			pattern: /^\/r\/([^/]+?)\/tv\/?$/,
			params: [{"name":"code","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 16 },
			endpoint: null
		},
		{
			id: "/tv",
			pattern: /^\/tv\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 18 },
			endpoint: null
		}
	],
	prerendered_routes: new Set([]),
	matchers: async () => {
		return {};
	},
	server_assets: {}
}
})();
export const server = create_server(manifest);