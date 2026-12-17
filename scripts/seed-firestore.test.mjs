import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ROOMS, seatIds } from '../src/data/rooms.js';
import { plannedScreenings, roomDocs, screeningChanges, TIMES } from './seed-firestore.mjs';

describe('seatIds', () => {
    it('numbers the three blocks left to right, and side blocks start further back', () => {
        const ids = seatIds(ROOMS['sala-2'].layout);
        // Row A has only the middle block (columns 4 to 13); the sides start at row G.
        assert.deepEqual(ids.slice(0, 10), ['A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11', 'A12', 'A13']);
        assert.ok(ids.includes('G1') && ids.includes('G16'));
        assert.ok(!ids.includes('A1') && !ids.includes('A16'));
    });

    it('has no repeated seats in any room', () => {
        for (const room of Object.values(ROOMS)) {
            const ids = seatIds(room.layout);
            assert.equal(new Set(ids).size, ids.length);
        }
    });
});

describe('roomDocs', () => {
    it('writes every room with its price and seats', () => {
        const docs = roomDocs();
        assert.deepEqual(docs.map((d) => d.id), ['sala-1', 'sala-2', 'sala-3']);
        assert.equal(docs[2].data.precio, 1000);
        assert.equal(docs[0].data.asientos.length, seatIds(ROOMS['sala-1'].layout).length);
    });
});

describe('plannedScreenings', () => {
    it('plans every room and time for each day, in Argentina time', () => {
        const now = new Date('2026-12-17T03:30:00Z'); // 00:30 in Argentina
        const planned = plannedScreenings(now, 2);
        assert.equal(planned.length, 2 * Object.keys(ROOMS).length * TIMES.length);
        const first = planned.find((s) => s.id === 'sala-1-20261217-1530');
        assert.equal(first.data.horario.toISOString(), '2026-12-17T18:30:00.000Z');
        assert.deepEqual(first.data.asientosOcupados, []);
        assert.equal(first.data.asientosDisponibles, seatIds(ROOMS['sala-1'].layout).length);
    });

    it('skips the times of today that already started', () => {
        const now = new Date('2026-12-17T22:00:00Z'); // 19:00 in Argentina
        const today = plannedScreenings(now, 1);
        assert.deepEqual([...new Set(today.map((s) => s.id.slice(-4)))], ['2130']);
    });
});

describe('screeningChanges', () => {
    const now = new Date('2026-12-17T12:00:00Z');
    const planned = plannedScreenings(now, 1);

    it('deletes old and foreign screenings, and keeps its own future ones', () => {
        const existing = [
            { id: 'abc123', horario: new Date('2022-10-04T21:30:00Z') },
            { id: 'sala-1-20261216-2130', horario: new Date('2026-12-17T00:30:00Z') },
            { id: 'sala-1-20261217-1530', horario: new Date('2026-12-17T18:30:00Z') },
        ];
        const { toDelete, toCreate } = screeningChanges(existing, planned, now);
        assert.deepEqual(toDelete, ['abc123', 'sala-1-20261216-2130']);
        assert.ok(!toCreate.some((s) => s.id === 'sala-1-20261217-1530'));
        assert.equal(toCreate.length, planned.length - 1);
    });
});
