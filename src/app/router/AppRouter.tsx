import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";

import { AppShell } from "../layout/AppShell";
import { EditorHomePage } from "../../features/editor/pages/EditorHomePage";
import { NotFoundPage } from "../../features/editor/pages/NotFoundPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <EditorHomePage />,
      },
      {
        path: "editor",
        element: <Navigate to="/" replace />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);

export function AppRouter(): JSX.Element {
  return <RouterProvider router={router} />;
}
