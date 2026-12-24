import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import MainPage from './main_page.jsx'
import Car from './car.jsx'
import { createBrowserRouter,RouterProvider} from "react-router-dom";
import ErrorPage from './ErrorPage.jsx'
import { RouteErrorBoundary } from "./components/RouteErrorBoundary.jsx";

const router = createBrowserRouter([
    {
    path: "/cars/:id",
    element: <Car></Car>,
    ErrorBoundary: RouteErrorBoundary,
    loader: async ({params} ) =>{
      const { id } = params;
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/getcar?cid=`+id)
      if (!response.ok) throw new Error("404 - The page you are looking for no longer exists.");
      return await response.json()
    }
  },
  {
    path: "/",
    element: <MainPage></MainPage>,
    loader: async () =>{
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/cars`)
      if (!response.ok) throw new Error("404 - The page you are looking for no longer exists.");
      return await response.json()
  }
  },
  {
    path: "/inventory",
    element: <App></App>,
    loader: async () =>{
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/cars`)
      if (!response.ok) throw new Error("Failed to fetch cars");
      return await response.json()
    }
  },
  {
    path: "*",
    element: <ErrorPage></ErrorPage>,
  },
]);


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router ={router}></RouterProvider>
  </StrictMode>,
)

/**
 * loader: async () =>{

      //we want to fetch car data and image data so do this to do it concurrently
      const [carResponse, imgResponse] = await Promise.all([
        fetch("http://localhost:5000/api/cars"),
        fetch("http://localhost:5000/api/imgs")
      ]);


      if (!carResponse.ok || !imgResponse.ok) {
        throw new Response("Failed to load data", { status: 500 });
      }

      //parse
      const [carData, imgData] = await Promise.all([
        carResponse.json(),
        imgResponse.json(),
      ]);
      return [carData, imgData]
    }
 */