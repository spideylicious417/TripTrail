import { createContext, useContext, useState } from "react";
import api from "../api";

const AuthContext = createContext();

const readUser = () => {
  const saved = localStorage.getItem("user") || sessionStorage.getItem("user");
  return saved ? JSON.parse(saved) : null;
};

const clearStorage = () => {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem("token");
    store.removeItem("user");
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  const login = async (email, password, remember = true) => {
    const { data } = await api.post("/auth/login", { email, password });
    clearStorage();
    const store = remember ? localStorage : sessionStorage;
    store.setItem("token", data.token);
    store.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user; // lets the login page check the role
  };

  const register = (name, email, password, role = "user", adminCode = "") =>
    api.post("/auth/register", { name, email, password, role, adminCode });

  const logout = () => {
    clearStorage();
    setUser(null);
  };

  const updateUser = (u) => {
    const store = localStorage.getItem("user") ? localStorage : sessionStorage;
    store.setItem("user", JSON.stringify(u));
    setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);