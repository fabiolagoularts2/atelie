import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  FolderOpen,
  Image as ImageIcon,
  ShoppingBag,
  Heart,
  Users,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { isCloudinaryConfigured } from '../../config/cloudinary';
import DashboardTab from './DashboardTab';
import ProductsTab from './ProductsTab';
import CategoriesTab from './CategoriesTab';
import GalleryTab from './GalleryTab';
import OrdersTab from './OrdersTab';
import ReviewsTab from './ReviewsTab';
import UsersTab from './UsersTab';
import SettingsTab from './SettingsTab';

export default function AdminPanel({
  user,
  products,
  categories,
  categoryNames,
  gallery,
  orders,
  reviews,
  admins,
  settings,
  firestoreError,
  onLogout,
  onClose,
  notify,
  requestConfirm,
}) {
  const [activeTab, setActiveTab] = useState('dashboard');

  const newOrdersCount = orders.filter((o) => o.status === 'novo').length;
  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'produtos', label: 'Produtos', icon: Package },
    { id: 'categorias', label: 'Categorias', icon: FolderOpen },
    { id: 'galeria', label: 'Galeria', icon: ImageIcon },
    { id: 'pedidos', label: 'Pedidos', icon: ShoppingBag, badge: newOrdersCount },
    { id: 'depoimentos', label: 'Depoimentos', icon: Heart, badge: pendingReviewsCount },
    { id: 'usuarios', label: 'Usuários', icon: Users },
    { id: 'config', label: 'Configurações', icon: Settings },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-6xl max-h-[94vh] bg-cream-50 rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-brand-100">
        <div className="p-4 sm:p-5 bg-white border-b border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-brand-900">
              Painel Administrativo
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-stone-500">
                Conectada como: <strong>{user.email}</strong>
              </span>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
                  isCloudinaryConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {isCloudinaryConfigured ? 'Cloudinary Ativo' : 'Cloudinary não configurado'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair da conta
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
            >
              <X className="w-3.5 h-3.5" />
              Fechar
            </button>
          </div>
        </div>

        <div className="px-3 sm:px-5 pt-2.5 pb-2 bg-white border-b border-brand-100 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-brand-50 hover:text-brand-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      active ? 'bg-white text-brand-800' : 'bg-brand-700 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {activeTab === 'dashboard' && (
            <DashboardTab
              products={products}
              categories={categories}
              categoryNames={categoryNames}
              gallery={gallery}
              orders={orders}
              reviews={reviews}
              admins={admins}
              firestoreError={firestoreError}
              onNavigateTab={setActiveTab}
              notify={notify}
            />
          )}
          {activeTab === 'produtos' && (
            <ProductsTab
              products={products}
              categoryNames={categoryNames}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'categorias' && (
            <CategoriesTab
              categories={categories}
              products={products}
              gallery={gallery}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'galeria' && (
            <GalleryTab
              gallery={gallery}
              categoryNames={categoryNames}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'pedidos' && (
            <OrdersTab
              orders={orders}
              settings={settings}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'depoimentos' && (
            <ReviewsTab
              reviews={reviews}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'usuarios' && (
            <UsersTab
              admins={admins}
              currentUserEmail={user.email}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
          {activeTab === 'config' && (
            <SettingsTab
              settings={settings}
              categories={categories}
              products={products}
              gallery={gallery}
              reviews={reviews}
              orders={orders}
              notify={notify}
              requestConfirm={requestConfirm}
            />
          )}
        </div>
      </div>
    </div>
  );
}
