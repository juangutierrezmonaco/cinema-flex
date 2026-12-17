import { Link } from "react-router-dom";
import { useUser } from '../../context/UserContext'

// There are no accounts: every visitor is anonymous, so the user icon goes to their tickets.
const UserWidget = ({ btnStyles }) => {
    const { userWidgetRef } = useUser();

    return (
        <Link to={'/user/tickets'} className={btnStyles} ref={userWidgetRef} title='Mis tickets' aria-label='Mis tickets'>
            <i className="fa-regular fa-user"></i>
        </Link>
    )
}

export default UserWidget;
