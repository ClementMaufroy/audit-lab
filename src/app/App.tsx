import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { ExportsPage } from "../features/exports/ExportsPage";
import { IdeaPage } from "../features/ideas/IdeaPage";
import { IdeasPage } from "../features/ideas/IdeasPage";
import { MapPage } from "../features/map/MapPage";
import { ScreensPage } from "../features/screens/ScreensPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { AuthGate } from "./AuthGate";
import { DataProvider } from "./data";
import { Layout } from "./Layout";

// HashRouter : pas d'erreur 404 au rechargement sur GitHub Pages.
export function App() {
  return (
    <AuthGate>
      <DataProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<DashboardPage />} />
              <Route path="idees" element={<IdeasPage />} />
              <Route path="idees/:id" element={<IdeaPage />} />
              <Route path="cartographie" element={<MapPage />} />
              <Route path="ecrans" element={<ScreensPage />} />
              <Route path="parametres" element={<SettingsPage />} />
              <Route path="exports" element={<ExportsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </DataProvider>
    </AuthGate>
  );
}
