import { useEffect } from 'react';
import { useRouter } from 'next/router';

// Redirect to unified create page
const CreateMusicRedirect = () => {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/create');
  }, [router]);
  return null;
};

export default CreateMusicRedirect;
