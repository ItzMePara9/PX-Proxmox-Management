import { useEffect } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { RouterProvider, useRouter } from "./lib/router";
import { AppShell } from "./components/layout/AppShell";
import { GlobalBackdrop } from "./components/layout/GlobalBackdrop";
import { ConfirmDialogHost, ToastViewport } from "./components/ui/Overlays";
import { Skeleton } from "./components/ui/Primitives";

import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { SetupPage } from "./pages/auth/SetupPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { TwoFactorPage } from "./pages/auth/TwoFactorPage";

import { OverviewPage } from "./pages/user/OverviewPage";
import { ServersPage } from "./pages/user/ServersPage";
import { ServerDetailPage } from "./pages/user/ServerDetailPage";
import { ProfilePage } from "./pages/user/ProfilePage";

import { AdminOverviewPage } from "./pages/admin/AdminOverviewPage";
import { AdminNodesPage } from "./pages/admin/AdminNodesPage";
import { AdminNodeDetailPage } from "./pages/admin/AdminNodeDetailPage";
import { AdminServersPage } from "./pages/admin/AdminServersPage";
import { AdminCreateServerPage } from "./pages/admin/AdminCreateServerPage";
import { AdminAssignPage } from "./pages/admin/AdminAssignPage";
import { AdminTemplatesPage } from "./pages/admin/AdminTemplatesPage";
import { AdminTasksPage } from "./pages/admin/AdminTasksPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminApiKeysPage } from "./pages/admin/AdminApiKeysPage";
import { AdminLogsPage } from "./pages/admin/AdminLogsPage";
import { AdminSettingsPage } from "./pages/admin/AdminSettingsPage";

function RouteView() {
  const { user, setupLocked, bootReady } = useApp();
  const { pathname, navigate } = useRouter();

  const isAuthPage = ["/login", "/register", "/setup", "/forgot-password", "/2fa"].includes(pathname);
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (!bootReady) return;
    if (!setupLocked && pathname !== "/setup") {
      navigate("/setup", { replace: true });
      return;
    }
    if (setupLocked && pathname === "/setup") {
      navigate("/login", { replace: true });
      return;
    }
    if (!user && !isAuthPage && pathname !== "/" && pathname !== "/overview") {
      navigate("/login", { replace: true });
      return;
    }
    if (user && isAdminPath && user.role !== "admin") {
      navigate("/", { replace: true });
    }
  }, [bootReady, setupLocked, user, pathname, isAuthPage, isAdminPath, navigate]);

  if (!bootReady) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-8 w-40 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    );
  }

  // Dedicated authentication routes
  if (pathname === "/setup") return <SetupPage />;
  if (pathname === "/login") return <LoginPage />;
  if (pathname === "/register") return <RegisterPage />;
  if (pathname === "/forgot-password") return <ForgotPasswordPage />;
  if (pathname === "/2fa") return <TwoFactorPage />;

  // Unauthenticated root renders the fresh login screen cleanly
  if (!user) return <LoginPage />;

  // Authenticated workspace routes
  const serverMatch = pathname.match(/^\/servers\/(\d+)$/);
  const nodeMatch = pathname.match(/^\/admin\/nodes\/(\d+)$/);

  let content: React.ReactNode;
  if (pathname === "/" || pathname === "/overview") {
    content = <OverviewPage />;
  } else if (pathname === "/servers") {
    content = <ServersPage />;
  } else if (serverMatch) {
    content = <ServerDetailPage serverId={Number(serverMatch[1])} />;
  } else if (pathname === "/profile") {
    content = <ProfilePage />;
  } else if (user.role === "admin" && (pathname === "/admin" || pathname === "/admin/overview")) {
    content = <AdminOverviewPage />;
  } else if (user.role === "admin" && pathname === "/admin/nodes") {
    content = <AdminNodesPage />;
  } else if (user.role === "admin" && nodeMatch) {
    content = <AdminNodeDetailPage nodeId={Number(nodeMatch[1])} />;
  } else if (user.role === "admin" && pathname === "/admin/servers") {
    content = <AdminServersPage />;
  } else if (user.role === "admin" && pathname === "/admin/create-vps") {
    content = <AdminCreateServerPage />;
  } else if (user.role === "admin" && pathname === "/admin/assign") {
    content = <AdminAssignPage />;
  } else if (user.role === "admin" && pathname === "/admin/templates") {
    content = <AdminTemplatesPage />;
  } else if (user.role === "admin" && pathname === "/admin/tasks") {
    content = <AdminTasksPage />;
  } else if (user.role === "admin" && pathname === "/admin/users") {
    content = <AdminUsersPage />;
  } else if (user.role === "admin" && pathname === "/admin/api-keys") {
    content = <AdminApiKeysPage />;
  } else if (user.role === "admin" && pathname === "/admin/logs") {
    content = <AdminLogsPage />;
  } else if (user.role === "admin" && pathname === "/admin/settings") {
    content = <AdminSettingsPage />;
  } else {
    content = user.role === "admin" ? <AdminOverviewPage /> : <OverviewPage />;
  }

  return <AppShell>{content}</AppShell>;
}

export default function App() {
  return (
    <RouterProvider>
      <AppProvider>
        <GlobalBackdrop />
        <div className="relative z-10 min-h-screen flex flex-col">
          <RouteView />
        </div>
        <ToastViewport />
        <ConfirmDialogHost />
      </AppProvider>
    </RouterProvider>
  );
}
