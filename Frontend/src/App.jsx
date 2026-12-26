import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Home, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import ExplorePage from './pages/ExplorePage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LandlordDashboard from './pages/LandlordDashboard';
import { clearAuth, getStoredUser } from './api';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setMenuOpen(false);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {/* Navbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Home className="h-5 w-5" />
              </span>
              <span>
                House<span className="text-emerald-600">Hunt</span>
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden items-center gap-2 sm:flex">
              <Link
                to="/"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Jelajahi
              </Link>
              {user?.role === 'landlord' && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
              )}

              {user ? (
                <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
                  <div className="text-right leading-tight">
                    <p className="text-xs font-semibold text-slate-900">{user.name}</p>
                    <p className="text-[11px] capitalize text-slate-500">{user.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Keluar"
                    className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="ml-2 flex items-center gap-2">
                  <Link
                    to="/login"
                    className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Daftar
                  </Link>
                </div>
              )}
            </nav>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="cursor-pointer rounded-lg p-2 text-slate-600 hover:bg-slate-100 sm:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {menuOpen && (
            <div className="border-t border-slate-200 bg-white px-4 py-3 sm:hidden">
              <div className="flex flex-col gap-1">
                <Link
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Jelajahi
                </Link>
                {user?.role === 'landlord' && (
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                  >
                    Dashboard Landlord
                  </Link>
                )}
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Keluar ({user.name})
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Masuk
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white"
                    >
                      Daftar
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </header>

        <main>
          <Routes>
            <Route path="/" element={<ExplorePage />} />
            <Route path="/properties/:id" element={<PropertyDetailPage />} />
            <Route path="/login" element={<LoginPage onAuthChange={setUser} />} />
            <Route path="/register" element={<RegisterPage onAuthChange={setUser} />} />
            <Route path="/dashboard" element={<LandlordDashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
