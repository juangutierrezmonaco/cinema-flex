import { useState } from "react";
import Swal from "sweetalert2";
import { blockHasRow, seatId } from "../../data/rooms";

const Cinema = ({ layout, maxSeats, selectedRef, ocupados }) => {
    const { leftInitial, leftColumns, middleInitial, middleColumns, rightInitial, rightColumns, totalRows } = layout;

    // Si no se pasó un máximo, lo setteo igual a la cantidad de asientos
    const totalSeats = (totalRows - leftInitial) * leftColumns +
        (totalRows - middleInitial) * middleColumns +
        (totalRows - rightInitial) * rightColumns;
    maxSeats = maxSeats || totalSeats;

    const [count, setCount] = useState(0);
    const [selected, setSelected] = useState([]);
    selectedRef.current = selected;

    // Alert de error
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer)
            toast.addEventListener('mouseleave', Swal.resumeTimer)
        }
    })

    const onClick = (e) => {
        if (e.target.classList.contains('seat') &&
            !e.target.classList.contains('occupied')) {

            if (!e.target.classList.contains('selected')) {
                if (count == maxSeats) {
                    Toast.fire({
                        icon: 'error',
                        title: 'Ya elegiste todos los asientos!'
                    })
                } else {
                    e.target.classList.toggle('selected');
                    setSelected(prevState => prevState.concat(e.target.title));
                    setCount(count + 1);
                }
            } else {
                e.target.classList.toggle('selected');
                setSelected(prevState => prevState.filter(seat => seat != e.target.title));
                setCount(count - 1);
            }
        }
    };

    const ocupado = (seat) => {
        return ocupados.includes(seat) ? 'occupied' : '';
    }    

    return (
        <div className="cartCinema mb-10">

            <ul className="cartCinema-showcase">
                <li>
                    <div className="seat"></div>
                    <small>Disponible</small>
                </li>
                <li>
                    <div className="seat selected"></div>
                    <small>Seleccionada</small>
                </li>
                <li>
                    <div className="seat occupied"></div>
                    <small>Ocupada</small>
                </li>
            </ul>

            <div className="cartCinema-container" onClick={onClick}>
                <div className="cartCinema-container_screen"></div>

                {[...Array(totalRows)].map((_, i) => (
                    <div className="flex gap-2 xxs:gap-5" key={i}>
                        {['left', 'middle', 'right'].map(block => (
                            <div className="cartCinema-container_seatsRow" key={block}>
                                {[...Array(layout[`${block}Columns`])].map((_, j) => {
                                    const id = seatId(layout, i, block, j);
                                    return (
                                        <div className={blockHasRow(layout, i, block) ? `seat ${ocupado(id)}` : 'seat invisible'} key={j} title={id}>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            <p className="flex justify-center px-5 uppercase font-bold w-full">
                Butacas seleccionadas: {selected.join(', ')}
            </p>
        </div>
    )
}

export default Cinema;