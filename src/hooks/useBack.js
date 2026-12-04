import { useNavigate } from 'react-router-dom';

// Goes back inside the site, or to the list when the page was opened from a link.
export function useBack(fallback = '/') {
  const navigate = useNavigate();
  return () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback));
}
