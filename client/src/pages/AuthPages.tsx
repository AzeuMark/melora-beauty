import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { isSafeInternalReturnTo } from '../lib/validation';
import { useShopStore } from '../stores/useShopStore';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const returnTo = isSafeInternalReturnTo(searchParams.get('returnTo'));

  useEffect(() => {
    openAuthDrawer('login', returnTo);
    navigate('/', { replace: true });
  }, [navigate, openAuthDrawer, returnTo]);

  return null;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const returnTo = isSafeInternalReturnTo(searchParams.get('returnTo'));

  useEffect(() => {
    openAuthDrawer('register', returnTo);
    navigate('/', { replace: true });
  }, [navigate, openAuthDrawer, returnTo]);

  return null;
}
