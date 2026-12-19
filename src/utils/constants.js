export const DEFAULT_CATEGORIES = [
  'Papel de Arroz Personalizado',
  'Topos de Bolo',
  'Lembrancinhas Personalizadas',
  'Papelaria Artesanal',
  'Kits Personalizados',
];

export const DEFAULT_SETTINGS = {
  brandName: 'Ateliê Fabíola Santos',
  subtitle: 'Papelaria Personalizada',
  heroBadge: 'Feito à mão com carinho',
  heroTitle: 'Nosso Catálogo',
  heroDescription:
    'Escolha o modelo ideal para tornar sua comemoração ainda mais especial e peça direto pelo WhatsApp.',
  whatsapp: '5535997360418',
  instagram: 'https://www.instagram.com/fabiola.santos.18847',
  city: 'Paraisópolis - MG',
  businessHours: 'Segunda a Sexta, 9h às 18h',
  deliveryNotice: 'Retirada em Paraisópolis - MG ou envio combinado pelo WhatsApp.',
};

export const ORDER_STATUS_OPTIONS = [
  { value: 'novo', label: 'Novo', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'em_producao', label: 'Em produção', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'concluido', label: 'Concluído', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'cancelado', label: 'Cancelado', badgeClass: 'bg-red-50 text-red-700 border-red-200' },
];

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null && request.auth.token.email != null;
    }
    function userEmail() {
      return request.auth.token.email.lower();
    }
    function isOwner() {
      return isSignedIn() && userEmail() == 'fabiolagoulart.odonto@gmail.com';
    }
    function isRegisteredAdmin() {
      return isSignedIn() &&
        exists(/databases/$(database)/documents/admins/$(userEmail())) &&
        get(/databases/$(database)/documents/admins/$(userEmail())).data.active == true;
    }
    function isAdmin() {
      return isOwner() || isRegisteredAdmin();
    }

    match /products/{docId} {
      allow read: if true;
      allow create, update: if isAdmin() && request.resource.data.name is string && request.resource.data.name.size() > 0 && request.resource.data.name.size() <= 150;
      allow delete: if isAdmin();
    }
    match /categories/{docId} {
      allow read: if true;
      allow create, update: if isAdmin() && request.resource.data.name is string && request.resource.data.name.size() > 0 && request.resource.data.name.size() <= 80;
      allow delete: if isAdmin();
    }
    match /gallery/{docId} {
      allow read: if true;
      allow create, update: if isAdmin() && request.resource.data.imageUrl is string && request.resource.data.imageUrl.size() > 0;
      allow delete: if isAdmin();
    }
    match /settings/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    match /reviews/{docId} {
      allow read: if resource.data.approved == true || isAdmin();
      allow create: if request.resource.data.name is string && request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 80 && request.resource.data.message is string && request.resource.data.message.size() >= 2 && request.resource.data.message.size() <= 1000 && request.resource.data.approved == false && request.resource.data.rating is number && request.resource.data.rating >= 1 && request.resource.data.rating <= 5;
      allow update, delete: if isAdmin();
    }
    match /orders/{docId} {
      allow create: if request.resource.data.name is string && request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 100 && request.resource.data.category is string && request.resource.data.category.size() > 0 && request.resource.data.status == 'novo';
      allow read, update, delete: if isAdmin();
    }
    match /admins/{adminEmail} {
      allow read: if isSignedIn() && (adminEmail == userEmail() || isAdmin());
      allow create, update: if isAdmin() && request.resource.data.email is string && request.resource.data.active is bool;
      allow delete: if isOwner() && adminEmail != 'fabiolagoulart.odonto@gmail.com';
    }
    match /healthcheck/{docId} {
      allow read, write: if isAdmin();
    }
  }
}`;
