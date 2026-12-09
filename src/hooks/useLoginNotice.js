import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

const LOGIN_NOTICE = 'Kindly login to like and comment on this post.';

export function useLoginNotice() {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const notifiedLocation = useRef(null);

  useEffect(() => {
    if (location.state?.notice !== 'login-required' || notifiedLocation.current === location.key) return;
    notifiedLocation.current = location.key;
    addToast(LOGIN_NOTICE);
    navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
  }, [addToast, location, navigate]);
}
