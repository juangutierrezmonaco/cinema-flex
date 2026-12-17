import React, { useContext, useEffect, useRef, useState } from "react";
import { getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";

const UserContext = React.createContext([]);

const useUser = () => {
    return useContext(UserContext);
}

// Every visitor is an anonymous Firebase user: signed in when the site opens, and kept by the
// browser, so their tickets stay in it (docs/design/0003-anonymous-users-and-rules.md).
const UserProvider = ({ children }) => {
    const [user, setUser] = useState({ id: '' });
    const [authError, setAuthError] = useState(false);

    useEffect(() => {
        const auth = getAuth();
        return onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                setUser({ id: firebaseUser.uid });
            } else {
                signInAnonymously(auth).catch((error) => {
                    console.log(error);
                    setAuthError(true);
                });
            }
        });
    }, []);

    const isLogged = Boolean(user.id);
    const userWidgetRef = useRef();

    const context = {
        user,
        isLogged,
        authError,
        userWidgetRef
    };

    return (
        <UserContext.Provider value={context}>
            {children}
        </UserContext.Provider>
    );
}

export { useUser, UserProvider };
