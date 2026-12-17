// Writes (save, delete) need the admin password (MARI_ADMIN_KEY on Vercel).
// It is asked once, kept on this device, and asked again if the server says it is wrong.
import { Input, Modal } from 'antd';
import { announceAdmin } from '../hooks/useAdmin';

const STORAGE = 'mari-admin-key';

function askKey(wrong) {
  let value = '';
  return new Promise((resolve) => {
    Modal.confirm({
      title: 'Ադմինի գաղտնաբառ',
      className: 'modal-addascode',
      icon: null,
      content: (
        <Input.Password
          autoFocus
          placeholder={wrong ? 'սխալ էր, փորձիր նորից' : 'գաղտնաբառ'}
          onChange={(e) => (value = e.target.value)}
        />
      ),
      okText: 'Մուտք',
      cancelText: 'Չեղարկել',
      onOk: () => resolve(value.trim() || null),
      onCancel: () => resolve(null),
    });
  });
}

export async function adminFetch(url, options = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    let key = localStorage.getItem(STORAGE);
    if (!key || attempt > 0) {
      key = await askKey(attempt > 0);
      if (!key) throw new Error('Չեղարկուեց');
      localStorage.setItem(STORAGE, key);
      announceAdmin();
    }
    const res = await fetch(url, {
      ...options,
      headers: { ...(options.headers || {}), 'X-Admin-Key': key },
    });
    if (res.status !== 401) return res;
    localStorage.removeItem(STORAGE);
    announceAdmin();
  }
  throw new Error('Սխալ գաղտնաբառ');
}
