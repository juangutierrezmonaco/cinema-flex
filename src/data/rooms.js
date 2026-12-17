// The three rooms: price and seat layout. The seed script writes them to Firestore (`salas`), where
// the app and the rules read them (docs/adr/0003-each-room-is-a-document.md). Plain JavaScript, so
// both the app and Node import it.

// A layout has three blocks of seats (left, middle, right). Each block has its columns and the
// first row it starts at (0 is row A), so the side blocks can start further back.
export const ROOMS = {
    'sala-1': {
        nombre: 'SALA 1',
        precio: 800,
        layout: { totalRows: 20, leftInitial: 0, leftColumns: 4, middleInitial: 4, middleColumns: 12, rightInitial: 0, rightColumns: 4 },
    },
    'sala-2': {
        nombre: 'SALA 2',
        precio: 800,
        layout: { totalRows: 22, leftInitial: 6, leftColumns: 3, middleInitial: 0, middleColumns: 10, rightInitial: 6, rightColumns: 3 },
    },
    'sala-3': {
        nombre: 'SALA 3',
        precio: 1000,
        layout: { totalRows: 20, leftInitial: 4, leftColumns: 2, middleInitial: 0, middleColumns: 8, rightInitial: 4, rightColumns: 2 },
    },
};

export const MAX_TICKETS = 10;

const rowLetter = (row) => String.fromCharCode('A'.charCodeAt(0) + row);

// The id of a seat: its row letter and its column number across the three blocks (A1, T20).
export const seatId = (layout, row, block, column) => {
    const offset = { left: 0, middle: layout.leftColumns, right: layout.leftColumns + layout.middleColumns }[block];
    return `${rowLetter(row)}${offset + column + 1}`;
};

// Whether a block has seats in a row (side blocks may start further back).
export const blockHasRow = (layout, row, block) => row >= layout[`${block}Initial`];

// Every valid seat id of a layout, row by row.
export const seatIds = (layout) => {
    const ids = [];
    for (let row = 0; row < layout.totalRows; row++) {
        for (const block of ['left', 'middle', 'right']) {
            if (!blockHasRow(layout, row, block)) continue;
            for (let column = 0; column < layout[`${block}Columns`]; column++) {
                ids.push(seatId(layout, row, block, column));
            }
        }
    }
    return ids;
};
