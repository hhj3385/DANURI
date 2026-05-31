import { RouterProvider } from 'react-router';
import { router } from './routes';
import { RequestTypeProvider } from './context/RequestTypeContext';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <AuthProvider>
      <RequestTypeProvider>
        <RouterProvider router={router} />
      </RequestTypeProvider>
    </AuthProvider>
  );
}