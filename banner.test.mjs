import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draw, themes } from './banner.mjs';

const year = count => Array.from({ length: 369 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 11, 21 + i)).toISOString().slice(0, 10),
    contributionCount: count(i),
}));
const letterLines = svg => svg.match(/M[\d.]+ 0V172/g) ?? [];
const tails = svg => [...svg.matchAll(/M[\d.]+ 180V([\d.]+)/g)].map(m => Number(m[1]));

test('draws one line per day', () => {
    const svg = draw(year(i => i), themes.dark);
    assert.equal(letterLines(svg).length, 369);
    assert.equal(tails(svg).length, 368, 'the day with zero has no hanging line');
});

test('a year without contributions still shows the name', () => {
    const svg = draw(year(() => 0), themes.light);
    assert.equal(letterLines(svg).length, 369);
    assert.equal(tails(svg).length, 0);
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
});

test('the busiest day stays above the month names', () => {
    const longest = Math.max(...tails(draw(year(i => i === 5 ? 5000 : 1), themes.dark)));
    assert.ok(longest <= 276, `${longest}`);
});

test('month names stay inside the picture', () => {
    // 2 January 2025 plus 364 days ends on 1 January: that label would hang over the edge.
    const days = Array.from({ length: 365 }, (_, i) => ({
        date: new Date(Date.UTC(2025, 0, 2 + i)).toISOString().slice(0, 10),
        contributionCount: 1,
    }));
    const xs = [...draw(days, themes.dark).matchAll(/<text x="([\d.]+)"/g)].map(m => Number(m[1]));
    assert.equal(xs.length, 11);
    assert.ok(Math.max(...xs) <= 815);
});
