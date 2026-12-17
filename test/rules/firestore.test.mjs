// The Firestore rules against the emulator. Run with `npm run test:rules`, which starts the
// emulator, runs these tests and stops it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';

import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
    Timestamp, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, increment, orderBy, query,
    serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';

import { roomDocs } from '../../scripts/seed-firestore.mjs';

const FUTURE = 'sala-1-20991231-2130';
const PAST = 'sala-1-20200101-2130';
const ROOM = roomDocs().find((r) => r.id === 'sala-1').data;

let env;

before(async () => {
    env = await initializeTestEnvironment({
        projectId: 'demo-cinema-flex',
        firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    });
});

after(async () => env?.cleanup());

beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        for (const { id, data } of roomDocs()) await setDoc(doc(db, 'salas', id), data);
        const screening = (when) => ({
            salaId: 'sala-1', sala: 'SALA 1', tipo: '2D', lenguaje: 'Castellano',
            horario: Timestamp.fromDate(when), asientosOcupados: ['A1'],
            asientosDisponibles: ROOM.asientos.length - 1, ultimoPedido: '',
        });
        await setDoc(doc(db, 'screenings', FUTURE), screening(new Date('2099-12-31T21:30:00Z')));
        await setDoc(doc(db, 'screenings', PAST), screening(new Date('2020-01-01T21:30:00Z')));
        await setDoc(doc(db, 'orders', 'someone-elses'), { userId: 'bob', cantidad: 1 });
    });
});

const asUser = (uid = 'alice') => env.authenticatedContext(uid).firestore();

// withSecurityRulesDisabled does not return its callback's value, so it is read into a variable.
async function readAsAdmin(collectionName, id) {
    let data;
    await env.withSecurityRulesDisabled(async (ctx) => {
        data = (await getDoc(doc(ctx.firestore(), collectionName, id))).data();
    });
    return data;
}
const anonymous = () => env.unauthenticatedContext().firestore();

/** The order and screening update of a purchase, with `change` applied to the order. */
async function purchase(db, { uid = 'alice', screeningId = FUTURE, seats = ['B1', 'B2'], change = {}, screeningUpdate } = {}) {
    const screening = await readAsAdmin('screenings', screeningId);
    const orderRef = doc(collection(db, 'orders'));
    const order = {
        userId: uid,
        funcion: {
            funcionId: screeningId, salaId: screening.salaId, sala: screening.sala, tipo: screening.tipo,
            lenguaje: screening.lenguaje, horario: screening.horario, seatsNumbers: seats,
        },
        movie: { movieId: 550, title: 'El club de la lucha', poster_path: '/a.jpg', backdrop_path: '/b.jpg' },
        cantidad: seats.length,
        precio: seats.length * ROOM.precio,
        paymentId: 'pay-1',
        codigoParaRetirar: 'AB12',
        fechaDeEmision: serverTimestamp(),
        ...change,
    };
    const batch = writeBatch(db);
    batch.set(orderRef, order);
    batch.update(doc(db, 'screenings', screeningId), screeningUpdate ?? {
        asientosOcupados: arrayUnion(...seats),
        asientosDisponibles: increment(-seats.length),
        ultimoPedido: orderRef.id,
    });
    return batch.commit();
}

describe('rooms and screenings', () => {
    it('anyone reads them, even without a session', async () => {
        await assertSucceeds(getDoc(doc(anonymous(), 'salas', 'sala-1')));
        await assertSucceeds(getDocs(collection(anonymous(), 'screenings')));
    });

    it('nobody writes a room', async () => {
        await assertFails(setDoc(doc(asUser(), 'salas', 'sala-1'), { ...ROOM, precio: 1 }));
    });

    it('nobody creates or deletes a screening', async () => {
        await assertFails(setDoc(doc(asUser(), 'screenings', 'new'), { salaId: 'sala-1' }));
        await assertFails(deleteDoc(doc(asUser(), 'screenings', FUTURE)));
    });
});

describe('a purchase', () => {
    it('succeeds with a valid order and its seats', async () => {
        await assertSucceeds(purchase(asUser()));
        const screening = await readAsAdmin('screenings', FUTURE);
        assert.deepEqual(screening.asientosOcupados, ['A1', 'B1', 'B2']);
    });

    it('takes up to 10 tickets', async () => {
        const seats = ROOM.asientos.filter((s) => s !== 'A1').slice(0, 10);
        await assertSucceeds(purchase(asUser(), { seats }));
    });

    it('fails without a session', async () => {
        await assertFails(purchase(anonymous(), { uid: 'alice' }));
    });

    it('fails with an edited price', async () => {
        await assertFails(purchase(asUser(), { change: { precio: 1 } }));
    });

    it('fails with 0, -1 or 11 tickets', async () => {
        await assertFails(purchase(asUser(), { change: { cantidad: 0 }, seats: [] }));
        await assertFails(purchase(asUser(), { change: { cantidad: -1, precio: -ROOM.precio } }));
        const eleven = ROOM.asientos.filter((s) => s !== 'A1').slice(0, 11);
        await assertFails(purchase(asUser(), { seats: eleven }));
    });

    it('fails when the quantity does not match the seats', async () => {
        await assertFails(purchase(asUser(), { change: { cantidad: 3, precio: 3 * ROOM.precio } }));
    });

    it('fails with a repeated, occupied or nonexistent seat', async () => {
        await assertFails(purchase(asUser(), { seats: ['B1', 'B1'] }));
        await assertFails(purchase(asUser(), { seats: ['A1'] }));
        await assertFails(purchase(asUser(), { seats: ['Z99'] }));
    });

    it('fails for a screening that already started', async () => {
        await assertFails(purchase(asUser(), { screeningId: PAST }));
    });

    it('fails for another visitor', async () => {
        await assertFails(purchase(asUser('alice'), { uid: 'bob' }));
    });

    it('fails with extra fields or a client-chosen date', async () => {
        await assertFails(purchase(asUser(), { change: { descuento: 100 } }));
        await assertFails(purchase(asUser(), { change: { fechaDeEmision: Timestamp.fromDate(new Date('2020-01-01')) } }));
    });

    it('fails when its copy of the screening differs', async () => {
        const db = asUser();
        const screening = await readAsAdmin('screenings', FUTURE);
        await assertFails(purchase(db, { change: { funcion: {
            funcionId: FUTURE, salaId: screening.salaId, sala: screening.sala, tipo: '3D',
            lenguaje: screening.lenguaje, horario: screening.horario, seatsNumbers: ['B1', 'B2'],
        } } }));
    });

    it('fails when the screening does not get the seats', async () => {
        await assertFails(purchase(asUser(), {
            screeningUpdate: { asientosOcupados: arrayUnion('B1'), asientosDisponibles: increment(-1), ultimoPedido: 'x' },
        }));
    });
});

describe('a screening update', () => {
    it('fails without its order', async () => {
        await assertFails(updateDoc(doc(asUser(), 'screenings', FUTURE), {
            asientosOcupados: arrayUnion('B1'), asientosDisponibles: increment(-1), ultimoPedido: 'none',
        }));
    });

    it('fails when it frees seats', async () => {
        await assertFails(updateDoc(doc(asUser(), 'screenings', FUTURE), { asientosOcupados: [], ultimoPedido: 'none' }));
    });

    it('fails when it changes other fields', async () => {
        await assertFails(updateDoc(doc(asUser(), 'screenings', FUTURE), { horario: Timestamp.now() }));
    });
});

describe('orders', () => {
    it('each visitor reads their own, newest first', async () => {
        await purchase(asUser('alice'));
        const mine = query(collection(asUser('alice'), 'orders'), where('userId', '==', 'alice'), orderBy('fechaDeEmision', 'desc'));
        const result = await assertSucceeds(getDocs(mine));
        assert.equal(result.size, 1);
    });

    it("nobody reads another visitor's order or lists them all", async () => {
        await assertFails(getDoc(doc(asUser('alice'), 'orders', 'someone-elses')));
        await assertFails(getDocs(collection(asUser('alice'), 'orders')));
    });

    it('nobody edits or deletes an order', async () => {
        await purchase(asUser('alice'));
        const [order] = (await getDocs(query(collection(asUser('alice'), 'orders'), where('userId', '==', 'alice')))).docs;
        await assertFails(updateDoc(order.ref, { precio: 1 }));
        await assertFails(deleteDoc(order.ref));
    });
});
