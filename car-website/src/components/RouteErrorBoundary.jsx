import { useRouteError, isRouteErrorResponse, Link } from "react-router";
import ErrorPage from '../ErrorPage.jsx'

export function RouteErrorBoundary() {
  return (
    <ErrorPage></ErrorPage>
  );
}