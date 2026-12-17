import { useRef } from "react"
import Cinema from "./Cinema"
import Swal from "sweetalert2";
import { usePurchase } from "../../context/PurchaseContext";
import { useRooms } from "../../hooks/useRooms";

const CinemaContainer = ({  continuar, cancelar }) => {
    const { order } = usePurchase();
    const { screening, movie, cantidad } = order;

    // The room's layout comes from its document (docs/adr/0003-each-room-is-a-document.md).
    const rooms = useRooms();
    const layout = screening && rooms[screening.salaId]?.layout;

    const selectedRef = useRef();

    const submitSeats = () => {
        if (selectedRef.current.length >= cantidad) {
            continuar(selectedRef.current);
        } else {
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
            Toast.fire({
                icon: 'error',
                title: 'Debe seleccionar todos los asientos!'
            })
        }
    }

    

    return (
        <div className="cartCinemaContainer py-16">

            <div className="flex flex-col items-center mb-5 text-center">
                <span>Película: {movie && movie.title}</span>
                <span>Función: {screening && screening.horario.toLocaleString()}</span>
                <span>Cantidad: {cantidad}</span>
            </div>

            {layout && <Cinema layout={layout} maxSeats={cantidad} selectedRef={selectedRef} ocupados={screening.asientosOcupados}/>}

            <div className="absolute right-5 bottom-5 flex gap-5">
                <button className="btn btn-success btn-sm xs:btn-md" onClick={submitSeats}>Continuar</button>
                <button className="btn btn-error btn-sm xs:btn-md" onClick={cancelar}>Cancelar</button>
            </div>
        </div>


    )
}
export default CinemaContainer;