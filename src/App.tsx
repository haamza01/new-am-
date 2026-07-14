import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import WelcomeScreen from './components/WelcomeScreen';
import MenuPage from './pages/MenuPage';
import AdminPage from './pages/AdminPage';
import { useMenuStore } from './hooks/useMenuStore';

function CustomerMenu() {
  const [showWelcome, setShowWelcome] = useState(true);
  const store = useMenuStore();
  return (
    <>
      <WelcomeScreen visible={showWelcome} onEnter={() => setShowWelcome(false)} />
      {!showWelcome && store.loading && <div className="site-status">Loading menu…</div>}
      {!showWelcome && store.error && <div className="site-status site-status-error"><strong>Menu is temporarily unavailable.</strong><span>{store.error}</span><button onClick={() => void store.refresh()}>Try again</button></div>}
      {!showWelcome && !store.loading && !store.error && <MenuPage items={store.items} categories={store.categories} />}
    </>
  );
}

function AdminRoute() {
  const store = useMenuStore();
  if (store.loading) return <div className="site-status">Loading admin panel…</div>;
  if (store.error) return <div className="site-status site-status-error"><strong>Could not connect to the backend.</strong><span>{store.error}</span><button onClick={() => void store.refresh()}>Try again</button></div>;
  return <AdminPage items={store.items} categories={store.categories} addItem={store.addItem} updateItem={store.updateItem} deleteItem={store.deleteItem} reorderItems={store.reorderItems} addCategory={store.addCategory} updateCategory={store.updateCategory} deleteCategory={store.deleteCategory} reorderCategories={store.reorderCategories} exportData={store.exportData} importData={store.importData} resetToDefaults={store.resetToDefaults} />;
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<CustomerMenu />} /><Route path="/admin" element={<AdminRoute />} /></Routes></BrowserRouter>;
}
