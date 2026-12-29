import fs from 'node:fs';
import path from 'node:path';
import { ConfigContext } from '@expo/config';
import { ExpoConfig } from '@expo/config-types';
import { withDangerousMod, withXcodeProject, type ConfigPlugin } from 'expo/config-plugins';

// Workaround for https://github.com/expo/expo/issues/46204
// expo-dev-client@56 adds inputPaths to the "Strip Local Network Keys" build phase
// but no outputPaths, creating a cycle in Xcode's dependency graph that causes
// the build to fail. Clearing inputPaths removes the offending dependency edge.
const withDevLauncherBuildPhaseFix: ConfigPlugin = (config) =>
  withXcodeProject(config, (modConfig) => {
    const project = modConfig.modResults;
    const buildPhases = project.hash.project.objects['PBXShellScriptBuildPhase'] ?? {};
    for (const key of Object.keys(buildPhases)) {
      if (key.endsWith('_comment')) continue;
      const phase = buildPhases[key];
      if (phase?.name === '"[Expo Dev Launcher] Strip Local Network Keys for Release"') {
        phase.inputPaths = [];
        phase.inputFileListPaths = [];
      }
    }
    return modConfig;
  });

const withUniqueGroupFileReferences: ConfigPlugin = (config) =>
  withXcodeProject(config, (modConfig) => {
    const project = modConfig.modResults;
    const objects = project.hash.project.objects;
    const fileReferences = objects['PBXFileReference'];
    const groups = objects['PBXGroup'];
    const grouped = new Set<string>();
    for (const key of Object.keys(groups)) {
      if (key.endsWith('_comment')) continue;
      for (const child of groups[key].children ?? []) {
        if (!fileReferences[child.value]) continue;
        if (!grouped.has(child.value)) {
          grouped.add(child.value);
          continue;
        }
        const uuid = project.generateUuid();
        fileReferences[uuid] = { ...fileReferences[child.value] };
        fileReferences[`${uuid}_comment`] = fileReferences[`${child.value}_comment`];
        child.value = uuid;
      }
    }
    return modConfig;
  });

const SCENE_DELEGATE_FILENAME = 'SceneDelegate.swift';

const sceneDelegateSource = `internal import Expo
internal import QuickActionsModule
import UIKit

@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    if let shortcutItem = connectionOptions.shortcutItem {
      QuickActionsStore.shared.recordLaunchAction(shortcutItem)
    }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  override func windowScene(
    _ windowScene: UIWindowScene,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    QuickActionsStore.shared.trigger(shortcutItem)
    completionHandler(true)
  }
}
`;

const withQuickActionsSceneDelegate: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'ios',
    (modConfig) => {
      const { projectName, platformProjectRoot } = modConfig.modRequest;
      if (!projectName) {
        throw new Error('withQuickActionsSceneDelegate: could not resolve the iOS project name');
      }

      const sceneDelegatePath = path.join(platformProjectRoot, projectName, SCENE_DELEGATE_FILENAME);
      if (!fs.readFileSync(sceneDelegatePath, 'utf8').includes('class SceneDelegate: ExpoAppSceneDelegate')) {
        throw new Error('withQuickActionsSceneDelegate: SceneDelegate template changed');
      }

      fs.writeFileSync(sceneDelegatePath, sceneDelegateSource);
      return modConfig;
    },
  ]);

const environment = process.env.APP_ENV || 'development';

// override: true is required. A Release build makes the Expo CLI set
// NODE_ENV=production, so it auto-loads .env.production before this runs, and
// dotenv leaves already-set variables alone — without the override, APP_ENV is
// ignored and a development Release build silently points at production.
// quiet: true silences dotenv's "injected env" banner, printed on every Expo
// CLI command that evaluates this config.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config({ quiet: true });
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config({
  path: `.env.${environment}`,
  override: true,
  quiet: true,
});

const IS_DEV = process.env.APP_ENV === 'development';

type DeployVersion = { version: string; build: number; commit: string };

const readDeployVersion = (): DeployVersion | undefined => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'deploy-version.json'), 'utf8')) as DeployVersion;
  } catch {
    return undefined;
  }
};

const deployVersion = readDeployVersion();
const iosIconFile = IS_DEV ? 'safe_dev.icon' : 'safe.icon';
console.error(`Running in ${environment} mode`);

export default ({ config }: ConfigContext): ExpoConfig => {
  const appConfig: ExpoConfig = {
    ...config,
    name: 'Holefeeder',
    slug: 'holefeeder',
    owner: 'Drifter Apps Inc.',
    version: deployVersion?.version ?? '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/safe.png',
    scheme: 'holefeeder',
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      icon: `./assets/${iosIconFile}`,
      bundleIdentifier: 'com.drifterapps.holefeeder',
      buildNumber: String(deployVersion?.build ?? 1),
      deploymentTarget: '16.4',
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: true, // Allows all insecure connections in dev
          NSExceptionDomains: {
            'localtest.me': {
              NSIncludesSubdomains: true,
              NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
            },
            'moreaulab.ca': {
              NSIncludesSubdomains: true,
              NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
            },
          },
        },
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      predictiveBackGestureEnabled: false,
      package: 'com.drifterapps.holefeeder',
    },
    web: {
      output: 'static',
      favicon: './assets/images/safe.png',
    },
    plugins: [
      'expo-status-bar',
      'expo-app-intents',
      'expo-build-properties',
      [
        'expo-image',
        {
          disableLibdav1d: true,
        },
      ],
      'expo-font',
      'expo-localization',
      [
        'expo-notifications',
        {
          enableRemoteNotifications: false,
        },
      ],
      'expo-web-browser',
      [
        'expo-file-system',
        {
          supportsOpeningDocumentsInPlace: true,
          enableFileSharing: true,
        },
      ],
      [
        'expo-sharing',
        {
          ios: {
            enabled: true,
            activationRule: {
              supportsImageWithMaxCount: 5,
            },
          },
        },
      ],
      [
        'expo-widgets',
        {
          groupIdentifier: 'group.com.drifterapps.holefeeder',
          widgets: [
            {
              name: 'BillsDueWidget',
              displayName: 'Bills Due',
              description: 'Bills past due and due today.',
              ios: {
                supportedFamilies: ['systemSmall', 'systemMedium'],
                initialLayout: './src/dashboard/widgets/BillsDueWidget.tsx',
              },
            },
            {
              name: 'SpendingWidget',
              displayName: 'Spending',
              description: 'Spending and projected for the budget period.',
              ios: {
                supportedFamilies: ['systemSmall'],
                initialLayout: './src/dashboard/widgets/SpendingWidget.tsx',
              },
            },
          ],
        },
      ],
      [
        'expo-router',
        {
          root: './src/app',
        },
      ],
      [
        'expo-splash-screen',
        {
          image: './assets/images/splash-tile.png',
          imageWidth: 120,
          resizeMode: 'contain',
          backgroundColor: '#F2F2F7',
          dark: {
            image: './assets/images/splash-tile-dark.png',
            backgroundColor: '#1C1C1E',
          },
        },
      ],
    ],
    extra: {
      deployCommit: deployVersion?.commit,
      EXPO_PUBLIC_AUTH0_DOMAIN: process.env.EXPO_PUBLIC_AUTH0_DOMAIN,
      EXPO_PUBLIC_AUTH0_CLIENT_ID: process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID,
      EXPO_PUBLIC_AUTH0_AUDIENCE: process.env.EXPO_PUBLIC_AUTH0_AUDIENCE,
      EXPO_PUBLIC_AUTH0_SCOPE: process.env.EXPO_PUBLIC_AUTH0_SCOPE,
      EXPO_PUBLIC_AUTH0_IOS_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_IOS_REDIRECT_URI,
      EXPO_PUBLIC_AUTH0_IOS_LOGOUT_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_IOS_LOGOUT_REDIRECT_URI,
      EXPO_PUBLIC_AUTH0_ANDROID_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_ANDROID_REDIRECT_URI,
      EXPO_PUBLIC_AUTH0_ANDROID_LOGOUT_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_ANDROID_LOGOUT_REDIRECT_URI,
      EXPO_PUBLIC_AUTH0_WEB_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_WEB_REDIRECT_URI,
      EXPO_PUBLIC_AUTH0_WEB_LOGOUT_REDIRECT_URI: process.env.EXPO_PUBLIC_AUTH0_WEB_LOGOUT_REDIRECT_URI,
      EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
      EXPO_PUBLIC_API_TIMEOUT: process.env.EXPO_PUBLIC_API_TIMEOUT,
      EXPO_PUBLIC_API_LOG_REQUEST: process.env.EXPO_PUBLIC_API_LOG_REQUEST,
      EXPO_PUBLIC_SIMULATE_NETWORK_DELAY: process.env.EXPO_PUBLIC_SIMULATE_NETWORK_DELAY,
      EXPO_PUBLIC_CACHE_REQUESTS: process.env.EXPO_PUBLIC_CACHE_REQUESTS,
      EXPO_PUBLIC_POWERSYNC_URL: process.env.EXPO_PUBLIC_POWERSYNC_URL,
      EXPO_PUBLIC_FORCE_LOGS: process.env.EXPO_PUBLIC_FORCE_LOGS,
      // Swaps Auth0 for a link-driven stand-in, so it must never reach a
      // production build. Dropped here rather than trusted to the env files.
      EXPO_PUBLIC_E2E: environment === 'production' ? undefined : process.env.EXPO_PUBLIC_E2E,
    },
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
      inlineModules: {
        watchedDirectories: ['app-intents'],
      },
    },
  };
  return withQuickActionsSceneDelegate(withUniqueGroupFileReferences(withDevLauncherBuildPhaseFix(appConfig)));
};
