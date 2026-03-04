import { jsx as _jsx } from "react/jsx-runtime";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import { AppShell } from "../layout/AppShell";
import { EditorHomePage } from "../../features/editor/pages/EditorHomePage";
import { NotFoundPage } from "../../features/editor/pages/NotFoundPage";
const router = createBrowserRouter([
    {
        path: "/",
        element: _jsx(AppShell, {}),
        children: [
            {
                index: true,
                element: _jsx(EditorHomePage, {}),
            },
            {
                path: "editor",
                element: _jsx(Navigate, { to: "/", replace: true }),
            },
            {
                path: "*",
                element: _jsx(NotFoundPage, {}),
            },
        ],
    },
]);
export function AppRouter() {
    return _jsx(RouterProvider, { router: router });
}
