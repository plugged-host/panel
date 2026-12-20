import { useQueryClient } from '@tanstack/react-query';
import { ReactNode, startTransition, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AuthImpersonateEvent, AuthLogoutEvent } from 'shared';
import { z } from 'zod';
import { getDismissedAnnouncements } from '@/api/announcements.ts'; // plugged.host
import { getImpersonatedUser, httpErrorToHuman, setImpersonatedUser } from '@/api/axios.ts';
import getMe from '@/api/me/getMe.ts';
import logout from '@/api/me/logout.ts';
import { mePromise } from '@/bootstrap.ts';
import Spinner from '@/elements/feedback/Spinner.tsx';
import { clearFileDrafts } from '@/lib/files/fileDrafts.ts';
import { fullUserSchema } from '@/lib/schemas/user.ts';
import { flushUserSettings, loadUserSettings, unloadUserSettings } from '@/lib/userSettings.ts';
import { AuthContext } from '@/providers/contexts/authContext.ts';
import { useGlobalStore } from '@/stores/global.ts';
import { useUserStore } from '@/stores/user.ts';
import { useToast } from './ToastProvider.tsx';
import { useTranslations } from './TranslationProvider.tsx';
import { useWindows } from './WindowProvider.tsx';

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { addToast } = useToast();
  const { setLanguage } = useTranslations();
  const { closeAllWindows } = useWindows();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const clearIdentityData = () => {
    queryClient.clear();
    useUserStore.getState().reset();
    useGlobalStore.getState().setDismissedAnnouncementUuids([]);
    clearFileDrafts();
  };

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<z.infer<typeof fullUserSchema> | null>(null);
  const [impersonating, setImpersonating] = useState(getImpersonatedUser() !== null);

  // plugged.host: read by the Paid page's sidebar entry before the account's pages render
  // (accountRoutes.ts, docs/features/dedicated.md)
  const paidServers = !!user?.paidServers;
  const isCn = !!user?.isCn;
  if (useUserStore.getState().paidServers !== paidServers || useUserStore.getState().isCn !== isCn) {
    useUserStore.setState({ paidServers, isCn });
  }

  useEffect(() => {
    if (user) {
      startTransition(() => {
        setLanguage(user.language);
      });
      loadUserSettings(user.uuid);
      getDismissedAnnouncements()
        .then((uuids) => useGlobalStore.getState().setDismissedAnnouncementUuids(uuids))
        .catch(() => {});
    }
  }, [user, setLanguage]);

  useEffect(() => {
    let cancelled = false;

    // Started in bootstrap.ts next to settings and languages, so the account request is already
    // on its way while the shell is still loading.
    mePromise.then((user) => {
      if (cancelled) return;

      if (user) {
        setUser(user);
        setLoading(false);
        return;
      }

      if (getImpersonatedUser()) {
        setImpersonatedUser(null);
        setImpersonating(false);

        getMe()
          .then((user) => {
            if (!cancelled) setUser(user);
          })
          .catch(() => {
            if (!cancelled) setUser(null);
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
        return;
      }

      setUser(null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      if (!window.location.pathname.startsWith('/auth/')) {
        sessionStorage.setItem('post-login-redirect', window.location.pathname + window.location.search);
      }
      queryClient.clear();
      useUserStore.getState().reset();
      useGlobalStore.getState().setDismissedAnnouncementUuids([]);
      unloadUserSettings();
      setUser(null);
    };
    window.addEventListener('session-expired', handleSessionExpired);
    return () => window.removeEventListener('session-expired', handleSessionExpired);
  }, [queryClient]);

  // plugged.host: the panel costs tokens; a blocked account lands on the page that buys access
  useEffect(() => {
    const handlePanelAccessRequired = () => {
      navigate('/account/panel-access');
    };
    window.addEventListener('panel-access-required', handlePanelAccessRequired);
    return () => window.removeEventListener('panel-access-required', handlePanelAccessRequired);
  }, [navigate]);

  const doImpersonate = async (target: z.infer<typeof fullUserSchema>) => {
    const event = window.extensionContext.extensionRegistry.events.auth.impersonateHandlers.emit(
      new AuthImpersonateEvent(target, user),
    );
    if (event.cancelled) return;

    await flushUserSettings();

    const previousImpersonatedUser = getImpersonatedUser();
    setImpersonatedUser(target.uuid);

    try {
      const impersonatedUser = await getMe();

      clearIdentityData();
      navigate('/');
      closeAllWindows();
      setUser(impersonatedUser);
      setImpersonating(true);
    } catch (msg) {
      setImpersonatedUser(previousImpersonatedUser);
      addToast(httpErrorToHuman(msg), 'error');
    }
  };

  const doLogin = (user: z.infer<typeof fullUserSchema>, doNavigate: boolean = true) => {
    clearIdentityData();
    setUser(user);
    if (doNavigate) {
      navigate('/');
    }
  };

  const doLogout = () => {
    const event = window.extensionContext.extensionRegistry.events.auth.logoutHandlers.emit(
      new AuthLogoutEvent(getImpersonatedUser() ? 'stopImpersonating' : 'logout', user),
    );
    if (event.cancelled) return;

    if (getImpersonatedUser()) {
      setImpersonatedUser(null);

      clearIdentityData();
      navigate('/');
      setLoading(true);
      getMe()
        .then((user) => {
          setUser(user);
          setImpersonating(false);
        })
        .catch(() => {
          setUser(null);
          setImpersonating(false);
        })
        .finally(() => setLoading(false));

      return;
    }

    flushUserSettings()
      .then(() => logout())
      .then(() => {
        clearIdentityData();
        unloadUserSettings();
        setUser(null);
      })
      .catch((msg) => {
        addToast(httpErrorToHuman(msg), 'error');
      });
  };

  return (
    <AuthContext.Provider value={{ user, impersonating, setUser, doImpersonate, doLogin, doLogout }}>
      {loading ? <Spinner.Centered /> : children}
    </AuthContext.Provider>
  );
};

export { useAuth } from './contexts/authContext.ts';
export { AuthProvider };
