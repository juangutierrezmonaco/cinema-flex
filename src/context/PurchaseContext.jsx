import { arrayUnion, collection, doc, getFirestore, increment, serverTimestamp, writeBatch } from "firebase/firestore";
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";

const PurchaseContext = React.createContext([]);

// Like useState, but its setter takes a callback that gets the new state once it is rendered:
// setState(update, callback). It replaces use-state-with-callback, abandoned since 2022.
const useStateWithCallback = (initialValue) => {
    const [state, setState] = useState(initialValue);
    const callbackRef = useRef(null);

    useEffect(() => {
        const callback = callbackRef.current;
        callbackRef.current = null;
        callback && callback(state);
    }, [state]);

    const setStateWithCallback = useCallback((update, callback) => {
        callbackRef.current = callback || null;
        setState(update);
    }, []);

    return [state, setStateWithCallback];
};

const usePurchase = () => {
    return useContext(PurchaseContext);
}

const PurchaseProvider = ({ children }) => {

    const [isActive, setIsActive] = useState(false);

    const defaultValue = {
        screening: {},
        movie: {},
        cantidad: 0,
        precio: 0,
        seatsNumbers: [],
        paymentId: '',
        userId: ''
    }

    const [order, setOrder] = useStateWithCallback(defaultValue);

    const setScreeningData = (screening, movie, cantidad, precio, callback) => {
        setOrder(prevState => ({ ...prevState, screening, movie, cantidad, precio }), callback)
    }

    const setSeats = (seatsNumbers, callback) => {
        setOrder(prevState => ({ ...prevState, seatsNumbers }), callback)
    }

    const setPaymentId = (paymentId, callback) => {
        setOrder(prevState => ({ ...prevState, paymentId: paymentId }), callback)
    }

    const setUserId = (userId) => {
        setOrder(prevState => ({ ...prevState, userId: userId }))
    }

    // A purchase is one batch: the order, and its seats taken in the screening. The rules check each
    // side against the other (docs/adr/0004-a-purchase-is-one-batch-checked-by-the-rules.md), so it
    // either all lands or nothing does. Returns the batch's promise.
    const submitOrder = (currentOrder) => {
        const { movie, screening, seatsNumbers, precio, paymentId, userId } = currentOrder;
        const { salaId, sala, tipo, lenguaje, horarioTimestamp, id: funcionId } = screening;
        const { title, id: movieId, poster_path, backdrop_path } = movie;

        // Código que se genera para retirar las entradas
        /**
         * FORMATO:
         *          - 2 primeros dígitos del ID de la película
         *          - 2 últimos dígitos del ID de la función
         *          - 2 últimos dígitos del ID del pago
         *          - 2 primeros dígitos del ID del usuario
         */
        let codigoParaRetirar = String(movieId).slice(0, 2) + funcionId.slice(-2) + paymentId.slice(-2) + userId.slice(0, 2);
        codigoParaRetirar = codigoParaRetirar.toUpperCase();

        const db = getFirestore();
        const orderRef = doc(collection(db, 'orders'));
        const orderToSend = {
            userId,
            funcion: { funcionId, salaId, sala, tipo, lenguaje, horario: horarioTimestamp, seatsNumbers },
            movie: { title, movieId, poster_path: poster_path ?? '', backdrop_path: backdrop_path ?? '' },
            cantidad: seatsNumbers.length,
            precio,
            paymentId,
            codigoParaRetirar,
            fechaDeEmision: serverTimestamp()
        };

        const batch = writeBatch(db);
        batch.set(orderRef, orderToSend);
        batch.update(doc(db, 'screenings', funcionId), {
            asientosOcupados: arrayUnion(...seatsNumbers),
            asientosDisponibles: increment(-seatsNumbers.length),
            ultimoPedido: orderRef.id
        });

        // Una vez que ya hice todo lo necesario con la order la vuelvo a su estado original
        setOrder(defaultValue);
        return batch.commit();
    }

    const context = {
        order,
        setScreeningData,
        setSeats,
        setPaymentId,
        setUserId,
        isActive,
        setIsActive,
        submitOrder
    };



    return (
        <PurchaseContext.Provider value={context}>
            {children}
        </PurchaseContext.Provider>
    );
}

export { usePurchase, PurchaseProvider };