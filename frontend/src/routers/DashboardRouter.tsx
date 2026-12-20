import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { Suspense, useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router'; // plugged.host: Navigate
import { AdLayoutFoot, AdLayoutTop } from '@/elements/ads/AdLayout.tsx'; // plugged.host
import AccountContentContainer from '@/elements/containers/AccountContentContainer.tsx';
import ExtensionSlot from '@/elements/ExtensionSlot.tsx';
import ScreenBlock from '@/elements/feedback/ScreenBlock.tsx';
import Spinner from '@/elements/feedback/Spinner.tsx';
import Container from '@/elements/layout/Container.tsx';
import {
  ArchiveBoxIcon,
  ArrowTopRightOnSquareIcon,
  CircleStackIcon,
  Cog6ToothIcon,
  ComputerDesktopIcon,
  CpuChipIcon,
  EllipsisHorizontalIcon,
  HomeIcon,
  LifebuoyIcon,
  LightBulbIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  StarIcon,
} from '@/elements/navigation/NavIcons.tsx';
import Sidebar from '@/elements/navigation/Sidebar.tsx';
import SidebarBalance from '@/elements/navigation/SidebarBalance.tsx'; // plugged.host
import SidebarNotifications from '@/elements/navigation/SidebarNotifications.tsx'; // plugged.host
import TopBar from '@/elements/navigation/TopBar.tsx'; // plugged.host 3.5.0
import { isAdmin } from '@/lib/auth/permissions.ts';
import { resolveString } from '@/lib/lazy.ts';
import { getAccessibleRoutePaths, to } from '@/lib/routes.ts';
import CreateServer from '@/pages/dashboard/create/CreateServer.tsx'; // plugged.host
import DashboardDownloadApp from '@/pages/dashboard/download/DashboardDownloadApp.tsx'; // plugged.host
import DashboardHomeAll from '@/pages/dashboard/home/DashboardHomeAll.tsx';
import DashboardHomeGrouped from '@/pages/dashboard/home/DashboardHomeGrouped.tsx';
import ReviewPrompt from '@/pages/dashboard/home/ReviewPrompt.tsx'; // plugged.host
import WelcomeTourPanel from '@/pages/dashboard/home/WelcomeTourPanel.tsx'; // plugged.host
import { useStartOnGroupedServers } from '@/plugins/server/useStartOnGroupedServers.ts';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import accountRoutes from '@/routers/routes/accountRoutes.ts';
import { legacyDashboardRedirects } from '@/routers/routes/legacyRoutes.ts'; // plugged.host
import { useGlobalStore } from '@/stores/global.ts';

// plugged.host: the account pages the Pelican panel's sidebar shows as rows of their own, in its
// order (Paid right after Servers as on switched.cloud, Resource Store, Plus, Tokens, Backups); the
// others fold under Account.
const MAIN_PATHS = ['/dedicated', '/store', '/membership', '/tokens', '/backups'];
// plugged.host v3.1: the secondary rows live under one More disclosure.
const MORE_PATHS = ['/announcements', '/support', '/suggestions', '/panel-access', '/discord', '/partners'];

/// The shared Heroicon set, the same SVGs the switched.cloud sidebar renders.
function mainIcon(path: string) {
  switch (path) {
    case '/dedicated':
      return <CpuChipIcon />;
    case '/store':
      return <ShoppingBagIcon />;
    case '/membership':
      return <StarIcon />;
    case '/tokens':
      return <CircleStackIcon />;
    case '/backups':
      return <ArchiveBoxIcon />;
    default:
      return null;
  }
}

export default function DashboardRouter({ isNormal }: { isNormal: boolean }) {
  const { t, language } = useTranslations();
  const { user } = useAuth();
  const settings = useGlobalStore((state) => state.settings);
  const [startOnGroupedServers] = useStartOnGroupedServers();
  const routeOrder = useGlobalStore((state) => state.settings.user?.routeOrder);

  const allAccountRoutes = useMemo(() => {
    const routes = [...accountRoutes, ...window.extensionContext.extensionRegistry.routes.accountRoutes];

    for (const interceptor of window.extensionContext.extensionRegistry.routes.accountRouteInterceptors) {
      interceptor(routes);
    }

    return routes;
  }, []);

  const sidebarItems = useMemo(() => {
    if (!routeOrder) {
      return allAccountRoutes
        .filter((route) => !!route.name && (!route.filter || route.filter()))
        .map((route) => ({ type: 'route' as const, route, icon: null }));
    }

    return routeOrder
      .map((item) => {
        if (item.type === 'route') {
          const route = allAccountRoutes.find((r) => r.path === item.path);
          if (!route || !route.name || (route.filter && !route.filter())) return null;
          return { type: 'route' as const, route, icon: item.icon };
        }

        if (item.type === 'divider') {
          const label = (language !== 'en' && item.nameTranslations[language]) || item.name || undefined;
          return { type: 'divider' as const, label };
        }

        if (item.type === 'redirect') {
          const name = (language !== 'en' && item.nameTranslations[language]) || item.name;
          return { type: 'redirect' as const, name, destination: item.destination, icon: item.icon };
        }

        return null;
      })
      .filter(Boolean);
  }, [routeOrder, allAccountRoutes, language]);

  const accessibleRoutePaths = useMemo(
    () => getAccessibleRoutePaths(allAccountRoutes, routeOrder),
    [allAccountRoutes, routeOrder],
  );

  // plugged.host: the Pelican panel's rows at the top, in its order; the account's own pages fold
  // under one Account row; Admin last.
  const mainRoutes = useMemo(
    () =>
      MAIN_PATHS.map((path) => allAccountRoutes.find((route) => route.path === path)).filter(
        (route) =>
          !!route &&
          !!route.name &&
          (!route.filter || route.filter()) &&
          (!accessibleRoutePaths || accessibleRoutePaths.has(route.path)),
      ),
    [allAccountRoutes, accessibleRoutePaths],
  );
  const accountItems = useMemo(
    () =>
      sidebarItems.filter(
        (item) =>
          item?.type !== 'route' || (!MAIN_PATHS.includes(item.route.path) && !MORE_PATHS.includes(item.route.path)),
      ),
    [sidebarItems],
  );
  const moreRoutes = useMemo(
    () =>
      MORE_PATHS.map((path) => allAccountRoutes.find((route) => route.path === path)).filter(
        (route) =>
          !!route &&
          !!route.name &&
          (!route.filter || route.filter()) &&
          (!accessibleRoutePaths || accessibleRoutePaths.has(route.path)),
      ),
    [allAccountRoutes, accessibleRoutePaths],
  );

  return (
    <div className='lg:flex h-full'>
      {isNormal && (
        <Sidebar
          header={
            <>
              <Sidebar.Logo />
              {!user?.suspended && (
                <>
                  {/* plugged.host: the notification inbox (docs/features/notifications.md) */}
                  <SidebarNotifications />
                  <div className='mt-2' />
                </>
              )}
            </>
          }
          footer={
            <>
              {/* plugged.host: the usage bars (balances & search moved to TopBar in 3.5.0) */}
              {!user?.suspended && <SidebarBalance />}
              <Sidebar.Footer />
            </>
          }
        >
          {!user?.suspended && (
            <>
              <Sidebar.Link
                to='/'
                end
                iconElement={<HomeIcon />}
                name={t('pages.account.home.title', {})}
                activeMatches={['/grouped', '/create']}
              />
              {mainRoutes.map(
                (route) =>
                  route && (
                    <Sidebar.Link
                      key={route.path}
                      to={to(route.path, '/account')}
                      end={route.exact}
                      iconElement={mainIcon(route.path)}
                      name={resolveString(route.name)}
                      activeMatches={route.activeMatches}
                    />
                  ),
              )}

              <Sidebar.Group
                id='more'
                iconElement={<EllipsisHorizontalIcon />}
                name={t('elements.sidebar.more', {})}
                activeMatches={MORE_PATHS.map((path) => ({ path: to(path, '/account'), end: false }))}
              >
                {moreRoutes.map(
                  (route) =>
                    route && (
                      <Sidebar.Link
                        key={route.path}
                        to={to(route.path, '/account')}
                        icon={
                          route.path === '/announcements' ||
                          route.path === '/support' ||
                          route.path === '/suggestions'
                            ? undefined
                            : route.icon
                        }
                        iconElement={
                          route.path === '/announcements' ? (
                            <MegaphoneIcon />
                          ) : route.path === '/support' ? (
                            <LifebuoyIcon />
                          ) : route.path === '/suggestions' ? (
                            <LightBulbIcon />
                          ) : undefined
                        }
                        name={resolveString(route.name)}
                      />
                    ),
                )}
                <Sidebar.Link
                  to='https://accounts.noprofit.space'
                  iconElement={<ArrowTopRightOnSquareIcon />}
                  name={t('elements.sidebar.accountsHub', {})}
                />
                {/* plugged.host: the Windows app, wherever the panel has its installer (docs/features/app.md) */}
                {settings.appDownload?.enabled && (
                  <Sidebar.Link
                    to='/account/download'
                    iconElement={<ComputerDesktopIcon />}
                    name={t('elements.sidebar.downloadApp', {})}
                  />
                )}
              </Sidebar.Group>

              <Sidebar.Group
                id='account'
                iconElement={<Cog6ToothIcon />}
                name={t('elements.sidebar.accountSettings', {})}
                activeMatches={accountItems.flatMap((item) =>
                  item?.type === 'route'
                    ? [{ path: to(item.route.path, '/account'), end: item.route.path === '/' }]
                    : [],
                )}
              >
                {accountItems.map((item, index) => {
                  if (!item) return null;

                  if (item.type === 'divider') {
                    return <Sidebar.Divider key={`divider-${index}`} label={item.label} />;
                  }

                  if (item.type === 'redirect') {
                    return (
                      <Sidebar.Link
                        key={`redirect-${index}`}
                        to={item.destination}
                        icon={faArrowUpRightFromSquare}
                        customIcon={item.icon}
                        name={item.name}
                      />
                    );
                  }

                  const { route } = item;

                  return (
                    <Sidebar.Link
                      key={route.path}
                      to={to(route.path, '/account')}
                      end={route.exact}
                      icon={route.icon}
                      customIcon={item.icon}
                      name={route.path === '/' ? t('elements.sidebar.profileSettings', {}) : resolveString(route.name)}
                      activeMatches={route.activeMatches}
                    />
                  );
                })}
              </Sidebar.Group>

              {isAdmin(user) && (
                <Sidebar.Link
                  to='/admin'
                  end
                  iconElement={<ShieldCheckIcon />}
                  name={t('pages.account.admin.title', {})}
                />
              )}
            </>
          )}
        </Sidebar>
      )}

      <div
        id='dashboard-root'
        className={isNormal ? 'max-w-[100vw] min-w-0 flex-1 lg:ml-0' : 'flex-1 lg:ml-0 overflow-auto h-full'}
      >
        {isNormal && !user?.suspended && <TopBar />}
        <Container isNormal={isNormal}>
          {user?.suspended ? (
            <ScreenBlock
              title={t('elements.screenBlock.suspended.title', {})}
              content={t('elements.screenBlock.suspended.content', {})}
            />
          ) : (
            <>
              <ExtensionSlot
                components={window.extensionContext.extensionRegistry.pages.dashboard.prependedComponents}
                name='dashboard-prepended-component'
              />
              <AdLayoutTop area='account' /> {/* plugged.host: docs/features/ads.md */}
              <ReviewPrompt /> {/* plugged.host: on the server list, docs/features/reviews.md */}
              <Suspense fallback={<Spinner.Centered />}>
                <Routes>
                  {startOnGroupedServers ? (
                    <>
                      <Route path='' element={<DashboardHomeGrouped />} />
                      <Route path='/all' element={<DashboardHomeAll />} />
                    </>
                  ) : (
                    <>
                      <Route path='' element={<DashboardHomeAll />} />
                      <Route path='/grouped' element={<DashboardHomeGrouped />} />
                    </>
                  )}
                  <Route path='/create' element={<CreateServer />} /> {/* plugged.host */}
                  {allAccountRoutes
                    .filter((route) => !route.filter || route.filter())
                    .filter((route) => !accessibleRoutePaths || accessibleRoutePaths.has(route.path))
                    .map(({ path, element: Element }) => (
                      <Route key={path} path={`/account/${path}`.replace('//', '/')} element={<Element />} />
                    ))}
                  {/* plugged.host: the Windows app download, wherever the panel has its installer */}
                  {settings.appDownload?.enabled && (
                    <Route path='/account/download' element={<DashboardDownloadApp />} />
                  )}
                  {/* plugged.host: the Pelican panel's page paths (legacyRoutes.ts) */}
                  {Object.entries(legacyDashboardRedirects).map(([from, target]) => (
                    <Route key={from} path={from} element={<Navigate to={target} replace />} />
                  ))}
                  <Route
                    path='*'
                    element={
                      <AccountContentContainer title={t('elements.screenBlock.notFound.title', {})}>
                        <ScreenBlock
                          title={t('elements.screenBlock.notFound.title', {})}
                          content={t('elements.screenBlock.notFound.content', {})}
                        />
                      </AccountContentContainer>
                    }
                  />
                </Routes>
              </Suspense>
              <AdLayoutFoot area='account' /> {/* plugged.host */}
              <WelcomeTourPanel /> {/* plugged.host: on the server list */}
              <ExtensionSlot
                components={window.extensionContext.extensionRegistry.pages.dashboard.appendedComponents}
                name='dashboard-appended-component'
              />
            </>
          )}
        </Container>
      </div>
    </div>
  );
}
