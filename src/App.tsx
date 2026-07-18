// src/App.tsx
import {
  ZoneWorkspacePanel,
} from "./features/zones/ZoneWorkspacePanel";
import { AuthPanel } from "./features/auth/AuthPanel";
import { useAuth } from "./features/auth/useAuth";
import { MapView } from "./features/map/MapView";
import { ProjectSetupPanel } from "./features/project/ProjectSetupPanel";

import {
  PublicSubmissionsPanel,
} from "./features/community/PublicSubmissionsPanel";

import {
  WorkspaceModeSwitch,
} from "./features/workspace/WorkspaceModeSwitch";

import {
  useWorkspaceStore,
} from "./features/workspace/workspaceStore";

function App() {
  const { user, authLoading } = useAuth();
  const workspaceMode =
  useWorkspaceStore(
    (state) => state.mode
  );

  if (authLoading) {
    return (
      <main className="full-screen-message">
        Checking authentication…
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-page">
        <AuthPanel />
      </main>
    );
  }

  return (
  <main className="app-shell">
    <MapView />

    <WorkspaceModeSwitch />

    {workspaceMode ===
    "editor" ? (
      <>
        <ProjectSetupPanel />
        <ZoneWorkspacePanel />
      </>
    ) : (
      <PublicSubmissionsPanel />
    )}

    <div className="auth-floating">
      <AuthPanel />
    </div>
  </main>
);
}

export default App;