// The seed script end to end against the emulator: rooms written, foreign screenings deleted,
// its own future screenings created and, on a second run, kept with their taken seats.
import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';

import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { seed } from '../../scripts/seed-firestore.mjs';

let app;
let db;

before(async () => {
    app = initializeApp({ projectId: 'demo-cinema-flex' }, 'seed-test');
    db = getFirestore(app);
    await db.recursiveDelete(db.collection('screenings'));
    await db.collection('screenings').doc('from-2022').set({ sala: 'SALA 1', horario: new Date('2022-10-04T21:30:00Z') });
});

after(async () => deleteApp(app));

it('loads rooms and screenings, and a second run keeps taken seats', async () => {
    const now = new Date('2099-01-01T12:00:00Z');
    const first = await seed(db, { now, days: 2 });
    assert.deepEqual(first, { rooms: 3, deleted: 1, created: 2 * 3 * 3 });
    assert.equal((await db.collection('salas').get()).size, 3);
    assert.equal((await db.collection('screenings').doc('from-2022').get()).exists, false);

    const taken = db.collection('screenings').doc('sala-1-20990101-1530');
    await taken.update({ asientosOcupados: ['A1'] });
    const second = await seed(db, { now, days: 2 });
    assert.deepEqual(second, { rooms: 3, deleted: 0, created: 0 });
    assert.deepEqual((await taken.get()).get('asientosOcupados'), ['A1']);
});
