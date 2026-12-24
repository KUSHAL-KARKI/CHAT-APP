import { createContext, useContext, useEffect, useState } from "react";

export const AuthContext = createContext();

export const useAuthContext = () => {
  return useContext(AuthContext);
};

export const AuthContextProvider = ({ children }) => {
  const [authUser, setAuthUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Ask the server who is logged in, using the jwt cookie
  useEffect(() => {
    let ignore = false;
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (!ignore) setAuthUser(res.ok ? await res.json() : null);
      } catch {
        if (!ignore) setAuthUser(null);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    checkSession();
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ authUser, setAuthUser }}>
      {children}
    </AuthContext.Provider>
  );
};
