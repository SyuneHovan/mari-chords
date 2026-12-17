import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "antd/dist/reset.css";
import "react-toastify/dist/ReactToastify.css";
import { Song } from "./pages/Song";
import { List } from "./pages/List";
import { AddSong } from "./pages/AddSong";
import { Categories } from "./pages/Categories";
import { CategorySongs } from "./pages/CategorySongs";
import { Admin } from "./pages/Admin";

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

function App() {
    return (
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <ScrollToTop />
            <Routes>
                <Route path="/" element={<List />} />
                <Route path="/song/:id" element={<Song />} />
                <Route path="/AddSong" element={<AddSong key="new" />} />
                <Route path="/AddSong/:id" element={<AddSong key="edit" />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/categories/:name" element={<CategorySongs />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<List />} />
            </Routes>
            <ToastContainer
                position="top-center"
                autoClose={3000}
                hideProgressBar
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="colored"
                className="mobile-toast"
            />
        </Router>
    );
}

export default App;
