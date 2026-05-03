import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import "@/i18n";
import { DEFAULT_LANGUAGE } from "@/i18n";
import AppShell from "@/components/layout/AppShell";
import DashboardPage from "@/pages/DashboardPage";
import CustomersPage from "@/pages/CustomersPage";
import CustomerDetailPage from "@/pages/customers/CustomerDetailPage";
import CustomerFormPage from "@/pages/customers/CustomerFormPage";
import ProductsPage from "@/pages/ProductsPage";
import ProductDetailPage from "@/pages/products/ProductDetailPage";
import ProductFormPage from "@/pages/products/ProductFormPage";
import OrdersPage from "@/pages/OrdersPage";
import OrderFormPage from "@/pages/orders/OrderFormPage";
import OrderDetailPage from "@/pages/orders/OrderDetailPage";
import DeliveriesPage from "@/pages/DeliveriesPage";
import InvoicesPage from "@/pages/InvoicesPage";
import InvoiceDetailPage from "@/pages/invoices/InvoiceDetailPage";
import TrackingPage from "@/pages/TrackingPage";
import LoginPage from "@/pages/LoginPage";
import { AuthProvider, useAuth } from "@/auth/AuthContext";

const queryClient = new QueryClient();

function Router() {
  const { loggedIn } = useAuth();
  const [location] = useLocation();

  if (location.startsWith("/t/")) {
    return (
      <Switch>
        <Route path="/t/:token">
          <TrackingPage />
        </Route>
      </Switch>
    );
  }

  if (!loggedIn) {
    return <LoginPage />;
  }

  return (
    <Switch>
      <Route path="/">
        <Redirect to={`/${DEFAULT_LANGUAGE}`} />
      </Route>
      <Route path="/:lang/customers/new">
        <AppShell><CustomerFormPage /></AppShell>
      </Route>
      <Route path="/:lang/customers/:id/edit">
        <AppShell><CustomerFormPage /></AppShell>
      </Route>
      <Route path="/:lang/customers/:id">
        <AppShell><CustomerDetailPage /></AppShell>
      </Route>
      <Route path="/:lang/customers">
        <AppShell><CustomersPage /></AppShell>
      </Route>
      <Route path="/:lang/products/new">
        <AppShell><ProductFormPage /></AppShell>
      </Route>
      <Route path="/:lang/products/:id/edit">
        <AppShell><ProductFormPage /></AppShell>
      </Route>
      <Route path="/:lang/products/:id">
        <AppShell><ProductDetailPage /></AppShell>
      </Route>
      <Route path="/:lang/products">
        <AppShell><ProductsPage /></AppShell>
      </Route>
      <Route path="/:lang/orders/new">
        <AppShell><OrderFormPage /></AppShell>
      </Route>
      <Route path="/:lang/orders/:id">
        <AppShell><OrderDetailPage /></AppShell>
      </Route>
      <Route path="/:lang/orders">
        <AppShell><OrdersPage /></AppShell>
      </Route>
      <Route path="/:lang/deliveries">
        <AppShell><DeliveriesPage /></AppShell>
      </Route>
      <Route path="/:lang/invoices/:id">
        <AppShell><InvoiceDetailPage /></AppShell>
      </Route>
      <Route path="/:lang/invoices">
        <AppShell><InvoicesPage /></AppShell>
      </Route>
      <Route path="/:lang">
        <AppShell><DashboardPage /></AppShell>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
