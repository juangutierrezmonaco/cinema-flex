import { useEffect, useState } from 'react';
import { collection, getDocs, getFirestore } from 'firebase/firestore';

// The rooms (`salas`): price, layout and valid seats, keyed by id. Read once per page load and
// shared by every component that asks (docs/adr/0003-each-room-is-a-document.md).
let roomsPromise;

const loadRooms = () => {
    roomsPromise ??= getDocs(collection(getFirestore(), 'salas'))
        .then((res) => Object.fromEntries(res.docs.map((doc) => [doc.id, doc.data()])))
        .catch((error) => {
            roomsPromise = undefined;
            throw error;
        });
    return roomsPromise;
};

export const useRooms = () => {
    const [rooms, setRooms] = useState({});
    useEffect(() => {
        let active = true;
        loadRooms().then((loaded) => active && setRooms(loaded)).catch((error) => console.log(error));
        return () => { active = false; };
    }, []);
    return rooms;
};
