<script>
	import { BASE } from '#lib/base.js';
	import '../app.css';
	import { page } from '$app/state';
	import { goto, invalidateAll, onNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { room } from '#lib/client/room.svelte.js';
	import { installFx, reducedMotion } from '#lib/client/fx.js';

	let { children, data } = $props();

	onMount(installFx);

	// Smooth cross-fade between pages where the browser supports view transitions.
	onNavigate((navigation) => {
		if (!document.startViewTransition || reducedMotion()) return;
		// Same page with a new query (filters etc.) shouldn't animate.
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
	let menuOpen = $state(false);
	const tv = $derived(page.url.pathname.endsWith('/tv') || page.url.searchParams.has('fullscreen'));
	const inRoom = $derived(page.url.pathname.startsWith(BASE + '/r/'));
	const path = $derived(page.url.pathname.slice(BASE.length) || '/');
	const showTabs = $derived(!tv && !inRoom && !path.startsWith('/play/'));
	// Which nav entry the current page belongs to (for aria-current + the phone tab bar).
	const here = (href) => (href === '/' ? path === '/' || path.startsWith('/play/') : path === href || path.startsWith(href + '/'));
	const tabs = $derived([
		{ href: '/', icon: '🎲', label: 'Library' },
		{ href: '/join', icon: '📱', label: 'Join' },
		...(data.user
			? [
					{ href: '/create', icon: '✨', label: 'Create' },
					{ href: '/leaderboard', icon: '🏆', label: 'Ranks' },
					{ href: '/profile', icon: data.user.avatar, label: 'Me' }
				]
			: [{ href: '/login', icon: '👤', label: 'Sign in' }])
	]);
	// Close the phone menu whenever the page changes.
	$effect(() => {
		path;
		menuOpen = false;
	});

	async function logout() {
		await fetch(BASE + '/api/auth/logout', { method: 'POST' });
		room.reset();
		await invalidateAll();
		goto(BASE + '/');
	}
</script>

{#if !tv}
	<header class="top" class:room={inRoom}>
		<div class="container row between">
			<a href="{BASE}/" class="logo" aria-label="Home">
				<img src="{BASE}/favicon.svg" alt="" width="30" height="30" />
				<span><b>Orpulus</b><span class="dim"> Games</span></span>
			</a>
			<nav class="row links" class:open={menuOpen}>
				<a href="{BASE}/" aria-current={here('/') ? 'page' : undefined}>Library</a>
				<a href="{BASE}/join" aria-current={here('/join') ? 'page' : undefined}>Join</a>
				{#if data.user}
					<a href="{BASE}/create" aria-current={here('/create') ? 'page' : undefined}>Create</a>
					<a href="{BASE}/leaderboard" aria-current={here('/leaderboard') ? 'page' : undefined}>Leaderboard</a>
					{#if data.user.role === 'admin'}<a href="{BASE}/admin" aria-current={here('/admin') ? 'page' : undefined}>Admin</a>{/if}
					<a href="{BASE}/profile" class="me" aria-current={here('/profile') ? 'page' : undefined}>
						<span class="avatar" style="background:{data.user.color}33">{data.user.avatar}</span>
						<span>{data.user.displayName}</span>
						{#if data.user.pinUnlocked}<span title="Intimate games unlocked">🔓</span>{/if}
					</a>
					<button class="btn small ghost" onclick={logout}>Log out</button>
				{:else}
					<a href="{BASE}/login" class="btn small">Sign in</a>
				{/if}
			</nav>
			<button class="btn small ghost burger" aria-label="Menu" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>{menuOpen ? '✕' : '☰'}</button>
		</div>
	</header>
	{#if menuOpen}<button class="scrim" aria-label="Close menu" onclick={() => (menuOpen = false)}></button>{/if}
{/if}

<main class:tv class:in-room={inRoom} class:has-tabs={showTabs}>
	{@render children()}
</main>

{#if !tv && !inRoom}
	<footer class="container small dim center" class:has-tabs={showTabs}>
		Made for game night · Drink responsibly, play kindly, and always respect a pass. 💜
	</footer>
{/if}
{#if showTabs}
	<!-- Phones: thumb-reach tab bar for the main pages (game pages use the bottom for their own Play button). -->
	<nav class="tabbar" aria-label="Main">
		{#each tabs as t (t.href)}
			<a href={BASE + t.href} class:on={here(t.href)} aria-current={here(t.href) ? 'page' : undefined}>
				<span class="ti">{t.icon}</span><span class="tl">{t.label}</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 50;
		background: rgba(11, 10, 20, 0.9);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		border-bottom: 1px solid var(--border);
		padding: 0.55rem 0;
		padding-top: max(0.55rem, env(safe-area-inset-top));
		view-transition-name: site-header;
	}
	.logo { display: flex; align-items: center; gap: 0.55rem; color: var(--text); font-family: var(--display); font-size: 1.15rem; text-decoration: none; }
	.logo img { transition: transform 0.5s var(--spring); }
	@media (hover: hover) { .logo:hover img { transform: rotate(-12deg) scale(1.12); } }
	.links a:not(.btn) { position: relative; color: var(--muted); font-weight: 600; padding: 0.3rem 0.5rem; transition: color 0.2s; }
	.links a:not(.btn)::after { content: ''; position: absolute; left: 0.5rem; right: 0.5rem; bottom: 0; height: 2px; border-radius: 2px; background: var(--grad); transform: scaleX(0); transition: transform 0.3s var(--ease-out); }
	@media (hover: hover) { .links a:not(.btn):hover { color: var(--text); text-decoration: none; } .links a:not(.btn):hover::after { transform: scaleX(1); } }
	.links a[aria-current='page'] { color: var(--text); }
	.links a[aria-current='page']::after { transform: scaleX(1); }
	.scrim { position: fixed; inset: 0; z-index: 40; background: rgba(0, 0, 0, 0.45); border: 0; padding: 0; animation: fade-in 0.2s ease-out; cursor: default; }
	@keyframes fade-in { from { opacity: 0; } }
	.tabbar { display: none; }
	@media (max-width: 820px) {
		.tabbar {
			display: flex;
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			z-index: 45;
			justify-content: space-around;
			padding: 0.3rem 0.4rem max(0.35rem, env(safe-area-inset-bottom));
			background: rgba(15, 13, 26, 0.97);
			backdrop-filter: blur(16px);
			-webkit-backdrop-filter: blur(16px);
			border-top: 1px solid var(--border);
			view-transition-name: tabbar;
		}
		.tabbar a {
			flex: 1;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.05rem;
			padding: 0.3rem 0;
			min-height: 48px;
			border-radius: 14px;
			color: var(--dim);
			font-size: 0.7rem;
			font-weight: 650;
			text-decoration: none !important;
			transition: color 0.2s, background 0.2s;
		}
		.tabbar .ti { font-size: 1.35rem; line-height: 1.2; filter: grayscale(0.7); transition: transform 0.3s var(--spring), filter 0.2s; }
		.tabbar a.on { color: var(--text); background: rgba(167, 139, 250, 0.14); }
		.tabbar a.on .ti { filter: none; transform: translateY(-2px) scale(1.12); }
		.tabbar a:active .ti { transform: scale(0.88); }
		main.has-tabs { padding-bottom: calc(5rem + env(safe-area-inset-bottom)); }
		footer.has-tabs { padding-bottom: calc(5.5rem + env(safe-area-inset-bottom)); }
	}
	/* Landscape phones have no height to spare: no tab bar there. */
	@media (orientation: landscape) and (max-height: 500px) {
		.tabbar { display: none !important; }
	}
	.me { display: inline-flex; align-items: center; gap: 0.4rem; }
	.burger { display: none; }
	main { padding: 1.25rem 0 max(3rem, env(safe-area-inset-bottom)); min-height: calc(100vh - 140px); min-height: calc(100dvh - 140px); }
	main.tv { padding: 0; min-height: 100vh; min-height: 100dvh; }
	main.in-room { padding-top: 0.75rem; }
	footer { padding: 2rem 1rem 3rem; }
	@media (max-width: 820px) {
		.burger { display: inline-flex; }
		.links { display: none; position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; align-items: stretch; background: var(--bg-2); padding: 1rem; border-bottom: 1px solid var(--border); box-shadow: var(--shadow); }
		.links.open { display: flex; animation: menu-in 0.25s var(--ease-out); }
		.links a { padding: 0.6rem !important; }
	}
	@keyframes menu-in { from { opacity: 0; transform: translateY(-8px); } }
	/* Landscape phones: let the header scroll away so the game gets the full height. */
	@media (orientation: landscape) and (max-height: 500px) {
		.top { position: static; }
		.top.room { display: none; }
		main.in-room { padding-top: 0.4rem; }
	}
</style>
