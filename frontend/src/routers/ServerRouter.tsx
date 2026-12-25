import {
  faArrowUpRightFromSquare,
  faGraduationCap,
  faRocket,
  faServer,
  faSliders,
} from '@fortawesome/free-solid-svg-icons'; // plugged.host: faRocket
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router'; // plugged.host: Navigate, useLocation
import { useShallow } from 'zustand/react/shallow';
import { httpErrorToHuman } from '@/api/axios.ts';
import getEggCommandSnippets from '@/api/me/servers/eggs/getEggCommandSnippets.ts';
import getServerAnnouncements from '@/api/server/announcements/getAnnouncements.ts';
import getServer from '@/api/server/getServer.ts';
import { AdLayoutFoot, AdLayoutTop } from '@/elements/ads/AdLayout.tsx'; // plugged.host
import ServerContentContainer from '@/elements/containers/ServerContentContainer.tsx';
import { ServerSections } from '@/elements/containers/serverSections.ts'; // plugged.host
import ExtensionSlot from '@/elements/ExtensionSlot.tsx';
import ScreenBlock from '@/elements/feedback/ScreenBlock.tsx';
import Spinner from '@/elements/feedback/Spinner.tsx';
import Container from '@/elements/layout/Container.tsx';
import Sidebar from '@/elements/navigation/Sidebar.tsx';
import SidebarBalance from '@/elements/navigation/SidebarBalance.tsx'; // plugged.host
import SidebarNav from '@/elements/navigation/SidebarNav.tsx'; // plugged.host
import SidebarNotifications from '@/elements/navigation/SidebarNotifications.tsx'; // plugged.host
import TopBar from '@/elements/navigation/TopBar.tsx'; // plugged.host 3.5.0
import ServerQuickActions from '@/elements/quickActions/ServerQuickActions.tsx';
import ServerStatusIndicator from '@/elements/ServerStatusIndicator.tsx';
import { serverPageKind } from '@/lib/ads.ts'; // plugged.host
import { isAdmin } from '@/lib/auth/permissions.ts';
import { isOtherGameRoute } from '@/lib/domain/games.ts'; // plugged.host
import { isInLimbo } from '@/lib/domain/limbo.ts'; // plugged.host
import { getDisabledServerRoutePaths, isConflictingState } from '@/lib/domain/server.ts';
import { resolveString } from '@/lib/lazy.ts';
import { queryKeys } from '@/lib/queryKeys.ts';
import { getAccessibleRoutePaths, to } from '@/lib/routes.ts';
import EmergencyRecovery from '@/pages/server/EmergencyRecovery.tsx'; // plugged.host
import { SETUP_PATH, useSetupFirst } from '@/pages/server/minecraft/setup/useMinecraftSetup.ts'; // plugged.host
import ServerStatusPoller from '@/pages/server/ServerStatusPoller.tsx';
import ServerStatusToast from '@/pages/server/ServerStatusToast.tsx';
import StaffAccess from '@/pages/server/subusers/StaffAccess.tsx'; // plugged.host
import WebsocketHandler from '@/pages/server/WebsocketHandler.tsx';
import WebsocketListener from '@/pages/server/WebsocketListener.tsx';
import WebsocketStatusBanner from '@/pages/server/WebsocketStatusBanner.tsx';
import { useResource } from '@/plugins/resource/useResource.ts';
import { useServerPermissions } from '@/plugins/usePermissions.ts'; // plugged.host
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import ServerPermissionGuard from '@/routers/guards/ServerPermissionGuard.tsx';
import { legacyServerRedirects } from '@/routers/routes/legacyRoutes.ts'; // plugged.host
import serverRoutes from '@/routers/routes/serverRoutes.ts';
import { trackActivity } from '@/stores/activity.ts';
import { useServerStore } from '@/stores/server.ts';
import ServerStateGuard from './guards/ServerStateGuard.tsx';
import ServerSelectorModal from './ServerSelectorModal.tsx';

export default function ServerRouter({ isNormal }: { isNormal: boolean }) {
  const { t, language } = useTranslations();
  const { user } = useAuth();
  const { addToast } = useToast();

  const params = useParams<'id' | '*'>();
  const [loading, setLoading] = useState(true);
  // plugged.host: the waiting pages (start queue, waiting room) are one screen with one purpose,
  // without the sidebar, like the Pelican panel's (docs/features/start-queue.md)
  const { pathname } = useLocation();
  const withSidebar = isNormal && serverPageKind(pathname) !== 'room';
  // plugged.host: a server waiting for its setup shows only the setup in its sidebar
  // (docs/features/minecraft.md#setup)
  const setupFirst = useSetupFirst();

  const { server, setSocketInstance, resetState, setServer, setCommandSnippets, setServerAnnouncements } =
    useServerStore(
      useShallow((state) => ({
        server: state.server,
        setSocketInstance: state.setSocketInstance,
        resetState: state.reset,
        setServer: state.setServer,
        setCommandSnippets: state.setCommandSnippets,
        setServerAnnouncements: state.setServerAnnouncements,
      })),
    );

  const { data: announcements } = useResource({
    queryKey: queryKeys.server(server.uuid).announcements.all(),
    queryFn: () => getServerAnnouncements(server.uuid),
    enabled: !!server.uuid && !isConflictingState(server, user) && !isInLimbo(server.limboState), // plugged.host
  });

  useEffect(() => {
    if (announcements) setServerAnnouncements(announcements);
  }, [announcements]);

  const { data: commandSnippets } = useResource({
    queryKey: queryKeys.user.commandSnippets.egg(server.egg?.uuid ?? ''),
    queryFn: () => getEggCommandSnippets(server.egg.uuid),
    enabled: !!server.egg?.uuid,
  });

  useEffect(() => {
    if (commandSnippets) setCommandSnippets(commandSnippets);
  }, [commandSnippets]);

  const allServerRoutes = useMemo(() => {
    const routes = [...serverRoutes, ...window.extensionContext.extensionRegistry.routes.serverRoutes];

    for (const interceptor of window.extensionContext.extensionRegistry.routes.serverRouteInterceptors) {
      interceptor(routes);
    }

    return routes;
  }, []);

  const sidebarItems = useMemo(() => {
    const routeOrder = server.eggConfiguration?.routeOrder;

    if (!routeOrder) {
      return allServerRoutes
        .filter((route) => !!route.name && (!route.filter || route.filter()))
        .filter((route) => !isOtherGameRoute(route.path, server.egg)) // plugged.host
        .map((route) => ({
          type: 'route' as const,
          route,
          icon: null,
        }));
    }

    return routeOrder
      .map((item) => {
        if (item.type === 'route') {
          const route = allServerRoutes.find((r) => r.path === item.path);
          if (!route || !route.name || (route.filter && !route.filter())) return null;
          if (isOtherGameRoute(route.path, server.egg)) return null; // plugged.host
          return { type: 'route' as const, route, icon: item.icon };
        }

        if (item.type === 'divider') {
          const label = (language !== 'en' && item.nameTranslations[language]) || item.name || undefined;
          return { type: 'divider' as const, label };
        }

        if (item.type === 'redirect') {
          const name = (language !== 'en' && item.nameTranslations[language]) || item.name;
          return {
            type: 'redirect' as const,
            name,
            destination: item.destination,
            icon: item.icon,
          };
        }

        return null;
      })
      .filter(Boolean);
  }, [server.eggConfiguration?.routeOrder, server.egg?.features, allServerRoutes, language]); // plugged.host: features

  // plugged.host: one that installs only the console, where the install shows; the rest waits for its end
  const shownSidebarItems =
    server.status === 'installing'
      ? sidebarItems.filter((item) => item?.type === 'route' && item.route.path === '/')
      : sidebarItems;

  const accessibleRoutePaths = useMemo(
    () => getAccessibleRoutePaths(allServerRoutes, server.eggConfiguration?.routeOrder),
    [allServerRoutes, server.eggConfiguration?.routeOrder],
  );
  const disabledRoutePaths = useMemo(
    () => getDisabledServerRoutePaths(server.eggConfiguration),
    [server.eggConfiguration],
  );

  // plugged.host: decide the landing tab after filtering, so a restricted subuser
  // never lands on a sibling route they cannot open.
  const routes = shownSidebarItems.flatMap((item) => (item?.type === 'route' ? [item.route] : []));
  const actions = [...new Set(routes.flatMap((route) => route.permission ?? []))];
  const grants = useServerPermissions(actions);
  const visible = routes.filter(
    (route) =>
      !disabledRoutePaths.has(route.path) &&
      (!route.permission || [route.permission].flat().some((action) => grants[actions.indexOf(action)])),
  );
  const groups = [
    { name: 'Minecraft', paths: visible.filter((r) => r.path.startsWith('/minecraft/')).map((r) => r.path) },
    { name: 'FiveM', paths: visible.filter((r) => r.path.startsWith('/fivem/')).map((r) => r.path) },
    { name: t('pages.server.network.title', {}), paths: ['/network', '/subdomains'] },
    { name: t('pages.server.settings.title', {}), paths: ['/settings', '/startup', '/transfer'] },
    { name: t('pages.server.files.title', {}), paths: ['/files', '/devbox'] },
    { name: t('pages.server.console.title', {}), paths: ['/', '/chat'] },
  ].map((group) => ({ ...group, tabs: group.paths.flatMap((path) => visible.filter((r) => r.path === path)) }));
  const base = `/server/${params.id}`;
  const currentGroup = groups.find((group) =>
    group.tabs.some(
      (r) => pathname === to(r.path, base) || (r.path !== '/' && pathname.startsWith(`${base}${r.path}/`)),
    ),
  );
  const renderedGroups = new Set<string>();
  const managementPaths = ['/subusers', '/schedules', '/activity', '/settings', '/startup', '/transfer'];
  const manageRows: React.ReactNode[] = [];
  const primaryRows = shownSidebarItems.map((item, index) => {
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

    if (item.type === 'route') {
      const { route } = item;
      if (!visible.includes(route)) return null;
      const group = groups.find((g) => g.tabs.includes(route));
      if (group && renderedGroups.has(group.name)) return null;
      if (group) renderedGroups.add(group.name);
      const first = group?.tabs[0] ?? route;
      const link = (
        <Sidebar.Link
          key={first.path}
          to={to(first.path, base)}
          end={first.exact}
          icon={first.icon}
          customIcon={item.icon}
          name={
            route.path === '/subusers'
              ? t('pages.server.staff.access', {})
              : (group?.name ?? resolveString(route.name)!)
          }
          activeMatches={
            group
              ? group.tabs.flatMap((tab) => [
                  ...(tab.activeMatches ?? []),
                  ...(tab.path === '/' ? [] : [to(tab.path, base)]),
                ])
              : route.activeMatches
          }
        />
      );
      if (managementPaths.includes(first.path)) {
        manageRows.push(link);
        return null;
      }
      return link;
    }

    return null;
  });

  useEffect(() => {
    return () => {
      resetState();
    };
  }, []);

  useEffect(() => {
    if (params.id && params.id !== ':id') {
      setLoading(true);

      if (!params['*']) {
        import('@/pages/server/console/ServerConsole.tsx').catch(() => undefined);
      }

      trackActivity(getServer(params.id))
        .then((data) => {
          setSocketInstance(null);
          setServer(data);
        })
        .catch((error) => {
          addToast(httpErrorToHuman(error), 'error');
        })
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (params.id === ':id') {
    return <ServerSelectorModal />;
  }

  return (
    <div className='lg:flex h-full'>
      <ServerQuickActions />
      {withSidebar && ( // plugged.host: withSidebar
        <Sidebar
          header={
            <>
              <Sidebar.Logo />
              {!user?.suspended && (
                <>
                  {/* plugged.host: the notification inbox (docs/features/notifications.md) */}
                  <SidebarNotifications />
                  <div className='mt-2' />
                  <ServerStatusIndicator />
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
              <div className='mt-2' />
              <Sidebar.Link to='/' end icon={faServer} name={t('pages.account.home.title', {})} />
              {isAdmin(user) && (
                <Sidebar.Link to='/admin' end icon={faGraduationCap} name={t('pages.account.admin.title', {})} />
              )}
              {isAdmin(user, 'servers.read') && (
                <Sidebar.Link
                  to={`/admin/servers/${params.id}`}
                  end
                  icon={faArrowUpRightFromSquare}
                  name={t('pages.server.viewAdmin.title', {})}
                />
              )}

              <Sidebar.Divider />

              {loading || setupFirst === null ? ( // plugged.host: setupFirst
                <Spinner.Centered />
              ) : setupFirst ? (
                // plugged.host: the setup alone while it waits
                <Sidebar.Link
                  to={`/server/${params.id}${SETUP_PATH}`}
                  icon={faRocket}
                  name={t('pages.server.minecraft.setup.nav', {})}
                />
              ) : (
                <>
                  {primaryRows}
                  {manageRows.length > 0 && (
                    <Sidebar.Group
                      id='server-management'
                      name={t('pages.account.backups.manage', {})}
                      icon={faSliders}
                      activeMatches={managementPaths.map((path) => ({ path: to(path, base), end: false }))}
                    >
                      {manageRows}
                    </Sidebar.Group>
                  )}
                </>
              )}
            </>
          )}
        </Sidebar>
      )}

      <div
        id='server-root'
        className={
          isNormal
            ? 'max-w-[100vw] min-w-0 flex-1 lg:ml-0'
            : 'flex-1 lg:ml-0 overflow-auto h-full scrollbar-gutter-stable'
        }
      >
        {isNormal && !user?.suspended && <TopBar />}
        <Container isNormal={isNormal}>
          {user?.suspended ? (
            <ScreenBlock
              title={t('elements.screenBlock.suspended.title', {})}
              content={t('elements.screenBlock.suspended.content', {})}
            />
          ) : loading ? (
            <Spinner.Centered />
          ) : server.uuid ? (
            <>
              {/* plugged.host: a parked server has no Wings server to talk to */}
              {!isInLimbo(server.limboState) && (
                <>
                  <WebsocketHandler />
                  <WebsocketListener />
                  <ServerStatusPoller />
                  {isNormal && <ServerStatusToast />}
                </>
              )}
              <ExtensionSlot
                components={window.extensionContext.extensionRegistry.pages.server.prependedComponents}
                name='server-prepended-component'
              />
              {!isInLimbo(server.limboState) && <WebsocketStatusBanner />}
              {/* plugged.host: independent of the node websocket */}
              {server.isOwner && !server.isSuspended && !server.isTransferring && !isInLimbo(server.limboState) && (
                <EmergencyRecovery key={server.uuid} uuid={server.uuid} />
              )}
              <AdLayoutTop area='server' limbo={isInLimbo(server.limboState)} /> {/* plugged.host */}
              {withSidebar && server.isOwner && !server.isSuspended && !pathname.endsWith('/subusers') && (
                <StaffAccess key={server.uuid} server={server.uuid} banner={`${base}/subusers?tab=staff`} />
              )}
              <ServerSections.Provider
                value={
                  withSidebar &&
                  !setupFirst &&
                  currentGroup &&
                  currentGroup.tabs.length > 1 && (
                    <nav className='server-sections' aria-label={currentGroup.name}>
                      <SidebarNav key={currentGroup.name}>
                        {currentGroup.tabs.map((tab) => (
                          <NavLink key={tab.path} to={to(tab.path, base)} end={tab.exact} className='sidebar-link'>
                            {resolveString(tab.name)}
                          </NavLink>
                        ))}
                      </SidebarNav>
                    </nav>
                  )
                }
              >
                <Suspense fallback={<Spinner.Centered />}>
                  <Routes>
                    <Route element={<ServerStateGuard />}>
                      {allServerRoutes
                        .filter((route) => !route.filter || route.filter())
                        .filter((route) => !accessibleRoutePaths || accessibleRoutePaths.has(route.path))
                        .filter((route) => !disabledRoutePaths.has(route.path))
                        .filter((route) => !isOtherGameRoute(route.path, server.egg)) // plugged.host
                        .map(({ path, element: Element, permission }) => (
                          <Route
                            key={path}
                            element={<ServerPermissionGuard permission={permission ?? []} matchAny={!!permission} />}
                          >
                            <Route path={path} element={<Element />} />
                          </Route>
                        ))}
                    </Route>
                    {/* plugged.host: the Pelican panel's page paths (legacyRoutes.ts) */}
                    {Object.entries(legacyServerRedirects).map(([from, target]) => (
                      <Route
                        key={from}
                        path={from}
                        element={<Navigate to={`/server/${params.id}${target}`} replace />}
                      />
                    ))}
                    <Route
                      path='*'
                      element={
                        <ServerContentContainer title={t('elements.screenBlock.notFound.title', {})} hideTitleComponent>
                          <ScreenBlock
                            title={t('elements.screenBlock.notFound.title', {})}
                            content={t('elements.screenBlock.notFound.content', {})}
                          />
                        </ServerContentContainer>
                      }
                    />
                  </Routes>
                </Suspense>
              </ServerSections.Provider>
              <AdLayoutFoot area='server' limbo={isInLimbo(server.limboState)} /> {/* plugged.host */}
              <ExtensionSlot
                components={window.extensionContext.extensionRegistry.pages.server.appendedComponents}
                name='server-appended-component'
              />
            </>
          ) : (
            <ServerContentContainer title={t('elements.screenBlock.notFound.title', {})} hideTitleComponent>
              <ScreenBlock
                title={t('elements.screenBlock.notFound.title', {})}
                content={t('elements.screenBlock.notFound.content', {})}
              />
            </ServerContentContainer>
          )}
        </Container>
      </div>
    </div>
  );
}
