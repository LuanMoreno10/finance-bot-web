import { CreditCard, Home, List, Plus, User } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { api } from "./api";
import { disablePush, refreshPush } from "./push";
import { SyncPill } from "./components/SyncPill";
import { TransactionForm } from "./components/TransactionForm";
import { Cards } from "./pages/Cards";
import { Dashboard } from "./pages/Dashboard";
import { Movements } from "./pages/Movements";
import { hasSeenOnboarding } from "./onboarding";
import { Profile } from "./pages/Profile";
import { navigate, useRoute } from "./router";
import { clearSession, loadSession, saveSession, type Session } from "./session";
import { useLoad } from "./useLoad";

// Ecrãs menos usados: descarregados só quando se abrem, para a app arrancar mais depressa.
const Budgets = lazy(() => import("./pages/Budgets").then((m) => ({ default: m.Budgets })));
const Goals = lazy(() => import("./pages/Goals").then((m) => ({ default: m.Goals })));
const Login = lazy(() => import("./pages/Login").then((m) => ({ default: m.Login })));
const Subscriptions = lazy(() =>
  import("./pages/Subscriptions").then((m) => ({ default: m.Subscriptions })),
);
const Automation = lazy(() =>
  import("./pages/profile/Automation").then((m) => ({ default: m.Automation })),
);
const Bank = lazy(() => import("./pages/profile/Bank").then((m) => ({ default: m.Bank })));
const Notifications = lazy(() =>
  import("./pages/profile/Notifications").then((m) => ({ default: m.Notifications })),
);
const Privacy = lazy(() => import("./pages/profile/Privacy").then((m) => ({ default: m.Privacy })));
const Onboarding = lazy(() =>
  import("./pages/Onboarding").then((m) => ({ default: m.Onboarding })),
);

const TABS = [
  { path: "/", label: "Resumo", Icon: Home },
  { path: "/movimentos", label: "Movimentos", Icon: List },
  { path: "/cartoes", label: "Cartões", Icon: CreditCard },
  { path: "/perfil", label: "Perfil", Icon: User },
];

const TITLES: Record<string, string> = {
  "/": "Resumo",
  "/movimentos": "Movimentos",
  "/despesas": "Movimentos",
  "/cartoes": "Cartões",
  "/perfil": "Perfil",
  "/perfil/automacao": "Registo automático",
  "/perfil/banco": "Conta bancária",
  "/perfil/notificacoes": "Notificações",
  "/perfil/privacidade": "Privacidade e conta",
  "/perfil/subscricoes": "Subscrições",
  "/perfil/objetivos": "Objetivos",
  "/orcamentos": "Orçamentos e objetivos",
};

export function App() {
  const route = useRoute();
  const [session, setSession] = useState<Session | null>(loadSession);
  const [onboarded, setOnboarded] = useState(hasSeenOnboarding);

  if (!onboarded && !session) {
    return (
      <Suspense fallback={null}>
        <Onboarding onDone={() => setOnboarded(true)} />
      </Suspense>
    );
  }
  if (route.path === "/login" || !session) {
    return (
      <Suspense fallback={null}>
        <Login token={route.params.get("token")} onLogin={setSession} />
      </Suspense>
    );
  }
  return <Shell session={session} onSession={setSession} path={route.path} />;
}

function Shell({
  session,
  onSession,
  path,
}: {
  session: Session;
  onSession: (session: Session | null) => void;
  path: string;
}) {
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const expire = useCallback(() => {
    clearSession();
    onSession(null);
  }, [onSession]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadCards = useCallback(() => api.cards(), [version]);
  const cards = useLoad(loadCards, expire);
  const cardList = cards.data ?? [];

  // Ao abrir ou voltar à app, traz do banco o que houver de novo. A API ignora o pedido se já
  // leu há pouco; sem banco ligado ou sem rede não há nada para mostrar.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      api.syncBank(true).then(
        ({ created }) => created > 0 && bump(),
        () => undefined,
      );
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [bump]);

  useEffect(() => {
    refreshPush().catch(() => undefined);
  }, []);

  async function logout() {
    // Este dispositivo deixa de receber os avisos desta pessoa.
    await disablePush().catch(() => undefined);
    await api.logout().catch(() => undefined);
    expire();
    navigate("/login");
  }

  function updateProfile(user: Session["user"]) {
    const next = { ...session, user: { ...session.user, ...user } };
    saveSession(next);
    onSession(next);
  }

  const firstName = session.user.name?.split(" ")[0] ?? session.user.email?.split("@")[0];

  let page;
  if (path === "/movimentos" || path === "/despesas") {
    page = (
      <Movements cards={cardList} version={version} onChanged={bump} onSessionExpired={expire} />
    );
  } else if (path === "/cartoes") {
    page = <Cards cards={cardList} loading={cards.loading} onChanged={bump} />;
  } else if (path === "/perfil") {
    page = (
      <Profile
        profile={session.user}
        onProfileChange={updateProfile}
        onLogout={logout}
        onSessionExpired={expire}
      />
    );
  } else if (path === "/perfil/automacao") {
    page = <Automation cards={cardList} onChanged={bump} onSessionExpired={expire} />;
  } else if (path === "/perfil/banco") {
    page = <Bank onChanged={bump} onSessionExpired={expire} />;
  } else if (path === "/perfil/notificacoes") {
    page = <Notifications onProfileChange={updateProfile} onSessionExpired={expire} />;
  } else if (path === "/perfil/privacidade") {
    page = <Privacy onLogout={logout} onSessionExpired={expire} />;
  } else if (path === "/perfil/subscricoes") {
    page = <Subscriptions onSessionExpired={expire} />;
  } else if (path === "/perfil/objetivos") {
    page = <Goals onSessionExpired={expire} />;
  } else if (path === "/orcamentos") {
    page = <Budgets onSessionExpired={expire} />;
  } else {
    page = <Dashboard cards={cardList} version={version} onSessionExpired={expire} />;
  }

  return (
    <div className="app">
      <header>
        <div>
          {path === "/" && <small className="muted">Olá{firstName ? `, ${firstName}` : ""}</small>}
          <h1>{TITLES[path] ?? "Resumo"}</h1>
          <SyncPill />
        </div>
        <button
          type="button"
          className="avatar-button"
          aria-label="Perfil"
          onClick={() => navigate("/perfil")}
        >
          {(firstName ?? "?")[0].toUpperCase()}
        </button>
      </header>
      <main key={path} className="page">
        <Suspense fallback={<div className="skeleton-list" aria-label="A carregar" />}>
          {page}
        </Suspense>
      </main>
      <nav>
        {TABS.slice(0, 2).map((tab) => (
          <TabLink key={tab.path} tab={tab} active={TITLES[path] === tab.label} />
        ))}
        <button
          type="button"
          className="fab"
          aria-label="Registar movimento"
          onClick={() => setAdding(true)}
        >
          <Plus size={26} strokeWidth={2.5} />
        </button>
        {TABS.slice(2).map((tab) => (
          <TabLink
            key={tab.path}
            tab={tab}
            active={path === tab.path || path.startsWith(`${tab.path}/`)}
          />
        ))}
      </nav>
      {adding && (
        <TransactionForm
          expense={null}
          cards={cardList}
          onClose={() => setAdding(false)}
          onSave={async (input) => {
            await api.createExpense(input);
            bump();
          }}
        />
      )}
    </div>
  );
}

function TabLink({ tab, active }: { tab: (typeof TABS)[number]; active: boolean }) {
  const { Icon } = tab;
  return (
    <a href={`#${tab.path}`} className={active ? "active" : ""}>
      <Icon size={22} strokeWidth={active ? 2.4 : 2} />
      <span>{tab.label}</span>
    </a>
  );
}
