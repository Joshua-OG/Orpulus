import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from './harness.mjs';

for (const difficulty of ['easy', 'medium', 'hard']) {
  test('Draw It Out private clue and TV reveal on ' + difficulty, () => {
    const room = makeRoom('draw-it-out', 2, {difficulty});
    const artist = room.view().drawer;
    const guesser = room.players.find(player => player.id !== artist).id;
    const choices = room.view(artist).choices;
    assert.equal(new Set(choices).size, 3);
    assert.equal(room.view().choices, null);
    assert.equal(room.view(guesser).choices, null);
    const word = choices[0];
    if (difficulty === 'hard') assert.ok(word.split(' ').length >= 4);
    room.as(artist, 'pick', { word });
    assert.equal(room.view().word, null);
    room.as(guesser, 'guess', { text: word });
    assert.equal(room.view().word, word);
    assert.ok(room.view().scores[guesser] > 0);
  });
}
