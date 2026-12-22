import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import LoginForm from '../components/LoginForm';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  return (
    <LoginForm
      title="Admin Login"
      submit={async (email, password) => {
        const { accessToken } = await api.adminLogin({ email, password });
        login(accessToken, 'admin', email);
        navigate('/admin/dashboard');
      }}
    />
  );
}
