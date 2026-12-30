import { error } from '@sveltejs/kit';
import { CATALOG_BY_ID } from '#lib/games/catalog.js';

export function load({ params }) {
	const game = CATALOG_BY_ID[params.id];
	if (!game || game.kind === 'tool') error(404, 'Game not found');
	return { game };
}
