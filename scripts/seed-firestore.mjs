#!/usr/bin/env node
// Load the rooms and the screenings of the next days into Firestore (docs/adr/0005).
//
//   node scripts/seed-firestore.mjs                 against the emulator (FIRESTORE_EMULATOR_HOST)
//   node scripts/seed-firestore.mjs --production    against production, with the service-account
//                                                   key in GOOGLE_APPLICATION_CREDENTIALS
//   --days N                                        how many days ahead (default 7)
//   --dry-run                                       print what would change, write nothing
//
// It writes every room, deletes the screenings that already started or that it did not create
// (such as the 2022 ones), and creates the missing ones for the next days. A screening it already
// created and that has not started is kept, with its taken seats.

import { pathToFileURL } from 'node:url';
import { ROOMS, seatIds } from '../src/data/rooms.js';

// Times of day, in Argentina (UTC-3, no daylight saving), and the format of each room.
export const TIMES = ['15:30', '18:30', '21:30'];
export const FORMATS = {
    'sala-1': { tipo: '2D', lenguaje: 'Castellano' },
    'sala-2': { tipo: '2D', lenguaje: 'Subtitulada' },
    'sala-3': { tipo: '3D', lenguaje: 'Castellano' },
};
const UTC_OFFSET_HOURS = -3;

// The seed's own screening ids: room, day and time, such as sala-1-20261217-1830.
const ID_PATTERN = /^sala-\d+-\d{8}-\d{4}$/;

/** The room documents: name, price, layout and every valid seat. */
export function roomDocs() {
    return Object.entries(ROOMS).map(([id, room]) => ({
        id,
        data: { nombre: room.nombre, precio: room.precio, layout: room.layout, asientos: seatIds(room.layout) },
    }));
}

/** The screenings of the next `days` days that start after `now`, with free seats. */
export function plannedScreenings(now, days) {
    const local = new Date(now.getTime() + UTC_OFFSET_HOURS * 3600e3);
    const screenings = [];
    for (let day = 0; day < days; day++) {
        const date = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day));
        const ymd = date.toISOString().slice(0, 10).replaceAll('-', '');
        for (const [salaId, room] of Object.entries(ROOMS)) {
            for (const time of TIMES) {
                const [hh, mm] = time.split(':').map(Number);
                const horario = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hh - UTC_OFFSET_HOURS, mm));
                if (horario <= now) continue;
                screenings.push({
                    id: `${salaId}-${ymd}-${time.replace(':', '')}`,
                    data: {
                        salaId,
                        sala: room.nombre,
                        ...FORMATS[salaId],
                        horario,
                        asientosOcupados: [],
                        asientosDisponibles: seatIds(room.layout).length,
                        ultimoPedido: '',
                    },
                });
            }
        }
    }
    return screenings;
}

/**
 * What to do with the screenings already in Firestore ({id, horario} each): delete the ones that
 * started or are not the seed's, and create the planned ones that are missing.
 */
export function screeningChanges(existing, planned, now) {
    const keep = new Set(existing.filter((s) => ID_PATTERN.test(s.id) && s.horario > now).map((s) => s.id));
    return {
        toDelete: existing.filter((s) => !keep.has(s.id)).map((s) => s.id),
        toCreate: planned.filter((s) => !keep.has(s.id)),
    };
}

function parseArgs(argv) {
    const args = { production: false, dryRun: false, days: 7 };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--production') args.production = true;
        else if (argv[i] === '--dry-run') args.dryRun = true;
        else if (argv[i] === '--days') args.days = Number(argv[++i]);
        else throw new Error(`unknown argument: ${argv[i]}`);
    }
    if (!Number.isInteger(args.days) || args.days < 1 || args.days > 31) throw new Error('--days must be 1 to 31');
    return args;
}

/** Seed the Firestore that `db` points to. Returns what it did. */
export async function seed(db, { now = new Date(), days = 7, dryRun = false } = {}) {
    const rooms = roomDocs();
    const snapshot = await db.collection('screenings').get();
    const existing = snapshot.docs.map((doc) => ({ id: doc.id, horario: doc.get('horario')?.toDate?.() ?? new Date(0) }));
    const { toDelete, toCreate } = screeningChanges(existing, plannedScreenings(now, days), now);
    if (!dryRun) {
        const writer = db.bulkWriter();
        rooms.forEach(({ id, data }) => writer.set(db.collection('salas').doc(id), data));
        toDelete.forEach((id) => writer.delete(db.collection('screenings').doc(id)));
        toCreate.forEach(({ id, data }) => writer.create(db.collection('screenings').doc(id), data));
        await writer.close();
    }
    return { rooms: rooms.length, deleted: toDelete.length, created: toCreate.length };
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const emulator = process.env.FIRESTORE_EMULATOR_HOST;
    if (args.production === Boolean(emulator)) {
        throw new Error(args.production
            ? 'FIRESTORE_EMULATOR_HOST is set: unset it to write to production'
            : 'no FIRESTORE_EMULATOR_HOST: pass --production to write to production');
    }
    if (args.production && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        throw new Error('--production needs GOOGLE_APPLICATION_CREDENTIALS (the service-account key file)');
    }
    const { initializeApp, applicationDefault } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    const app = args.production
        ? initializeApp({ credential: applicationDefault() })
        : initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-cinema-flex' });
    const result = await seed(getFirestore(app), { days: args.days, dryRun: args.dryRun });
    const where = args.production ? 'production' : `emulator ${emulator}`;
    console.log(`${args.dryRun ? '(dry run) ' : ''}${where}: ${result.rooms} rooms, ${result.deleted} screenings deleted, ${result.created} created`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    main().catch((error) => {
        console.error(`❌ ${error.message}`);
        process.exit(1);
    });
}
