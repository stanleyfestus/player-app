import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import LoginForm from '../components/LoginForm';

export default function PlayerLoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  return (
    <LoginForm
      title="Player Login"
      submit={async (email, password) => {
        const { accessToken } = await api.playerLogin({ email, password });
        login(accessToken, 'player', email);
        navigate('/profile');
      }}
    />
  );
}
